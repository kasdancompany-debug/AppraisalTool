/**
 * Shared display formatting for inventory tables and detail panels (en-CA, CAD).
 * Keep presentation logic out of components where possible.
 */

const LOCALE = "en-CA" as const;

const cad = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const cadSigned = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

export function formatInventoryMoney(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return cad.format(value);
}

export function formatInventoryMoneySigned(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return cadSigned.format(value);
}

export function formatInventoryKm(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toLocaleString(LOCALE)} km`;
}

export function formatInventoryDiffPercent(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const rounded = Math.round(value * 100) / 100;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)}%`;
}

/** Tailwind text color classes for list − estimate ($). */
export function inventoryDiffDollarToneClass(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "";
  if (value > 0) return "text-rose-800 dark:text-rose-200";
  if (value < 0) return "text-emerald-800 dark:text-emerald-200";
  return "";
}
