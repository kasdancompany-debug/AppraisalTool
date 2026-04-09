/**
 * Dev-only: simulates dealership-shaped inventory and prints status distribution.
 * Run: npx tsx scripts/calibrate-mock.ts
 */
import { computeMockAppraisalValue } from "../src/lib/valuation/providers/mockValuationProvider";
import { computeDiffAndStatus } from "../src/lib/inventory/compare";
import type { ValuationRequest } from "../src/lib/valuation/types";

const CURRENT_YEAR = new Date().getFullYear();

const MAKES = [
  "Nissan",
  "Toyota",
  "Honda",
  "Ford",
  "Chevrolet",
  "Hyundai",
  "Kia",
  "Mazda",
  "Subaru",
  "RAM",
];

function pseudoVin(i: number): string {
  const chars = "0123456789ABCDEFGHJKLMNPRSTUVWXYZ";
  let s = "";
  for (let k = 0; k < 17; k++) {
    s += chars[(i * 31 + k * 17) % chars.length];
  }
  return s;
}

function synthRow(i: number): ValuationRequest {
  const yearRoll = (i * 17) % 100;
  let year: number;
  if (yearRoll < 42) year = CURRENT_YEAR - ((i % 5) + 0);
  else if (yearRoll < 78) year = CURRENT_YEAR - (6 + (i % 5));
  else year = Math.max(2008, CURRENT_YEAR - (12 + (i % 8)));

  const age = Math.max(0, CURRENT_YEAR - year);
  const baseKm = age * 13500 + 8000 + (i % 17) * 900;
  const km = Math.min(
    280000,
    Math.max(4500, baseKm + ((i * 13) % 28000) - 9000)
  );

  const priceBase = Math.max(
    8500,
    52000 - age * 3200 - (km / 1000) * 180 + ((i * 11) % 8000)
  );
  const price = Math.min(89999, Math.round(priceBase / 50) * 50);

  return {
    price,
    year,
    kilometers: km,
    make: MAKES[i % MAKES.length],
    model: "Unit",
    vin: pseudoVin(i),
  };
}

function run(n: number) {
  const counts = {
    ALIGNED: 0,
    OVER_MARKET: 0,
    UNDER_MARKET: 0,
    NO_APPRAISAL: 0,
  };
  for (let i = 0; i < n; i++) {
    const row = synthRow(i);
    const appraisal = computeMockAppraisalValue(row);
    const { status } = computeDiffAndStatus(row.price, appraisal);
    counts[status]++;
  }
  const pct = (c: number) => ((100 * c) / n).toFixed(1);
  console.log(`n=${n}`);
  console.log(
    `ALIGNED ${pct(counts.ALIGNED)}%  OVER ${pct(counts.OVER_MARKET)}%  UNDER ${pct(counts.UNDER_MARKET)}%  NO ${pct(counts.NO_APPRAISAL)}%`
  );
}

const n = process.argv[2] ? Number(process.argv[2]) : 5000;
run(Number.isFinite(n) && n > 0 ? n : 5000);
