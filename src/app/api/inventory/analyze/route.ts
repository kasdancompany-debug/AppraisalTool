import { NextResponse } from "next/server";
import { MAX_ANALYZE_ROWS_PER_REQUEST } from "@/lib/analysisLimits";
import { analyzeInventoryRows } from "@/lib/valuation/service";
import type { NormalizedInventoryRow } from "@/lib/inventory/types";

/**
 * Server-side inventory analysis: normalized rows → valuation providers → enriched rows.
 * Parsing and column mapping stay on the client; this route only runs `analyzeInventoryRows`.
 */
export const runtime = "nodejs";

/** Vercel: extend serverless limit for large batches (requires a plan that supports it; otherwise the platform cap applies). */
export const maxDuration = 60;

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function isValidRowsPayload(rows: unknown): rows is NormalizedInventoryRow[] {
  if (!Array.isArray(rows)) return false;
  if (rows.length > MAX_ANALYZE_ROWS_PER_REQUEST) return false;
  for (const r of rows) {
    if (r == null || typeof r !== "object" || Array.isArray(r)) return false;
    const o = r as Record<string, unknown>;
    if (typeof o.sourceRowIndex !== "number" || !Number.isFinite(o.sourceRowIndex)) {
      return false;
    }
  }
  return true;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isRecord(body) || !("rows" in body)) {
    return NextResponse.json(
      { error: "Expected body { rows: NormalizedInventoryRow[] }" },
      { status: 400 }
    );
  }

  if (!isValidRowsPayload(body.rows)) {
    const n = Array.isArray(body.rows) ? body.rows.length : 0;
    if (n > MAX_ANALYZE_ROWS_PER_REQUEST) {
      return NextResponse.json(
        {
          error: `Too many rows (max ${MAX_ANALYZE_ROWS_PER_REQUEST.toLocaleString("en-CA")} per run).`,
        },
        { status: 413 }
      );
    }
    return NextResponse.json(
      { error: "Invalid rows: each entry must be an object with a numeric sourceRowIndex." },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeInventoryRows(body.rows);
    return NextResponse.json(result);
  } catch (e) {
    console.error("[api/inventory/analyze]", e);
    return NextResponse.json(
      { error: "Analysis failed on the server. Try again with a smaller file or later." },
      { status: 500 }
    );
  }
}
