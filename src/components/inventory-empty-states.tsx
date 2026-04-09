import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

function EmptySurface({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-t border-border/45 bg-muted/[0.07] px-6 py-14 text-center sm:px-10",
        className
      )}
    >
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-5 h-px w-10 bg-border/80" aria-hidden />
        {children}
      </div>
    </div>
  );
}

/** Companion panel below the upload drop zone (no inventory loaded yet). */
export function InitialUploadAside({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mt-10 w-full rounded-2xl border border-border/70 bg-card/80 px-6 py-10 text-center shadow-soft ring-1 ring-black/[0.03] sm:px-10",
        className
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Import guidance
      </p>
      <p className="mt-3 text-base font-semibold tracking-tight text-foreground">
        Use your DMS or spreadsheet export
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Standard columns—VIN, year, make, model, mileage, price, stock #, lot—map
        automatically. No template configuration required.
      </p>
      <p className="mx-auto mt-5 max-w-md border-t border-border/50 pt-5 text-sm font-medium leading-snug text-foreground/90">
        Drop a file in the area above, or choose <span className="whitespace-nowrap">Browse</span>.
      </p>
    </div>
  );
}

export function InventoryEmptyFilterState({
  statusLabel,
  className,
}: {
  /** Human label for the active stance filter (e.g. Over Market). */
  statusLabel: string;
  className?: string;
}) {
  return (
    <EmptySurface className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Active filter
      </p>
      <p className="mt-2 text-base font-semibold tracking-tight text-foreground">
        No units in “{statusLabel}”
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        This import has no vehicles in that pricing stance right now.
      </p>
      <p className="mt-5 text-sm font-medium leading-snug text-foreground/90">
        Set the filter to <span className="font-medium">All</span> to see the full
        list, or confirm your export if this looks wrong.
      </p>
    </EmptySurface>
  );
}

export function InventoryEmptySearchState({
  onClearSearch,
  className,
}: {
  onClearSearch: () => void;
  className?: string;
}) {
  return (
    <EmptySurface className={cn("py-16", className)}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Search
      </p>
      <p className="mt-2 text-base font-semibold tracking-tight text-foreground">
        No matching units
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Try a shorter term, part of a VIN or stock number, or fewer words.
        Search applies within your current stance filter.
      </p>
      <div className="mt-6">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="font-medium"
          onClick={onClearSearch}
        >
          Clear search
        </Button>
        <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
          Clears the search box and shows all units for the current filter.
        </p>
      </div>
    </EmptySurface>
  );
}

export function AnalysisErrorCallout({
  message,
  variant = "analysis",
  className,
}: {
  message: string;
  /** `analysis`: valuation / network failure. `file`: parse, validation, or empty extract. */
  variant?: "analysis" | "file";
  className?: string;
}) {
  const title =
    variant === "analysis"
      ? "Analysis did not complete"
      : "File could not be processed";

  const footer =
    variant === "analysis" ? (
      <p className="border-t border-rose-200/80 pt-3 text-[13px] font-medium leading-snug text-rose-950/95 dark:border-rose-800/60 dark:text-rose-50/95">
        Check your connection, then try the same file again. If it persists,
        export a fresh unit list from your DMS or save as CSV and retry.
      </p>
    ) : (
      <p className="border-t border-rose-200/80 pt-3 text-[13px] font-medium leading-snug text-rose-950/95 dark:border-rose-800/60 dark:text-rose-50/95">
        Review the message above, adjust the file or columns, then upload again.
      </p>
    );

  return (
    <div
      className={cn(
        "rounded-2xl border border-rose-200/90 bg-rose-50/95 px-5 py-4 text-sm text-rose-950 shadow-soft ring-1 ring-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-50 dark:ring-rose-900/50",
        className
      )}
      role="alert"
    >
      <div className="flex gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300"
          strokeWidth={2}
          aria-hidden
        />
        <div className="min-w-0 space-y-2">
          <p className="font-semibold tracking-tight text-rose-950 dark:text-rose-50">
            {title}
          </p>
          <p className="leading-relaxed text-rose-900/95 dark:text-rose-100/95">
            {message}
          </p>
          {footer}
        </div>
      </div>
    </div>
  );
}
