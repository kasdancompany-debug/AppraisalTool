import type {
  AppraisalStatus,
  EnrichedInventoryRow,
  NormalizedInventoryRow,
} from "@/lib/inventory/types";
import type { InventoryAnalyzeSummary } from "@/lib/inventory/compare";

// --- Provider contract (wire real book / API implementations here) ------------

/**
 * Canonical input for async valuation providers. Mirrors eligibility rules in
 * {@link normalizedRowToVehicleValuationInput}.
 */
export type VehicleValuationInput = {
  price: number;
  year: number;
  kilometers: number;
  make?: string | null;
  model?: string | null;
  series?: string | null;
  vin?: string | null;
};

/** Dollar appraisal from the provider, or null if unavailable / invalid */
export type AppraisalValue = number | null;

/**
 * Model confidence when provided: prefer 0–1; 1–100 is normalized to 0–1 in
 * {@link sanitizeVehicleValuationResult}.
 */
export type ValuationConfidence = number | null;

/** Provider label for UI (e.g. `mock`, `http`, vendor id) */
export type ValuationSource = string | null;

/** Non-fatal provider message or failure explanation; null when none */
export type ValuationProviderError = string | null;

/**
 * Single unit result from {@link VehicleValuationProvider.evaluate}.
 * All fields are strict: no undefined at boundaries after sanitization.
 */
export type VehicleValuationResult = {
  appraisalValue: AppraisalValue;
  confidence: ValuationConfidence;
  source: ValuationSource;
  error: ValuationProviderError;
};

/**
 * Async provider boundary — implement with HTTP, SDK, or in-process mock.
 */
export interface VehicleValuationProvider {
  readonly id: string;
  evaluate(input: VehicleValuationInput): Promise<VehicleValuationResult>;
}

/** @deprecated Use {@link VehicleValuationResult} */
export type NormalizedValuationOutput = VehicleValuationResult;

function finiteOrNull(n: unknown): number | null {
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  return n;
}

/**
 * Coerces unknown / partial API payloads into {@link VehicleValuationResult}.
 * Use when mapping vendor JSON before merging into inventory rows.
 */
export function sanitizeVehicleValuationResult(
  raw: Partial<Record<keyof VehicleValuationResult, unknown>> | null | undefined
): VehicleValuationResult {
  const av = finiteOrNull(raw?.appraisalValue);
  const appraisalValue: AppraisalValue =
    av != null && av >= 0 ? av : null;

  const confRaw = finiteOrNull(raw?.confidence);
  let confidence: ValuationConfidence = null;
  if (confRaw !== null) {
    if (confRaw >= 0 && confRaw <= 1) confidence = confRaw;
    else if (confRaw > 1 && confRaw <= 100) confidence = confRaw / 100;
  }

  const src = raw?.source;
  const source: ValuationSource =
    typeof src === "string" && src.trim() !== "" ? src.trim() : null;

  const err = raw?.error;
  const error: ValuationProviderError =
    typeof err === "string" && err.trim() !== "" ? err.trim() : null;

  return { appraisalValue, confidence, source, error };
}

/** @deprecated Use {@link sanitizeVehicleValuationResult} */
export function normalizeValuationOutput(
  raw: Partial<VehicleValuationResult> | null | undefined
): VehicleValuationResult {
  return sanitizeVehicleValuationResult(raw);
}

// --- Legacy sync provider (unit tests / offline enrichRow) --------------------

/** @deprecated Use {@link VehicleValuationInput} */
export type ValuationRequest = VehicleValuationInput;

/** Synchronous appraisal + stance (combines valuation + pricing in one step). */
export type ValuationResult = {
  appraisal: number | null;
  diffDollar: number | null;
  diffPercent: number | null;
  status: AppraisalStatus;
};

/** @deprecated Prefer {@link VehicleValuationProvider} + {@link mergeValuationIntoRow} */
export interface ValuationProvider {
  readonly id: string;
  appraise(input: ValuationRequest): ValuationResult;
}

// --- Batch (server) -----------------------------------------------------------

export type BatchValuationMeta = {
  providerId: string;
  durationMs: number;
  /** Rows where valuation threw before producing a row */
  failedRowCount: number;
  /** Rows where the primary provider failed and mock was used */
  fallbackRowCount: number;
};

export type BatchValuationResponse = {
  rows: EnrichedInventoryRow[];
  meta: BatchValuationMeta;
  summary: InventoryAnalyzeSummary;
  batchWarning?: string;
};

export type InventoryValuationExecutor = {
  readonly id: string;
  execute(rows: NormalizedInventoryRow[]): Promise<BatchValuationResponse>;
};
