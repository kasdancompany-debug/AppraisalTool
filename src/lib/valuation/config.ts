import "server-only";

/**
 * Runtime provider selection for server-side valuation.
 * Set in the deployment environment (Vercel Project Settings → Environment Variables).
 * Never use `NEXT_PUBLIC_*` for API keys — those are exposed to the browser bundle.
 */
export type ValuationProviderMode = "mock" | "http" | "vehicledatabases";

export function getValuationProviderMode(): ValuationProviderMode {
  const v = process.env.VALUATION_PROVIDER?.trim().toLowerCase();
  if (v === "http" || v === "api" || v === "live") return "http";
  if (
    v === "vehicledatabases" ||
    v === "vehicle_databases" ||
    v === "vdb"
  ) {
    return "vehicledatabases";
  }
  return "mock";
}

/** Base URL for the future live appraisal API (no trailing slash). */
export function getValuationApiBaseUrl(): string | null {
  const u = process.env.VALUATION_API_BASE_URL?.trim();
  return u || null;
}

/**
 * Optional bearer token for `VALUATION_PROVIDER=http` (sent as `Authorization: Bearer …` when set).
 */
export function getValuationApiKey(): string | null {
  const k = process.env.VALUATION_API_KEY?.trim();
  return k || null;
}
