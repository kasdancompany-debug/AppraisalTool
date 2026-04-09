/**
 * Valuation layer — plug real providers at {@link VehicleValuationProvider}.
 *
 * Separation of concerns:
 * - File parsing: `lib/parseInventory`
 * - Column normalization: `lib/normalizeColumns`
 * - Eligibility + input mapping: `lib/valuation/eligibility`
 * - Provider calls + fallback: `lib/valuation/fallback`, `lib/valuation/providers/*`
 * - Merge appraisal + list price + stance: `lib/valuation/enrichFromValuation`
 * - Client batch entry: `enrichInventory` → `POST /api/inventory/analyze`
 */

export { STATUS_LABEL, statusLabel } from "@/lib/statusLabels";
export type {
  VehicleValuationInput,
  VehicleValuationResult,
  VehicleValuationProvider,
  AppraisalValue,
  ValuationConfidence,
  ValuationSource,
  ValuationProviderError,
  NormalizedValuationOutput,
  ValuationRequest,
  ValuationResult,
  ValuationProvider,
  BatchValuationMeta,
  BatchValuationResponse,
  InventoryValuationExecutor,
} from "@/lib/valuation/types";
export {
  sanitizeVehicleValuationResult,
  normalizeValuationOutput,
} from "@/lib/valuation/types";
export {
  computeDiffAndStatus,
  analyzeListPriceVsEstimate,
  computeListEstimateDiffs,
  classifyPricingStanceFromPercentDiff,
  PRICING_STANCE_THRESHOLDS,
} from "@/lib/inventory/compare";
export {
  hasCoreFieldsForAppraisal,
  normalizedRowToVehicleValuationInput,
  normalizedRowToValuationRequest,
  isValidValuationRequest,
} from "@/lib/valuation/eligibility";
export {
  mockValuationProvider,
  computeMockAppraisalValue,
  roundAppraisalDisplay,
} from "@/lib/valuation/providers/mockValuationProvider";
/**
 * Server-only modules (`config`, `mock-provider`, `real-provider`, `service`) are not
 * re-exported here so the client bundle can import `enrichInventory` without pulling
 * `server-only` or Node valuation code. Use `@/lib/valuation/server` or direct paths
 * from server code and route handlers.
 */
export { evaluateWithFallback } from "@/lib/valuation/fallback";
export { mergeValuationIntoRow, emptyAppraisalFields } from "@/lib/valuation/enrichFromValuation";
export {
  enrichRow,
  enrichInventory,
  enrichInventoryRows,
  enrichRowWithProvider,
  enrichInventoryWithProvider,
} from "@/lib/valuation/enrich";
