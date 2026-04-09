"use client";

import type { StatusFilter } from "@/lib/inventory/types";
import { STATUS_LABEL } from "@/lib/statusLabels";
import { PRICING_STANCE_FILTER_TOOLTIP } from "@/lib/uxCopy";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "ALIGNED", label: STATUS_LABEL.ALIGNED },
  { id: "OVER_MARKET", label: STATUS_LABEL.OVER_MARKET },
  { id: "UNDER_MARKET", label: STATUS_LABEL.UNDER_MARKET },
  { id: "NO_APPRAISAL", label: STATUS_LABEL.NO_APPRAISAL },
];

export interface FilterBarProps {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
  className?: string;
}

export function FilterBar({ value, onChange, className }: FilterBarProps) {
  return (
    <div
      className={cn(
        "inline-flex min-w-0 max-w-full flex-wrap items-center gap-1 rounded-2xl border border-border/70 bg-muted/40 p-1 shadow-inner",
        className
      )}
      role="tablist"
      aria-label="Filter by pricing stance"
    >
      {FILTERS.map(({ id, label }) => {
        const active = value === id;
        const tip = PRICING_STANCE_FILTER_TOOLTIP[id];
        const button = (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(id)}
            className={cn(
              "rounded-xl px-3.5 py-1.5 text-[13px] font-medium tracking-[-0.01em] transition-[color,background-color,box-shadow,transform] duration-premium ease-premium",
              active
                ? "bg-card text-foreground shadow-soft ring-1 ring-border/80"
                :               "text-muted-foreground hover:bg-muted/55 hover:text-foreground active:scale-[0.99]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            )}
          >
            {label}
          </button>
        );
        return (
          <Tooltip key={id} delayDuration={300}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent
              side="bottom"
              className="max-w-[min(18rem,calc(100vw-2rem))] border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-zinc-50 dark:bg-zinc-950"
            >
              {tip}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
