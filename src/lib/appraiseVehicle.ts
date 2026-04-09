/**
 * @deprecated Import from `@/lib/valuation` for new code.
 * This module re-exports the valuation layer so existing imports stay stable.
 */

export type {
  ValuationRequest as VehicleAppraisalInput,
  ValuationResult as VehicleAppraisalResult,
  BatchValuationResponse,
} from "@/lib/valuation";

export {
  computeDiffAndStatus,
  roundAppraisalDisplay,
  computeMockAppraisalValue,
  mockValuationProvider,
  enrichRow,
  enrichInventory,
  enrichInventoryRows,
  enrichRowWithProvider,
  enrichInventoryWithProvider,
} from "@/lib/valuation";

import { mockValuationProvider } from "@/lib/valuation";
import type { ValuationRequest, ValuationResult } from "@/lib/valuation";

/** @deprecated Use `mockValuationProvider.appraise` or `ValuationProvider` from `@/lib/valuation`. */
export function appraiseVehicle(input: ValuationRequest): ValuationResult {
  return mockValuationProvider.appraise(input);
}
