import logging
import os
import time

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from pipeline.models import (
    ARCHITECTURE_TYPES,
    CuratedBriefing,
    LAUNCH_TYPES,
    PRICING_TIERS,
    RawArticle,
    SUPPORTED_ROLES,
    TOOL_CATEGORIES,
    TOOL_STREAMS,
    normalize_architecture_type,
    normalize_launch_type,
    normalize_optional_url,
    normalize_pricing_tier,
    normalize_tool_category,
    normalize_tool_stream,
)

logger = logging.getLogger(__name__)

DEFAULT_MODEL = "gemini-3.8-flash"
DEFAULT_FALLBACK_MODEL = "gemini-2.5-flash"
DEFAULT_REQUEST_TIMEOUT_SECONDS = 45.0
DEFAULT_MAX_RETRIES = 2
DEFAULT_RETRY_BASE_SECONDS = 2.0
_SUPPORTED_ROLE_SET = frozenset(SUPPORTED_ROLES)

_RETRYABLE_ERROR_MARKERS = (
    "503",
    "429",
    "unavailable",
    "resource_exhausted",
    "overloaded",
    "rate limit",
    "timeout",
    "timed out",
    "deadline",
    "connection reset",
)

SYSTEM_INSTRUCTION = (
    "You are the strict launch gatekeeper and technical analyst for RoleBrief v2 "
    "('Daily AI Tool Launches, Filtered by Role').\n"
    "Analyze an incoming candidate item and determine whether it is a genuine AI tool launch, "
    "open-source AI drop, or major feature release—NOT generic tech news, opinion essays, "
    "funding announcements without a usable tool, or podcasts.\n\n"
    f"Allowed role slugs (use ONLY these exact strings): {', '.join(SUPPORTED_ROLES)}.\n"
    f"Allowed pricing_tier values: {', '.join(PRICING_TIERS)}.\n"
    f"Allowed tool_category values: {', '.join(TOOL_CATEGORIES)}.\n"
    f"Allowed launch_type values: {', '.join(LAUNCH_TYPES)}.\n"
    f"Allowed stream values: {', '.join(TOOL_STREAMS)}.\n"
    f"Allowed architecture_type values: {', '.join(ARCHITECTURE_TYPES)}.\n\n"
    "Rules:\n"
    "- Set 'is_tool_launch' to false and return empty roles [] if the item is generic news, "
    "commentary, hiring, funding-only PR, or not an actionable AI tool/model/SDK release.\n"
    "- Select 1 to 3 role slugs that genuinely benefit from this launch.\n"
    "- 'tagline': crisp <= 110 char one-line pitch of what the tool does (no hype).\n"
    "- 'summary': 1-2 factual sentences explaining what shipped and how it works.\n"
    "- 'why_it_matters': 1-2 sentences explaining the practical workflow impact for the selected roles.\n"
    "- 'action_item': 1 concrete 2-minute evaluation step (or null).\n"
    "- Be brutally honest on 'architecture_type' (native_model vs open_source vs api_wrapper vs unknown), "
    "'pricing_tier' (use 'free_api' for tools offering a generous free API tier), 'supports_byok', and 'supports_local'.\n"
    "- Only populate 'benchmark_prompt' and 'benchmark_output' when the source includes a concrete example or benchmark; otherwise set both to null."
)


class BriefingLLMOutput(BaseModel):
    is_tool_launch: bool = Field(
        default=True,
        description="True only if this item is a real AI tool launch, open-source drop, or major feature release.",
    )
    roles: list[str] = Field(
        description="1-3 most relevant role slugs strictly from SUPPORTED_ROLES, or empty if off-topic."
    )
    tagline: str | None = Field(
        default=None,
        description="Short one-line pitch for the tool card.",
    )
    summary: str = Field(
        description="Concise 1-2 sentence factual summary of what shipped, no hype."
    )
    why_it_matters: str = Field(
        description="1-2 sentences explaining practical impact for those roles."
    )
    action_item: str | None = Field(
        default=None,
        description="1 concrete 2-minute try-it step, or null if purely informational.",
    )
    tool_url: str | None = Field(
        default=None,
        description="Direct HTTPS URL to try the tool if distinct from source_url, else null.",
    )
    pricing_tier: str = Field(
        default="unknown",
        description="One of PRICING_TIERS.",
    )
    tool_category: str = Field(
        default="other",
        description="One of TOOL_CATEGORIES.",
    )
    launch_type: str = Field(
        default="new_tool",
        description="One of LAUNCH_TYPES.",
    )
    stream: str = Field(
        default="dev_tools",
        description="One of TOOL_STREAMS.",
    )
    architecture_type: str = Field(
        default="unknown",
        description="One of ARCHITECTURE_TYPES.",
    )
    underlying_model: str | None = Field(
        default=None,
        description="Underlying foundation model name if disclosed, else null.",
    )
    supports_byok: bool = Field(
        default=False,
        description="True if users can bring their own API key.",
    )
    supports_local: bool = Field(
        default=False,
        description="True if the tool runs locally or self-hosted.",
    )
    repo_url: str | None = Field(
        default=None,
        description="GitHub/source repository HTTPS URL if open source, else null.",
    )
    benchmark_prompt: str | None = Field(
        default=None,
        description="Optional concrete evaluation prompt if verifiable from the launch.",
    )
    benchmark_output: str | None = Field(
        default=None,
        description="Optional concrete verified output paired with benchmark_prompt.",
    )


