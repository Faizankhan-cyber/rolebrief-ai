import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ARCHITECTURE_TYPES,
  FEED_SORT_OPTIONS,
  HEALTH_STATUSES,
  LAUNCH_TYPES,
  PRICING_TIERS,
  TOOL_CATEGORIES,
  TOOL_STREAMS,
  getPrimaryToolUrl,
  normalizeArchitectureType,
  normalizeHealthStatus,
  normalizeLaunchType,
  normalizePricingTier,
  normalizeToolCategory,
  normalizeToolStream,
  parseArchitectureFilter,
  parseBooleanFilter,
  parseCategoryFilter,
  parseLaunchTypeFilter,
  parsePricingFilter,
  parseSortFilter,
  parseStreamFilter,
} from "../tool-meta.ts";

describe("tool-meta constants", () => {
  it("matches canonical Postgres CHECK constraint values", () => {
    assert.deepEqual([...PRICING_TIERS], [
      "free",
      "free_api",
      "freemium",
      "open_source",
      "paid",
      "unknown",
    ]);
    assert.deepEqual([...TOOL_CATEGORIES], [
      "coding",
      "design",
      "cloud_devops",
      "security",
      "data_ai",
      "productivity",
      "automation",
      "other",
    ]);
    assert.deepEqual([...LAUNCH_TYPES], [
      "new_tool",
      "major_release",
      "open_source_drop",
    ]);
    assert.deepEqual([...TOOL_STREAMS], [
      "dev_tools",
      "ai_agents",
      "study_productivity",
    ]);
    assert.deepEqual([...ARCHITECTURE_TYPES], [
      "native_model",
      "open_source",
      "api_wrapper",
      "unknown",
    ]);
    assert.deepEqual([...HEALTH_STATUSES], [
      "active",
      "stale_90d",
      "offline",
      "unknown",
    ]);
    assert.deepEqual([...FEED_SORT_OPTIONS], [
      "newest",
      "most_upvoted",
      "free_first",
    ]);
  });
});

describe("tool-meta normalizers", () => {
  it("normalizes casing and falls back safely on invalid values", () => {
    assert.equal(normalizePricingTier("  FREE_API "), "free_api");
    assert.equal(normalizePricingTier("enterprise"), "unknown");
    assert.equal(normalizePricingTier(null), "unknown");

    assert.equal(normalizeToolCategory("Cloud_DevOps"), "cloud_devops");
    assert.equal(normalizeToolCategory("invalid"), "other");

    assert.equal(normalizeLaunchType("OPEN_SOURCE_DROP"), "open_source_drop");
    assert.equal(normalizeLaunchType(123), "new_tool");

    assert.equal(normalizeToolStream("AI_Agents"), "ai_agents");
    assert.equal(normalizeToolStream(""), "dev_tools");

    assert.equal(normalizeArchitectureType("Native_Model"), "native_model");
    assert.equal(normalizeArchitectureType(undefined), "unknown");

    assert.equal(normalizeHealthStatus("Stale_90d"), "stale_90d");
    assert.equal(normalizeHealthStatus("down"), "unknown");
  });
});

describe("tool-meta URL filter parsers & URL helpers", () => {
  it("parses valid filters and rejects unknown sentinel values where appropriate", () => {
    assert.equal(parsePricingFilter("open_source"), "open_source");
    assert.equal(parsePricingFilter("unknown"), "all");
    assert.equal(parsePricingFilter(null), "all");

    assert.equal(parseCategoryFilter("security"), "security");
    assert.equal(parseCategoryFilter("nope"), "all");

    assert.equal(parseStreamFilter("study_productivity"), "study_productivity");
    assert.equal(parseStreamFilter("bogus"), "all");

    assert.equal(parseArchitectureFilter("api_wrapper"), "api_wrapper");
    assert.equal(parseArchitectureFilter("unknown"), "all");

    assert.equal(parseLaunchTypeFilter("major_release"), "major_release");
    assert.equal(parseLaunchTypeFilter("invalid"), "all");

    assert.equal(parseSortFilter("most_upvoted"), "most_upvoted");
    assert.equal(parseSortFilter("free_first"), "free_first");
    assert.equal(parseSortFilter("random"), "newest");
  });

  it("parses boolean flags strictly", () => {
    assert.equal(parseBooleanFilter("1"), true);
    assert.equal(parseBooleanFilter("true"), true);
    assert.equal(parseBooleanFilter("TRUE"), true);
    assert.equal(parseBooleanFilter("0"), false);
    assert.equal(parseBooleanFilter("false"), false);
    assert.equal(parseBooleanFilter(null), false);
  });

  it("resolves primary tool URL with fallback to source_url", () => {
    assert.equal(
      getPrimaryToolUrl({
        tool_url: " https://patchpilot.dev ",
        source_url: "https://news.ycombinator.com/item?id=1",
      }),
      "https://patchpilot.dev"
    );
    assert.equal(
      getPrimaryToolUrl({
        tool_url: "   ",
        source_url: "https://news.ycombinator.com/item?id=1",
      }),
      "https://news.ycombinator.com/item?id=1"
    );
  });
});
