import type { AppraisalStatus } from "@/lib/inventory/types";

/** Single source of truth for status copy in UI, exports, and filters. */
export const STATUS_LABEL: Record<AppraisalStatus, string> = {
  ALIGNED: "Aligned",
  OVER_MARKET: "Over Market",
  UNDER_MARKET: "Under Market",
  NO_APPRAISAL: "No estimate",
};

export function statusLabel(status: AppraisalStatus): string {
  return STATUS_LABEL[status] ?? String(status);
}
