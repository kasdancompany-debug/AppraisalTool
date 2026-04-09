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
        "grid min-w-0 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5",
        className
      )}
    >
      {items.map(({ label, value, icon: Icon, accent, iconBg, filter }) => {
        const selected = interactive && activeFilter === filter;
        const shell = cn(
          "pp-glass-sheen group relative w-full rounded-2xl border text-left",
          "border-border/44 bg-card/[0.9] backdrop-blur-sm supports-[backdrop-filter]:bg-card/[0.86]",
          "shadow-[0_0_0_1px_hsl(0_0%_100%/0.07),0_1px_2px_hsl(var(--foreground)/0.026),0_10px_28px_-14px_hsl(var(--foreground)/0.065)]",
          "ring-1 ring-black/[0.02] dark:border-border/50 dark:bg-card/[0.78] dark:supports-[backdrop-filter]:bg-card/[0.72]",
          "dark:shadow-[0_0_0_1px_hsl(0_0%_100%/0.035),0_1px_2px_hsl(0_0%_0%/0.18),0_10px_28px_-14px_hsl(0_0%_0%/0.28)] dark:ring-white/[0.04]",
          "transition-[transform,box-shadow,border-color,ring-color,background-color] duration-premium ease-premium",
          interactive &&
            "cursor-pointer hover:-translate-y-px hover:border-border/62",
          interactive &&
            "hover:shadow-[0_0_0_1px_hsl(0_0%_100%/0.1),0_2px_6px_hsl(var(--foreground)/0.04),0_18px_44px_-18px_hsl(var(--foreground)/0.1)] hover:ring-black/[0.035] dark:hover:shadow-[0_0_0_1px_hsl(0_0%_100%/0.05),0_2px_6px_hsl(0_0%_0%/0.22),0_18px_44px_-18px_hsl(0_0%_0%/0.32)] dark:hover:ring-white/[0.06]",
          interactive &&
            "active:translate-y-0 active:transition-[transform,box-shadow] active:duration-150 active:ease-premium active:shadow-[0_0_0_1px_hsl(0_0%_100%/0.07),0_1px_2px_hsl(var(--foreground)/0.03),0_8px_24px_-14px_hsl(var(--foreground)/0.065)] dark:active:shadow-[0_0_0_1px_hsl(0_0%_100%/0.035),0_1px_2px_hsl(0_0%_0%/0.16),0_8px_24px_-14px_hsl(0_0%_0%/0.24)]",
          interactive &&
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          interactive &&
            selected &&
            "border-border/55 shadow-[0_0_0_1px_hsl(0_0%_100%/0.1),0_2px_8px_hsl(var(--foreground)/0.045),0_14px_36px_-16px_hsl(var(--foreground)/0.085)] ring-2 ring-primary/28 ring-offset-0 dark:shadow-[0_0_0_1px_hsl(0_0%_100%/0.05),0_2px_8px_hsl(0_0%_0%/0.2),0_14px_36px_-16px_hsl(0_0%_0%/0.3)] dark:ring-primary/32"
        );

        const inner = (
          <>
            <div
              className={cn(
                "h-1 w-full bg-gradient-to-r opacity-90 transition-opacity duration-premium ease-premium group-hover:opacity-100",
                accent
              )}
              aria-hidden
            />
            <div className="relative flex items-center gap-3 p-4 sm:gap-3.5 sm:p-5">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-[transform,box-shadow] duration-premium ease-premium sm:h-11 sm:w-11",
                  "group-hover:shadow-[0_2px_8px_hsl(var(--foreground)/0.06)]",
                  iconBg
                )}
              >
                <Icon
                  className="h-[1.15rem] w-[1.15rem] transition-transform duration-premium ease-premium group-hover:scale-[1.06] sm:h-5 sm:w-5"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="pp-micro-label">{label}</p>
                <p className="pp-kpi-value">{value.toLocaleString()}</p>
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
