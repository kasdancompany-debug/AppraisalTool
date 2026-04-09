"use client";

import * as React from "react";
import Image from "next/image";
import { PricePulseWordmark } from "@/components/price-pulse-wordmark";
import { formatSessionTimestamp } from "@/components/session-meta-strip";
import { PRICEPULSE_HERO_SUBTITLE } from "@/lib/uxCopy";
import { cn } from "@/lib/utils";
import type { AnalysisSessionMeta } from "@/lib/analysisStorage";

type AppContextPayload = {
  valuationMode: string;
  dataSourceStatus: string;
};

function MetaItem({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="pp-meta-key">{label}</dt>
      <dd
        className={cn(
          "mt-1 text-[13px] font-medium leading-[1.45] tracking-[-0.012em] text-foreground",
          valueClassName
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export interface PricePulseHeroProps {
  sessionMeta: AnalysisSessionMeta | null;
  /** Current import row count when a session is active */
  unitsCount: number | null;
  loading: boolean;
  actions?: React.ReactNode;
  className?: string;
}

export function PricePulseHero({
  sessionMeta,
  unitsCount,
  loading,
  actions,
  className,
}: PricePulseHeroProps) {
  const [dataSource, setDataSource] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/app-context", { cache: "no-store" });
        if (!res.ok) throw new Error("bad status");
        const data = (await res.json()) as AppContextPayload;
        if (!cancelled && typeof data.dataSourceStatus === "string") {
          setDataSource(data.dataSourceStatus);
        }
      } catch {
        if (!cancelled) setDataSource(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const lastAnalysis =
    sessionMeta?.analyzedAt ?? sessionMeta?.persistedAt ?? null;
  const lastAnalysisDisplay =
    lastAnalysis != null
      ? formatSessionTimestamp(lastAnalysis)
      : "—";

  const unitsDisplay =
    loading && unitsCount == null
      ? "—"
      : unitsCount != null && unitsCount > 0
        ? unitsCount.toLocaleString("en-CA")
        : "—";

  const sourceDisplay = dataSource ?? "—";

  return (
    <header
      className={cn(
        "mx-auto mb-9 w-full max-w-[1440px] lg:mb-10",
        className
      )}
    >
      <div
        className={cn(
          "pp-glass-sheen rounded-3xl border border-border/50 bg-card/[0.72] shadow-sm ring-1 ring-black/[0.03] ring-offset-0",
          "backdrop-blur-md supports-[backdrop-filter]:bg-card/[0.68]",
          "shadow-[0_0_0_1px_hsl(0_0%_100%/0.08),0_1px_2px_hsl(var(--foreground)/0.04)]",
          "dark:border-border/55 dark:bg-card/[0.62] dark:shadow-[0_0_0_1px_hsl(0_0%_100%/0.04),0_1px_2px_hsl(0_0%_0%/0.2)] dark:supports-[backdrop-filter]:bg-card/[0.58]",
          "transition-[box-shadow,border-color,background-color] duration-premium ease-premium"
        )}
      >
        <div className="px-5 py-6 sm:px-7 sm:py-7 lg:px-9 lg:py-8">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-stretch lg:justify-between lg:gap-10">
            <div className="min-w-0 flex-1 space-y-3.5">
              <div className="flex flex-col items-center gap-3 sm:items-start">
                <p className="pp-micro-label-eyebrow inline-flex shrink-0 items-center justify-center rounded-md border border-border/70 bg-background/70 px-2.5 py-1">
                  Internal · Sault Nissan
                </p>
                <h1 className="m-0 flex items-center justify-center gap-2.5 sm:justify-start sm:gap-3">
                  <Image
                    src="/pricepulse-logo.png"
                    alt=""
                    width={176}
                    height={176}
                    priority
                    className="h-11 w-11 shrink-0 object-contain sm:h-12 sm:w-12"
                    aria-hidden
                  />
                  <PricePulseWordmark as="span" />
                </h1>
              </div>
              <p className="pp-copy-subtitle mx-auto max-w-xl text-center sm:mx-0 sm:text-left">
                {PRICEPULSE_HERO_SUBTITLE}
              </p>
            </div>

            <div
              className={cn(
                "flex min-w-0 flex-col gap-5 lg:w-[min(100%,17.5rem)] lg:shrink-0 lg:border-l lg:border-border/45 lg:pl-10"
              )}
            >
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-1 lg:gap-y-3.5">
                <MetaItem
                  label="Last analysis"
                  value={lastAnalysisDisplay}
                  valueClassName="tabular-nums font-normal text-foreground/95"
                />
                <MetaItem
                  label="Data source"
                  value={sourceDisplay}
                  valueClassName="text-foreground/95"
                />
                <MetaItem
                  label="Units processed"
                  value={unitsDisplay}
                  valueClassName="tabular-nums"
                />
              </dl>
              {actions ? (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 sm:justify-start lg:justify-end">
                  {actions}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
