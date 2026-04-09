import type { AppraisalStatus } from "@/lib/inventory/types";
import { cn } from "@/lib/utils";

/**
 * Subtle, executive-friendly row surface + left accent for inventory stance.
 * Keeps hover (inset shadow on TableRow) legible; avoids loud fills.
 */
export function inventoryRowToneClass(
  status: AppraisalStatus,
  index: number
): string {
  const odd = index % 2 === 1;

  switch (status) {
    case "ALIGNED": {
      const surface = odd ? "bg-muted/[0.15]" : "bg-card";
      return cn(
        surface,
        "border-l-[2px] border-l-border/55 dark:border-l-border/45"
      );
    }
    case "OVER_MARKET": {
      const surface = odd
        ? "bg-amber-500/[0.055] dark:bg-amber-950/[0.22]"
        : "bg-amber-500/[0.03] dark:bg-amber-950/[0.14]";
      return cn(
        surface,
        "border-l-[2px] border-l-amber-600/40 dark:border-l-amber-500/35"
      );
    }
    case "UNDER_MARKET": {
      const surface = odd
        ? "bg-emerald-500/[0.045] dark:bg-emerald-950/[0.2]"
        : "bg-emerald-500/[0.025] dark:bg-emerald-950/[0.12]";
      return cn(
        surface,
        "border-l-[2px] border-l-emerald-600/38 dark:border-l-emerald-500/32"
      );
    }
    case "NO_APPRAISAL": {
      const surface = odd
        ? "bg-muted/[0.28] dark:bg-muted/[0.2]"
        : "bg-muted/[0.1] dark:bg-muted/[0.08]";
      return cn(
        surface,
        "border-l-[2px] border-l-slate-400/22 dark:border-l-slate-500/28"
      );
    }
    default: {
      const surface = odd ? "bg-muted/[0.15]" : "bg-card";
      return cn(surface, "border-l-[2px] border-l-border/55 dark:border-l-border/45");
    }
  }
}
