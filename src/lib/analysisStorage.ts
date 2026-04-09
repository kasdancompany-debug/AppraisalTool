import type { AppraisalStatus, EnrichedInventoryRow } from "@/lib/inventory/types";
import { recommendedActionForStatus } from "@/lib/inventory/recommendedAction";

/** Primary snapshot — restored on refresh */
export const ANALYSIS_STORAGE_KEY = "sault-nissan-inventory-appraisal-v1";

/** Last cleared analysis — enables “Restore” without a database */
export const ANALYSIS_BACKUP_KEY = "sault-nissan-inventory-appraisal-v1-backup";

/** Current on-disk format */
const SCHEMA_VERSION = 2;

/** Stay under typical ~5MB localStorage limits with headroom */
const MAX_SERIALIZED_BYTES = 4_500_000;

/**
 * Session metadata persisted with row data (local-only).
 * `analyzedAt` is set when a file run completes; `persistedAt` updates on each save.
 */
export type AnalysisSessionMeta = {
  persistedAt: string;
  fileName: string | null;
  analyzedAt: string | null;
  rowCount: number;
};

export type StoredSession = {
  rows: EnrichedInventoryRow[];
  meta: AnalysisSessionMeta;
};

type StoredPayloadV2 = {
  v: 2;
  meta: AnalysisSessionMeta;
  rows: EnrichedInventoryRow[];
};

/** Legacy: only `savedAt` + rows */
type StoredPayloadV1 = {
  v: 1;
  savedAt: string;
  rows: EnrichedInventoryRow[];
};

const STATUSES: AppraisalStatus[] = [
  "ALIGNED",
  "OVER_MARKET",
  "UNDER_MARKET",
  "NO_APPRAISAL",
];

function isAppraisalStatus(s: unknown): s is AppraisalStatus {
  return typeof s === "string" && STATUSES.includes(s as AppraisalStatus);
}

function isEnrichedRow(x: unknown): x is EnrichedInventoryRow {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  if (typeof r.sourceRowIndex !== "number") return false;
  if (!isAppraisalStatus(r.status)) return false;
  if (!(r.appraisal === null || typeof r.appraisal === "number")) return false;
  if (!(r.diffDollar === null || typeof r.diffDollar === "number")) return false;
  if (!(r.diffPercent === null || typeof r.diffPercent === "number")) return false;
  return true;
}

function migrateLegacyRowStatuses(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw;
  return raw.map((item) => {
    if (!item || typeof item !== "object") return item;
    const r = item as Record<string, unknown>;
    if (r.status === "CLOSE") {
      return { ...r, status: "ALIGNED" };
    }
    return item;
  });
}

function parseRows(raw: unknown): EnrichedInventoryRow[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const rows = raw.filter(isEnrichedRow);
  if (rows.length !== raw.length) return null;
  return (rows as EnrichedInventoryRow[]).map((r) => {
    const withAction =
      r.recommendedAction != null
        ? r
        : { ...r, recommendedAction: recommendedActionForStatus(r.status) };
    return {
      ...withAction,
      daysInStock:
        withAction.daysInStock !== undefined && withAction.daysInStock !== null
          ? withAction.daysInStock
          : null,
    };
  });
}

function metaFromV1(savedAt: string, rows: EnrichedInventoryRow[]): AnalysisSessionMeta {
  return {
    persistedAt: savedAt,
    fileName: null,
    analyzedAt: savedAt,
    rowCount: rows.length,
  };
}

function isSessionMeta(x: unknown): x is AnalysisSessionMeta {
  if (!x || typeof x !== "object") return false;
  const m = x as Record<string, unknown>;
  if (typeof m.persistedAt !== "string") return false;
  if (m.fileName != null && typeof m.fileName !== "string") return false;
  if (m.analyzedAt != null && typeof m.analyzedAt !== "string") return false;
  if (typeof m.rowCount !== "number" || !Number.isFinite(m.rowCount)) return false;
  return true;
}

/**
 * Parse primary or backup payload. Returns null if missing, corrupt, or invalid — caller may remove key.
 */
function parseSessionPayload(json: string | null): StoredSession | null {
  if (!json) return null;
  try {
    const data = JSON.parse(json) as unknown;
    if (!data || typeof data !== "object") return null;
    const o = data as Record<string, unknown>;

    if (o.v === SCHEMA_VERSION) {
      const p = o as unknown as StoredPayloadV2;
      if (!isSessionMeta(p.meta)) return null;
      const rows = parseRows(migrateLegacyRowStatuses(p.rows));
      if (!rows?.length) return null;
      const meta: AnalysisSessionMeta = {
        ...p.meta,
        rowCount: rows.length,
      };
      return { rows, meta };
    }

    if (o.v === 1) {
      const p = o as StoredPayloadV1;
      if (typeof p.savedAt !== "string") return null;
      const rows = parseRows(migrateLegacyRowStatuses(p.rows));
      if (!rows?.length) return null;
      return {
        rows,
        meta: metaFromV1(p.savedAt, rows),
      };
    }

    return null;
  } catch {
    return null;
  }
}

function removeKeyIfPresent(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export type PersistOutcome =
  | { ok: true }
  | { ok: false; reason: "too_large" | "quota" | "unavailable" };

function byteLengthUtf16(s: string): number {
  return s.length * 2;
}

function buildPayload(rows: EnrichedInventoryRow[], meta: AnalysisSessionMeta): string {
  const payload: StoredPayloadV2 = {
    v: SCHEMA_VERSION,
    meta: {
      ...meta,
      rowCount: rows.length,
    },
    rows,
  };
  return JSON.stringify(payload);
}

/** Remove corrupt entries so the next visit starts clean */
function sanitizeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return;
    if (parseSessionPayload(raw) == null) {
      window.localStorage.removeItem(key);
    }
  } catch {
    removeKeyIfPresent(key);
  }
}

