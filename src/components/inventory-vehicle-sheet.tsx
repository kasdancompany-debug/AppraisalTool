"use client";

import * as React from "react";
import type { EnrichedInventoryRow } from "@/lib/inventory/types";
import {
  formatInventoryDiffPercent,
  formatInventoryKm,
  formatInventoryMoney,
  formatInventoryMoneySigned,
  inventoryDiffDollarToneClass,
} from "@/lib/inventoryDisplayFormat";
import {
  buildValuationMetaLines,
  formatConfidenceLine,
  formatValuationConfidencePercent,
  formatValuationSourceLabel,
  hasValuationMeta,
} from "@/lib/valuationMetaCopy";
import {
  InventoryRecommendedActionBadge,
  InventoryStatusBadge,
} from "@/components/inventory-badges";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";

function DetailRow({
  label,
  children,
  mono,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-[minmax(0,7.5rem)_1fr] sm:gap-x-6 sm:gap-y-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {label}
      </dt>
      <dd
        className={cn(
          "min-w-0 text-[13px] leading-snug text-foreground/95",
          mono && "font-mono text-[12px] tracking-tight"
        )}
      >
        {children}
      </dd>
    </div>
  );
}

function SectionTitle({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      id={id}
      className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/90"
    >
      {children}
    </p>
  );
}

export type InventoryVehicleSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: EnrichedInventoryRow | null;
  index: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
};

