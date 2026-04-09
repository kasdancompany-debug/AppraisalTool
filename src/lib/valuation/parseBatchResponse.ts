import type { BatchValuationResponse } from "@/lib/valuation/types";

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/**
 * Ensures the analyze API returned a usable shape before merging into UI state.
 */
export function parseBatchValuationResponse(
  data: unknown
): BatchValuationResponse | null {
  if (!isRecord(data)) return null;
  if (!Array.isArray(data.rows)) return null;
  if (!isRecord(data.meta)) return null;
  const m = data.meta;
  if (typeof m.providerId !== "string") return null;
  if (typeof m.durationMs !== "number" || !Number.isFinite(m.durationMs)) {
    return null;
  }
  if (typeof m.failedRowCount !== "number" || !Number.isFinite(m.failedRowCount)) {
    return null;
  }
  if (
    typeof m.fallbackRowCount !== "number" ||
    !Number.isFinite(m.fallbackRowCount)
  ) {
    return null;
  }
  if (!isRecord(data.summary)) return null;
  const s = data.summary as Record<string, unknown>;
  for (const k of [
    "total",
    "aligned",
    "overMarket",
    "underMarket",
    "noAppraisal",
  ] as const) {
    const v = s[k];
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
  }
  const batchWarning = data.batchWarning;
  if (
    batchWarning !== undefined &&
    batchWarning !== null &&
    typeof batchWarning !== "string"
  ) {
    return null;
  }
  return data as BatchValuationResponse;
}
