import "server-only";

import {
  sanitizeVehicleValuationResult,
  type VehicleValuationInput,
  type VehicleValuationProvider,
  type VehicleValuationResult,
} from "@/lib/valuation/types";
import { getValuationApiBaseUrl, getValuationApiKey } from "@/lib/valuation/config";

/**
 * Id for rows when the HTTP path is used (even if stubbed).
 * Replace endpoint + mapping when your vendor contract is fixed.
 */
export const HTTP_VALUATION_PROVIDER_ID = "http" as const;

const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * Stub for a real appraisal HTTP API. Replace the body parsing + mapping with
 * vendor-specific types; keep returning {@link VehicleValuationResult} via
 * {@link sanitizeVehicleValuationResult}.
 */
export function createRealVehicleValuationProvider(): VehicleValuationProvider {
  return {
    id: HTTP_VALUATION_PROVIDER_ID,
    async evaluate(input: VehicleValuationInput): Promise<VehicleValuationResult> {
      const base = getValuationApiBaseUrl();
      if (!base) {
        return sanitizeVehicleValuationResult({
          appraisalValue: null,
          confidence: null,
          source: HTTP_VALUATION_PROVIDER_ID,
          error: "VALUATION_API_BASE_URL is not configured",
        });
      }

      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
        let res: Response;
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          const apiKey = getValuationApiKey();
          if (apiKey) {
            headers.Authorization = `Bearer ${apiKey}`;
          }
          res = await fetch(
            `${base.replace(/\/$/, "")}/v1/vehicles/valuation`,
            {
              method: "POST",
              headers,
              body: JSON.stringify({ vehicle: input }),
              signal: controller.signal,
              cache: "no-store",
            }
          );
        } finally {
          clearTimeout(t);
        }

        if (!res.ok) {
          return sanitizeVehicleValuationResult({
            appraisalValue: null,
            confidence: null,
            source: HTTP_VALUATION_PROVIDER_ID,
            error: `Appraisal API HTTP ${res.status}`,
          });
        }

        // TODO: parse JSON and map fields, e.g.:
        // const body = (await res.json()) as YourVendorResponse;
        // return sanitizeVehicleValuationResult({
        //   appraisalValue: body.estimatedRetail ?? null,
        //   confidence: body.confidenceScore ?? null,
        //   source: HTTP_VALUATION_PROVIDER_ID,
        //   error: body.warning ?? null,
        // });
        void input;
        return sanitizeVehicleValuationResult({
          appraisalValue: null,
          confidence: null,
          source: HTTP_VALUATION_PROVIDER_ID,
          error: "Appraisal API response mapping is not implemented",
        });
      } catch (e) {
        const message =
          e instanceof Error
            ? e.name === "AbortError"
              ? "Appraisal API request timed out"
              : e.message
            : "Appraisal API request failed";
        return sanitizeVehicleValuationResult({
          appraisalValue: null,
          confidence: null,
          source: HTTP_VALUATION_PROVIDER_ID,
          error: message,
        });
      }
    },
  };
}
