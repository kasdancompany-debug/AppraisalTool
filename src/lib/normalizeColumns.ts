import type {
  NormalizedInventoryFields,
  NormalizedInventoryRow,
} from "@/lib/inventory/types";

/** Canonical keys we expect after normalization */
export const CANONICAL_KEYS = [
  "location",
  "unitId",
  "year",
  "make",
  "model",
  "series",
  "extColor",
  "kilometers",
  "daysInStock",
  "vin",
  "price",
  "equip",
] as const;

export type CanonicalKey = (typeof CANONICAL_KEYS)[number];

type HeaderMap = Partial<Record<CanonicalKey, string[]>>;

/**
 * Alternate header labels → canonical field.
 * Matching uses normalizeHeaderKey (trim, casefold, collapse spaces).
 */
const HEADER_ALIASES: HeaderMap = {
  location: [
    "location",
    "loc",
    "rooftop",
    "store",
    "dealership",
    "dealer",
    "branch",
    "site",
    "lot",
    "dealer location",
    "store name",
  ],
  unitId: [
    "unit id",
    "unitid",
    "unit",
    "unit #",
    "unit number",
    "stock",
    "stock #",
    "stock number",
    "stock no",
    "stockno",
    "inventory id",
    "inv id",
    "inv #",
    "inv number",
    "inventory number",
    "vehicle stock",
    "vehicle id",
  ],
  year: [
    "year",
    "yr",
    "model year",
    "model yr",
    "modelyear",
    "vehicle year",
    "yr model",
  ],
  make: [
    "make",
    "mfr",
    "manufacturer",
    "brand",
    "vehicle make",
  ],
  model: [
    "model",
    "mdl",
    "vehicle model",
    "model name",
  ],
  series: [
    "series",
    "trim",
    "variant",
    "grade",
    "submodel",
    "sub model",
    "style",
    "bodystyle",
    "body style",
  ],
  extColor: [
    "ext color",
    "exterior color",
    "exterior",
    "exterior colour",
    "color",
    "colour",
    "ext col",
    "paint",
    "ext",
  ],
  kilometers: [
    "kilometers",
    "kilometres",
    "kilometer",
    "km",
    "kms",
    "k m",
    "km.",
    "odometer",
    "odo",
    "mileage",
    "distance",
    "kms driven",
    "miles",
    "mi",
    "mls",
  ],
  daysInStock: [
    "days in stock",
    "daysinstock",
    "day in stock",
    "days on lot",
    "days on the lot",
    "inventory age",
    "stock age",
    "lot age",
    "age in stock",
    "age",
  ],
  vin: [
    "vin",
    "vin #",
    "vin number",
    "serial",
    "serial number",
    "serial no",
    "serial #",
    "serial#",
    "frame",
    "chassis",
    "vehicle identification number",
  ],
  price: [
    "price",
    "retail price",
    "asking price",
    "ask",
    "list price",
    "selling price",
    "sell price",
    "retail",
    "amount",
    "msrp",
    "internet price",
    "web price",
    "advertised price",
    "ad price",
    "sale price",
    "cash price",
    "vehicle price",
    "unit price",
  ],
  equip: [
    "equip",
    "equipment",
    "options",
    "option",
    "pkg",
    "package",
    "description",
    "vehicle description",
    "remarks",
    "notes",
    "comments",
  ],
};

