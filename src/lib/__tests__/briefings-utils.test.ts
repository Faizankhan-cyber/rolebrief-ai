import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  filterBriefings,
  getAvailableSources,
  getFeedStats,
  getLastUpdatedAt,
  getStreamCounts,
  groupUpdatesByLaunchDate,
  normalizeBriefingUpdate,
  sortBriefings,
  type BriefingUpdate,
} from "../briefings-utils.ts";

function makeTool(overrides: Partial<BriefingUpdate> = {}): BriefingUpdate {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    title: "KubeWhisper",
    source_name: "Show HN",
    source_url: "https://news.ycombinator.com/item?id=1",
    published_at: "2026-12-20T12:00:00Z",
    roles: ["cloud-engineer"],
    summary: "Natural-language Kubernetes cost explainer.",
    why_it_matters: "Spots idle GPUs and crashloops fast.",
    action_item: "Run kubewhisper diagnose",
    tool_url: "https://kubewhisper.dev",
    pricing_tier: "open_source",
    tool_category: "cloud_devops",
    launch_type: "open_source_drop",
    tagline: "Read-only K8s cost diagnostics",
    stream: "dev_tools",
    architecture_type: "open_source",
    underlying_model: "Qwen3-14B",
    supports_byok: true,
    supports_local: true,
    health_status: "active",
    last_checked_at: "2026-12-21T02:00:00Z",
    repo_url: "https://github.com/acme/kubewhisper",
    benchmark_prompt: "kubewhisper diagnose --ns prod",
    benchmark_output: "2 OOMKilled pods found",
    ...overrides,
  };
}

describe("normalizeBriefingUpdate", () => {
  it("normalizes valid rows and applies safe defaults for unknown enums", () => {
    const normalized = normalizeBriefingUpdate({
      id: "abc",
      title: "TestTool",
      source_url: "https://example.com/tool",
      roles: ["software-developer", 42],
      pricing_tier: "BOGUS",
      stream: "AI_AGENTS",
      supports_byok: true,
      supports_local: "yes",
    });

    assert.ok(normalized);
    assert.deepEqual(normalized.roles, ["software-developer"]);
    assert.equal(normalized.pricing_tier, "unknown");
    assert.equal(normalized.stream, "ai_agents");
    assert.equal(normalized.supports_byok, true);
    assert.equal(normalized.supports_local, false);
  });

  it("rejects malformed rows missing required fields", () => {
    assert.equal(normalizeBriefingUpdate(null), null);
    assert.equal(normalizeBriefingUpdate({ id: "1", title: "X" }), null);
  });
});

describe("filterBriefings", () => {
  const sampleFeed: BriefingUpdate[] = [
    makeTool({
      id: "1",
      title: "KubeWhisper",
      source_name: "Show HN",
      stream: "dev_tools",
      pricing_tier: "open_source",
      tool_category: "cloud_devops",
      launch_type: "open_source_drop",
      architecture_type: "open_source",
      supports_byok: true,
      supports_local: true,
      health_status: "active",
      underlying_model: "Qwen3-14B",
    }),
    makeTool({
      id: "2",
      title: "InfraDiff AI",
      source_name: "Product Hunt",
      stream: "ai_agents",
      pricing_tier: "freemium",
      tool_category: "security",
      launch_type: "new_tool",
      architecture_type: "api_wrapper",
      supports_byok: false,
      supports_local: false,
      health_status: "offline",
      underlying_model: "Claude Sonnet 4",
      benchmark_prompt: null,
      benchmark_output: null,
    }),
    makeTool({
      id: "3",
      title: "PaperMap Studio",
      source_name: "Product Hunt",
      stream: "study_productivity",
      pricing_tier: "free_api",
      tool_category: "productivity",
      launch_type: "major_release",
      architecture_type: "native_model",
      supports_byok: true,
      supports_local: false,
      health_status: "stale_90d",
      underlying_model: "Gemini 3.8 Flash",
    }),
  ];

  it("filters by trust toggles, benchmark presence, activeOnly, and launchType", () => {
    assert.deepEqual(
      filterBriefings(sampleFeed, { hideWrappers: true }).map((t) => t.id),
      ["1", "3"]
    );
    assert.deepEqual(
      filterBriefings(sampleFeed, { hasBenchmark: true }).map((t) => t.id),
      ["1", "3"]
    );
    assert.deepEqual(
      filterBriefings(sampleFeed, { activeOnly: true }).map((t) => t.id),
      ["1"]
    );
    assert.deepEqual(
      filterBriefings(sampleFeed, { launchType: "major_release" }).map(
        (t) => t.id
      ),
      ["3"]
    );
    assert.deepEqual(
      filterBriefings(sampleFeed, { byok: true, local: true }).map((t) => t.id),
      ["1"]
    );
  });

  it("searches across title, underlying_model, and source_name case-insensitively", () => {
    assert.deepEqual(
      filterBriefings(sampleFeed, { query: "claude sonnet" }).map((t) => t.id),
      ["2"]
    );
    assert.deepEqual(
      filterBriefings(sampleFeed, { source: "Product Hunt" }).map((t) => t.id),
      ["2", "3"]
    );
  });
});

