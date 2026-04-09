import "server-only";

import type {
  VehicleValuationResult,
  VehicleValuationProvider,
} from "@/lib/valuation/types";
import { isValidValuationRequest } from "@/lib/valuation/eligibility";
import { computeMockAppraisalValue } from "@/lib/valuation/providers/mockValuationProvider";

/** Provider id persisted on rows when mock runs */
export const MOCK_VALUATION_PROVIDER_ID = "mock" as const;

export const mockVehicleValuationProvider: VehicleValuationProvider = {
  id: MOCK_VALUATION_PROVIDER_ID,
  async evaluate(input) {
    if (!isValidValuationRequest(input)) {
      return mockResult(null);
    }
    const appraisalValue = computeMockAppraisalValue(input);
    return mockResult(appraisalValue);
  },
};

function mockResult(appraisalValue: number | null): VehicleValuationResult {
  return {
    appraisalValue,
    confidence: null,
    source: MOCK_VALUATION_PROVIDER_ID,
    error: null,
  };
}
