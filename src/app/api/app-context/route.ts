import { NextResponse } from "next/server";
import { getValuationProviderMode } from "@/lib/valuation/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Executive dashboard label for configured valuation pipeline (no secrets). */
function dataSourceStatus(
  mode: ReturnType<typeof getValuationProviderMode>
): "Mock" | "Live API" | "Hybrid" {
  switch (mode) {
    case "http":
      return "Live API";
    case "vehicledatabases":
      return "Hybrid";
    case "mock":
    default:
      return "Mock";
  }
}

export async function GET() {
  const mode = getValuationProviderMode();
  return NextResponse.json({
    valuationMode: mode,
    dataSourceStatus: dataSourceStatus(mode),
  });
}
