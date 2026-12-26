from datetime import datetime, timezone
from pathlib import Path

from pipeline import main as pipeline_main
from pipeline.models import CuratedBriefing, FeedSource, RawArticle

FIXED_NOW = datetime(2026, 12, 16, 10, 0, tzinfo=timezone.utc)


def test_build_parser_parses_check_health_flag():
    parser = pipeline_main.build_parser()
    args = parser.parse_args(["--limit", "10", "--check-health", "--json"])
    assert args.limit == 10
    assert args.check_health is True
    assert args.json is True


def test_format_briefings_text_includes_v2_metadata():
    briefing = CuratedBriefing(
        title="EvalBench Lite",
        source_name="GitHub Trending",
        source_url="https://github.com/acme/evalbench",
        tool_url="https://evalbench.dev",
        published_at=FIXED_NOW,
        roles=["data-ai-engineer"],
        summary="Local-first LLM evaluation runner.",
        why_it_matters="Removes prompt regression guesswork.",
        tagline="Diffable LLM evals in CI",
        stream="dev_tools",
        pricing_tier="open_source",
        architecture_type="open_source",
        health_status="active",
    )
    rendered = pipeline_main.format_briefings_text([briefing])
    assert "EvalBench Lite" in rendered
    assert "Diffable LLM evals in CI" in rendered
    assert "dev_tools | open_source | open_source | health=active" in rendered
    assert "https://evalbench.dev" in rendered


def test_run_pipeline_invokes_health_verifier_when_enabled(monkeypatch, tmp_path: Path, capsys):
    sources_path = tmp_path / "sources.json"
    sources_path.write_text("[]", encoding="utf-8")

    raw_article = RawArticle(
        title="KubeWhisper",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=42",
        tool_url="https://kubewhisper.dev",
        published_at=datetime.now(timezone.utc),
        raw_summary="Kubernetes diagnostics",
        category="launch-directory",
    )
    curated = CuratedBriefing(
        title="KubeWhisper",
        source_name="Show HN",
        source_url="https://news.ycombinator.com/item?id=42",
        tool_url="https://kubewhisper.dev",
        published_at=FIXED_NOW,
        roles=["cloud-engineer"],
        summary="Kubernetes cost explainer.",
        why_it_matters="Cuts GPU waste.",
    )

    health_called = False

    class FakeStorage:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return None

        def get_existing_urls(self):
            return set()

        def upsert_briefings(self, items):
            return len(items)

    def fake_verify(items):
        nonlocal health_called
        health_called = True
        return items

    monkeypatch.setattr(
        pipeline_main,
        "load_sources",
        lambda path: [FeedSource(name="Show HN", url="https://example.com", category="launch")],
    )
    monkeypatch.setattr(pipeline_main, "fetch_all_feeds", lambda sources: [raw_article])
    monkeypatch.setattr(pipeline_main.SupabaseStorage, "from_env", classmethod(lambda cls: FakeStorage()))
    monkeypatch.setattr(pipeline_main, "summarize_articles", lambda items, delay_seconds=0: [curated])
    monkeypatch.setattr(pipeline_main, "verify_briefings_health", fake_verify)

    exit_code = pipeline_main.run_pipeline(
        sources_path=sources_path,
        max_age_hours=48,
        max_per_source=5,
        check_health=True,
        as_json=True,
    )

    assert exit_code == 0
    assert health_called is True
    out = capsys.readouterr().out
    assert '"title": "KubeWhisper"' in out
