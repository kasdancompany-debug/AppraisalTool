/**
 * Inventory domain types (normalized DMS columns + enriched valuation fields).
 * Preserves dealership semantics: VIN, Year, Make, Model, Series/Trim, Kilometers, Price,
 * Stock # (`unitId`), Lot Location (`location`), etc.
 */

/** Core fields after header normalization (no row metadata). */
export interface NormalizedInventoryFields {
  location: string | null;
  unitId: string | null;
  year: number | null;
  make: string | null;
  model: string | null;
  series: string | null;
  extColor: string | null;
  kilometers: number | null;
  /** Whole days on the lot, when the file includes a recognized age column */
  daysInStock: number | null;
  vin: string | null;
  price: number | null;
  equip: string | null;
}

/** Normalized inventory row after column mapping */
export interface NormalizedInventoryRow extends NormalizedInventoryFields {
  /** Original row index for debugging (1-based after header) */
  sourceRowIndex: number;
}

export type AppraisalStatus =
  | "ALIGNED"
  | "OVER_MARKET"
  | "UNDER_MARKET"
  | "NO_APPRAISAL";

/** Executive cue derived from `status` at analysis time. */
export type RecommendedAction =
  | "Safe"
  | "Review Pricing"
  | "Opportunity"
  | "Missing Data";

export interface EnrichedInventoryRow extends NormalizedInventoryRow {
  appraisal: number | null;
  diffDollar: number | null;
  diffPercent: number | null;
  status: AppraisalStatus;
  recommendedAction: RecommendedAction;
  /** Present when row could not be fully parsed */
  parseWarning?: string;
  /**
   * Provider identifier or label for the estimate (e.g. `mock`, `http`, vendor id).
   * Display copy is handled in the UI layer.
   */
  valuationSource?: string | null;
  /**
   * Model or API confidence when provided, typically 0–1 (some vendors use 0–100).
   * Omitted when unknown.
   */
  valuationConfidence?: number | null;
  /**
   * Provider-reported note or non-fatal issue for this unit (safe string for UI).
   * Distinct from {@link valuationFallbackError}, which indicates a fallback path was used.
   */
  valuationError?: string | null;
  /**
   * When the primary (e.g. HTTP) provider failed and a mock valuation was used,
   * the primary error message for diagnostics (safe string; no stack traces).
   */
  valuationFallbackError?: string | null;
}

export type StatusFilter =
  | "ALL"
  | "ALIGNED"
  | "OVER_MARKET"
  | "UNDER_MARKET"
  | "NO_APPRAISAL";
