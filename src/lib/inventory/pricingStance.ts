import type { AppraisalStatus } from "@/lib/inventory/types";
import { PRICING_STANCE_THRESHOLDS } from "@/lib/inventory/pricingStanceConfig";

export { PRICING_STANCE_THRESHOLDS } from "@/lib/inventory/pricingStanceConfig";

/**
 * Dollar gap: list price minus estimated value (positive = list higher than estimate).
 */
export function computeListEstimateDiffDollar(
  listPrice: number,
  estimatedValue: number
): number {
  return Math.round(listPrice - estimatedValue);
}

/**
 * Percent gap vs estimate: (list − estimate) / estimate × 100.
 * Rounded to 2 decimal places for stable display and sorting.
 */
export function computeListEstimateDiffPercent(
  listPrice: number,
  estimatedValue: number
): number {
  if (!Number.isFinite(listPrice) || !Number.isFinite(estimatedValue)) {
    return 0;
  }
  if (estimatedValue <= 0) {
    return 0;
  }
  const raw = ((listPrice - estimatedValue) / estimatedValue) * 100;
  return Math.round(raw * 100) / 100;
}

export function computeListEstimateDiffs(
  listPrice: number,
  estimatedValue: number
): { diffDollar: number; diffPercent: number } {
  return {
    diffDollar: computeListEstimateDiffDollar(listPrice, estimatedValue),
    diffPercent: computeListEstimateDiffPercent(listPrice, estimatedValue),
  };
}

/**
 * Classifies stance using **percent difference** vs {@link PRICING_STANCE_THRESHOLDS}.
 */
export function classifyPricingStanceFromPercentDiff(
  diffPercent: number
): Exclude<AppraisalStatus, "NO_APPRAISAL"> {
  const t = PRICING_STANCE_THRESHOLDS.alignedBandHalfWidthPercent;
  if (Math.abs(diffPercent) <= t) {
    return "ALIGNED";
  }
  if (diffPercent > t) {
    return "OVER_MARKET";
  }
  return "UNDER_MARKET";
}

/**
 * Full analysis: list vs estimate → diff $, diff %, and stance.
 * Use when both values are known and estimate &gt; 0. Otherwise returns **No estimate** with zero diffs
 * (callers that already gate on missing appraisal can ignore this path).
 */
export function analyzeListPriceVsEstimate(
  listPrice: number,
  estimatedValue: number
): {
  diffDollar: number;
  diffPercent: number;
  status: AppraisalStatus;
} {
  if (
    !Number.isFinite(listPrice) ||
    !Number.isFinite(estimatedValue) ||
    estimatedValue <= 0 ||
    listPrice <= 0
  ) {
    return {
      diffDollar: 0,
      diffPercent: 0,
      status: "NO_APPRAISAL",
    };
  }

  const { diffDollar, diffPercent } = computeListEstimateDiffs(
    listPrice,
    estimatedValue
  );
  return {
    diffDollar,
    diffPercent,
    status: classifyPricingStanceFromPercentDiff(diffPercent),
  };
}
