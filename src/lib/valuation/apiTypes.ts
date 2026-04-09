/**
 * Normalized wire shapes for a future HTTP appraisal integration.
 * Adjust field names / nesting to match your vendor when wiring `createRealVehicleValuationProvider`.
 *
 * Money as integer cents avoids float drift on the wire; map to dollars before `ValuationResult`.
 */
export type ExternalAppraisalVehiclePayload = {
  /** 1-based index in the originating batch (stable correlation). */
  batchIndex: number;
  listPriceCents: number;
  modelYear: number;
  odometerKm: number;
  vin?: string | null;
  make?: string | null;
  model?: string | null;
  series?: string | null;
};

export type ExternalAppraisalVehicleSuccess = {
  ok: true;
  appraisalCents: number;
  currency: "CAD";
  /** Optional vendor confidence 0–1 for UI or QA later */
  confidence?: number;
};

export type ExternalAppraisalVehicleError = {
  ok: false;
  code: string;
  message: string;
};

export type ExternalAppraisalVehicleOutcome =
  | ExternalAppraisalVehicleSuccess
  | ExternalAppraisalVehicleError;

/**
 * Placeholder batch envelope — replace with the vendor’s contract (auth, dealer id, etc.).
 */
export type ExternalAppraisalBatchRequest = {
  requestId: string;
  vehicles: ExternalAppraisalVehiclePayload[];
};

export type ExternalAppraisalBatchResponse = {
  requestId: string;
  /** Parallel to `vehicles` order or keyed by batchIndex — vendor-dependent */
  results: Array<{
    batchIndex: number;
    outcome: ExternalAppraisalVehicleOutcome;
  }>;
};
