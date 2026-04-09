import {
  sanitizeVehicleValuationResult,
  type VehicleValuationInput,
  type VehicleValuationProvider,
  type VehicleValuationResult,
} from "@/lib/valuation/types";

export type FallbackValuationRowResult = {
  output: VehicleValuationResult;
  usedFallback: boolean;
  /** Present when `usedFallback` is true — primary provider message only */
  primaryError: string | null;
};

function isUsableAppraisal(n: number | null | undefined): boolean {
  return n != null && Number.isFinite(n) && n >= 0;
}

/**
 * Runs `primary`; on hard failure or unusable appraisal, runs `fallback` and preserves the primary error.
 */
export async function evaluateWithFallback(
  input: VehicleValuationInput,
  primary: VehicleValuationProvider,
  fallback: VehicleValuationProvider
): Promise<FallbackValuationRowResult> {
  let primaryError: string | null = null;

  try {
    const primaryOut = await primary.evaluate(input);
    if (isUsableAppraisal(primaryOut.appraisalValue)) {
      return {
        output: {
          appraisalValue: primaryOut.appraisalValue,
          confidence: primaryOut.confidence ?? null,
          source: primaryOut.source ?? primary.id,
          error: primaryOut.error ?? null,
        },
        usedFallback: false,
        primaryError: null,
      };
    }
    primaryError =
      primaryOut.error?.trim() ||
      (primaryOut.appraisalValue == null
        ? "No appraisal value returned"
        : "Invalid appraisal value");
  } catch (e) {
    primaryError = e instanceof Error ? e.message : String(e);
  }

  let fbOut: VehicleValuationResult;
  try {
    fbOut = await fallback.evaluate(input);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      output: sanitizeVehicleValuationResult({
        appraisalValue: null,
        confidence: null,
        source: fallback.id,
        error: msg || "fallback_failed",
      }),
      usedFallback: true,
      primaryError,
    };
  }

  return {
    output: {
      appraisalValue: fbOut.appraisalValue,
      confidence: fbOut.confidence ?? null,
      source: fbOut.source ?? fallback.id,
      error: null,
    },
    usedFallback: true,
    primaryError,
  };
}