describe("sortBriefings, getFeedStats, and getStreamCounts", () => {
  const tools: BriefingUpdate[] = [
    makeTool({
      id: "a",
      published_at: "2026-12-20T00:00:00Z",
      pricing_tier: "paid",
      architecture_type: "native_model",
      stream: "dev_tools",
      supports_local: false,
      supports_byok: false,
      benchmark_prompt: null,
      benchmark_output: null,
    }),
    makeTool({
      id: "b",
      published_at: "2026-12-19T00:00:00Z",
      pricing_tier: "free",
      architecture_type: "open_source",
      stream: "ai_agents",
      supports_local: true,
      supports_byok: true,
    }),
    makeTool({
      id: "c",
      published_at: "2026-12-21T00:00:00Z",
      pricing_tier: "open_source",
      architecture_type: "open_source",
      stream: "dev_tools",
      supports_local: true,
      supports_byok: false,
    }),
  ];

  it("sorts by most_upvoted with newest tiebreaker and by free_first pricing rank", () => {
    const byVotes = sortBriefings(tools, "most_upvoted", {
      a: 2,
      b: 9,
      c: 2,
    });
    assert.deepEqual(
      byVotes.map((t) => t.id),
      ["b", "c", "a"]
    );

    const byFreeFirst = sortBriefings(tools, "free_first");
    assert.deepEqual(
      byFreeFirst.map((t) => t.id),
      ["b", "c", "a"]
    );
  });

  it("computes accurate feed stats, stream counts, sources, and lastUpdatedAt", () => {
    assert.deepEqual(getStreamCounts(tools), {
      all: 3,
      dev_tools: 2,
      ai_agents: 1,
      study_productivity: 0,
    });
    assert.deepEqual(getFeedStats(tools), {
      total: 3,
      openSource: 2,
      freeOrFreeApi: 2,
      supportsLocal: 2,
      supportsByok: 1,
      verifiedBenchmarks: 2,
    });
    assert.deepEqual(getAvailableSources(tools), ["Show HN"]);
    assert.equal(getLastUpdatedAt(tools), "2026-12-21T00:00:00Z");
  });
});

describe("parseFeedLimit", () => {
  it("clamps feed limit between default and max bounds", async () => {
    const { DEFAULT_FEED_LIMIT, MAX_FEED_LIMIT, parseFeedLimit } = await import(
      "../briefings-utils.ts"
    );
    assert.equal(parseFeedLimit(null), DEFAULT_FEED_LIMIT);
    assert.equal(parseFeedLimit("abc"), DEFAULT_FEED_LIMIT);
    assert.equal(parseFeedLimit("5"), DEFAULT_FEED_LIMIT);
    assert.equal(parseFeedLimit("48"), 48);
    assert.equal(parseFeedLimit("999"), MAX_FEED_LIMIT);
  });
});

describe("groupUpdatesByLaunchDate", () => {
  it("groups tools into Launched Today, This Week, and Earlier and omits empty sections", () => {
    const fixedNow = new Date("2026-12-28T12:00:00Z");
    const items: BriefingUpdate[] = [
      makeTool({ id: "today-recent", published_at: "2026-12-28T06:00:00Z" }),
      makeTool({ id: "today-20h", published_at: "2026-12-27T16:00:00Z" }),
      makeTool({ id: "this-week", published_at: "2026-12-24T12:00:00Z" }),
      makeTool({ id: "earlier", published_at: "2026-12-10T12:00:00Z" }),
      makeTool({ id: "invalid-date", published_at: "not-a-date" }),
    ];

    const groups = groupUpdatesByLaunchDate(items, fixedNow);
    assert.deepEqual(
      groups.map((g) => ({
        label: g.label,
        ids: g.updates.map((u) => u.id),
      })),
      [
        { label: "Launched Today", ids: ["today-recent", "today-20h"] },
        { label: "This Week", ids: ["this-week"] },
        { label: "Earlier", ids: ["earlier", "invalid-date"] },
      ]
    );

    const onlyWeek = groupUpdatesByLaunchDate([items[2]], fixedNow);
    assert.deepEqual(
      onlyWeek.map((g) => g.label),
      ["This Week"]
    );
    assert.deepEqual(groupUpdatesByLaunchDate([], fixedNow), []);
  });
});
