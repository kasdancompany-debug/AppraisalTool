"use client";

import * as React from "react";
import type { StatusFilter } from "@/lib/inventory/types";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, HelpCircle, Sparkles } from "lucide-react";

export interface ReviewSnapshotProps {
  overMarket: number;
  underMarket: number;
  noAppraisal: number;
  /** When set, snapshot lines can apply the table filter */
  activeFilter?: StatusFilter;
  onSelectFilter?: (filter: StatusFilter) => void;
  className?: string;
}

type InsightTone = "warning" | "opportunity" | "neutral";

const TONE_STYLES: Record<
  InsightTone,
  { well: string; icon: LucideIcon }
> = {
  warning: {
    well:
      "bg-rose-50 text-rose-700 ring-rose-200/85 dark:bg-rose-950/35 dark:text-rose-200 dark:ring-rose-800/50",
    icon: AlertTriangle,
  },
  opportunity: {
    well:
      "bg-emerald-50 text-emerald-700 ring-emerald-200/85 dark:bg-emerald-950/35 dark:text-emerald-200 dark:ring-emerald-800/50",
    icon: Sparkles,
  },
  neutral: {
    well:
      "bg-slate-100 text-slate-600 ring-slate-200/85 dark:bg-slate-900/45 dark:text-slate-300 dark:ring-slate-600/45",
    icon: HelpCircle,
  },
};

function InsightRow({
  count,
  tone,
  description,
  filter,
  activeFilter,
  onSelectFilter,
  ariaLabel,
}: {
  count: number;
  tone: InsightTone;
  description: string;
  filter: StatusFilter;
  activeFilter?: StatusFilter;
  onSelectFilter?: (filter: StatusFilter) => void;
  ariaLabel: string;
}) {
  const interactive = Boolean(onSelectFilter) && count > 0;
  const active = activeFilter === filter;
  const { well, icon: Icon } = TONE_STYLES[tone];
  const isEmpty = count === 0;

  const inner = (
    <>
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-premium ease-premium",
          well,
          interactive && "group-hover:scale-[1.03]"
        )}
        aria-hidden
      >
        <Icon className="h-[1.05rem] w-[1.05rem]" strokeWidth={1.85} />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-foreground/95">
          <span
            className={cn("pp-insight-stat", isEmpty && "text-muted-foreground")}
          >
            {count.toLocaleString("en-CA")}
          </span>
          <span
            className={cn("pp-insight-copy", isEmpty && "opacity-80")}
          >
            {description}
          </span>
        </p>
      </div>
    </>
  );

  const rowShell = cn(
    "group flex w-full gap-3 rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,box-shadow,transform] duration-premium ease-premium sm:gap-3.5 sm:px-3.5 sm:py-3",
    "border-border/35 bg-muted/[0.04] shadow-[0_1px_2px_hsl(var(--foreground)/0.02)]",
    isEmpty && "opacity-[0.88]",
    interactive &&
      "cursor-pointer hover:border-border/55 hover:bg-muted/[0.42] hover:shadow-[0_2px_12px_hsl(var(--foreground)/0.045)]",
    interactive &&
      "active:scale-[0.998] active:transition-transform active:duration-150 active:ease-premium",
    active &&
      "border-primary/22 bg-primary/[0.045] shadow-[0_1px_3px_hsl(var(--primary)/0.08)] ring-1 ring-primary/15",
    !interactive &&
      !isEmpty &&
      "border-border/30 bg-muted/[0.03]",
    !interactive && isEmpty && "border-border/25 bg-muted/[0.02]"
  );

  if (!interactive) {
    return (
      <div className={rowShell} role="listitem">
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={count === 0}
      onClick={() => onSelectFilter?.(filter)}
      className={cn(
        rowShell,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-default disabled:opacity-60 disabled:hover:border-border/35 disabled:hover:bg-muted/[0.04] disabled:hover:shadow-none disabled:active:scale-100"
      )}
      aria-current={active ? "true" : undefined}
      aria-label={ariaLabel}
    >
      {inner}
    </button>
  );
}

export function ReviewSnapshot({
  overMarket,
  underMarket,
  noAppraisal,
  activeFilter,
  onSelectFilter,
  className,
}: ReviewSnapshotProps) {
  return (
    <section
      className={cn(
        "pp-glass-sheen rounded-2xl border border-border/44 bg-card/[0.88] shadow-[0_0_0_1px_hsl(0_0%_100%/0.07),0_1px_2px_hsl(var(--foreground)/0.026),0_10px_28px_-14px_hsl(var(--foreground)/0.065)] ring-1 ring-black/[0.02] backdrop-blur-sm supports-[backdrop-filter]:bg-card/[0.84] transition-[box-shadow,border-color] duration-premium ease-premium dark:border-border/50 dark:bg-card/[0.76] dark:shadow-[0_0_0_1px_hsl(0_0%_100%/0.035),0_1px_2px_hsl(0_0%_0%/0.18),0_10px_28px_-14px_hsl(0_0%_0%/0.26)] dark:ring-white/[0.04] dark:supports-[backdrop-filter]:bg-card/[0.7]",
        className
      )}
      aria-labelledby="review-focus-heading"
    >
      <div className="border-b border-border/45 bg-muted/[0.04] px-4 py-3.5 sm:px-5 sm:py-4">
        <h2 id="review-focus-heading" className="pp-micro-label">
          Review focus
        </h2>
        {onSelectFilter ? (
          <p className="pp-copy-subtitle mt-1.5 max-w-2xl text-muted-foreground/95">
            Quick read on where to focus—click a line or a summary card to filter
            the table.
          </p>
        ) : null}
      </div>
      <ul className="space-y-2 p-3 sm:space-y-2.5 sm:p-4" role="list">
        <li>
          <InsightRow
            count={overMarket}
            tone="warning"
            filter="OVER_MARKET"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
            description={
              overMarket === 1
                ? "unit priced above estimate—review list price"
                : "units priced above estimate—review list pricing"
            }
            ariaLabel={`Show units that may need pricing review, ${overMarket} units`}
          />
        </li>
        <li>
          <InsightRow
            count={underMarket}
            tone="opportunity"
            filter="UNDER_MARKET"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
            description={
              underMarket === 1
                ? "unit appears priced below estimated value"
                : "units appear priced below estimated value"
            }
            ariaLabel={`Show units priced below estimated value, ${underMarket} units`}
          />
        </li>
        <li>
          <InsightRow
            count={noAppraisal}
            tone="neutral"
            filter="NO_APPRAISAL"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
            description={
              noAppraisal === 1
                ? "unit without a reliable estimate"
                : "units without a reliable estimate"
            }
            ariaLabel={`Show units that could not be evaluated, ${noAppraisal} units`}
          />
        </li>
      </ul>
    </section>
  );
}
