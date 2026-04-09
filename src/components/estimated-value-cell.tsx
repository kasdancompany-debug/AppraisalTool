"use client";

import type { EnrichedInventoryRow } from "@/lib/inventory/types";
import { formatInventoryMoney } from "@/lib/inventoryDisplayFormat";
import {
  buildValuationMetaLines,
  hasValuationMeta,
} from "@/lib/valuationMetaCopy";
import { TableCell } from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Info } from "lucide-react";

export function EstimatedValueCell({
  row,
  className,
}: {
  row: EnrichedInventoryRow;
  className?: string;
}) {
  const showMeta = hasValuationMeta(row);
  const lines = showMeta ? buildValuationMetaLines(row) : [];

  return (
    <TableCell
      className={cn(
        "text-right tabular-nums text-foreground/90 align-middle",
        className
      )}
    >
      <div className="flex items-center justify-end gap-1.5">
        <span>{formatInventoryMoney(row.appraisal)}</span>
        {showMeta && lines.length > 0 ? (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <button
                type="button"
                className={cn(
                  "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                  "text-muted-foreground/65 transition-colors",
                  "hover:bg-muted/60 hover:text-muted-foreground",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
                )}
                aria-label="How this estimate was produced"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <Info className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="left"
              align="end"
              className="max-w-[min(20rem,calc(100vw-2rem))] space-y-2 px-3 py-2.5 text-left text-[12px] leading-snug"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Estimate details
              </p>
              <div className="space-y-2">
                {lines.map((line, i) => (
                  <p
                    key={i}
                    className={cn(
                      line.kind === "muted"
                        ? "text-muted-foreground"
                        : "text-foreground"
                    )}
                  >
                    {line.text}
                  </p>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>
    </TableCell>
  );
}
