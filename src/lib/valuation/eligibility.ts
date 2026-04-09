import type { NormalizedInventoryRow } from "@/lib/inventory/types";
import type { VehicleValuationInput } from "@/lib/valuation/types";

const MIN_PRICE = 100;
const MAX_PRICE = 999_999;
const MIN_MODEL_YEAR = 1990;
const MAX_KM = 450_000;

const CURRENT_YEAR = new Date().getFullYear();

export function hasCoreFieldsForAppraisal(row: NormalizedInventoryRow): boolean {
  return (
    row.year != null &&
    row.price != null &&
    row.price > 0 &&
    row.kilometers != null &&
    row.kilometers >= 0
  );
}

/**
 * Maps a normalized DMS row to provider input. Null when eligibility fails.
 */
export function normalizedRowToVehicleValuationInput(
  row: NormalizedInventoryRow
): VehicleValuationInput | null {
  if (!hasCoreFieldsForAppraisal(row)) return null;
  return {
    price: row.price!,
    year: row.year!,
    kilometers: row.kilometers!,
    make: row.make,
    model: row.model,
    series: row.series,
    vin: row.vin,
  };
}

/** @deprecated Use {@link normalizedRowToVehicleValuationInput} */
export const normalizedRowToValuationRequest = normalizedRowToVehicleValuationInput;

export function isValidValuationRequest(input: VehicleValuationInput): boolean {
  const { price, year, kilometers } = input;
  if (
    year == null ||
    price == null ||
    kilometers == null ||
    !Number.isFinite(price) ||
    !Number.isFinite(year) ||
    !Number.isFinite(kilometers)
  ) {
    return false;
  }
  if (price <= 0 || kilometers < 0) return false;
  if (year < MIN_MODEL_YEAR || year > CURRENT_YEAR + 1) return false;
  if (price < MIN_PRICE || price > MAX_PRICE) return false;
  if (kilometers > MAX_KM) return false;
  return true;
}
