"use client";

import * as React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { EnrichedInventoryRow } from "@/lib/inventory/types";
import type { SortableColumn, SortDirection } from "@/lib/inventoryTableQuery";
import {
  formatInventoryDiffPercent,
  formatInventoryKm,
  formatInventoryMoney,
  formatInventoryMoneySigned,
  inventoryDiffDollarToneClass,
} from "@/lib/inventoryDisplayFormat";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { inventoryRowToneClass } from "@/lib/inventoryRowTone";
import { STATUS_LABEL } from "@/lib/statusLabels";
import {
  DIFF_PERCENT_COLUMN_TOOLTIP,
  ESTIMATED_VALUE_TOOLTIP,
} from "@/lib/uxCopy";
import {
  InventoryRecommendedActionBadge,
  InventoryStatusBadge,
} from "@/components/inventory-badges";
import { EstimatedValueCell } from "@/components/estimated-value-cell";
import { InventoryTableHeaderLabel } from "@/components/inventory-table-header-label";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Info,
} from "lucide-react";

const COLS = 13;
const ROW_HEIGHT = 52;
const VIRTUAL_OVERSCAN = 10;

/** Keeps header/body columns aligned; min-width preserves horizontal scroll feel */
const COLGROUP = (
  <colgroup>
    <col className="min-w-[128px]" style={{ width: "10%" }} />
    <col className="min-w-[52px]" style={{ width: "4%" }} />
    <col className="min-w-[72px]" style={{ width: "7%" }} />
    <col className="min-w-[88px]" style={{ width: "7%" }} />
    <col className="min-w-[100px]" style={{ width: "7%" }} />
    <col className="min-w-[88px]" style={{ width: "8%" }} />
    <col className="min-w-[96px]" style={{ width: "8%" }} />
    <col className="min-w-[88px]" style={{ width: "8%" }} />
    <col className="min-w-[72px]" style={{ width: "7%" }} />
    <col className="min-w-[108px]" style={{ width: "7%" }} />
    <col className="min-w-[128px]" style={{ width: "8%" }} />
    <col className="min-w-[118px]" style={{ width: "8%" }} />
    <col className="min-w-[112px]" style={{ width: "8%" }} />
  </colgroup>
);

const STICKY_TH =
  "sticky top-0 z-20 border-b border-border/70 bg-card/90 shadow-[0_1px_0_0_hsl(var(--border))] backdrop-blur-md supports-[backdrop-filter]:bg-card/78";

function StockNumberCell({ value }: { value: string | null }) {
  const [copied, setCopied] = React.useState(false);
  const display = value?.trim() ?? "";
  if (!display) {
    return <span className="text-muted-foreground">—</span>;
  }
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(display);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={`Copy stock number ${display}`}
      className={cn(
        "group inline-flex max-w-full min-w-0 items-center gap-1 rounded-md px-1 py-0.5 text-left font-mono text-[12px]",
        "text-foreground/90 transition-colors hover:bg-muted/75",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
      )}
      title="Click to copy stock number"
    >
      <span className="min-w-0 flex-1 truncate">{display}</span>
      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
        {copied ? (
          <Check
            className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
            strokeWidth={2.5}
            aria-hidden
          />
        ) : (
          <Copy
            className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-80 group-focus-visible:opacity-80"
            strokeWidth={2}
            aria-hidden
          />
        )}
      </span>
    </button>
  );
}

