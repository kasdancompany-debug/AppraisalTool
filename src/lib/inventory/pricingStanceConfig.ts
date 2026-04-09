/**
 * Pricing stance thresholds — tune here without changing classification code.
 * Stance is driven primarily by percent difference: (list − estimate) / estimate × 100.
 */
export const PRICING_STANCE_THRESHOLDS = {
  /**
   * Half-width of the **Aligned** band in percentage points.
   * Example: `3` → Aligned when list is within **±3%** of estimated value.
   */
  alignedBandHalfWidthPercent: 3,
} as const;

export type PricingStanceThresholds = typeof PRICING_STANCE_THRESHOLDS;