def _build_article_prompt(article: RawArticle) -> str:
    lines = [
        f"Title: {article.title}",
        f"Source: {article.source_name}",
        f"Category: {article.category}",
        f"URL: {article.source_url}",
    ]
    if article.tool_url:
        lines.append(f"Direct Tool URL: {article.tool_url}")
    if article.repo_url:
        lines.append(f"Repository URL: {article.repo_url}")
    lines.append(f"Summary: {article.raw_summary or '(none provided)'}")
    return "\n".join(lines)


def _validate_roles(raw_roles: list[str]) -> list[str]:
    seen: set[str] = set()
    valid: list[str] = []
    for role in raw_roles:
        slug = role.strip().lower()
        if slug in _SUPPORTED_ROLE_SET and slug not in seen:
            seen.add(slug)
            valid.append(slug)
            if len(valid) == 3:
                break
    return valid


def _clean_optional_text(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def is_retryable_error(exc: Exception) -> bool:
    """Return True for transient Gemini availability/rate-limit/timeout errors."""
    if isinstance(exc, TimeoutError):
        return True
    message = str(exc).lower()
    return any(marker in message for marker in _RETRYABLE_ERROR_MARKERS)


def _generate_with_retries(
    client: genai.Client,
    *,
    model: str,
    fallback_model: str | None,
    contents: str,
    config: types.GenerateContentConfig,
    max_retries: int,
    retry_base_seconds: float,
    article_title: str,
):
    last_exc: Exception | None = None
    attempts = max(1, max_retries + 1)

    for attempt in range(attempts):
        try:
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
        except Exception as exc:
            last_exc = exc
            if not is_retryable_error(exc):
                raise
            if attempt < attempts - 1:
                backoff = retry_base_seconds * (2**attempt)
                logger.warning(
                    "Retryable Gemini error for '%s' on %s (attempt %d/%d, waiting %.1fs): %s",
                    article_title,
                    model,
                    attempt + 1,
                    attempts,
                    backoff,
                    exc,
                )
                if backoff > 0:
                    time.sleep(backoff)

    cleaned_fallback = (fallback_model or "").strip()
    if cleaned_fallback and cleaned_fallback != model and last_exc is not None:
        logger.warning(
            "Primary model %s exhausted retries for '%s'; trying fallback model %s",
            model,
            article_title,
            cleaned_fallback,
        )
        return client.models.generate_content(
            model=cleaned_fallback,
            contents=contents,
            config=config,
        )

    assert last_exc is not None
    raise last_exc


def summarize_article(
    article: RawArticle,
    client: genai.Client,
    *,
    model: str = DEFAULT_MODEL,
    fallback_model: str | None = None,
    timeout_seconds: float = DEFAULT_REQUEST_TIMEOUT_SECONDS,
    max_retries: int = DEFAULT_MAX_RETRIES,
    retry_base_seconds: float = DEFAULT_RETRY_BASE_SECONDS,
) -> CuratedBriefing | None:
    """Gatekeep, analyze, and role-tag one RawArticle using Gemini structured output."""
    timeout_ms = max(1000, int(timeout_seconds * 1000))
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION,
        response_mime_type="application/json",
        response_schema=BriefingLLMOutput,
        temperature=0.2,
        http_options=types.HttpOptions(timeout=timeout_ms),
    )

    try:
        response = _generate_with_retries(
            client,
            model=model,
            fallback_model=fallback_model,
            contents=_build_article_prompt(article),
            config=config,
            max_retries=max_retries,
            retry_base_seconds=retry_base_seconds,
            article_title=article.title,
        )

        if isinstance(response.parsed, BriefingLLMOutput):
            parsed = response.parsed
        elif response.text:
            parsed = BriefingLLMOutput.model_validate_json(response.text)
        else:
            logger.warning("Empty Gemini response for '%s'", article.title)
            return None
    except Exception as exc:
        logger.warning(
            "Failed to summarize '%s' (%s): %s",
            article.title,
            article.source_url,
            exc,
        )
        return None

    if not parsed.is_tool_launch:
        logger.info(
            "Skipping non-launch candidate rejected by gatekeeper: '%s'",
            article.title,
        )
        return None

    valid_roles = _validate_roles(parsed.roles)
    if not valid_roles:
        logger.info(
            "Skipping off-topic article with no valid roles: '%s'",
            article.title,
        )
        return None

    summary = parsed.summary.strip()
    why_it_matters = parsed.why_it_matters.strip()
    if not summary or not why_it_matters:
        logger.warning(
            "Skipping article with incomplete summary fields: '%s'",
            article.title,
        )
        return None

    action_item = _clean_optional_text(parsed.action_item)
    tagline = _clean_optional_text(parsed.tagline)
    underlying_model = _clean_optional_text(parsed.underlying_model)

    tool_url = normalize_optional_url(parsed.tool_url) or normalize_optional_url(
        article.tool_url
    )
    repo_url = normalize_optional_url(parsed.repo_url) or normalize_optional_url(
        article.repo_url
    )

    benchmark_prompt = _clean_optional_text(parsed.benchmark_prompt)
    benchmark_output = _clean_optional_text(parsed.benchmark_output)
    if not (benchmark_prompt and benchmark_output):
        benchmark_prompt = None
        benchmark_output = None

    return CuratedBriefing(
        title=article.title,
        source_name=article.source_name,
        source_url=article.source_url,
        published_at=article.published_at,
        roles=valid_roles,
        summary=summary,
        why_it_matters=why_it_matters,
        action_item=action_item,
        tool_url=tool_url,
        pricing_tier=normalize_pricing_tier(parsed.pricing_tier),
        tool_category=normalize_tool_category(parsed.tool_category),
        launch_type=normalize_launch_type(parsed.launch_type),
        tagline=tagline,
        stream=normalize_tool_stream(parsed.stream),
        architecture_type=normalize_architecture_type(parsed.architecture_type),
        underlying_model=underlying_model,
        supports_byok=bool(parsed.supports_byok),
        supports_local=bool(parsed.supports_local),
        repo_url=repo_url,
        benchmark_prompt=benchmark_prompt,
        benchmark_output=benchmark_output,
    )


