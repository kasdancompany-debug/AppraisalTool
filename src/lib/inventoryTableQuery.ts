import type { EnrichedInventoryRow } from "@/lib/inventory/types";

export type {
  SortableColumn,
  SortDirection,
} from "@/lib/inventorySort";
export {
  sortInventoryRows,
  sortInventoryRows as sortRows,
} from "@/lib/inventorySort";

function searchableHaystack(row: EnrichedInventoryRow): string {
  return [
    row.vin,
    row.make,
    row.model,
    row.series,
    row.unitId,
    row.location,
    row.recommendedAction,
  ]
    .map((x) => (x == null ? "" : String(x).trim()))
    .filter((s) => s !== "")
    .join(" ")
    .toLowerCase();
}

/**
 * Each whitespace-separated token must appear somewhere in the combined fields (order-independent).
 */
export function filterRowsBySearch(
  rows: EnrichedInventoryRow[],
  query: string
): EnrichedInventoryRow[] {
  const raw = query.trim().toLowerCase();
  if (!raw) return rows;
  const tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return rows;

  return rows.filter((row) => {
    const hay = searchableHaystack(row);
    return tokens.every((t) => hay.includes(t));
  });
}
