/**
 * Bridges valuation provider output → enriched inventory rows.
 *
 * Layering elsewhere:
 * - File parsing: `lib/parseInventory`
 * - Row normalization: `lib/normalizeColumns`
 * - Valuation lookup: `VehicleValuationProvider` + `evaluateWithFallback`
 * - Pricing comparison: `analyzeListPriceVsEstimate` / `computeDiffAndStatus` (`lib/inventory/pricingStance`)
 * - Recommendation: `recommendedActionForStatus` (this module)
 */
import type { EnrichedInventoryRow, NormalizedInventoryRow } from "@/lib/inventory/types";
import { computeDiffAndStatus } from "@/lib/inventory/compare";
import { recommendedActionForStatus } from "@/lib/inventory/recommendedAction";
import { roundAppraisalDisplay } from "@/lib/valuation/providers/mockValuationProvider";
import type { VehicleValuationResult } from "@/lib/valuation/types";

export function emptyAppraisalFields(): Pick<
  EnrichedInventoryRow,
  | "appraisal"
  | "diffDollar"
  | "diffPercent"
  | "status"
  | "recommendedAction"
  | "valuationSource"
  | "valuationConfidence"
  | "valuationError"
  | "valuationFallbackError"
> {
  const status = "NO_APPRAISAL" as const;
  return {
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

export type MergeValuationOptions = {
  /** True when primary provider failed and fallback mock was used */
  usedFallback: boolean;
  /** Primary provider error message when `usedFallback` */
  primaryError: string | null;
};

/**
 * Applies provider output + list price: diff, status, recommended action.
 */
export function mergeValuationIntoRow(
  row: NormalizedInventoryRow,
  result: VehicleValuationResult,
  options: MergeValuationOptions
): EnrichedInventoryRow {
  const { usedFallback, primaryError } = options;
  const confidence =
    result.confidence != null && Number.isFinite(result.confidence)
      ? result.confidence
      : null;
  const providerError = result.error;

  if (
    result.appraisalValue == null ||
    !Number.isFinite(result.appraisalValue) ||
    row.price == null
  ) {
    return {
      ...row,
      ...emptyAppraisalFields(),
      valuationSource: result.source,
      valuationConfidence: confidence,
      valuationError: providerError,
      valuationFallbackError: usedFallback ? primaryError : null,
    };
  }

  const appraisal = roundAppraisalDisplay(result.appraisalValue);
  const { diffDollar, diffPercent, status } = computeDiffAndStatus(
    row.price,
    appraisal
  );

  return {
    ...row,
    appraisal,
    diffDollar,
    diffPercent,
    status,
    recommendedAction: recommendedActionForStatus(status),
    valuationSource: result.source,
    valuationConfidence: confidence,
    valuationError: providerError,
    valuationFallbackError: usedFallback ? primaryError : null,
  };
}