function SortableHead({
  label,
  column,
  sortColumn,
  sortDirection,
  onSort,
  align = "left",
  infoTooltip,
}: {
  label: string;
  column: SortableColumn;
  sortColumn: SortableColumn | null;
  sortDirection: SortDirection;
  onSort: (c: SortableColumn) => void;
  align?: "left" | "right";
  infoTooltip?: string;
}) {
  const active = sortColumn === column;
  const Icon = !active
    ? ArrowUpDown
    : sortDirection === "desc"
      ? ArrowDown
      : ArrowUp;

  const sortLabel = active
    ? sortDirection === "asc"
      ? `Sorted ascending by ${label}. Activate to sort descending.`
      : `Sorted descending by ${label}. Activate to sort ascending.`
    : `Sort by ${label}`;

  return (
    <TableHead
      className={cn(STICKY_TH, "p-0")}
      scope="col"
      aria-sort={
        active
          ? sortDirection === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <div
        className={cn(
          "flex h-12 min-w-0 items-stretch",
          align === "right" && "justify-end"
        )}
      >
        <button
          type="button"
          aria-label={sortLabel}
          onClick={() => onSort(column)}
          className={cn(
            "group flex min-w-0 flex-1 items-center gap-1.5 px-4 text-[12px] font-semibold tracking-tight transition-colors",
            align === "right" && "justify-end text-right",
            align === "left" && "justify-start text-left",
            "text-muted-foreground hover:bg-muted/35 hover:text-foreground",
            active &&
              "text-foreground shadow-[inset_0_-2px_0_0_hsl(var(--primary)/0.42)]",
            infoTooltip && "pr-1"
          )}
        >
          <div
            className={cn(
              "min-w-0 flex-1 overflow-hidden",
              align === "right" && "text-right"
            )}
          >
            <InventoryTableHeaderLabel
              text={label}
              className={cn(
                "text-[12px] font-semibold text-muted-foreground group-hover:text-foreground",
                active && "text-foreground"
              )}
            />
          </div>
          <Icon
            className={cn(
              "h-3.5 w-3.5 shrink-0 transition-opacity",
              active
                ? "text-primary opacity-100"
                : "opacity-[0.28] text-muted-foreground"
            )}
            aria-hidden
          />
        </button>
        {infoTooltip ? (
          <div className="flex shrink-0 items-center pr-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "rounded-md p-1 text-muted-foreground transition-colors",
                    "hover:bg-muted/45 hover:text-foreground",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
                  )}
                  aria-label="About Estimated Value"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <Info className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="end" className="text-left">
                {infoTooltip}
              </TooltipContent>
            </Tooltip>
          </div>
        ) : null}
      </div>
    </TableHead>
  );
}

