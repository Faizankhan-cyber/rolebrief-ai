import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ActiveFilterChips } from "@/components/ActiveFilterChips";
import { BriefingCard } from "@/components/BriefingCard";
import { DefaultRoleSwitcher } from "@/components/DefaultRoleSwitcher";
import { ExportStackButton } from "@/components/ExportStackButton";
import { FeedFilterControls } from "@/components/FeedFilterControls";
import { FeedStatsBar } from "@/components/FeedStatsBar";
import { FeedSubscribeMenu } from "@/components/FeedSubscribeMenu";
import { GuestDashboard } from "@/components/dashboard/GuestDashboard";
import { KeyboardShortcutsModal } from "@/components/KeyboardShortcutsModal";
import { LoadMoreControls } from "@/components/LoadMoreControls";
import { RoleFilterBar } from "@/components/RoleFilterBar";
import { StreamTabs } from "@/components/StreamTabs";
import { SubmitToolModal } from "@/components/SubmitToolModal";
import { ToolCompareProvider } from "@/components/ToolCompareProvider";
import { getBookmarkedBriefings, getUserBookmarkIds } from "@/lib/bookmarks";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { getUserSubmissions } from "@/lib/submissions";
import { createClient } from "@/lib/supabase/server";
import {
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
  getAvailableCategories,
  getAvailableLaunchTypes,
  getAvailablePricingTiers,
  getAvailableSources,
  getBriefings,
  getFeedStats,
  getLastUpdatedAt,
  getStreamCounts,
  groupUpdatesByLaunchDate,
  parseFeedLimit,
  sortBriefings,
} from "@/lib/updates";
import { getUpvoteSummary } from "@/lib/upvotes";

type DashboardSearchParams = Promise<{
  role?: string | string[];
  view?: string | string[];
  q?: string | string[];
  source?: string | string[];
  stream?: string | string[];
  pricing?: string | string[];
  category?: string | string[];
  launch?: string | string[];
  sort?: string | string[];
  architecture?: string | string[];
  byok?: string | string[];
  local?: string | string[];
  hideWrappers?: string | string[];
  benchmark?: string | string[];
  activeOnly?: string | string[];
  limit?: string | string[];
}>;

type DashboardPageProps = {
  searchParams: DashboardSearchParams;
};

const VALID_ROLE_IDS = new Set(SUPPORTED_ROLES.map((role) => role.id));

const LAST_UPDATED_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatLastUpdated(isoString: string | null): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;
  return LAST_UPDATED_FORMATTER.format(parsed);
}

