import type {
  AppraisalStatus,
  RecommendedAction,
} from "@/lib/inventory/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATUS_LABEL } from "@/lib/statusLabels";

export function InventoryStatusBadge({ status }: { status: AppraisalStatus }) {
  switch (status) {
    case "ALIGNED":
      return <Badge variant="warning">{STATUS_LABEL.ALIGNED}</Badge>;
    case "OVER_MARKET":
      return <Badge variant="danger">{STATUS_LABEL.OVER_MARKET}</Badge>;
    case "UNDER_MARKET":
      return <Badge variant="success">{STATUS_LABEL.UNDER_MARKET}</Badge>;
    case "NO_APPRAISAL":
      return <Badge variant="muted">{STATUS_LABEL.NO_APPRAISAL}</Badge>;
    default:
      return null;
  }
}

/** Distinct from status pills: soft outline + tint; restrained dealership palette */
const recommendedActionTone: Record<RecommendedAction, string> = {
  Safe:
    "border-amber-300/55 bg-amber-50/92 text-amber-950 dark:border-amber-700/35 dark:bg-amber-950/28 dark:text-amber-100",
  "Review Pricing":
    "border-rose-300/50 bg-rose-50/92 text-rose-950 dark:border-rose-800/40 dark:bg-rose-950/32 dark:text-rose-50",
  Opportunity:
    "border-emerald-300/50 bg-emerald-50/92 text-emerald-950 dark:border-emerald-800/38 dark:bg-emerald-950/30 dark:text-emerald-50",
  "Missing Data":
    "border-slate-300/60 bg-slate-100/85 text-slate-700 dark:border-slate-600/45 dark:bg-slate-900/45 dark:text-slate-200",
};

export function InventoryRecommendedActionBadge({
  action,
  density = "table",
}: {
  action: RecommendedAction;
  /** `table`: tighter copy for grid cells; `panel`: detail sheet */
  density?: "table" | "panel";
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-md border font-semibold leading-tight tracking-tight shadow-none",
        "ring-1 ring-black/[0.025] dark:ring-white/[0.04]",
        density === "table" && "px-2 py-0.5 text-[11px]",
        density === "panel" && "px-2.5 py-0.5 text-[12px]",
        recommendedActionTone[action]
      )}
    >
      {action}
    </Badge>
  );
}
