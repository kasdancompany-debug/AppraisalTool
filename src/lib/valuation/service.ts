import "server-only";

import pLimit from "p-limit";
import type { BatchValuationResponse } from "@/lib/valuation/types";
import type {
  EnrichedInventoryRow,
  NormalizedInventoryRow,
} from "@/lib/inventory/types";
import { getValuationProviderMode } from "@/lib/valuation/config";
import {
  hasCoreFieldsForAppraisal,
  normalizedRowToVehicleValuationInput,
} from "@/lib/valuation/eligibility";
import { summarizeEnrichedRows } from "@/lib/inventory/compare";
import { mockVehicleValuationProvider } from "@/lib/valuation/providers/mock-provider";
import {
  createRealVehicleValuationProvider,
  HTTP_VALUATION_PROVIDER_ID,
} from "@/lib/valuation/providers/real-provider";
import { createVehicleDatabasesVehicleValuationProvider } from "@/lib/valuation/providers/vehicleDatabasesProvider";
import { evaluateWithFallback } from "@/lib/valuation/fallback";
import {
  emptyAppraisalFields,
  mergeValuationIntoRow,
} from "@/lib/valuation/enrichFromValuation";
import type { VehicleValuationProvider } from "@/lib/valuation/types";
import { sanitizeVehicleValuationResult } from "@/lib/valuation/types";

const VDB_SOURCE = "VehicleDatabases";
const MOCK_SOURCE = "mock";

/** Max VehicleDatabases API calls per batch (sandbox / credit safety). Remaining eligible rows use mock only. */
export const MAX_LIVE_VALUATIONS = 10;

function getConcurrency(): number {
  const raw = process.env.VALUATION_CONCURRENCY?.trim();
  const n = raw ? Number.parseInt(raw, 10) : 6;
  if (!Number.isFinite(n) || n < 1) return 6;
  return Math.min(32, n);
}

/**
 * Per file order: first `maxLive` eligible rows with non-empty VIN may hit the live API.
 */
function buildVehicleDbLiveFlags(
  rows: NormalizedInventoryRow[],
  maxLive: number
): boolean[] {
  let budget = maxLive;
  return rows.map((row) => {
    if (budget <= 0) return false;
    if (!hasCoreFieldsForAppraisal(row)) return false;
    const input = normalizedRowToVehicleValuationInput(row);
    if (!input) return false;
    const vin = input.vin?.trim() ?? "";
    if (!vin) return false;
    budget -= 1;
    return true;
  });
}

type VdbRowDiag = {
  liveAttempted: boolean;
  liveSucceeded: boolean;
  liveFailed: boolean;
  fallbackUsed: boolean;
  missingVin: boolean;
};

function logValuationDiagnostics(params: {
  mode: "mock" | "http" | "vehicledatabases";
  totalRows: number;
  durationMs: number;
  skipped: number;
  liveAttempted: number;
  liveSucceeded: number;
  liveFailed: number;
  fallbackUsed: number;
  missingVinCount: number;
  thrownRows: number;
  fallbackRowCount: number;
  /** Extra row-quality counts when not using VehicleDatabases live cap */
  otherModeTally?: {
    vdbLive: number;
    httpLive: number;
    mockDirect: number;
    fallbackMock: number;
    missingVinFallback: number;
    failedValuation: number;
  };
}): void {
  const base = {
    mode: params.mode,
    totalRows: params.totalRows,
    durationMs: params.durationMs,
    skipped: params.skipped,
    liveAttempted: params.liveAttempted,
    liveSucceeded: params.liveSucceeded,
    liveFailed: params.liveFailed,
    fallbackUsed: params.fallbackUsed,
    missingVinCount: params.missingVinCount,
    thrownRows: params.thrownRows,
    fallbackRowCount: params.fallbackRowCount,
  };
  console.info(
    "[valuation]",
    JSON.stringify(
      params.otherModeTally
        ? { ...base, other: params.otherModeTally }
        : base
    )
  );
}

