import "server-only";

import {
  sanitizeVehicleValuationResult,
  type VehicleValuationInput,
  type VehicleValuationProvider,
  type VehicleValuationResult,
} from "@/lib/valuation/types";

const API_BASE = "https://api.vehicledatabases.com/market-value/v2";
const SOURCE = "VehicleDatabases";
/** AbortController deadline for the VehicleDatabases fetch (abort → catch → `failed()`). */
const TIMEOUT_MS = 8_000;

/** In-memory cache: `VIN::mileageMiles` | `VIN::nomiles` → last success; cleared on restart. */
const vinCache = new Map<string, VehicleValuationResult>();

export const VEHICLE_DATABASES_PROVIDER_ID = "vehicledatabases" as const;

function kmToMiles(km: number): number {
  return km * 0.621371;
}

/** Matches whether we send `mileage` on the request (rounded miles). */
function mileageMilesSegment(input: VehicleValuationInput): string {
  if (
    input.kilometers != null &&
    Number.isFinite(input.kilometers) &&
    input.kilometers >= 0
  ) {
    return String(Math.round(kmToMiles(input.kilometers)));
  }
  return "nomiles";
}

function cacheKeyForRequest(vin: string, input: VehicleValuationInput): string {
  return `${vin.trim().toUpperCase()}::${mileageMilesSegment(input)}`;
}

function normalizeMoney(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) return raw;
  if (typeof raw !== "string") return null;
  const s = raw.replace(/[$,\s]/g, "").trim();
  if (s === "") return null;
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === "object" && !Array.isArray(x);
}

/**
 * Walks `data.market_value.market_value_data[*]["market value"]`, finds
 * `Condition === "Clean"`, reads `Dealer Retail`.
 */
function extractCleanDealerRetail(payload: unknown): number | null {
  if (!isRecord(payload)) return null;
  const data = payload.data;
  if (!isRecord(data)) return null;
  const marketValue = data.market_value;
  if (!isRecord(marketValue)) return null;
  const blocks = marketValue.market_value_data;
  if (!Array.isArray(blocks)) return null;

  for (const block of blocks) {
    if (!isRecord(block)) continue;
    const rows = block["market value"];
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!isRecord(row)) continue;
      if (row.Condition !== "Clean") continue;
      const n = normalizeMoney(row["Dealer Retail"]);
      if (n != null) return n;
    }
  }
  return null;
}

function failed(errorCode = "valuation_failed"): VehicleValuationResult {
  return sanitizeVehicleValuationResult({
    appraisalValue: null,
    confidence: null,
    source: SOURCE,
    error: errorCode,
  });
}

/**
 * VehicleDatabases Market Value V2 — Clean / Dealer Retail only.
 * Never throws.
 */
export async function vehicleDatabasesProvider(
  input: VehicleValuationInput
): Promise<VehicleValuationResult> {
  const vin = input.vin?.trim() ?? "";
  if (vin === "") {
    return sanitizeVehicleValuationResult({
      appraisalValue: null,
      confidence: null,
      source: SOURCE,
      error: "missing_vin",
    });
  }

  const cacheKey = cacheKeyForRequest(vin, input);
  const cached = vinCache.get(cacheKey);
  if (cached) {
    return { ...cached };
  }

  const apiKey = process.env.VEHICLE_DATABASES_API_KEY?.trim();
  if (!apiKey) {
    return failed();
  }

  try {
    const url = new URL(`${API_BASE}/${encodeURIComponent(vin)}`);
    const milesSeg = mileageMilesSegment(input);
    if (milesSeg !== "nomiles") {
      url.searchParams.set("mileage", milesSeg);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(url.toString(), {
        method: "GET",
        headers: { "x-authkey": apiKey },
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      return failed();
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      return failed();
    }

    const appraisalValue = extractCleanDealerRetail(json);
    if (appraisalValue == null) {
      return failed();
    }

    const success = sanitizeVehicleValuationResult({
      appraisalValue,
      confidence: null,
      source: SOURCE,
      error: null,
    });
    vinCache.set(cacheKey, success);
    return { ...success };
  } catch (e) {
    const timeout = e instanceof Error && e.name === "AbortError";
    return timeout ? failed("request_timeout") : failed();
  }
}

export function createVehicleDatabasesVehicleValuationProvider(): VehicleValuationProvider {
  return {
    id: VEHICLE_DATABASES_PROVIDER_ID,
    evaluate: vehicleDatabasesProvider,
  };
}