function InventoryCells({ row }: { row: EnrichedInventoryRow }) {
  return (
    <>
      <TableCell className="font-mono text-[12px] text-foreground/95">
        {row.vin ?? "—"}
      </TableCell>
      <TableCell className="tabular-nums text-foreground/90">
        {row.year ?? "—"}
      </TableCell>
      <TableCell className="font-medium text-foreground/95">
        {row.make ?? "—"}
      </TableCell>
      <TableCell className="text-foreground/90">{row.model ?? "—"}</TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">
        {formatInventoryKm(row.kilometers)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-semibold text-foreground">
        {formatInventoryMoney(row.price)}
      </TableCell>
      <EstimatedValueCell row={row} />
      <TableCell
        className={cn(
          "text-right tabular-nums font-medium",
          inventoryDiffDollarToneClass(row.diffDollar)
        )}
      >
        {formatInventoryMoneySigned(row.diffDollar)}
      </TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">
        {formatInventoryDiffPercent(row.diffPercent)}
      </TableCell>
      <TableCell>
        <InventoryStatusBadge status={row.status} />
      </TableCell>
      <TableCell className="align-middle">
        <InventoryRecommendedActionBadge action={row.recommendedAction} />
      </TableCell>
      <TableCell
        className="max-w-[160px] truncate text-muted-foreground align-middle"
        title={row.location ?? ""}
      >
        {row.location ?? "—"}
      </TableCell>
      <TableCell className="align-middle">
        <StockNumberCell value={row.unitId} />
      </TableCell>
    </>
  );
}

export interface ResultsTableProps {
  rows: EnrichedInventoryRow[];
  sortColumn: SortableColumn | null;
  sortDirection: SortDirection;
  onSort: (column: SortableColumn) => void;
  className?: string;
  /** When true, omit outer rounded card (e.g. wrapped by parent toolbar card) */
  embedded?: boolean;
  /** Index is the row’s position in the `rows` prop (same order as search/filter/sort). */
  onRowSelect?: (row: EnrichedInventoryRow, index: number) => void;
  /** Index into `rows` for the open vehicle detail panel. */
  selectedRowIndex?: number | null;
}

export function ResultsTable({
  rows,
  sortColumn,
  sortDirection,
  onSort,
  className,
  embedded = false,
  onRowSelect,
  selectedRowIndex = null,
}: ResultsTableProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: VIRTUAL_OVERSCAN,
  });

  const vItems = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();
  const paddingTop = vItems.length > 0 ? vItems[0].start : 0;
  const paddingBottom =
    vItems.length > 0 ? totalSize - vItems[vItems.length - 1].end : 0;

  const table = (
    <Table
      scrollRef={scrollRef}
      containerClassName="max-h-[min(70vh,min(780px,85dvh))]"
      className="min-w-[1100px] table-fixed"
    >
      {COLGROUP}
      <TableHeader>
        <TableRow className="border-0 hover:bg-transparent hover:shadow-none">
          <TableHead className={cn(STICKY_TH, "min-w-[128px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="VIN"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
          <SortableHead
            label="Year"
            column="year"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <TableHead className={cn(STICKY_TH, "min-w-[72px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="Make"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
          <TableHead className={cn(STICKY_TH, "min-w-[88px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="Model"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
          <SortableHead
            label="Kilometers"
            column="kilometers"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
            align="right"
          />
          <SortableHead
            label="Price"
            column="price"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
            align="right"
          />
          <SortableHead
            label="Estimated Value"
            column="appraisal"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
            align="right"
            infoTooltip={ESTIMATED_VALUE_TOOLTIP}
          />
          <SortableHead
            label="Diff $"
            column="diffDollar"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
            align="right"
          />
          <SortableHead
            label="Diff %"
            column="diffPercent"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
            align="right"
            infoTooltip={DIFF_PERCENT_COLUMN_TOOLTIP}
          />
          <TableHead className={cn(STICKY_TH, "min-w-[108px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="Status"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
          <SortableHead
            label="Recommended Action"
            column="recommendedAction"
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSort={onSort}
          />
          <TableHead className={cn(STICKY_TH, "min-w-[118px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="Lot Location"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
          <TableHead className={cn(STICKY_TH, "min-w-[112px] p-0")} scope="col">
            <div className="flex h-12 items-center px-4">
              <InventoryTableHeaderLabel
                text="Stock #"
                className="text-[12px] font-semibold tracking-tight text-muted-foreground"
              />
            </div>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {paddingTop > 0 ? (
          <TableRow
            aria-hidden
            className="pointer-events-none h-0 border-0 hover:shadow-none"
          >
            <TableCell
              colSpan={COLS}
              className="h-0 border-0 p-0"
              style={{ height: paddingTop }}
            />
          </TableRow>
        ) : null}
        {vItems.map((vi) => {
          const row = rows[vi.index];
          const selected = selectedRowIndex === vi.index;
          return (
            <TableRow
              key={`${row.sourceRowIndex}-${row.vin ?? vi.index}`}
              data-appraisal-status={row.status}
              data-selected={selected ? "true" : undefined}
              className={cn(
                inventoryRowToneClass(row.status, vi.index),
                "border-border/30",
                onRowSelect &&
                  "cursor-pointer transition-colors hover:bg-muted/25",
                selected &&
                  "bg-muted/30 ring-1 ring-inset ring-primary/20 hover:bg-muted/35"
              )}
              style={{ height: vi.size }}
              onClick={
                onRowSelect
                  ? () => {
                      onRowSelect(row, vi.index);
                    }
                  : undefined
              }
            >
              <InventoryCells row={row} />
            </TableRow>
          );
        })}
        {paddingBottom > 0 ? (
          <TableRow
            aria-hidden
            className="pointer-events-none h-0 border-0 hover:shadow-none"
          >
            <TableCell
              colSpan={COLS}
              className="h-0 border-0 p-0"
              style={{ height: paddingBottom }}
            />
          </TableRow>
        ) : null}
      </TableBody>
    </Table>
  );

  if (embedded) {
    return (
      <div className={cn("min-w-0 bg-card", className)}>{table}</div>
    );
  }

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft ring-1 ring-black/[0.03]",
        className
      )}
    >
      {table}
    </div>
  );
}