function tallyValuationRowOutcomes(
  rows: NormalizedInventoryRow[],
  enriched: EnrichedInventoryRow[],
  mode: "mock" | "http" | "vehicledatabases"
): {
  skipped: number;
  vdbLive: number;
  httpLive: number;
  mockDirect: number;
  fallbackMock: number;
  missingVin: number;
  failedValuation: number;
} {
  let skipped = 0;
  let vdbLive = 0;
  let httpLive = 0;
  let mockDirect = 0;
  let fallbackMock = 0;
  let missingVin = 0;
  let failedValuation = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const e = enriched[i];
    if (!r || !e) continue;

    const eligible =
      hasCoreFieldsForAppraisal(r) &&
      normalizedRowToVehicleValuationInput(r) != null;

    if (!eligible) {
      skipped += 1;
      continue;
    }

    if (mode === "mock") {
      if (e.appraisal != null) mockDirect += 1;
      else failedValuation += 1;
      continue;
    }

    if (e.valuationFallbackError === "missing_vin") {
      missingVin += 1;
    }

    if (
      mode === "vehicledatabases" &&
      e.valuationSource === VDB_SOURCE &&
      e.appraisal != null
    ) {
      vdbLive += 1;
    } else if (
      mode === "http" &&
      e.valuationSource === HTTP_VALUATION_PROVIDER_ID &&
      e.appraisal != null
    ) {
      httpLive += 1;
    } else if (
      e.valuationFallbackError != null &&
      e.appraisal != null &&
      e.valuationSource === MOCK_SOURCE
    ) {
      fallbackMock += 1;
    } else if (e.appraisal == null) {
      failedValuation += 1;
    }
  }

  return {
    skipped,
    vdbLive,
    httpLive,
    mockDirect,
    fallbackMock,
    missingVin,
    failedValuation,
  };
}

function aggregateVdbDiags(diags: (VdbRowDiag | undefined)[]): {
  liveAttempted: number;
  liveSucceeded: number;
  liveFailed: number;
  fallbackUsed: number;
  missingVinCount: number;
} {
  let liveAttempted = 0;
  let liveSucceeded = 0;
  let liveFailed = 0;
  let fallbackUsed = 0;
  let missingVinCount = 0;
  for (const d of diags) {
    if (!d) continue;
    if (d.liveAttempted) liveAttempted += 1;
    if (d.liveSucceeded) liveSucceeded += 1;
    if (d.liveFailed) liveFailed += 1;
    if (d.fallbackUsed) fallbackUsed += 1;
    if (d.missingVin) missingVinCount += 1;
  }
  return {
    liveAttempted,
    liveSucceeded,
    liveFailed,
    fallbackUsed,
    missingVinCount,
  };
}

async function processRow(
  row: NormalizedInventoryRow,
  mock: VehicleValuationProvider,
  real: VehicleValuationProvider,
  vehicleDb: VehicleValuationProvider,
  mode: "mock" | "http" | "vehicledatabases",
  vehicleDbLiveAllowed: boolean
): Promise<{
  enriched: EnrichedInventoryRow;
  usedFallback: boolean;
  vdbDiag?: VdbRowDiag;
}> {
  if (!hasCoreFieldsForAppraisal(row)) {
    return {
      enriched: {
        ...row,
        ...emptyAppraisalFields(),
      },
      usedFallback: false,
    };
  }

  const input = normalizedRowToVehicleValuationInput(row);
  if (!input) {
    return {
      enriched: { ...row, ...emptyAppraisalFields() },
      usedFallback: false,
    };
  }

  if (mode === "mock") {
    const raw = await mock.evaluate(input);
    const out = sanitizeVehicleValuationResult(raw);
    return {
      enriched: mergeValuationIntoRow(row, out, {
        usedFallback: false,
        primaryError: null,
      }),
      usedFallback: false,
    };
  }

  if (mode === "vehicledatabases") {
    const vin = input.vin?.trim() ?? "";
    const missingVin = vin === "";

    if (missingVin || !vehicleDbLiveAllowed) {
      const raw = await mock.evaluate(input);
      const out = sanitizeVehicleValuationResult(raw);
      return {
        enriched: mergeValuationIntoRow(row, out, {
          usedFallback: false,
          primaryError: null,
        }),
        usedFallback: false,
        vdbDiag: {
          liveAttempted: false,
          liveSucceeded: false,
          liveFailed: false,
          fallbackUsed: true,
          missingVin,
        },
      };
    }

    const { output, usedFallback, primaryError } = await evaluateWithFallback(
      input,
      vehicleDb,
      mock
    );
    const out = sanitizeVehicleValuationResult(output);
    return {
      enriched: mergeValuationIntoRow(row, out, {
        usedFallback,
        primaryError,
      }),
      usedFallback,
      vdbDiag: {
        liveAttempted: true,
        liveSucceeded: !usedFallback,
        liveFailed: usedFallback,
        fallbackUsed: usedFallback,
        missingVin: false,
      },
    };
  }

  const { output, usedFallback, primaryError } = await evaluateWithFallback(
    input,
    real,
    mock
  );
  const out = sanitizeVehicleValuationResult(output);
  return {
    enriched: mergeValuationIntoRow(row, out, {
      usedFallback,
      primaryError,
    }),
    usedFallback,
  };
}

