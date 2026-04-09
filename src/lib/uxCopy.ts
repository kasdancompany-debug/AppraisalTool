/** Manager-facing UI strings (avoid dev/vendor jargon in visible copy). */

import { PRICING_STANCE_THRESHOLDS } from "@/lib/inventory/pricingStanceConfig";

/** Hero subtitle — concise utility framing under the PricePulse lockup */
export const PRICEPULSE_HERO_SUBTITLE =
  "List pricing against modeled market values. Scan stance, decide faster, export when you are ready.";

const P = PRICING_STANCE_THRESHOLDS.alignedBandHalfWidthPercent;

export const ESTIMATED_VALUE_TOOLTIP =
  "Estimated Value is PricePulse’s modeled opinion from the vehicle and pricing data in your file—use it to compare list price to a likely market position.";

/** Short line under “Pricing stance” in the results toolbar */
export const PRICING_STANCE_SUBTITLE =
  "List price is compared to Estimated Value. Stance follows the percent gap vs estimate (see legend).";

/** Table header info for Diff % */
export const DIFF_PERCENT_COLUMN_TOOLTIP =
  `(List price − Estimated Value) ÷ Estimated Value × 100. Aligned when within ±${P}%; above +${P}% is Over Market; below −${P}% is Under Market.`;

/** Filter chip tooltips (tablist) */
export const PRICING_STANCE_FILTER_TOOLTIP: Record<
  "ALL" | "ALIGNED" | "OVER_MARKET" | "UNDER_MARKET" | "NO_APPRAISAL",
  string
> = {
  ALL: "Show all units in this file.",
  ALIGNED: `Aligned — list within ±${P}% of estimated value.`,
  OVER_MARKET: `Over Market — list more than ${P}% above estimated value.`,
  UNDER_MARKET: `Under Market — list more than ${P}% below estimated value.`,
  NO_APPRAISAL:
    "No estimate — missing enough data to produce an estimated value for this unit.",
};
