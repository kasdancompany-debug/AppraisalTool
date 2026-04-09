import type { AppraisalStatus, EnrichedInventoryRow } from "@/lib/inventory/types";
import { analyzeListPriceVsEstimate } from "@/lib/inventory/pricingStance";
import { PRICING_STANCE_THRESHOLDS } from "@/lib/inventory/pricingStanceConfig";

export type { PricingStanceThresholds } from "@/lib/inventory/pricingStanceConfig";
export { PRICING_STANCE_THRESHOLDS };
export {
  analyzeListPriceVsEstimate,
  computeListEstimateDiffDollar,
  computeListEstimateDiffPercent,
  computeListEstimateDiffs,
  classifyPricingStanceFromPercentDiff,
} from "@/lib/inventory/pricingStance";

/**
 * @deprecated Use {@link PRICING_STANCE_THRESHOLDS.alignedBandHalfWidthPercent} (±3% aligned band).
 * Previously used a blended materiality rule; stance is now percent-first.
 */
export const ALIGNED_MATERIALITY_MAX =
  PRICING_STANCE_THRESHOLDS.alignedBandHalfWidthPercent;

/**
 * Compare list price to estimated value and assign pricing stance.
 * Percent difference vs estimate is the primary rule (see `pricingStance.ts`).
 */
export function computeDiffAndStatus(
  listPrice: number,
  estimatedValue: number
): { diffDollar: number; diffPercent: number; status: AppraisalStatus } {
  return analyzeListPriceVsEstimate(listPrice, estimatedValue);
}

export type InventoryAnalyzeSummary = {
  total: number;
  aligned: number;
  overMarket: number;
  underMarket: number;
  noAppraisal: number;
};

export function summarizeEnrichedRows(
  rows: EnrichedInventoryRow[]
): InventoryAnalyzeSummary {
  let aligned = 0;
  let overMarket = 0;
  let underMarket = 0;
  let noAppraisal = 0;
  for (const r of rows) {
    switch (r.status) {
      case "ALIGNED":
        aligned++;
        break;
      case "OVER_MARKET":
        overMarket++;
        break;
      case "UNDER_MARKET":
        underMarket++;
        break;
      default:
        noAppraisal++;
    }
  }
  return {
    total: rows.length,
    aligned,
    overMarket,
    underMarket,
    noAppraisal,
  };
}
