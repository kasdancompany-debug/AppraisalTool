import "server-only";

/**
 * Server-only valuation entry points (batch analysis, external merge helpers).
 * Prefer importing from here in Route Handlers / Server Actions instead of the root
 * `@/lib/valuation` barrel (which stays client-safe for `enrichInventory`).
 */
export {
  analyzeInventoryRows,
  MAX_LIVE_VALUATIONS,
} from "@/lib/valuation/service";
export { mergeExternalAppraisalDollar } from "@/lib/valuation/normalizeExternal";
export {
  vehicleDatabasesProvider,
  createVehicleDatabasesVehicleValuationProvider,
  VEHICLE_DATABASES_PROVIDER_ID,
} from "@/lib/valuation/providers/vehicleDatabasesProvider";
export {
  getValuationApiBaseUrl,
  getValuationApiKey,
  getValuationProviderMode,
  type ValuationProviderMode,
} from "@/lib/valuation/config";
export {
  mockVehicleValuationProvider,
  MOCK_VALUATION_PROVIDER_ID,
} from "@/lib/valuation/providers/mock-provider";
export {
  createRealVehicleValuationProvider,
  HTTP_VALUATION_PROVIDER_ID,
} from "@/lib/valuation/providers/real-provider";
