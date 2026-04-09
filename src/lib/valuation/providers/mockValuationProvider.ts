import type { ValuationProvider, ValuationRequest, ValuationResult } from "@/lib/valuation/types";
import { computeDiffAndStatus } from "@/lib/inventory/compare";
import { isValidValuationRequest } from "@/lib/valuation/eligibility";

const CURRENT_YEAR = new Date().getFullYear();

/*
 * ============================================================================
 * Mock appraisal — dealership demo (calibrated distribution)
 * ============================================================================
 * - List price is the anchor. Modeled value is a “book-style” opinion that can
 *   sit slightly above or below ask depending on age, mileage, and deterministic
 *   unit-level spread (same VIN → same result).
 * - Two slow-moving spreads (lane vs list, micro-condition) plus jitter create a
 *   realistic spread without assigning statuses directly — only dollars flow into
 *   shared list-vs-estimate stance (`pricingStance`).
 * - Replace this provider with a real book/API at the boundary when available.
 * - Pricing stance vs list uses percent-first rules in `lib/inventory/pricingStance.ts`.
 * ============================================================================
 */

/**
 * Center of mass for used retail: slightly under list on average, with room to move.
 * Calibrated so synthetic dealership-shaped inventory trends toward target bands.
 */
const BASE_LIST_RATIO = 0.982;

/** Tiny make tilts (kept subtle so brand is visible but not dominant). */
const BRAND_TILT: Record<string, number> = {
  toyota: 0.0025,
  honda: 0.0025,
  lexus: 0.002,
  acura: 0.002,
  mazda: 0.002,
  subaru: 0.002,
  hyundai: 0.002,
  kia: 0.002,
  nissan: 0.002,
  ford: 0.0015,
  ram: 0.0015,
  gmc: 0.0015,
  chevrolet: 0.0005,
  chevy: 0.0005,
  volkswagen: -0.001,
  vw: -0.001,
  bmw: -0.002,
  mercedes: -0.002,
  "mercedes-benz": -0.002,
  audi: -0.002,
};

const KM_SOFT_CAP = 60_000;

function normalizeMake(make: string | null | undefined): string | null {
  if (make == null) return null;
  const s = make.trim().toLowerCase();
  return s === "" ? null : s;
}

function brandTilt(make: string | null | undefined): number {
  const m = normalizeMake(make);
  if (!m) return 0;
  return BRAND_TILT[m] ?? 0;
}

function ratio01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/** Fine-grained deterministic noise (trim / reconditioning proxy). */
function jitterFine(input: ValuationRequest): number {
  const seed = [
    input.vin?.trim() ?? "",
    String(input.year),
    String(Math.round(input.kilometers)),
    String(Math.round(input.price)),
    input.make?.trim() ?? "",
  ].join("|");
  const u = ratio01(seed);
  return (u - 0.5) * 0.018;
}

/**
 * Slower-moving spread: simulates segment / lane strength vs this unit’s ask
 * (deterministic from VIN + price tier — not a random status).
 */
function laneVsListSpread(input: ValuationRequest): number {
  const seed = [
    input.vin?.trim() ?? "",
    String(Math.round(input.price / 500)),
    input.model?.trim() ?? "",
    String(input.year),
  ].join(":");
  const u = ratio01(seed);
  return (u - 0.5) * 0.09;
}

/** Secondary decorrelated spread (odometer / make interaction). */
function secondarySpread(input: ValuationRequest): number {
  const seed = [
    String(Math.round(input.kilometers)),
    input.make?.trim() ?? "",
    String(input.year),
    input.vin?.trim() ?? "",
  ].join("#");
  const u = ratio01(seed + "|s");
  return (u - 0.5) * 0.036;
}

function ageListRatioDelta(age: number, modelYear: number): number {
  const isLateModel = modelYear >= CURRENT_YEAR - 3;
  let delta = 0;

  if (isLateModel && age <= 3) {
    delta += 0.014 - age * 0.0022;
  } else if (age <= 2) {
    delta += 0.011;
  }

  if (age <= 3) {
    return delta;
  }

  const midSpan = Math.min(age, 8);
  delta -= (midSpan - 3) * 0.0052;
  if (age > 8) {
    delta -= (age - 8) * 0.0045;
  }

  return delta;
}

function mileageListRatioDelta(km: number, age: number): number {
  let delta = 0;

  if (km <= KM_SOFT_CAP) {
    const cushion = Math.max(0, (KM_SOFT_CAP - km) / KM_SOFT_CAP) * 0.007;
    delta += cushion;
  } else {
    const over = km - KM_SOFT_CAP;
    delta -= Math.min(0.062, (over / 210_000) * 0.052);
  }

  const expectedBand = Math.max(10_000, age * 14_000 + 6_000);
  if (km > expectedBand * 1.32) {
    const stress = Math.min(0.045, (km - expectedBand * 1.32) / 175_000 * 0.038);
    delta -= stress;
  }

  return delta;
}

export function roundAppraisalDisplay(value: number): number {
  const v = Math.max(0, value);
  if (v === 0) return 0;
  let r = v >= 25_000 ? Math.round(v / 100) * 100 : Math.round(v / 50) * 50;
  if (r === 0) r = 50;
  return r;
}

function listToAppraisalRatio(input: ValuationRequest): number {
  const { price, year, kilometers, make } = input;
  const age = Math.max(0, CURRENT_YEAR - year);

  let ratio =
    BASE_LIST_RATIO +
    ageListRatioDelta(age, year) +
    mileageListRatioDelta(kilometers, age) +
    jitterFine(input) +
    laneVsListSpread(input) +
    secondarySpread(input) +
    brandTilt(make) +
    /** Slight upward bias so some retail asks read as “below model” (Under) in demos */
    0.018;

  ratio = Math.min(1.072, Math.max(0.862, ratio));

  const minRatio = Math.max(0.74, 100 / price);
  ratio = Math.max(minRatio, ratio);

  return ratio;
}

export function computeMockAppraisalValue(input: ValuationRequest): number {
  const { price } = input;
  let raw = price * listToAppraisalRatio(input);

  raw = Math.min(raw, price * 1.075);
  raw = Math.max(price * 0.755, raw);

  return roundAppraisalDisplay(raw);
}

function appraiseWithMockRules(input: ValuationRequest): ValuationResult {
  if (!isValidValuationRequest(input)) {
    return {
      appraisal: null,
      diffDollar: null,
      diffPercent: null,
      status: "NO_APPRAISAL",
    };
  }

  const appraisal = computeMockAppraisalValue(input);
  const { diffDollar, diffPercent, status } = computeDiffAndStatus(
    input.price,
    appraisal
  );

  return { appraisal, diffDollar, diffPercent, status };
}

export const mockValuationProvider: ValuationProvider = {
  id: "mock",
  appraise: appraiseWithMockRules,
};
