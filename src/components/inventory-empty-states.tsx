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
        "border-t border-border/45 bg-muted/[0.07] px-6 py-11 text-center sm:px-10",
        className
      )}
    >
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-4 h-px w-10 bg-border/80" aria-hidden />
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
        "pp-glass-sheen mt-8 w-full rounded-2xl border border-border/48 bg-card/[0.88] px-6 py-8 text-center shadow-[0_0_0_1px_hsl(0_0%_100%/0.07),var(--shadow-soft)] ring-1 ring-black/[0.025] backdrop-blur-sm supports-[backdrop-filter]:bg-card/[0.84] sm:px-10 dark:border-border/55 dark:bg-card/[0.74] dark:shadow-[0_0_0_1px_hsl(0_0%_100%/0.04),0_1px_2px_hsl(0_0%_0%/0.18),0_8px_24px_-4px_hsl(0_0%_0%/0.26)] dark:ring-white/[0.04] dark:supports-[backdrop-filter]:bg-card/[0.68]",
        className
      )}
    >
      <p className="pp-micro-label">Import guidance</p>
      <p className="pp-heading-panel mt-2.5">
        Use your DMS or spreadsheet export
      </p>
      <p className="pp-copy-subtitle mx-auto mt-2 max-w-md">
        Standard columns—VIN, year, make, model, mileage, price, stock #, lot—map
        automatically. No template configuration required.
      </p>
      <p className="mx-auto mt-4 max-w-md border-t border-border/50 pt-4 text-[13px] font-medium leading-snug tracking-[-0.01em] text-foreground/90">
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
      <p className="pp-micro-label">Active filter</p>
      <p className="pp-heading-panel mt-2">
        No units in “{statusLabel}”
      </p>
      <p className="pp-copy-subtitle mt-2">
        This import has no vehicles in that pricing stance right now.
      </p>
      <p className="mt-4 text-sm font-medium leading-snug text-foreground/90">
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
    <EmptySurface className={cn("py-12", className)}>
      <p className="pp-micro-label">Search</p>
      <p className="pp-heading-panel mt-2">
        No matching units
      </p>
      <p className="pp-copy-subtitle mt-2">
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
        <p className="pp-copy-subtitle mt-3">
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
          <p className="text-[15px] font-semibold tracking-[-0.018em] text-rose-950 dark:text-rose-50">
            {title}
          </p>
          <p className="text-[13px] font-normal leading-[1.62] text-rose-900/95 dark:text-rose-100/95">
            {message}
          </p>
          {footer}
        </div>
      </div>
    </div>
  );
}
