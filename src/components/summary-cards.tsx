"use client";

import type { EnrichedInventoryRow, StatusFilter } from "@/lib/inventory/types";
import { cn } from "@/lib/utils";
import {
  HelpCircle,
  Layers,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

function countByStatus(rows: EnrichedInventoryRow[]) {
  let aligned = 0;
  let over = 0;
  let under = 0;
  let none = 0;
  for (const r of rows) {
    if (r.status === "ALIGNED") aligned++;
    else if (r.status === "OVER_MARKET") over++;
    else if (r.status === "UNDER_MARKET") under++;
    else if (r.status === "NO_APPRAISAL") none++;
  }
  return { aligned, over, under, none };
}

export interface SummaryCardsProps {
  rows: EnrichedInventoryRow[];
  className?: string;
  /** When set with `onFilterChange`, cards filter the inventory table */
  activeFilter?: StatusFilter;
  onFilterChange?: (filter: StatusFilter) => void;
}

export function SummaryCards({
  rows,
  className,
  activeFilter,
  onFilterChange,
}: SummaryCardsProps) {
  const total = rows.length;
  const { aligned, over, under, none } = countByStatus(rows);
  const interactive = Boolean(onFilterChange);

  const items = [
    {
      label: "Imported units",
      value: total,
      icon: Layers,
      filter: "ALL" as const,
      accent: "from-slate-500/25 via-slate-400/10 to-transparent",
      iconBg: "bg-slate-100 text-slate-700 ring-slate-200/90",
    },
    {
      label: "Aligned",
      value: aligned,
      icon: Target,
      filter: "ALIGNED" as const,
      accent: "from-amber-500/30 via-amber-400/10 to-transparent",
      iconBg: "bg-amber-50 text-amber-900 ring-amber-200/90",
    },
    {
      label: "Over Market",
      value: over,
      icon: TrendingUp,
      filter: "OVER_MARKET" as const,
      accent: "from-rose-500/28 via-rose-400/10 to-transparent",
      iconBg: "bg-rose-50 text-rose-900 ring-rose-200/90",
    },
    {
      label: "Under Market",
      value: under,
      icon: TrendingDown,
      filter: "UNDER_MARKET" as const,
      accent: "from-emerald-500/28 via-emerald-400/10 to-transparent",
      iconBg: "bg-emerald-50 text-emerald-900 ring-emerald-200/90",
    },
    {
      label: "No estimate",
      value: none,
      icon: HelpCircle,
      filter: "NO_APPRAISAL" as const,
      accent: "from-slate-400/22 via-slate-300/10 to-transparent",
      iconBg:
        "bg-slate-100/95 text-slate-800 ring-slate-200/85 dark:bg-slate-900/40 dark:text-slate-200 dark:ring-slate-600/50",
    },
  ];

  return (
    <div
      className={cn(
        "grid min-w-0 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5",
        className
      )}
    >
      {items.map(({ label, value, icon: Icon, accent, iconBg, filter }) => {
        const selected = interactive && activeFilter === filter;
        const shell = cn(
          "group relative w-full overflow-hidden rounded-2xl border border-border/70 bg-card text-left",
          "shadow-soft ring-1 ring-black/[0.03]",
          interactive &&
            "cursor-pointer transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:shadow-elevated hover:ring-black/[0.06]",
          interactive && selected && "shadow-elevated ring-2 ring-primary/35"
        );

        const inner = (
          <>
            <div
              className={cn(
                "h-1 w-full bg-gradient-to-r opacity-[0.95]",
                accent
              )}
              aria-hidden
            />
            <div className="relative flex items-start gap-3 p-5 sm:gap-4 sm:p-6">
              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 sm:h-12 sm:w-12",
                  iconBg
                )}
              >
                <Icon
                  className="h-[1.15rem] w-[1.15rem] sm:h-5 sm:w-5"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
                  {value.toLocaleString()}
                </p>
              </div>
            </div>
          </>
        );

        if (interactive) {
          return (
            <button
              key={label}
              type="button"
              onClick={() => onFilterChange?.(filter)}
              aria-label={`Show ${label}: ${value.toLocaleString()} units`}
              aria-pressed={selected}
              className={shell}
            >
              {inner}
            </button>
          );
        }

        return (
          <div key={label} className={shell}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
