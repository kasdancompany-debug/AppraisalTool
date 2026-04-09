import type { EnrichedInventoryRow } from "@/lib/inventory/types";

/**
 * Normalizes provider confidence to a 0–100 integer, or null if unknown / out of range.
 */
export function valuationConfidenceToPercent(
  confidence: number | null | undefined
): number | null {
  if (confidence == null || !Number.isFinite(confidence)) return null;
  if (confidence >= 0 && confidence <= 1) return Math.round(confidence * 100);
  if (confidence > 1 && confidence <= 100) return Math.round(confidence);
  return null;
}

/** Short UI label e.g. "87%"; null when confidence is missing or unusable. */
export function formatValuationConfidencePercent(
  confidence: number | null | undefined
): string | null {
  const pct = valuationConfidenceToPercent(confidence);
  return pct != null ? `${pct}%` : null;
}

/**
 * One line describing confidence when it adds information (suppresses very high scores).
 */
export function formatConfidenceLine(
  confidence: number | null | undefined
): string | null {
  const pct = valuationConfidenceToPercent(confidence);
  if (pct == null) return null;
  if (pct >= 93) return null;
  return `Confidence about ${pct}%—use as directional, not exact.`;
}

/** Short label for {@link EnrichedInventoryRow.valuationSource} in panels and summaries. */
export function formatValuationSourceLabel(raw: string): string {
  const t = raw.trim();
  const low = t.toLowerCase();
  if (low === "http") return "Connected pricing service";
  if (low === "mock") return "Built-in estimate";
  return t;
}

export function hasValuationMeta(row: EnrichedInventoryRow): boolean {
  if (row.valuationFallbackError) return true;
  if (row.valuationError) return true;
  if (formatConfidenceLine(row.valuationConfidence)) return true;
  const src = row.valuationSource?.trim().toLowerCase();
  if (src && src !== "mock") return true;
  if (
    row.status === "NO_APPRAISAL" &&
    row.appraisal == null &&
    !row.valuationFallbackError &&
    !row.valuationError &&
    !hasCoreVehicleData(row)
  ) {
    return true;
  }
  return false;
}

export type ValuationMetaLine = { kind: "paragraph" | "muted"; text: string };

export function buildValuationMetaLines(
  row: EnrichedInventoryRow
): ValuationMetaLine[] {
  const out: ValuationMetaLine[] = [];

  const src = row.valuationSource?.trim();
  if (src) {
    const low = src.toLowerCase();
    if (low === "http") {
      out.push({
        kind: "paragraph",
        text: "Estimated via provider (connected pricing service).",
      });
    } else if (low === "mock") {
      out.push({
        kind: "paragraph",
        text: "Estimated using the built-in model.",
      });
    } else {
      out.push({
        kind: "paragraph",
        text: `Estimated via provider (${src}).`,
      });
    }
  }

  if (row.valuationFallbackError) {
    out.push({
      kind: "paragraph",
      text: "Fallback estimate used. Live pricing did not return a usable value for this unit.",
    });
    out.push({
      kind: "muted",
      text: truncate(row.valuationFallbackError, 160),
    });
  }

  if (row.valuationError) {
    out.push({
      kind: "paragraph",
      text: "Provider note:",
    });
    out.push({
      kind: "muted",
      text: truncate(row.valuationError, 200),
    });
  }

  const conf = formatConfidenceLine(row.valuationConfidence);
  if (conf) {
    out.push({ kind: "muted", text: conf });
  }

  if (
    row.status === "NO_APPRAISAL" &&
    row.appraisal == null &&
    !row.valuationFallbackError &&
    !row.valuationError &&
    !hasCoreVehicleData(row)
  ) {
    out.push({
      kind: "muted",
      text: "Missing vehicle data—an estimate needs VIN, year, make, model, mileage, and price.",
    });
  }

  return out;
}

function hasCoreVehicleData(row: EnrichedInventoryRow): boolean {
  return (
    row.year != null &&
    Boolean(row.make?.trim()) &&
    Boolean(row.model?.trim()) &&
    row.kilometers != null &&
    Boolean(row.vin?.trim()) &&
    row.price != null
  );
}

function truncate(s: string, max: number): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}
