import { NextResponse, type NextRequest } from "next/server";
import { getBookmarkedBriefings } from "@/lib/bookmarks";
import { SUPPORTED_ROLES } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import {
  ARCHITECTURE_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_STREAM_LABELS,
  parseArchitectureFilter,
  parseBooleanFilter,
  parseCategoryFilter,
  parseLaunchTypeFilter,
  parsePricingFilter,
  parseSortFilter,
  parseStreamFilter,
} from "@/lib/tool-meta";
import {
  filterBriefings,
  getBriefings,
  getPrimaryToolUrl,
  sortBriefings,
  type BriefingUpdate,
} from "@/lib/updates";
import { getUpvoteSummary } from "@/lib/upvotes";

const VALID_ROLE_IDS = new Set(SUPPORTED_ROLES.map((role) => role.id));

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc2822Date(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toUTCString();
  }
  return parsed.toUTCString();
}

function buildRssXml(tools: BriefingUpdate[], siteOrigin: string): string {
  const itemsXml = tools
    .map((tool) => {
      const primaryUrl = getPrimaryToolUrl(tool);
      const signals = [
        TOOL_STREAM_LABELS[tool.stream],
        PRICING_TIER_LABELS[tool.pricing_tier],
        ARCHITECTURE_TYPE_LABELS[tool.architecture_type],
        tool.supports_byok ? "BYOK" : null,
        tool.supports_local ? "Local" : null,
      ]
        .filter(Boolean)
        .join(" · ");

      const descriptionParts = [
        tool.tagline ? `${tool.tagline}` : null,
        `[${signals}]`,
        tool.summary,
        `Why it matters: ${tool.why_it_matters}`,
      ].filter(Boolean);

      return [
        "    <item>",
        `      <title>${escapeXml(tool.title)}</title>`,
        `      <link>${escapeXml(primaryUrl)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(tool.id)}</guid>`,
        `      <pubDate>${escapeXml(toRfc2822Date(tool.published_at))}</pubDate>`,
        `      <category>${escapeXml(TOOL_STREAM_LABELS[tool.stream])}</category>`,
        `      <description>${escapeXml(descriptionParts.join(" — "))}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    "    <title>RoleBrief — Daily AI Tool Launches</title>",
    `    <link>${escapeXml(`${siteOrigin}/dashboard`)}</link>`,
    "    <description>Filtered daily AI tool launches, open-source drops, and verified trust signals from RoleBrief.</description>",
    "    <language>en-us</language>",
    itemsXml,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const params = request.nextUrl.searchParams;
  const rawRole = params.get("role")?.trim() ?? null;
  const role =
    rawRole === "all" || (rawRole && VALID_ROLE_IDS.has(rawRole))
      ? rawRole
      : "all";
  const view = params.get("view")?.trim() === "saved" ? "saved" : "feed";
  const format = params.get("format")?.trim().toLowerCase() === "rss" ? "rss" : "json";

  const rawLimit = Number.parseInt(params.get("limit") ?? "30", 10);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(50, Math.max(1, rawLimit))
    : 30;

  const { updates, error } =
    view === "saved"
      ? await getBookmarkedBriefings(user.id, { role, limit })
      : await getBriefings({ role, limit });

  if (error) {
    return NextResponse.json(
      { error },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const stream = parseStreamFilter(params.get("stream"));
  const pricing = parsePricingFilter(params.get("pricing"));
  const category = parseCategoryFilter(params.get("category"));
  const launchType = parseLaunchTypeFilter(params.get("launch"));
  const architecture = parseArchitectureFilter(params.get("architecture"));
  const sort = parseSortFilter(params.get("sort"));
  const byok = parseBooleanFilter(params.get("byok"));
  const local = parseBooleanFilter(params.get("local"));
  const hideWrappers = parseBooleanFilter(params.get("hideWrappers"));
  const hasBenchmark = parseBooleanFilter(params.get("benchmark"));
  const activeOnly = parseBooleanFilter(params.get("activeOnly"));
  const query = params.get("q")?.trim() ?? "";
  const source = params.get("source")?.trim() ?? "";

  const filtered = filterBriefings(updates, {
    query,
    source,
    stream,
    pricing,
    category,
    launchType,
    architecture,
    byok,
    local,
    hideWrappers,
    hasBenchmark,
    activeOnly,
  });

  const upvoteSummary = await getUpvoteSummary(
    user.id,
    filtered.map((item) => item.id)
  );
  const sorted = sortBriefings(filtered, sort, upvoteSummary.counts);

  if (format === "rss") {
    const xml = buildRssXml(sorted, request.nextUrl.origin);
    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "private, no-store",
      },
    });
  }

  return NextResponse.json(
    {
      count: sorted.length,
      generated_at: new Date().toISOString(),
      filters: {
        view,
        role,
        stream,
        pricing,
        category,
        launch: launchType,
        architecture,
        sort,
        byok,
        local,
        hideWrappers,
        benchmark: hasBenchmark,
        activeOnly,
      },
      tools: sorted.map((tool) => ({
        ...tool,
        primary_url: getPrimaryToolUrl(tool),
        upvote_count: upvoteSummary.counts[tool.id] ?? 0,
        upvoted: upvoteSummary.userUpvotedIds.has(tool.id),
      })),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}