export function hasStoredAnalysis(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(ANALYSIS_STORAGE_KEY);
    return raw != null && parseSessionPayload(raw) != null;
  } catch {
    return false;
  }
}

export function hasBackupAnalysis(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(ANALYSIS_BACKUP_KEY);
    return raw != null && parseSessionPayload(raw) != null;
  } catch {
    return false;
  }
}

/**
 * Full session from primary storage (rows + metadata).
 */
export function loadStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ANALYSIS_STORAGE_KEY);
    const session = parseSessionPayload(raw);
    if (!session && raw) {
      sanitizeKey(ANALYSIS_STORAGE_KEY);
    }
    return session;
  } catch {
    sanitizeKey(ANALYSIS_STORAGE_KEY);
    return null;
  }
}

/** Backwards compatibility: rows only */
export function loadStoredAnalysis(): EnrichedInventoryRow[] | null {
  return loadStoredSession()?.rows ?? null;
}

export type BackupPeek = {
  meta: AnalysisSessionMeta;
  rowCount: number;
};

/**
 * Read backup metadata for UI (no need to expose full rows until restore).
 */
export function peekBackupSession(): BackupPeek | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ANALYSIS_BACKUP_KEY);
    const session = parseSessionPayload(raw);
    if (!session && raw) {
      sanitizeKey(ANALYSIS_BACKUP_KEY);
    }
    if (!session) return null;
    return {
      meta: session.meta,
      rowCount: session.rows.length,
    };
  } catch {
    sanitizeKey(ANALYSIS_BACKUP_KEY);
    return null;
  }
}

export function loadBackupAnalysis(): EnrichedInventoryRow[] | null {
  return loadBackupSession()?.rows ?? null;
}

export function loadBackupSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ANALYSIS_BACKUP_KEY);
    const session = parseSessionPayload(raw);
    if (!session && raw) {
      sanitizeKey(ANALYSIS_BACKUP_KEY);
    }
    return session;
  } catch {
    sanitizeKey(ANALYSIS_BACKUP_KEY);
    return null;
  }
}

export type SaveAnalysisOptions = {
  fileName?: string | null;
  analyzedAt?: string | null;
  /** Merge file name / analysis time from existing primary session (for auto-save after first write). */
  mergeFromStored?: boolean;
};

export function saveAnalysis(
  rows: EnrichedInventoryRow[],
  options: SaveAnalysisOptions = {}
): PersistOutcome {
  if (typeof window === "undefined") return { ok: false, reason: "unavailable" };

  let fileName = options.fileName ?? null;
  let analyzedAt = options.analyzedAt ?? null;

  if (options.mergeFromStored) {
    const existing = loadStoredSession();
    if (existing) {
      if (fileName == null) fileName = existing.meta.fileName;
      if (analyzedAt == null) analyzedAt = existing.meta.analyzedAt;
    }
  }

  const now = new Date().toISOString();
  const meta: AnalysisSessionMeta = {
    persistedAt: now,
    fileName: fileName?.trim() || null,
    analyzedAt: analyzedAt ?? now,
    rowCount: rows.length,
  };

  let json: string;
  try {
    json = buildPayload(rows, meta);
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  if (byteLengthUtf16(json) > MAX_SERIALIZED_BYTES) {
    return { ok: false, reason: "too_large" };
  }
  try {
    window.localStorage.setItem(ANALYSIS_STORAGE_KEY, json);
    return { ok: true };
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "";
    if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
      return { ok: false, reason: "quota" };
    }
    return { ok: false, reason: "quota" };
  }
}

export type ClearStoredOptions = {
  snapshotCurrent?: EnrichedInventoryRow[] | null;
  /** Metadata for the backup snapshot (e.g. current session before clear) */
  sessionMeta?: AnalysisSessionMeta | null;
};

export function clearStoredAnalysis(options: ClearStoredOptions = {}): void {
  if (typeof window === "undefined") return;
  const { snapshotCurrent, sessionMeta } = options;
  try {
    if (snapshotCurrent?.length) {
      const now = new Date().toISOString();
      const meta: AnalysisSessionMeta = sessionMeta
        ? {
            ...sessionMeta,
            persistedAt: now,
            rowCount: snapshotCurrent.length,
          }
        : {
            persistedAt: now,
            fileName: null,
            analyzedAt: now,
            rowCount: snapshotCurrent.length,
          };
      const json = buildPayload(snapshotCurrent, meta);
      if (byteLengthUtf16(json) <= MAX_SERIALIZED_BYTES) {
        try {
          window.localStorage.setItem(ANALYSIS_BACKUP_KEY, json);
        } catch {
          /* backup is best-effort */
        }
      }
    }
    window.localStorage.removeItem(ANALYSIS_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function restoreBackupToPrimary(): PersistOutcome {
  if (typeof window === "undefined") return { ok: false, reason: "unavailable" };
  const session = loadBackupSession();
  if (!session?.rows.length) return { ok: false, reason: "unavailable" };
  return saveAnalysis(session.rows, {
    fileName: session.meta.fileName,
    analyzedAt: session.meta.analyzedAt,
    mergeFromStored: false,
  });
}

export function removeBackup(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ANALYSIS_BACKUP_KEY);
  } catch {
    /* ignore */
  }
}

/** Clears only the primary snapshot (e.g. before replacing with a new file run). */
export function clearPrimarySession(): void {
  removeKeyIfPresent(ANALYSIS_STORAGE_KEY);
}