function resolveActiveRole(
  rawRole: string | null,
  profileRole: string | null
): string {
  if (rawRole === "all" || (rawRole && VALID_ROLE_IDS.has(rawRole))) {
    return rawRole;
  }
  if (profileRole && VALID_ROLE_IDS.has(profileRole)) {
    return profileRole;
  }
  return "all";
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: DashboardSearchParams;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <GuestDashboard />;
  }

  const [{ data: profile }, params] = await Promise.all([
    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle(),
    searchParams,
  ]);

  const userRole =
    typeof profile?.role === "string" && VALID_ROLE_IDS.has(profile.role)
      ? profile.role
      : null;
  const rawRole = typeof params.role === "string" ? params.role.trim() : null;
  const validRawRole =
    rawRole === "all" || (rawRole && VALID_ROLE_IDS.has(rawRole))
      ? rawRole
      : null;
  const activeRole = resolveActiveRole(rawRole, userRole);

  const rawView = typeof params.view === "string" ? params.view.trim() : null;
  const activeView: "feed" | "saved" = rawView === "saved" ? "saved" : "feed";
  const activeQuery = typeof params.q === "string" ? params.q.trim() : "";
  const activeSource =
    typeof params.source === "string" ? params.source.trim() : "";
  const activeStream = parseStreamFilter(
    typeof params.stream === "string" ? params.stream : null
  );
  const activePricing = parsePricingFilter(
    typeof params.pricing === "string" ? params.pricing : null
  );
  const activeCategory = parseCategoryFilter(
    typeof params.category === "string" ? params.category : null
  );
  const activeLaunchType = parseLaunchTypeFilter(
    typeof params.launch === "string" ? params.launch : null
  );
  const activeSort = parseSortFilter(
    typeof params.sort === "string" ? params.sort : null
  );
  const activeArchitecture = parseArchitectureFilter(
    typeof params.architecture === "string" ? params.architecture : null
  );
  const activeByok = parseBooleanFilter(
    typeof params.byok === "string" ? params.byok : null
  );
  const activeLocal = parseBooleanFilter(
    typeof params.local === "string" ? params.local : null
  );
  const activeHideWrappers = parseBooleanFilter(
    typeof params.hideWrappers === "string" ? params.hideWrappers : null
  );
  const activeHasBenchmark = parseBooleanFilter(
    typeof params.benchmark === "string" ? params.benchmark : null
  );
  const activeActiveOnly = parseBooleanFilter(
    typeof params.activeOnly === "string" ? params.activeOnly : null
  );
  const hasActiveFilters = Boolean(
    activeQuery ||
      activeSource ||
      activeStream !== "all" ||
      activePricing !== "all" ||
      activeCategory !== "all" ||
      activeLaunchType !== "all" ||
      activeSort !== "newest" ||
      activeArchitecture !== "all" ||
      activeByok ||
      activeLocal ||
      activeHideWrappers ||
      activeHasBenchmark ||
      activeActiveOnly
  );

  const activeLimit = parseFeedLimit(
    typeof params.limit === "string" ? params.limit : null
  );

  const [bookmarkIds, userSubmissions, { updates, totalCount, hasMore, error }] =
    await Promise.all([
      getUserBookmarkIds(user.id),
      getUserSubmissions(user.id, 6),
      activeView === "saved"
        ? getBookmarkedBriefings(user.id, { role: activeRole })
        : getBriefings({ role: activeRole, limit: activeLimit }),
    ]);

  const availableSources = getAvailableSources(updates);
  const availableCategories = getAvailableCategories(updates);
  const availablePricingTiers = getAvailablePricingTiers(updates);
  const availableLaunchTypes = getAvailableLaunchTypes(updates);
  const streamCounts = getStreamCounts(updates);
  const feedStats = getFeedStats(updates);

  const filteredUpdates = filterBriefings(updates, {
    query: activeQuery,
    source: activeSource,
    stream: activeStream,
    pricing: activePricing,
    category: activeCategory,
    launchType: activeLaunchType,
    architecture: activeArchitecture,
    byok: activeByok,
    local: activeLocal,
    hideWrappers: activeHideWrappers,
    hasBenchmark: activeHasBenchmark,
    activeOnly: activeActiveOnly,
  });

  const upvoteSummary = await getUpvoteSummary(
    user.id,
    filteredUpdates.map((update) => update.id)
  );
  const sortedUpdates = sortBriefings(
    filteredUpdates,
    activeSort,
    upvoteSummary.counts
  );

  const lastUpdated = formatLastUpdated(getLastUpdatedAt(updates));
  const shouldGroupByDate = activeView === "feed" && activeSort === "newest";
  const dateGroups = shouldGroupByDate
    ? groupUpdatesByLaunchDate(sortedUpdates)
    : [];

  const sharedTabParams = new URLSearchParams();
  if (validRawRole) sharedTabParams.set("role", validRawRole);
  if (activeQuery) sharedTabParams.set("q", activeQuery);
  if (activeSource) sharedTabParams.set("source", activeSource);
  if (activeStream !== "all") sharedTabParams.set("stream", activeStream);
  if (activePricing !== "all") sharedTabParams.set("pricing", activePricing);
  if (activeCategory !== "all") sharedTabParams.set("category", activeCategory);
  if (activeLaunchType !== "all") sharedTabParams.set("launch", activeLaunchType);
  if (activeSort !== "newest") sharedTabParams.set("sort", activeSort);
  if (activeArchitecture !== "all")
    sharedTabParams.set("architecture", activeArchitecture);
  if (activeByok) sharedTabParams.set("byok", "1");
  if (activeLocal) sharedTabParams.set("local", "1");
  if (activeHideWrappers) sharedTabParams.set("hideWrappers", "1");
  if (activeHasBenchmark) sharedTabParams.set("benchmark", "1");
  if (activeActiveOnly) sharedTabParams.set("activeOnly", "1");

  const feedTabQuery = sharedTabParams.toString();
  const feedTabHref = feedTabQuery ? `/dashboard?${feedTabQuery}` : "/dashboard";

  const savedTabParams = new URLSearchParams(sharedTabParams);
  savedTabParams.set("view", "saved");
  const savedTabHref = `/dashboard?${savedTabParams.toString()}`;

  const clearFiltersParams = new URLSearchParams();
  if (activeView === "saved") {
    clearFiltersParams.set("view", "saved");
  }
  if (validRawRole) {
    clearFiltersParams.set("role", validRawRole);
  }
  const clearFiltersQuery = clearFiltersParams.toString();
  const clearFiltersHref = clearFiltersQuery
    ? `/dashboard?${clearFiltersQuery}`
    : "/dashboard";

  const activeRoleOption =
    activeRole === "all"
      ? null
      : SUPPORTED_ROLES.find((role) => role.id === activeRole) ?? null;
  const activeAccent = getRoleAccent(activeRoleOption?.id);

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Personal Workspace
            </span>
            {activeRoleOption ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${activeAccent.badge}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeAccent.dot}`}
                />
                {activeRoleOption.label}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                All Roles
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Daily AI Tool Launches
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Signed in as{" "}
            <span className="break-all text-zinc-200">
              {user.email ?? "Signed-in user"}
            </span>
          </p>
        </div>

        {/* Default role switcher + submit + metadata strip */}
        <div className="flex w-full min-w-0 flex-col items-start gap-3 sm:w-auto sm:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <DefaultRoleSwitcher currentRole={userRole ?? ""} />
            <SubmitToolModal recentSubmissions={userSubmissions} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 font-medium text-zinc-300 tabular-nums">
              {hasActiveFilters
                ? `Showing ${sortedUpdates.length} of ${updates.length} ${updates.length === 1 ? "tool" : "tools"}`
                : `${updates.length} ${updates.length === 1 ? "tool" : "tools"}`}
            </span>
            {lastUpdated && (
              <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1">
                Last updated{" "}
                <span className="font-medium text-zinc-200">{lastUpdated}</span>
              </span>
            )}
            <FeedSubscribeMenu activeRole={activeRole} />
            <KeyboardShortcutsModal />
          </div>
        </div>
      </div>

      {/* Signal Summary Strip */}
      {!error && updates.length > 0 && (
        <FeedStatsBar
          stats={feedStats}
          activeRoleParam={validRawRole}
          activeStream={activeStream}
          view={activeView}
        />
      )}

      {/* View Tabs & Role Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Briefing views" className="w-full sm:w-auto">
            <div className="flex w-full items-center gap-1 rounded-xl border border-zinc-800/90 bg-zinc-900/70 p-1 sm:inline-flex sm:w-auto">
              <Link
                href={feedTabHref}
                aria-current={activeView === "feed" ? "page" : undefined}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:flex-none ${
                  activeView === "feed"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span>Launches</span>
              </Link>

              <Link
                href={savedTabHref}
                aria-current={activeView === "saved" ? "page" : undefined}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 sm:flex-none ${
                  activeView === "saved"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span>Saved</span>
                <span
                  className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                    activeView === "saved"
                      ? "bg-white/20 text-white"
                      : "bg-zinc-800 text-zinc-300"
                  }`}
                >
                  {bookmarkIds.size}
                </span>
              </Link>
            </div>
          </nav>

          {activeView === "saved" && !error && sortedUpdates.length > 0 && (
            <ExportStackButton
              updates={sortedUpdates}
              title={
                activeRoleOption
                  ? `RoleBrief Saved Stack — ${activeRoleOption.label}`
                  : "RoleBrief Saved AI Tool Stack"
              }
            />
          )}
        </div>

        <StreamTabs
          activeStream={activeStream}
          activeRoleParam={validRawRole}
          view={activeView}
          counts={streamCounts}
          activeSort={activeSort}
        />

        <RoleFilterBar
          activeRole={activeRole}
          userRole={userRole}
          view={activeView}
          stream={activeStream === "all" ? null : activeStream}
        />

        {!error && (updates.length > 0 || hasActiveFilters) && (
          <FeedFilterControls
            sources={availableSources}
            categories={availableCategories}
            pricingTiers={availablePricingTiers}
            launchTypes={availableLaunchTypes}
            initialQuery={activeQuery}
            initialSource={activeSource}
            initialStream={activeStream}
            initialPricing={activePricing}
            initialCategory={activeCategory}
            initialLaunchType={activeLaunchType}
            initialSort={activeSort}
            initialByok={activeByok}
            initialLocal={activeLocal}
            initialHideWrappers={activeHideWrappers}
            initialHasBenchmark={activeHasBenchmark}
            initialActiveOnly={activeActiveOnly}
          />
        )}

        {!error && hasActiveFilters && <ActiveFilterChips />}
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {/* Empty State */}
      {!error && updates.length === 0 && activeView === "saved" && (
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
          <h2 className="text-base font-semibold text-white">
            {activeRole !== "all"
              ? `No saved tools for ${activeRoleOption ? activeRoleOption.label : "this role"} yet`
              : "No saved tools yet"}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-400">
            {activeRole !== "all"
              ? `You haven't bookmarked any AI tool launches tagged for ${activeRoleOption ? activeRoleOption.label : "this role"} yet. Switch to All Roles to see your other saved tools, or browse the main feed.`
              : "Click Save on any tool launch in your feed to bookmark it to your personal stack and export it anytime."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {activeRole !== "all" && (
              <Link
                href="/dashboard?view=saved&role=all"
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                All Roles
              </Link>
            )}
            <Link
              href="/dashboard"
              className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 ${
                activeRole !== "all"
                  ? "border border-zinc-700 bg-zinc-900/80 text-zinc-200 hover:border-zinc-600 hover:text-white"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              Browse launches
            </Link>
          </div>
        </div>
      )}

      {!error && updates.length === 0 && activeView === "feed" && (
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
          <h2 className="text-base font-semibold text-white">
            No tool launches yet for{" "}
            {activeRoleOption ? activeRoleOption.label : "this view"}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-400">
            There are no recent curated AI tool launches tagged for{" "}
            {activeRoleOption ? activeRoleOption.label : "your current filter"}{" "}
            yet. New launches are ingested automatically every morning.
          </p>
          {activeRole !== "all" && (
            <div className="mt-5">
              <Link
                href="/dashboard?role=all"
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                View all roles
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Filtered Empty State */}
      {!error && updates.length > 0 && sortedUpdates.length === 0 && (
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
          <h2 className="text-base font-semibold text-white">
            No AI tools match your current filters
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-400">
            No AI tool launches match your active stream, pricing, search, or
            trust filters. Try loosening a filter or resetting back to the full
            feed.
          </p>
          <div className="mt-5">
            <Link
              href={clearFiltersHref}
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              Reset filters
            </Link>
          </div>
        </div>
      )}

      {/* Live Feed */}
      {!error && sortedUpdates.length > 0 && (
        <ToolCompareProvider>
          <section aria-labelledby="briefings-feed-heading">
            <h2 id="briefings-feed-heading" className="sr-only">
              {activeView === "saved"
                ? "Saved AI tool stack"
                : "Curated AI tool launches"}
            </h2>
            {shouldGroupByDate ? (
              <div className="space-y-8">
                {dateGroups.map((group) => (
                  <div key={group.label} className="space-y-4">
                    <div className="flex items-center justify-between gap-3 border-b border-zinc-800/70 pb-2.5">
                      <h3 className="text-sm font-semibold tracking-tight text-zinc-100">
                        {group.label}
                      </h3>
                      <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 tabular-nums">
                        {group.updates.length}{" "}
                        {group.updates.length === 1 ? "tool" : "tools"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {group.updates.map((update) => (
                        <BriefingCard
                          key={update.id}
                          update={update}
                          activeRole={activeRole === "all" ? null : activeRole}
                          isBookmarked={bookmarkIds.has(update.id)}
                          upvoteCount={upvoteSummary.counts[update.id] ?? 0}
                          isUpvoted={upvoteSummary.userUpvotedIds.has(
                            update.id
                          )}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sortedUpdates.map((update) => (
                  <BriefingCard
                    key={update.id}
                    update={update}
                    activeRole={activeRole === "all" ? null : activeRole}
                    isBookmarked={bookmarkIds.has(update.id)}
                    upvoteCount={upvoteSummary.counts[update.id] ?? 0}
                    isUpvoted={upvoteSummary.userUpvotedIds.has(update.id)}
                  />
                ))}
              </div>
            )}
            {activeView === "feed" && (
              <LoadMoreControls
                loadedCount={updates.length}
                totalCount={totalCount ?? updates.length}
                currentLimit={activeLimit}
                hasMore={Boolean(hasMore)}
              />
            )}
          </section>
        </ToolCompareProvider>
      )}
    </div>
  );
}

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-4 py-10 text-zinc-50 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <Suspense
        fallback={
          <div className="relative z-10 mx-auto w-full max-w-5xl text-sm text-zinc-400">
            Loading dashboard...
          </div>
        }
      >
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
