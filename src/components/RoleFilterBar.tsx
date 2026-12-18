import Link from "next/link";
import { SUPPORTED_ROLES, getRoleAccent, type RoleOption } from "@/lib/roles";

export type RoleFilterBarProps = {
  activeRole: string;
  userRole: string | null;
  view?: "feed" | "saved";
  stream?: string | null;
};

function buildRoleHref(
  roleParam: string | null,
  view: "feed" | "saved",
  stream: string | null
): string {
  const params = new URLSearchParams();
  if (view === "saved") {
    params.set("view", "saved");
  }
  if (roleParam) {
    params.set("role", roleParam);
  }
  if (stream && stream !== "all") {
    params.set("stream", stream);
  }
  const queryString = params.toString();
  return queryString ? `/dashboard?${queryString}` : "/dashboard";
}

const BASE_PILL_CLASSES =
  "inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

const INACTIVE_PILL_CLASSES =
  "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200";

export function RoleFilterBar({
  activeRole,
  userRole,
  view = "feed",
  stream = null,
}: RoleFilterBarProps) {
  const defaultRoleOption: RoleOption | null = userRole
    ? SUPPORTED_ROLES.find((role) => role.id === userRole) ?? null
    : null;

  const otherRoles = defaultRoleOption
    ? SUPPORTED_ROLES.filter((role) => role.id !== defaultRoleOption.id)
    : SUPPORTED_ROLES;

  const isAllActive = activeRole === "all";

  function renderRolePill(role: RoleOption, isUserDefault: boolean) {
    const isActive = activeRole === role.id;
    const accent = getRoleAccent(role.id);
    const href = buildRoleHref(isUserDefault ? null : role.id, view, stream);

    return (
      <Link
        key={role.id}
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`${BASE_PILL_CLASSES} ${
          isActive ? accent.tabActive : INACTIVE_PILL_CLASSES
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`}
        />
        <span>{role.label}</span>
        {isUserDefault && (
          <span className="rounded-full border border-white/10 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium leading-none text-zinc-200">
            Your role
          </span>
        )}
      </Link>
    );
  }

  return (
    <nav aria-label="Filter briefings by role" className="w-full">
      <div className="flex flex-wrap items-center gap-2">
        {defaultRoleOption && renderRolePill(defaultRoleOption, true)}

        <Link
          href={buildRoleHref("all", view, stream)}
          aria-current={isAllActive ? "page" : undefined}
          className={`${BASE_PILL_CLASSES} ${
            isAllActive
              ? "border-indigo-500 bg-indigo-500/15 text-indigo-200"
              : INACTIVE_PILL_CLASSES
          }`}
        >
          <span>All Roles</span>
        </Link>

        {otherRoles.map((role) => renderRolePill(role, false))}
      </div>
    </nav>
  );
}
