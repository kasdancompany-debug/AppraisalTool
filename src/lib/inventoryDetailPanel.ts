/**
 * Keeps the vehicle detail panel index aligned with the visible row list
 * when filters, search, or sort change length or order.
 */
export function clampDetailIndexToList(
  index: number | null,
  listLength: number
): number | null {
  if (index == null) return null;
  if (!Number.isFinite(index) || index < 0) return null;
  if (listLength <= 0) return null;
  return Math.min(index, listLength - 1);
}
