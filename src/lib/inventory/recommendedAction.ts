import type { AppraisalStatus, RecommendedAction } from "@/lib/inventory/types";

/** Derived from appraisal stance — set during analysis, not in presentation-only code. */
export function recommendedActionForStatus(status: AppraisalStatus): RecommendedAction {
  switch (status) {
    case "ALIGNED":
      return "Safe";
    case "OVER_MARKET":
      return "Review Pricing";
    case "UNDER_MARKET":
      return "Opportunity";
    case "NO_APPRAISAL":
      return "Missing Data";
  }
}
