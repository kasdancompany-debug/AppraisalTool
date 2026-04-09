import type {
  EnrichedInventoryRow,
  NormalizedInventoryRow,
} from "@/lib/inventory/types";
import type { ExternalAppraisalVehiclePayload } from "@/lib/valuation/apiTypes";
import { hasCoreFieldsForAppraisal } from "@/lib/valuation/eligibility";
import { computeDiffAndStatus } from "@/lib/inventory/compare";
import { roundAppraisalDisplay } from "@/lib/valuation/providers/mockValuationProvider";
import { recommendedActionForStatus } from "@/lib/inventory/recommendedAction";

const CAD_CENTS = 100;

/** Map a normalized row to the external wire payload (index is 0-based in array). */
export function toExternalVehiclePayload(
  row: NormalizedInventoryRow,
  batchIndex: number
): ExternalAppraisalVehiclePayload | null {
  if (
    row.price == null ||
    row.year == null ||
    row.kilometers == null ||
    row.price <= 0
  ) {
    return null;
  }
  return {
    batchIndex,
    listPriceCents: Math.round(row.price * CAD_CENTS),
    modelYear: row.year,
    odometerKm: Math.round(row.kilometers),
    vin: row.vin,
    make: row.make,
    model: row.model,
    series: row.series,
  };
}

export function centsToDollars(cents: number): number {
  return cents / CAD_CENTS;
}

/** Merge a vendor dollar appraisal into a row using shared stance rules. */
export function mergeExternalAppraisalDollar(
  row: NormalizedInventoryRow,
  appraisalDollars: number
): EnrichedInventoryRow {
  if (!hasCoreFieldsForAppraisal(row) || row.price == null) {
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
  const appraisal = roundAppraisalDisplay(appraisalDollars);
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
    valuationSource: "http",
    valuationConfidence: null,
    valuationError: null,
    valuationFallbackError: null,
  };
}