/** Trim, remove BOM, normalize unicode spaces, lowercase, collapse whitespace, strip noisy punctuation. */
export function normalizeHeaderKey(header: string): string {
  if (header == null) return "";
  let s = String(header)
    .replace(/^\uFEFF/, "")
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, " ");
  s = s.trim().toLowerCase();
  s = s.replace(/\s+/g, " ");
  s = s.replace(/[#:;]+/g, " ");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

/** Build a map from normalized header string → canonical key */
function buildLookup(): Map<string, CanonicalKey> {
  const map = new Map<string, CanonicalKey>();
  for (const key of CANONICAL_KEYS) {
    const aliases = HEADER_ALIASES[key];
    if (aliases) {
      for (const a of aliases) {
        map.set(normalizeHeaderKey(a), key);
      }
    }
    map.set(normalizeHeaderKey(key), key);
  }
  return map;
}

const LOOKUP = buildLookup();

export function mapHeaderToCanonical(header: string): CanonicalKey | null {
  try {
    const k = normalizeHeaderKey(header);
    if (!k) return null;
    return LOOKUP.get(k) ?? null;
  } catch {
    return null;
  }
}

/** Coerce Excel/CSV cell values to a trimmed string; never throws. */
export function cellToString(val: unknown): string {
  try {
    if (val == null) return "";
    if (typeof val === "string") return val.trim();
    if (typeof val === "number" && Number.isFinite(val)) return String(val).trim();
    if (typeof val === "boolean") return val ? "true" : "";
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      return val.toISOString().slice(0, 10);
    }
    return String(val).trim();
  } catch {
    return "";
  }
}

export function parseNumberLoose(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (
    s === "" ||
    s === "-" ||
    /^n\/?a$/i.test(s) ||
    /^call$/i.test(s) ||
    /^tbd$/i.test(s)
  ) {
    return null;
  }
  let cleaned = s.replace(/[$€£¥\s,]/g, "");
  cleaned = cleaned.replace(/[^\d.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

const CURRENT_YEAR = new Date().getFullYear();

function parseYearFromString(raw: string): number | null {
  const n = parseNumberLoose(raw);
  if (n == null) return null;
  let y = Math.round(n);
  if (y >= 0 && y <= 99) {
    y += y >= 50 ? 1900 : 2000;
  }
  if (y < 1980 || y > CURRENT_YEAR + 1) return null;
  return y;
}

/** Parse model year from string or Excel-style year cell. */
export function parseYearValue(raw: unknown): number | null {
  try {
    if (raw == null || raw === "") return null;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      const y = Math.round(raw);
      if (y >= 1980 && y <= CURRENT_YEAR + 1) return y;
      if (raw > 20000 && raw < 200000) {
        const epoch = Date.UTC(1899, 11, 30);
        const d = new Date(epoch + raw * 86400000);
        if (!Number.isNaN(d.getTime())) {
          const yy = d.getUTCFullYear();
          if (yy >= 1980 && yy <= CURRENT_YEAR + 1) return yy;
        }
      }
      return null;
    }
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
      const yy = raw.getFullYear();
      if (yy >= 1980 && yy <= CURRENT_YEAR + 1) return yy;
      return null;
    }
    const s = cellToString(raw);
    if (!s) return null;
    const m = s.match(/\b(19|20)\d{2}\b/);
    if (m) return parseYearFromString(m[0]);
    return parseYearFromString(s);
  } catch {
    return null;
  }
}

/** Heuristic: header suggests distance is in miles (convert to km). */
function headerImpliesMiles(normalizedHeader: string): boolean {
  const h = normalizedHeader;
  if (h.includes("mile") || /\bmi\b/.test(h) || h === "mls" || h.endsWith(" miles"))
    return true;
  if (h.includes("km") || h.includes("kilom") || h.includes("odo") || h.includes("odometer"))
    return false;
  return false;
}

/** Whole days; ignores fractional days. Safe for missing or invalid input. */
export function parseDaysInStockValue(raw: unknown): number | null {
  try {
    if (raw == null || raw === "") return null;
    if (typeof raw === "number" && Number.isFinite(raw)) {
      const d = Math.round(raw);
      if (d < 0 || d > 9999) return null;
      return d;
    }
    const str = cellToString(raw);
    if (!str) return null;
    const n = parseNumberLoose(str);
    if (n == null || n < 0) return null;
    const d = Math.round(n);
    if (d > 9999) return null;
    return d;
  } catch {
    return null;
  }
}

export function parseKilometersValue(
  raw: unknown,
  originalHeader: string
): number | null {
  try {
    const str = cellToString(raw);
    if (!str) return null;
    const n = parseNumberLoose(str);
    if (n == null || n < 0) return null;
    const h = normalizeHeaderKey(originalHeader);
    const km = headerImpliesMiles(h) ? Math.round(n * 1.609344) : Math.round(n);
    return km >= 0 ? km : null;
  } catch {
    return null;
  }
}

/** VIN: allow spaces/dashes in source; validate length 8–17 for storage. */
export function normalizeVin(raw: unknown): string | null {
  try {
    const s = cellToString(raw).toUpperCase().replace(/[\s-]/g, "");
    if (s.length < 8 || s.length > 17) {
      if (s.length === 0) return null;
      return s;
    }
    return s;
  } catch {
    return null;
  }
}

function hasCanonicalValue(
  canonical: CanonicalKey,
  by: Partial<Record<CanonicalKey, string>>
): boolean {
  const v = by[canonical];
  return v != null && String(v).trim() !== "";
}

/**
 * First column in file order wins: first non-empty value per canonical field.
 * Later columns are ignored once a field is filled.
 */
function collectFirstNonEmptyByCanonical(
  raw: Record<string, unknown>,
  headers: string[]
): Partial<Record<CanonicalKey, string>> {
  const byCanonical: Partial<Record<CanonicalKey, string>> = {};

  for (const header of headers) {
    let canonical: CanonicalKey | null = null;
    try {
      canonical = mapHeaderToCanonical(header);
    } catch {
      continue;
    }
    if (!canonical) continue;
    if (hasCanonicalValue(canonical, byCanonical)) continue;

    let val: unknown;
    try {
      val = raw[header];
    } catch {
      continue;
    }

    if (canonical === "year") {
      if (val instanceof Date) {
        const y = parseYearValue(val);
        if (y != null) byCanonical.year = String(y);
        continue;
      }
      if (typeof val === "number" && Number.isFinite(val)) {
        const y = parseYearValue(val);
        if (y != null) byCanonical.year = String(y);
        continue;
      }
    }

    const str = cellToString(val);
    if (str !== "") byCanonical[canonical] = str;
  }

  return byCanonical;
}

/**
 * Merge kilometer candidates: scan all headers that map to kilometers;
 * use first parseable non-null value (file order).
 */
function pickKilometers(
  raw: Record<string, unknown>,
  headers: string[]
): number | null {
  for (const header of headers) {
    let canonical: CanonicalKey | null = null;
    try {
      canonical = mapHeaderToCanonical(header);
    } catch {
      continue;
    }
    if (canonical !== "kilometers") continue;
    let val: unknown;
    try {
      val = raw[header];
    } catch {
      continue;
    }
    const km = parseKilometersValue(val, header);
    if (km != null) return km;
  }
  return null;
}

function nullIfEmpty(s: string | null | undefined): string | null {
  if (s == null) return null;
  const t = s.trim();
  return t === "" ? null : t;
}

/**
 * Map a raw CSV/Excel row to NormalizedInventoryRow.
 * Never throws; invalid cells become null.
 */
export function normalizeRow(
  raw: Record<string, unknown>,
  headers: string[],
  sourceRowIndex: number
): NormalizedInventoryRow {
  const empty: NormalizedInventoryFields = {
    location: null,
    unitId: null,
    year: null,
    make: null,
    model: null,
    series: null,
    extColor: null,
    kilometers: null,
    daysInStock: null,
    vin: null,
    price: null,
    equip: null,
  };

  try {
    const byCanonical = collectFirstNonEmptyByCanonical(raw, headers);

    const year =
      byCanonical.year != null
        ? parseYearValue(byCanonical.year)
        : null;

    const price =
      byCanonical.price != null
        ? parseNumberLoose(byCanonical.price)
        : null;

    const kilometers = pickKilometers(raw, headers);

    const daysInStock =
      byCanonical.daysInStock != null
        ? parseDaysInStockValue(byCanonical.daysInStock)
        : null;

    const vin = byCanonical.vin != null ? normalizeVin(byCanonical.vin) : null;

    const shape: NormalizedInventoryFields = {
      location: nullIfEmpty(byCanonical.location),
      unitId: nullIfEmpty(byCanonical.unitId),
      year,
      make: nullIfEmpty(byCanonical.make),
      model: nullIfEmpty(byCanonical.model),
      series: nullIfEmpty(byCanonical.series),
      extColor: nullIfEmpty(byCanonical.extColor),
      kilometers,
      daysInStock,
      vin,
      price: price != null && price > 0 ? price : null,
      equip: nullIfEmpty(byCanonical.equip),
    };

    return { ...shape, sourceRowIndex };
  } catch {
    return { ...empty, sourceRowIndex };
  }
}

export function extractHeadersFromRow(
  firstRow: Record<string, unknown>
): string[] {
  try {
    return Object.keys(firstRow).filter((k) => k != null && String(k).trim() !== "");
  } catch {
    return [];
  }
}
