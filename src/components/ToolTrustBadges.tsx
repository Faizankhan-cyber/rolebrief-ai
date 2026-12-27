import Link from "next/link";
import {
  ARCHITECTURE_TYPE_LABELS,
  HEALTH_STATUS_LABELS,
  LAUNCH_TYPE_LABELS,
  PRICING_TIER_LABELS,
  TOOL_CATEGORY_LABELS,
  type ArchitectureType,
  type HealthStatus,
  type LaunchType,
  type PricingTier,
  type ToolCategory,
} from "@/lib/tool-meta";

export type ToolTrustBadgesProps = {
  pricingTier: PricingTier;
  toolCategory: ToolCategory;
  launchType: LaunchType;
  architectureType: ArchitectureType;
  underlyingModel: string | null;
  supportsByok: boolean;
  supportsLocal: boolean;
  healthStatus: HealthStatus;
  interactive?: boolean;
};

const PRICING_STYLES: Record<PricingTier, string> = {
  free: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200",
  free_api: "border-teal-500/35 bg-teal-500/10 text-teal-200",
  freemium: "border-sky-500/35 bg-sky-500/10 text-sky-200",
  open_source: "border-violet-500/35 bg-violet-500/10 text-violet-200",
  paid: "border-amber-500/35 bg-amber-500/10 text-amber-200",
  unknown: "border-zinc-800 bg-zinc-950/70 text-zinc-400",
};

const ARCHITECTURE_STYLES: Record<ArchitectureType, string> = {
  native_model: "border-indigo-500/35 bg-indigo-500/10 text-indigo-200",
  open_source: "border-violet-500/35 bg-violet-500/10 text-violet-200",
  api_wrapper: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  unknown: "border-zinc-800 bg-zinc-950/70 text-zinc-400",
};

const HEALTH_STYLES: Record<HealthStatus, { badge: string; dot: string }> = {
  active: {
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    dot: "bg-emerald-400",
  },
  stale_90d: {
    badge: "border-amber-500/35 bg-amber-500/10 text-amber-200",
    dot: "bg-amber-400",
  },
  offline: {
    badge: "border-rose-500/35 bg-rose-500/10 text-rose-200",
    dot: "bg-rose-400",
  },
  unknown: {
    badge: "border-zinc-800 bg-zinc-950/70 text-zinc-400",
    dot: "bg-zinc-500",
  },
};

const INTERACTIVE_CLASSES =
  "transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

export function ToolTrustBadges({
  pricingTier,
  toolCategory,
  launchType,
  architectureType,
  underlyingModel,
  supportsByok,
  supportsLocal,
  healthStatus,
  interactive = false,
}: ToolTrustBadgesProps) {
  const showPricing = pricingTier !== "unknown";
  const showArchitecture = architectureType !== "unknown";
  const showHealthWarning =
    healthStatus === "stale_90d" || healthStatus === "offline";

  const launchClasses =
    "inline-flex items-center rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 text-[11px] font-medium text-zinc-200";
  const categoryClasses =
    "inline-flex items-center rounded-md border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 text-[11px] font-medium text-zinc-300";

  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      aria-label="Tool metadata and trust signals"
    >
      {interactive ? (
        <Link
          href={`/dashboard?launch=${encodeURIComponent(launchType)}`}
          className={`${launchClasses} ${INTERACTIVE_CLASSES}`}
          title={`Filter by ${LAUNCH_TYPE_LABELS[launchType]}`}
        >
          {LAUNCH_TYPE_LABELS[launchType]}
        </Link>
      ) : (
        <span className={launchClasses}>{LAUNCH_TYPE_LABELS[launchType]}</span>
      )}

      {interactive ? (
        <Link
          href={`/dashboard?category=${encodeURIComponent(toolCategory)}`}
          className={`${categoryClasses} ${INTERACTIVE_CLASSES}`}
          title={`Filter by ${TOOL_CATEGORY_LABELS[toolCategory]}`}
        >
          {TOOL_CATEGORY_LABELS[toolCategory]}
        </Link>
      ) : (
        <span className={categoryClasses}>
          {TOOL_CATEGORY_LABELS[toolCategory]}
        </span>
      )}

      {showPricing &&
        (interactive ? (
          <Link
            href={`/dashboard?pricing=${encodeURIComponent(pricingTier)}`}
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${PRICING_STYLES[pricingTier]} ${INTERACTIVE_CLASSES}`}
            title={`Filter by ${PRICING_TIER_LABELS[pricingTier]}`}
          >
            {PRICING_TIER_LABELS[pricingTier]}
          </Link>
        ) : (
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${PRICING_STYLES[pricingTier]}`}
          >
            {PRICING_TIER_LABELS[pricingTier]}
          </span>
        ))}

      {showArchitecture &&
        (interactive ? (
          <Link
            href={`/dashboard?architecture=${encodeURIComponent(architectureType)}`}
            className={`inline-flex max-w-full items-center gap-1 truncate rounded-md border px-2 py-0.5 text-[11px] font-medium ${ARCHITECTURE_STYLES[architectureType]} ${INTERACTIVE_CLASSES}`}
            title={
              underlyingModel
                ? `${ARCHITECTURE_TYPE_LABELS[architectureType]} — ${underlyingModel}`
                : ARCHITECTURE_TYPE_LABELS[architectureType]
            }
          >
            <span>{ARCHITECTURE_TYPE_LABELS[architectureType]}</span>
            {underlyingModel && (
              <span className="truncate opacity-80">· {underlyingModel}</span>
            )}
          </Link>
        ) : (
          <span
            className={`inline-flex max-w-full items-center gap-1 truncate rounded-md border px-2 py-0.5 text-[11px] font-medium ${ARCHITECTURE_STYLES[architectureType]}`}
            title={
              underlyingModel
                ? `${ARCHITECTURE_TYPE_LABELS[architectureType]} — ${underlyingModel}`
                : ARCHITECTURE_TYPE_LABELS[architectureType]
            }
          >
            <span>{ARCHITECTURE_TYPE_LABELS[architectureType]}</span>
            {underlyingModel && (
              <span className="truncate opacity-80">· {underlyingModel}</span>
            )}
          </span>
        ))}

      {supportsByok &&
        (interactive ? (
          <Link
            href="/dashboard?byok=1"
            className={`inline-flex items-center rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200 ${INTERACTIVE_CLASSES}`}
            title="Filter tools supporting BYOK"
          >
            BYOK
          </Link>
        ) : (
          <span className="inline-flex items-center rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
            BYOK
          </span>
        ))}

      {supportsLocal &&
        (interactive ? (
          <Link
            href="/dashboard?local=1"
            className={`inline-flex items-center rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200 ${INTERACTIVE_CLASSES}`}
            title="Filter tools that run locally"
          >
            Local
          </Link>
        ) : (
          <span className="inline-flex items-center rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
            Local
          </span>
        ))}

      {showHealthWarning && (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${HEALTH_STYLES[healthStatus].badge}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${HEALTH_STYLES[healthStatus].dot}`}
          />
          {HEALTH_STATUS_LABELS[healthStatus]}
        </span>
      )}
    </div>
  );
}
