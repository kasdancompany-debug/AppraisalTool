import type {
  EnrichedInventoryRow,
  NormalizedInventoryRow,
} from "@/lib/inventory/types";
import type { ValuationProvider, BatchValuationResponse } from "@/lib/valuation/types";
import {
  hasCoreFieldsForAppraisal,
  normalizedRowToValuationRequest,
} from "@/lib/valuation/eligibility";
import { mockValuationProvider } from "@/lib/valuation/providers/mockValuationProvider";
import { recommendedActionForStatus } from "@/lib/inventory/recommendedAction";
import { parseBatchValuationResponse } from "@/lib/valuation/parseBatchResponse";

/**
 * Apply valuation to one normalized row (in-process). Used by mock executor and tests.
 */
export function enrichRowWithProvider(
  row: NormalizedInventoryRow,
  provider: ValuationProvider
): EnrichedInventoryRow {
  if (!hasCoreFieldsForAppraisal(row)) {
    const status = "NO_APPRAISAL" as const;
    return {
      ...row,
      appraisal: null,
      diffDollar: null,
      diffPercent: null,
      status,
      recommendedAction: recommendedActionForStatus(status),
      valuationSource: null,
      valuationConfidence: null,
      valuationError: null,
      valuationFallbackError: null,
    };
  }

  const request = normalizedRowToValuationRequest(row);
  if (!request) {
    const status = "NO_APPRAISAL" as const;
    return {
      ...row,
      appraisal: null,
      diffDollar: null,
      diffPercent: null,
      status,
      recommendedAction: recommendedActionForStatus(status),
      valuationSource: null,
      valuationConfidence: null,
      valuationError: null,
      valuationFallbackError: null,
    };
  }

  const result = provider.appraise(request);

  return {
    ...row,
    appraisal: result.appraisal,
    diffDollar: result.diffDollar,
    diffPercent: result.diffPercent,
    status: result.status,
    recommendedAction: recommendedActionForStatus(result.status),
    valuationSource: "mock",
    valuationConfidence: null,
    valuationError: null,
    valuationFallbackError: null,
  };
}

export function enrichInventoryWithProvider(
  rows: NormalizedInventoryRow[],
  provider: ValuationProvider = mockValuationProvider
): EnrichedInventoryRow[] {
  return rows.map((row) => enrichRowWithProvider(row, provider));
}

/** In-process mock (sync). Prefer `enrichInventory` from the UI for server-backed batching. */
export function enrichRow(row: NormalizedInventoryRow): EnrichedInventoryRow {
  return enrichRowWithProvider(row, mockValuationProvider);
}

export type EnrichInventoryOptions = {
  signal?: AbortSignal;
};

/**
 * Same-origin `POST /api/inventory/analyze` (correct on Vercel and local dev; no hard-coded host).
 * File parsing stays on the client; only normalized rows are sent.
 */
export async function enrichInventory(
  rows: NormalizedInventoryRow[],
  options: EnrichInventoryOptions = {}
): Promise<BatchValuationResponse> {
  let body: string;
  try {
    body = JSON.stringify({ rows });
  } catch {
    throw new Error("Could not serialize inventory for analysis.");
  }

  const res = await fetch("/api/inventory/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal: options.signal,
  });

  let payload: unknown;
  try {
    payload = await res.json();
  } catch {
    throw new Error(
      res.ok
        ? "The server returned an invalid response."
        : `Inventory analyze failed (${res.status}).`
    );
  }

  if (!res.ok) {
    const msg =
      typeof (payload as { error?: unknown })?.error === "string"
        ? (payload as { error: string }).error
        : `Inventory analyze failed (${res.status}).`;
    throw new Error(msg);
  }

  const parsed = parseBatchValuationResponse(payload);
  if (!parsed) {
    throw new Error("The server returned an unexpected analysis shape.");
  }
  return parsed;
}

export async function enrichInventoryRows(
  rows: NormalizedInventoryRow[]
): Promise<EnrichedInventoryRow[]> {
  const res = await enrichInventory(rows);
  return res.rows;
}