/**
 * Server-only batch analysis: concurrency-limited, provider-based, per-row HTTP→mock fallback.
 *
 * Pipeline: normalized rows → eligibility → provider(s) → merge valuation + pricing + recommendation.
 */
export async function analyzeInventoryRows(
  rows: NormalizedInventoryRow[]
): Promise<BatchValuationResponse> {
  const start = Date.now();
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      rows: [],
      summary: {
        total: 0,
        aligned: 0,
        overMarket: 0,
        underMarket: 0,
        noAppraisal: 0,
      },
      meta: {
        providerId: "none",
        durationMs: 0,
        failedRowCount: 0,
        fallbackRowCount: 0,
      },
    };
  }

  const mode = getValuationProviderMode();
  const mock = mockVehicleValuationProvider;
  const real = createRealVehicleValuationProvider();
  const vehicleDb = createVehicleDatabasesVehicleValuationProvider();
  const limit = pLimit(getConcurrency());

  const liveFlags =
    mode === "vehicledatabases"
      ? buildVehicleDbLiveFlags(rows, MAX_LIVE_VALUATIONS)
      : rows.map(() => false);

  let failedRowCount = 0;
  let fallbackRowCount = 0;

  const vdbDiags: (VdbRowDiag | undefined)[] = new Array(rows.length);

  const enriched = await Promise.all(
    rows.map((row, index) =>
      limit(async () => {
        try {
          const {
            enriched: e,
            usedFallback,
            vdbDiag,
          } = await processRow(
            row,
            mock,
            real,
            vehicleDb,
            mode,
            liveFlags[index] ?? false
          );
          vdbDiags[index] = vdbDiag;
          if (usedFallback) fallbackRowCount += 1;
          return e;
        } catch {
          failedRowCount += 1;
          return {
            ...row,
            ...emptyAppraisalFields(),
            parseWarning: "Valuation failed",
          } satisfies EnrichedInventoryRow;
        }
      })
    )
  );

  const durationMs = Date.now() - start;

  const vdbAgg =
    mode === "vehicledatabases" ? aggregateVdbDiags(vdbDiags) : null;

  const tally = tallyValuationRowOutcomes(rows, enriched, mode);

  logValuationDiagnostics({
    mode,
    totalRows: rows.length,
    durationMs,
    skipped: tally.skipped,
    liveAttempted: vdbAgg?.liveAttempted ?? 0,
    liveSucceeded: vdbAgg?.liveSucceeded ?? 0,
    liveFailed: vdbAgg?.liveFailed ?? 0,
    fallbackUsed: vdbAgg?.fallbackUsed ?? 0,
    missingVinCount: vdbAgg?.missingVinCount ?? 0,
    thrownRows: failedRowCount,
    fallbackRowCount,
    ...(mode === "vehicledatabases"
      ? {}
      : {
          otherModeTally: {
            vdbLive: tally.vdbLive,
            httpLive: tally.httpLive,
            mockDirect: tally.mockDirect,
            fallbackMock: tally.fallbackMock,
            missingVinFallback: tally.missingVin,
            failedValuation: tally.failedValuation,
          },
        }),
  });

  const summary = summarizeEnrichedRows(enriched);

  let batchWarning: string | undefined;
  if (mode === "http" && fallbackRowCount === rows.length && rows.length > 0) {
    batchWarning =
      "Live pricing service did not return values for this run. Estimated Values use the built-in model instead.";
  }
  if (
    mode === "vehicledatabases" &&
    vdbAgg != null &&
    vdbAgg.liveAttempted > 0 &&
    vdbAgg.liveSucceeded === 0 &&
    rows.length > 0
  ) {
    batchWarning =
      "VehicleDatabases did not return values for this run. Estimated Values use the built-in model instead.";
  }

  return {
    rows: enriched,
    summary,
    meta: {
      providerId:
        mode === "http"
          ? real.id
          : mode === "vehicledatabases"
            ? vehicleDb.id
            : mock.id,
      durationMs,
      failedRowCount,
      fallbackRowCount,
    },
    batchWarning,
  };
}
