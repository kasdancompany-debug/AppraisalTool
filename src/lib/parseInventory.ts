/**
 * Browser-only parsing (File API, ArrayBuffer). Imported via dynamic `import()`
 * from client components so `xlsx` / Papa Parse stay out of the main bundle.
 * Do not import this module from Server Components or Route Handlers.
 *
 * On Vercel (and any static host), parsing still runs in the user’s browser; only
 * normalized row JSON is sent to `POST /api/inventory/analyze` — not the raw file.
 */
import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { NormalizedInventoryRow } from "@/lib/inventory/types";
import { extractHeadersFromRow, normalizeRow } from "@/lib/normalizeColumns";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/uploadLimits";

export interface ParseResult {
  rows: NormalizedInventoryRow[];
  warnings: string[];
}

function isEmptyRecord(row: Record<string, unknown>): boolean {
  return Object.values(row).every(
    (v) => v == null || String(v).trim() === ""
  );
}

function sheetToJsonRows(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
    raw: false,
  });
}

/**
 * Parse CSV text (browser) using PapaParse.
 */
export function parseInventoryCsv(text: string): ParseResult {
  const warnings: string[] = [];
  if (text == null || String(text).trim() === "") {
    return { rows: [], warnings: ["File is empty or could not be read as text."] };
  }

  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) =>
      String(h)
        .replace(/^\uFEFF/, "")
        .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, " ")
        .trim(),
  });

  if (parsed.errors.length) {
    const severe = parsed.errors.filter((e) => e.type === "Quotes" || e.code === "TooManyFields");
    if (severe.length) {
      warnings.push(`CSV parse notes: ${severe.map((e) => e.message).join("; ")}`);
    }
  }

  const rawData = Array.isArray(parsed.data) ? parsed.data : [];
  const data = rawData.filter(
    (row): row is Record<string, unknown> =>
      row != null && typeof row === "object" && !Array.isArray(row) && !isEmptyRecord(row as Record<string, unknown>)
  );
  if (data.length === 0) {
    return { rows: [], warnings: ["No data rows found in CSV."] };
  }

  const headers = extractHeadersFromRow(data[0]!);
  if (!headers.length) {
    return { rows: [], warnings: ["Could not detect column headers."] };
  }

  const rows: NormalizedInventoryRow[] = [];
  data.forEach((raw, i) => {
    try {
      rows.push(normalizeRow(raw, headers, i + 2));
    } catch {
      warnings.push(`Skipped malformed row at line ${i + 2}.`);
    }
  });

  return { rows, warnings };
}

/**
 * Parse Excel ArrayBuffer (.xls / .xlsx) in the browser.
 */
export function parseInventoryExcel(buffer: ArrayBuffer): ParseResult {
  const warnings: string[] = [];
  if (!buffer || buffer.byteLength === 0) {
    return { rows: [], warnings: ["Spreadsheet data was empty."] };
  }
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  } catch {
    return {
      rows: [],
      warnings: ["Could not read Excel file. It may be corrupted or password-protected."],
    };
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { rows: [], warnings: ["Workbook has no sheets."] };
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    return { rows: [], warnings: ["First sheet could not be read."] };
  }

  const jsonRows = sheetToJsonRows(sheet).filter(
    (row): row is Record<string, unknown> =>
      row != null &&
      typeof row === "object" &&
      !Array.isArray(row) &&
      !isEmptyRecord(row as Record<string, unknown>)
  );
  if (jsonRows.length === 0) {
    return { rows: [], warnings: ["No data rows found in spreadsheet."] };
  }

  const headers = extractHeadersFromRow(jsonRows[0]!);
  if (!headers.length) {
    return { rows: [], warnings: ["Could not detect column headers."] };
  }

  const rows: NormalizedInventoryRow[] = [];
  jsonRows.forEach((raw, i) => {
    try {
      rows.push(normalizeRow(raw, headers, i + 2));
    } catch {
      warnings.push(`Skipped malformed row at spreadsheet row ${i + 2}.`);
    }
  });

  return { rows, warnings };
}

const CSV_EXT = /\.csv$/i;
const EXCEL_EXT = /\.xlsx?$/i;

export function parseInventoryFile(file: File): Promise<ParseResult> {
  if (file.size === 0) {
    return Promise.resolve({
      rows: [],
      warnings: ["This file is empty."],
    });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return Promise.resolve({
      rows: [],
      warnings: [`File is too large. Maximum size is ${MAX_UPLOAD_LABEL}.`],
    });
  }

  const name = file.name.toLowerCase();

  if (CSV_EXT.test(name)) {
    return file
      .text()
      .then((text) => parseInventoryCsv(text))
      .catch(() => ({
        rows: [] as NormalizedInventoryRow[],
        warnings: ["Could not read this CSV file."],
      }));
  }

  if (EXCEL_EXT.test(name)) {
    return file
      .arrayBuffer()
      .then((buf) => parseInventoryExcel(buf))
      .catch(() => ({
        rows: [] as NormalizedInventoryRow[],
        warnings: ["Could not read this spreadsheet from disk."],
      }));
  }

  return Promise.resolve({
    rows: [],
    warnings: ["Unsupported file type. Please upload .csv, .xls, or .xlsx."],
  });
}