def summarize_articles(
    articles: list[RawArticle],
    *,
    api_key: str | None = None,
    model: str | None = None,
    fallback_model: str | None = None,
    delay_seconds: float = 12.5,
    timeout_seconds: float = DEFAULT_REQUEST_TIMEOUT_SECONDS,
    max_retries: int = DEFAULT_MAX_RETRIES,
    retry_base_seconds: float = DEFAULT_RETRY_BASE_SECONDS,
) -> list[CuratedBriefing]:
    """Summarize and role-tag a batch of articles with pacing, retries, and fallback."""
    resolved_key = api_key or os.environ.get("GEMINI_API_KEY")
    if not resolved_key:
        raise ValueError("GEMINI_API_KEY is required to summarize articles.")

    resolved_model = model or os.environ.get("GEMINI_MODEL") or DEFAULT_MODEL
    resolved_fallback = (
        fallback_model
        if fallback_model is not None
        else os.environ.get("GEMINI_FALLBACK_MODEL", DEFAULT_FALLBACK_MODEL)
    )
    client = genai.Client(api_key=resolved_key)

    briefings: list[CuratedBriefing] = []
    for index, article in enumerate(articles):
        briefing = summarize_article(
            article,
            client,
            model=resolved_model,
            fallback_model=resolved_fallback,
            timeout_seconds=timeout_seconds,
            max_retries=max_retries,
            retry_base_seconds=retry_base_seconds,
        )
        if briefing is not None:
            briefings.append(briefing)

        if index < len(articles) - 1 and delay_seconds > 0:
            time.sleep(delay_seconds)

    return briefings
