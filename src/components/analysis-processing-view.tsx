"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type AnalysisPhase = "parsing" | "valuing";

function skeletonBlock(className?: string) {
  return (
    <div
      className={cn(
        "rounded-md bg-muted/55 ring-1 ring-border/40",
        className
      )}
      aria-hidden
    />
  );
}

function SummaryCardsSkeleton() {
  return (
    <div
      className="grid min-h-[124px] min-w-0 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
      aria-hidden
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft ring-1 ring-black/[0.03]"
        >
          <div className="h-1 w-full bg-muted/50" />
          <div className="flex items-start gap-4 p-6">
            {skeletonBlock("h-12 w-12 shrink-0 rounded-xl")}
            <div className="min-w-0 flex-1 space-y-3 pt-0.5">
              {skeletonBlock("h-3 w-24")}
              {skeletonBlock("h-9 w-16 max-w-full")}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TableAreaSkeleton() {
  const rows = 9;
  return (
    <div
      className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft ring-1 ring-black/[0.03]"
      aria-hidden
    >
      <div className="border-b border-border/60 bg-muted/[0.06] px-4 py-4 lg:px-6 lg:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            {skeletonBlock("h-3 w-28")}
            {skeletonBlock("h-4 max-w-md")}
            <div className="flex flex-wrap gap-2">
              {skeletonBlock("h-8 w-[4.5rem] rounded-lg")}
              {skeletonBlock("h-8 w-[4.5rem] rounded-lg")}
              {skeletonBlock("h-8 w-[4.5rem] rounded-lg")}
              {skeletonBlock("h-8 w-[4.5rem] rounded-lg")}
              {skeletonBlock("h-8 w-[4.5rem] rounded-lg")}
            </div>
            {skeletonBlock("h-3 max-w-xl")}
          </div>
          <div className="w-full shrink-0 space-y-2 lg:max-w-sm">
            {skeletonBlock("h-3 w-24")}
            {skeletonBlock("h-10 w-full rounded-xl")}
          </div>
        </div>
      </div>
      <div className="border-b border-border/50 bg-muted/[0.04] px-2">
        <div className="flex gap-2 overflow-hidden py-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-8 min-w-[4.5rem] shrink-0">
              {skeletonBlock("h-full w-full rounded-md")}
            </div>
          ))}
        </div>
      </div>
      <div className="min-h-[min(52vh,520px)] bg-card px-2 pb-2 pt-0">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="flex items-center gap-2 border-b border-border/30 py-3 last:border-0"
          >
            {skeletonBlock("h-4 min-w-[100px] flex-[1.1]")}
            {skeletonBlock("h-4 w-10 shrink-0")}
            {skeletonBlock("h-4 min-w-[52px] flex-[0.6]")}
            {skeletonBlock("h-4 min-w-[72px] flex-[0.7]")}
            {skeletonBlock("h-4 min-w-[56px] flex-[0.5] max-md:hidden")}
            {skeletonBlock("h-4 w-16 shrink-0 max-lg:hidden")}
            {skeletonBlock("h-4 w-16 shrink-0")}
            {skeletonBlock("h-4 w-14 shrink-0 max-sm:hidden")}
            {skeletonBlock("h-6 w-[4.5rem] shrink-0 rounded-md")}
          </div>
        ))}
      </div>
    </div>
  );
}

function IndeterminateBar() {
  return (
    <div
      className="h-0.5 w-full max-w-xl overflow-hidden rounded-full bg-muted/80"
      role="progressbar"
      aria-valuetext="Processing"
      aria-label="Analysis in progress"
    >
      <div className="h-full w-1/3 rounded-full bg-primary/45 animate-indeterminate" />
    </div>
  );
}

const VALUING_HINTS = [
  "Valuation runs server-side; data stays in this browser session unless you export.",
  "Large files may take up to a minute—safe to leave this tab open.",
  "Rows need complete vehicle and pricing fields for a reliable estimate.",
] as const;

export interface AnalysisProcessingViewProps {
  phase: AnalysisPhase;
  /** Set after parse completes; used for scale-appropriate copy */
  rowCount: number | null;
  className?: string;
}

export function AnalysisProcessingView({
  phase,
  rowCount,
  className,
}: AnalysisProcessingViewProps) {
  const [hintIndex, setHintIndex] = React.useState(0);

  React.useEffect(() => {
    if (phase !== "valuing") return;
    const id = window.setInterval(() => {
      setHintIndex((i) => (i + 1) % VALUING_HINTS.length);
    }, 10000);
    return () => window.clearInterval(id);
  }, [phase]);

  const primary =
    phase === "parsing"
      ? "Reading file and validating columns…"
      : "Valuing inventory…";

  const secondary = (() => {
    if (phase === "parsing") {
      return "Checking headers and row structure. Large spreadsheets may take a moment to read locally.";
    }
    const liveSampleLine =
      "Checking live market values for a limited sample, then completing the rest with fallback pricing logic.";
    if (rowCount != null && rowCount > 0) {
      const n = rowCount.toLocaleString("en-CA");
      const scale =
        rowCount >= 500
          ? `Processing ${n} units—usually well under a minute for the full pass.`
          : rowCount >= 300
            ? `Processing ${n} units.`
            : `Preparing estimates for ${n} units.`;
      return `${liveSampleLine} ${scale}`;
    }
    return `${liveSampleLine} Finishing the rest in parallel.`;
  })();

  const largeFile = rowCount != null && rowCount >= 300;

  return (
    <section
      className={cn(
        "space-y-10 animate-in fade-in duration-500",
        className
      )}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flex min-h-[4.5rem] flex-col gap-6 border-b border-border/60 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Overview
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
            {primary}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {secondary}
          </p>
          {largeFile && phase === "valuing" ? (
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground/90">
              Tip: avoid closing this tab until processing finishes—your file
              is not re-uploaded if you refresh.
            </p>
          ) : null}
          <div className="mt-5">
            <IndeterminateBar />
          </div>
        </div>
        <div className="flex min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="flex flex-wrap justify-end gap-2 opacity-40">
            <div className="h-9 w-[7.5rem] rounded-md bg-muted/60 ring-1 ring-border/50" />
            <div className="h-9 w-[7.5rem] rounded-md bg-muted/60 ring-1 ring-border/50" />
            <div className="h-9 w-[8.5rem] rounded-md bg-muted/60 ring-1 ring-border/50" />
          </div>
          <div className="h-4 w-36 rounded-md bg-muted/50 sm:text-right" />
        </div>
      </div>

      {phase === "valuing" ? (
        <p
          key={hintIndex}
          className="max-w-3xl text-[12px] leading-relaxed text-muted-foreground/90 transition-opacity duration-300"
        >
          {VALUING_HINTS[hintIndex]}
        </p>
      ) : (
        <p className="max-w-3xl text-[12px] leading-relaxed text-muted-foreground/90">
          Parsing runs entirely in your browser before any valuation request is
          sent.
        </p>
      )}

      <SummaryCardsSkeleton />

      <TableAreaSkeleton />
    </section>
  );
}