export function InventoryVehicleSheet({
  open,
  onOpenChange,
  row,
  index,
  total,
  onPrevious,
  onNext,
}: InventoryVehicleSheetProps) {
  const canPrev = index > 0;
  const canNext = index < total - 1;

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t instanceof HTMLElement && t.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowDown" || (e.key === "j" && !e.metaKey && !e.ctrlKey)) {
        if (canNext) {
          e.preventDefault();
          onNext();
        }
      }
      if (e.key === "ArrowUp" || (e.key === "k" && !e.metaKey && !e.ctrlKey)) {
        if (canPrev) {
          e.preventDefault();
          onPrevious();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, canPrev, canNext, onNext, onPrevious]);

  const titleParts = React.useMemo(() => {
    if (!row) return { primary: "Vehicle", secondary: null as string | null };
    const y = row.year != null ? String(row.year) : null;
    const make = row.make?.trim() || null;
    const model = row.model?.trim() || null;
    const primary = [y, make, model].filter(Boolean).join(" ") || "Vehicle";
    const series = row.series?.trim();
    return {
      primary,
      secondary: series || null,
    };
  }, [row]);

  const valuationLines =
    row && hasValuationMeta(row) ? buildValuationMetaLines(row) : [];
  const confShort = row
    ? formatValuationConfidencePercent(row.valuationConfidence)
    : null;
  const confLine = row ? formatConfidenceLine(row.valuationConfidence) : null;
  const srcRaw = row?.valuationSource?.trim();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-hidden p-0 sm:max-w-lg"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <SheetHeader className="shrink-0 space-y-3 border-b border-border/60 bg-muted/[0.05] px-5 pb-4 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pr-10">
            <div className="min-w-0 flex-1 space-y-1">
              <SheetTitle className="text-[17px] font-semibold tracking-tight">
                {titleParts.primary}
              </SheetTitle>
              {titleParts.secondary ? (
                <SheetDescription className="text-[13px] text-muted-foreground">
                  {titleParts.secondary}
                </SheetDescription>
              ) : (
                <SheetDescription className="sr-only">
                  Vehicle details for desk review
                </SheetDescription>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                disabled={!canPrev}
                onClick={onPrevious}
                aria-label="Previous unit"
              >
                <ChevronUp className="h-4 w-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-lg"
                disabled={!canNext}
                onClick={onNext}
                aria-label="Next unit"
              >
                <ChevronDown className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </div>
          <p className="text-[12px] tabular-nums text-muted-foreground">
            {total > 0 ? (
              <>
                Unit <span className="font-medium text-foreground">{index + 1}</span> of{" "}
                <span className="font-medium text-foreground">{total}</span>
                <span className="text-muted-foreground/80"> · </span>
                <span className="text-muted-foreground/90">↑↓ or J/K to move</span>
              </>
            ) : null}
          </p>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {!row ? (
            <p className="text-sm text-muted-foreground">No row selected.</p>
          ) : (
            <div className="space-y-8">
              <section className="space-y-3" aria-labelledby="veh-identity">
                <SectionTitle id="veh-identity">Identification</SectionTitle>
                <dl className="space-y-3.5">
                  <DetailRow label="VIN" mono>
                    {row.vin?.trim() || "—"}
                  </DetailRow>
                  <DetailRow label="Year">{row.year ?? "—"}</DetailRow>
                  <DetailRow label="Make">{row.make ?? "—"}</DetailRow>
                  <DetailRow label="Model">{row.model ?? "—"}</DetailRow>
                  <DetailRow label="Series / Trim">
                    {row.series?.trim() || "—"}
                  </DetailRow>
                </dl>
              </section>

              <section className="space-y-3" aria-labelledby="veh-pricing">
                <SectionTitle id="veh-pricing">Pricing</SectionTitle>
                <dl className="space-y-3.5">
                  <DetailRow label="Price">
                    {formatInventoryMoney(row.price)}
                  </DetailRow>
                  <DetailRow label="Estimated value">
                    {formatInventoryMoney(row.appraisal)}
                  </DetailRow>
                  <DetailRow label="Diff $">
                    <span className={cn(inventoryDiffDollarToneClass(row.diffDollar))}>
                      {formatInventoryMoneySigned(row.diffDollar)}
                    </span>
                  </DetailRow>
                  <DetailRow label="Diff %">
                    {formatInventoryDiffPercent(row.diffPercent)}
                  </DetailRow>
                  <DetailRow label="Status">
                    <InventoryStatusBadge status={row.status} />
                  </DetailRow>
                  <DetailRow label="Recommended action">
                    <InventoryRecommendedActionBadge
                      action={row.recommendedAction}
                      density="panel"
                    />
                  </DetailRow>
                </dl>
              </section>

              <section className="space-y-3" aria-labelledby="veh-ops">
                <SectionTitle id="veh-ops">Lot & stock</SectionTitle>
                <dl className="space-y-3.5">
                  <DetailRow label="Lot location">
                    {row.location?.trim() || "—"}
                  </DetailRow>
                  <DetailRow label="Stock #" mono>
                    {row.unitId?.trim() || "—"}
                  </DetailRow>
                  <DetailRow label="Kilometers">
                    {formatInventoryKm(row.kilometers)}
                  </DetailRow>
                </dl>
              </section>

              {(srcRaw ||
                confShort ||
                valuationLines.length > 0 ||
                row.parseWarning) && (
                <section className="space-y-3" aria-labelledby="veh-valuation">
                  <SectionTitle id="veh-valuation">Valuation</SectionTitle>
                  <dl className="space-y-3.5">
                    <DetailRow label="Source">
                      {srcRaw ? formatValuationSourceLabel(srcRaw) : "—"}
                    </DetailRow>
                    <DetailRow label="Confidence">
                      {confShort ? (
                        <span>
                          {confShort}
                          {confLine ? (
                            <span className="mt-1 block text-[12px] font-normal text-muted-foreground">
                              {confLine}
                            </span>
                          ) : (
                            <span className="mt-1 block text-[12px] text-muted-foreground">
                              Directional estimate—verify against book and market.
                            </span>
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </DetailRow>
                  </dl>
                  {valuationLines.length > 0 ? (
                    <div className="rounded-xl border border-border/55 bg-muted/[0.04] px-3.5 py-3 ring-1 ring-black/[0.02]">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Notes
                      </p>
                      <div className="mt-2 space-y-2">
                        {valuationLines.map((line, i) => (
                          <p
                            key={i}
                            className={cn(
                              "text-[12px] leading-relaxed",
                              line.kind === "muted"
                                ? "text-muted-foreground"
                                : "text-foreground/90"
                            )}
                          >
                            {line.text}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {row.parseWarning ? (
                    <p className="text-[12px] leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                      {row.parseWarning}
                    </p>
                  ) : null}
                </section>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
