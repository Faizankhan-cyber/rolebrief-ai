import logging
import os
import time

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from pipeline.models import CuratedBriefing, RawArticle, SUPPORTED_ROLES

logger = logging.getLogger(__name__)

DEFAULT_MODEL = "gemini-3.8-flash"
_SUPPORTED_ROLE_SET = frozenset(SUPPORTED_ROLES)

SYSTEM_INSTRUCTION = (
    "You are the editor for RoleBrief ('Signal without the noise'). "
    "Analyze an incoming tech/AI article and produce a crisp, factual briefing "
    "tagged for the most relevant professional roles.\n\n"
    f"Allowed role slugs (use ONLY these exact strings): {', '.join(SUPPORTED_ROLES)}.\n\n"
    "Rules:\n"
    "- Select 1 to 3 role slugs that genuinely benefit from this update. "
    "If the article is off-topic, purely promotional fluff, or irrelevant to all listed roles, "
    "return an empty roles list [].\n"
    "- 'summary': 1-2 factual sentences explaining what actually changed. No marketing hype.\n"
    "- 'why_it_matters': 1-2 sentences explaining the practical impact for the selected roles.\n"
    "- 'action_item': 1 concrete next step (or null if purely informational)."
)


class BriefingLLMOutput(BaseModel):
    roles: list[str] = Field(
        description="1-3 most relevant role slugs strictly from SUPPORTED_ROLES, or empty if off-topic."
    )
    summary: str = Field(
        description="Concise 1-2 sentence factual summary of what changed, no hype."
    )
    why_it_matters: str = Field(
        description="1-2 sentences explaining practical impact for those roles."
    )
    action_item: str | None = Field(
        default=None,
        description="1 concrete next step, or null if purely informational.",
    )


def _build_article_prompt(article: RawArticle) -> str:
    return (
        f"Title: {article.title}\n"
        f"Source: {article.source_name}\n"
        f"Category: {article.category}\n"
        f"URL: {article.source_url}\n"
        f"Summary: {article.raw_summary or '(none provided)'}"
    )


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


def summarize_article(
    article: RawArticle,
    client: genai.Client,
    *,
    model: str = DEFAULT_MODEL,
) -> CuratedBriefing | None:
    """Summarize and role-tag one RawArticle using Gemini structured output."""
    try:
        response = client.models.generate_content(
            model=model,
            contents=_build_article_prompt(article),
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=BriefingLLMOutput,
                temperature=0.2,
            ),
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

    action_item = parsed.action_item.strip() if parsed.action_item else None
    if action_item == "":
        action_item = None

    return CuratedBriefing(
        title=article.title,
        source_name=article.source_name,
        source_url=article.source_url,
        published_at=article.published_at,
        roles=valid_roles,
        summary=summary,
        why_it_matters=why_it_matters,
        action_item=action_item,
    )


def summarize_articles(
    articles: list[RawArticle],
    *,
    api_key: str | None = None,
    model: str | None = None,
    delay_seconds: float = 12.5,
) -> list[CuratedBriefing]:
    """Summarize and role-tag a batch of articles with pacing between requests."""
    resolved_key = api_key or os.environ.get("GEMINI_API_KEY")
    if not resolved_key:
        raise ValueError("GEMINI_API_KEY is required to summarize articles.")

    resolved_model = model or os.environ.get("GEMINI_MODEL") or DEFAULT_MODEL
    client = genai.Client(api_key=resolved_key)

    briefings: list[CuratedBriefing] = []
    for index, article in enumerate(articles):
        briefing = summarize_article(article, client, model=resolved_model)
        if briefing is not None:
            briefings.append(briefing)

        if index < len(articles) - 1 and delay_seconds > 0:
            time.sleep(delay_seconds)

    return briefings
