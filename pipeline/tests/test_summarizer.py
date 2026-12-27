from datetime import datetime, timezone
import logging
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from pipeline import summarizer
from pipeline.models import CuratedBriefing, RawArticle
from pipeline.summarizer import BriefingLLMOutput, summarize_article, summarize_articles

PUBLISHED_AT = datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc)


def make_article(
    *,
    title: str = "New Model Release",
    source_name: str = "OpenAI News",
    source_url: str = "https://openai.com/index/new-model",
    raw_summary: str = "A new model cuts latency in half.",
    category: str = "ai-models",
) -> RawArticle:
    return RawArticle(
        title=title,
        source_name=source_name,
        source_url=source_url,
        published_at=PUBLISHED_AT,
        raw_summary=raw_summary,
        category=category,
    )


def make_mock_client(*, parsed=None, text=None, side_effect=None) -> MagicMock:
    client = MagicMock()
    if side_effect is not None:
        client.models.generate_content.side_effect = side_effect
    else:
        client.models.generate_content.return_value = SimpleNamespace(
            parsed=parsed,
            text=text,
        )
    return client


# --- summarize_article ------------------------------------------------------


def test_summarize_article_returns_curated_briefing_from_parsed():
    output = BriefingLLMOutput(
        roles=["software-developer", "data-ai-engineer"],
        summary="A new model cuts inference latency in half.",
        why_it_matters="Real-time coding and RAG pipelines become noticeably faster.",
        action_item="Benchmark the new model against your current baseline.",
    )
    client = make_mock_client(parsed=output)
    article = make_article()

    result = summarize_article(article, client)

    assert result == CuratedBriefing(
        title=article.title,
        source_name=article.source_name,
        source_url=article.source_url,
        published_at=PUBLISHED_AT,
        roles=["software-developer", "data-ai-engineer"],
        summary="A new model cuts inference latency in half.",
        why_it_matters="Real-time coding and RAG pipelines become noticeably faster.",
        action_item="Benchmark the new model against your current baseline.",
    )


def test_summarize_article_falls_back_to_json_text_parsing():
    raw_json = (
        '{"roles": ["cloud-engineer"], '
        '"summary": "GPU autoscaling now supports scale-to-zero.", '
        '"why_it_matters": "Cuts idle GPU spend.", '
        '"action_item": null}'
    )
    client = make_mock_client(parsed=None, text=raw_json)

    result = summarize_article(make_article(), client)

    assert result is not None
    assert result.roles == ["cloud-engineer"]
    assert result.action_item is None


def test_summarize_article_filters_deduplicates_and_caps_roles():
    output = BriefingLLMOutput(
        roles=[
            "hallucinated-role",
            "Security-Analyst",
            "software-developer",
            "security-analyst",
            "cloud-engineer",
            "student",
        ],
        summary="Security update released.",
        why_it_matters="Prevents token leakage.",
        action_item="   ",
    )
    client = make_mock_client(parsed=output)

    result = summarize_article(make_article(), client)

    assert result is not None
    assert result.roles == ["security-analyst", "software-developer", "cloud-engineer"]
    assert result.action_item is None


@pytest.mark.parametrize(
    "roles",
    [
        [],
        ["not-a-role", "ceo", "marketing"],
    ],
)
def test_summarize_article_returns_none_when_no_valid_roles(roles, caplog):
    output = BriefingLLMOutput(
        roles=roles,
        summary="Off-topic post.",
        why_it_matters="Not relevant.",
        action_item=None,
    )
    client = make_mock_client(parsed=output)

    with caplog.at_level(logging.INFO, logger="pipeline.summarizer"):
        result = summarize_article(make_article(title="Off Topic"), client)

    assert result is None
    assert "Off Topic" in caplog.text


def test_summarize_article_isolates_api_exception(caplog):
    client = make_mock_client(side_effect=RuntimeError("503 UNAVAILABLE"))

    with caplog.at_level(logging.WARNING, logger="pipeline.summarizer"):
        result = summarize_article(
            make_article(title="Failing Article"),
            client,
            retry_base_seconds=0,
        )

    assert result is None
    assert "Failing Article" in caplog.text


def test_summarize_article_isolates_unparseable_json(caplog):
    client = make_mock_client(parsed=None, text="{not valid json")

    with caplog.at_level(logging.WARNING, logger="pipeline.summarizer"):
        result = summarize_article(make_article(title="Bad JSON"), client)

    assert result is None
    assert "Bad JSON" in caplog.text


# --- summarize_articles -----------------------------------------------------


def test_summarize_articles_paces_calls_and_skips_none(monkeypatch):
    sleep_calls: list[float] = []
    monkeypatch.setattr(summarizer.time, "sleep", lambda s: sleep_calls.append(s))

    valid_output = BriefingLLMOutput(
        roles=["product-manager"],
        summary="Pricing dropped 40%.",
        why_it_matters="Improves free-tier unit economics.",
        action_item=None,
    )
    off_topic_output = BriefingLLMOutput(
        roles=[],
        summary="Irrelevant.",
        why_it_matters="None.",
        action_item=None,
    )

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = [
        SimpleNamespace(parsed=valid_output, text=None),
        SimpleNamespace(parsed=off_topic_output, text=None),
        SimpleNamespace(parsed=valid_output, text=None),
    ]
    monkeypatch.setattr(summarizer.genai, "Client", lambda api_key: mock_client)

    articles = [
        make_article(title="A1", source_url="https://example.com/1"),
        make_article(title="A2", source_url="https://example.com/2"),
        make_article(title="A3", source_url="https://example.com/3"),
    ]

    briefings = summarize_articles(articles, api_key="test-key", delay_seconds=12.5)

    assert [b.title for b in briefings] == ["A1", "A3"]
    assert sleep_calls == [12.5, 12.5]


