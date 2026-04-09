"use client";

import * as React from "react";
import type { StatusFilter } from "@/lib/inventory/types";
import { cn } from "@/lib/utils";

export interface ReviewSnapshotProps {
  overMarket: number;
  underMarket: number;
  noAppraisal: number;
  /** When set, snapshot lines can apply the table filter */
  activeFilter?: StatusFilter;
  onSelectFilter?: (filter: StatusFilter) => void;
  className?: string;
}

type LineKey = "over" | "under" | "none";

function Line({
  count,
  children,
  filter,
  activeFilter,
  onSelectFilter,
  lineKey,
}: {
  count: number;
  children: React.ReactNode;
  filter: StatusFilter;
  activeFilter?: StatusFilter;
  onSelectFilter?: (filter: StatusFilter) => void;
  lineKey: LineKey;
}) {
  const interactive = Boolean(onSelectFilter) && count > 0;
  const active = activeFilter === filter;

  const body = (
    <>
      <span className="font-semibold tabular-nums text-foreground">{count}</span>
      {children}
    </>
  );

  if (!interactive) {
    return (
      <p
        className={cn(
          "flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[13px] leading-snug text-muted-foreground",
          count === 0 && "opacity-70"
        )}
      >
        {body}
      </p>
    );
  }

  return (
    <button
      type="button"
      disabled={count === 0}
      onClick={() => onSelectFilter?.(filter)}
      className={cn(
        "flex w-full max-w-full flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-lg px-1 py-1.5 text-left text-[13px] leading-snug transition-colors",
        "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0",
        "disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent",
        active && "bg-muted/45 text-foreground ring-1 ring-border/60"
      )}
      aria-current={active ? "true" : undefined}
      aria-label={
        lineKey === "over"
          ? `Show units that may need pricing review, ${count} units`
          : lineKey === "under"
            ? `Show units priced below estimated value, ${count} units`
            : `Show units that could not be evaluated, ${count} units`
      }
    >
      {body}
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
    <div
      className={cn(
        "rounded-2xl border border-border/70 bg-card/90 px-5 py-4 shadow-soft ring-1 ring-black/[0.03] sm:px-6 sm:py-5",
        className
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Review focus
      </p>
      {onSelectFilter ? (
        <p className="mt-1 text-[13px] text-muted-foreground">
          Quick read on where to focus—click a line or a summary card to filter
          the table.
        </p>
      ) : null}
      <ul className="mt-4 space-y-1 border-t border-border/50 pt-4">
        <li>
          <Line
            lineKey="over"
            count={overMarket}
            filter="OVER_MARKET"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
          >
            <span>
              {" "}
              {overMarket === 1
                ? "unit priced above estimate—review list price"
                : "units priced above estimate—review list pricing"}
            </span>
          </Line>
        </li>
        <li>
          <Line
            lineKey="under"
            count={underMarket}
            filter="UNDER_MARKET"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
          >
            <span>
              {" "}
              {underMarket === 1
                ? "unit appears priced below estimated value"
                : "units appear priced below estimated value"}
            </span>
          </Line>
        </li>
        <li>
          <Line
            lineKey="none"
            count={noAppraisal}
            filter="NO_APPRAISAL"
            activeFilter={activeFilter}
            onSelectFilter={onSelectFilter}
          >
            <span>
              {" "}
              {noAppraisal === 1
                ? "unit without a reliable estimate"
                : "units without a reliable estimate"}
            </span>
          </Line>
        </li>
      </ul>
    </div>
  );
}
