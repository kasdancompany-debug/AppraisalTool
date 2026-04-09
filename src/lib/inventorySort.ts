import type { EnrichedInventoryRow } from "@/lib/inventory/types";

/** Columns exposed as sortable in the inventory results table */
export type SortableColumn =
  | "year"
  | "kilometers"
  | "price"
  | "appraisal"
  | "diffDollar"
  | "diffPercent"
  | "recommendedAction";

export type SortDirection = "asc" | "desc";

function finiteNumber(n: unknown): number | null {
  if (n == null) return null;
  if (typeof n === "number" && Number.isFinite(n)) return n;
  return null;
}

/**
 * Numeric fields used for sorting (excludes recommendedAction).
 * Each maps to a comparable scalar; invalid values become null.
 */
function getNumericSortKey(
  row: EnrichedInventoryRow,
  column: Exclude<SortableColumn, "recommendedAction">
): number | null {
  switch (column) {
    case "year":
      return finiteNumber(row.year);
    case "kilometers":
      return finiteNumber(row.kilometers);
    case "price":
      return finiteNumber(row.price);
    case "appraisal":
      return finiteNumber(row.appraisal);
    case "diffDollar":
      return finiteNumber(row.diffDollar);
    case "diffPercent":
      return finiteNumber(row.diffPercent);
  }
}

/**
 * Missing or non-finite numbers sort after all valid values in both directions
 * so “empty” rows stay at the bottom and behavior is easy to explain.
 */
function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: SortDirection
): number {
  const aMiss = a == null;
  const bMiss = b == null;
  if (aMiss && bMiss) return 0;
  if (aMiss) return 1;
  if (bMiss) return -1;
  const cmp = a! - b!;
  return direction === "asc" ? cmp : -cmp;
}

/**
 * Recommended action: empty/missing sorts last (same idea as numeric nulls).
 */
function compareRecommendedAction(
  a: string | null | undefined,
  b: string | null | undefined,
  direction: SortDirection
): number {
  const sa = (a ?? "").trim();
  const sb = (b ?? "").trim();
  const aEmpty = sa === "";
  const bEmpty = sb === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  const cmp = sa.localeCompare(sb, "en-CA", { sensitivity: "base" });
  return direction === "asc" ? cmp : -cmp;
}

/**
 * Stable, predictable sort for inventory rows.
 * Tie-breakers: `sourceRowIndex`, then original array index (guards duplicate indices).
 */
export function sortInventoryRows(
  rows: EnrichedInventoryRow[],
  column: SortableColumn | null,
  direction: SortDirection
): EnrichedInventoryRow[] {
  if (!column || rows.length <= 1) return rows;

  const indexed = rows.map((row, index) => ({ row, index }));

  indexed.sort((A, B) => {
    let cmp: number;
    if (column === "recommendedAction") {
      cmp = compareRecommendedAction(
        A.row.recommendedAction,
        B.row.recommendedAction,
        direction
      );
    } else {
      const ka = getNumericSortKey(A.row, column);
      const kb = getNumericSortKey(B.row, column);
      cmp = compareNullableNumbers(ka, kb, direction);
    }
    if (cmp !== 0) return cmp;

    const bySource = A.row.sourceRowIndex - B.row.sourceRowIndex;
    if (bySource !== 0) return bySource;
    return A.index - B.index;
  });

  return indexed.map((x) => x.row);
}
