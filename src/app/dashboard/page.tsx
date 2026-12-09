import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { BriefingCard } from "@/components/BriefingCard";
import { DefaultRoleSwitcher } from "@/components/DefaultRoleSwitcher";
import { GuestDashboard } from "@/components/dashboard/GuestDashboard";
import { RoleFilterBar } from "@/components/RoleFilterBar";
import { SUPPORTED_ROLES, getRoleAccent } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { getBriefings, getLastUpdatedAt } from "@/lib/updates";

type DashboardSearchParams = Promise<{ role?: string | string[] }>;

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
  const activeRole = resolveActiveRole(rawRole, userRole);

  const { updates, error } = await getBriefings({ role: activeRole });
  const lastUpdated = formatLastUpdated(getLastUpdatedAt(updates));

  const activeRoleOption =
    activeRole === "all"
      ? null
      : SUPPORTED_ROLES.find((role) => role.id === activeRole) ?? null;
  const activeAccent = getRoleAccent(activeRoleOption?.id);

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl space-y-8">
      {/* Workspace Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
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
                  className={`h-1.5 w-1.5 rounded-full ${activeAccent.dot}`}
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
            Your RoleBrief Feed
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Signed in as{" "}
            <span className="text-zinc-200">
              {user.email ?? "Signed-in user"}
            </span>
          </p>
        </div>

        {/* Default role switcher + metadata strip */}
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <DefaultRoleSwitcher currentRole={userRole ?? ""} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 font-medium text-zinc-300">
              {updates.length} {updates.length === 1 ? "briefing" : "briefings"}
            </span>
            {lastUpdated && (
              <span className="rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1">
                Last updated{" "}
                <span className="font-medium text-zinc-200">{lastUpdated}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Role Filter Bar */}
      <RoleFilterBar activeRole={activeRole} userRole={userRole} />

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
      {!error && updates.length === 0 && (
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm sm:p-8">
          <h2 className="text-base font-semibold text-white">
            No briefings yet for{" "}
            {activeRoleOption ? activeRoleOption.label : "this view"}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-400">
            There are no recent curated AI updates tagged for{" "}
            {activeRoleOption ? activeRoleOption.label : "your current filter"}{" "}
            yet. New briefings are ingested automatically every morning.
          </p>
          {activeRole !== "all" && (
            <div className="mt-5">
              <Link
                href="/dashboard?role=all"
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                View all roles
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Live Feed */}
      {!error && updates.length > 0 && (
        <section aria-label="Curated AI briefings">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {updates.map((update) => (
              <BriefingCard
                key={update.id}
                update={update}
                activeRole={activeRole === "all" ? null : activeRole}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-6 py-12 text-zinc-50 sm:py-16">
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