def test_summarize_articles_raises_when_api_key_missing(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    with pytest.raises(ValueError, match="GEMINI_API_KEY"):
        summarize_articles([make_article()])


def test_summarize_article_rejects_non_launch_via_gatekeeper(caplog):
    output = BriefingLLMOutput(
        is_tool_launch=False,
        roles=["software-developer"],
        summary="Opinion essay about AI regulation.",
        why_it_matters="General policy discussion.",
    )
    client = make_mock_client(parsed=output)

    with caplog.at_level(logging.INFO, logger="pipeline.summarizer"):
        result = summarize_article(make_article(title="Policy Opinion Essay"), client)

    assert result is None
    assert "gatekeeper" in caplog.text


def test_summarize_article_maps_and_normalizes_v2_tool_metadata():
    output = BriefingLLMOutput(
        is_tool_launch=True,
        roles=["software-developer", "cloud-engineer"],
        tagline="  Terminal agent for CI patch generation  ",
        summary="Generates minimal container-tested diffs from failed GitHub Actions logs.",
        why_it_matters="Cuts flaky CI debugging time locally.",
        action_item="Run npx patchpilot --dry-run on a failed PR.",
        tool_url="https://patchpilot.dev",
        pricing_tier="OPEN_SOURCE",
        tool_category="Coding",
        launch_type="open_source_drop",
        stream="ai_agents",
        architecture_type="open_source",
        underlying_model="  Qwen3-Coder 32B  ",
        supports_byok=True,
        supports_local=True,
        repo_url="javascript:alert(1)",
        benchmark_prompt="Fix failing pytest assertion in test_auth.py",
        benchmark_output="Patched token expiry check; 18/18 tests passing in 4.2s",
    )
    client = make_mock_client(parsed=output)
    article = RawArticle(
        title="PatchPilot CLI",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=123",
        published_at=PUBLISHED_AT,
        raw_summary="Open-source CI patch agent",
        category="launch-directory",
        tool_url="https://fallback.example.com",
        repo_url="https://github.com/acme/patchpilot",
    )

    result = summarize_article(article, client)
    assert result is not None
    assert result.tagline == "Terminal agent for CI patch generation"
    assert result.tool_url == "https://patchpilot.dev"
    assert result.repo_url == "https://github.com/acme/patchpilot"
    assert result.pricing_tier == "open_source"
    assert result.tool_category == "coding"
    assert result.launch_type == "open_source_drop"
    assert result.stream == "ai_agents"
    assert result.architecture_type == "open_source"
    assert result.underlying_model == "Qwen3-Coder 32B"
    assert result.supports_byok is True
    assert result.supports_local is True
    assert result.benchmark_prompt == "Fix failing pytest assertion in test_auth.py"
    assert result.benchmark_output == "Patched token expiry check; 18/18 tests passing in 4.2s"


def test_summarize_article_clears_incomplete_benchmark_pair():
    output = BriefingLLMOutput(
        is_tool_launch=True,
        roles=["data-ai-engineer"],
        summary="Ships hybrid vector index.",
        why_it_matters="Improves recall.",
        benchmark_prompt="Run hybrid search query",
        benchmark_output="   ",
    )
    client = make_mock_client(parsed=output)

    result = summarize_article(make_article(), client)
    assert result is not None
    assert result.benchmark_prompt is None
    assert result.benchmark_output is None


def test_summarize_article_retries_503_and_succeeds(monkeypatch):
    sleeps: list[float] = []
    monkeypatch.setattr(summarizer.time, "sleep", lambda s: sleeps.append(s))

    valid_output = BriefingLLMOutput(
        roles=["cloud-engineer"],
        summary="Ships autoscaler CLI.",
        why_it_matters="Cuts idle GPU spend.",
    )
    client = MagicMock()
    client.models.generate_content.side_effect = [
        RuntimeError("503 UNAVAILABLE"),
        SimpleNamespace(parsed=valid_output, text=None),
    ]

    result = summarize_article(
        make_article(),
        client,
        timeout_seconds=30.0,
        max_retries=2,
        retry_base_seconds=1.5,
    )

    assert result is not None
    assert sleeps == [1.5]
    assert client.models.generate_content.call_count == 2
    sent_config = client.models.generate_content.call_args.kwargs["config"]
    assert sent_config.http_options.timeout == 30000


def test_summarize_article_uses_fallback_model_after_retries_exhausted(monkeypatch):
    monkeypatch.setattr(summarizer.time, "sleep", lambda _: None)

    valid_output = BriefingLLMOutput(
        roles=["software-developer"],
        summary="Open-source diff reviewer.",
        why_it_matters="Catches regressions faster.",
    )
    called_models: list[str] = []

    def fake_generate(*, model, contents, config):
        called_models.append(model)
        if model == "gemini-3.8-flash":
            raise RuntimeError("503 UNAVAILABLE")
        return SimpleNamespace(parsed=valid_output, text=None)

    client = MagicMock()
    client.models.generate_content.side_effect = fake_generate

    result = summarize_article(
        make_article(),
        client,
        model="gemini-3.8-flash",
        fallback_model="gemini-2.5-flash",
        max_retries=1,
        retry_base_seconds=0.1,
    )

    assert result is not None
    assert called_models == ["gemini-3.8-flash", "gemini-3.8-flash", "gemini-2.5-flash"]


def test_summarize_article_does_not_retry_non_retryable_error():
    client = make_mock_client(side_effect=ValueError("400 INVALID_ARGUMENT"))

    result = summarize_article(
        make_article(),
        client,
        fallback_model="gemini-2.5-flash",
        max_retries=2,
        retry_base_seconds=0,
    )

    assert result is None
    assert client.models.generate_content.call_count == 1


