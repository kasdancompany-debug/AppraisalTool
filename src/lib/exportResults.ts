/**
 * Client-side export helpers (Blob + download anchor). Safe for browser only.
 * `downloadXlsx` lazy-loads `exceljs` — keep that pattern for bundle size on Vercel.
 */
import type { EnrichedInventoryRow } from "@/lib/inventory/types";
import { statusLabel } from "@/lib/statusLabels";

const moneyFmt = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

const moneySignedFmt = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

function formatMoneyCsv(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  return moneyFmt.format(n);
}

function formatDiffMoneyCsv(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  return moneySignedFmt.format(n);
}

function formatPercentCsv(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  const rounded = Math.round(n * 100) / 100;
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(2)}%`;
}

function formatKmCsv(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "";
  return `${n.toLocaleString("en-CA")} km`;
}

function escapeCsvCell(s: string): string {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * Analyzed export columns — manager-friendly order (includes Equip).
 */
export const EXPORT_HEADERS = [
  "VIN",
  "Year",
  "Make",
  "Model",
  "Kilometers",
  "Price",
  "Estimated Value",
  "Diff $",
  "Diff %",
  "Status",
  "Recommended Action",
  "Lot Location",
  "Stock #",
  "Equip",
] as const;

function buildCsvRow(row: EnrichedInventoryRow): string[] {
  return [
    row.vin ?? "",
    row.year != null && Number.isFinite(row.year) ? String(row.year) : "",
    row.make ?? "",
    row.model ?? "",
    formatKmCsv(row.kilometers),
    formatMoneyCsv(row.price),
    formatMoneyCsv(row.appraisal),
    formatDiffMoneyCsv(row.diffDollar),
    formatPercentCsv(row.diffPercent),
    statusLabel(row.status),
    row.recommendedAction ?? "",
    row.location ?? "",
    row.unitId ?? "",
    row.equip ?? "",
  ];
}

export function exportResultsCsv(rows: EnrichedInventoryRow[]): string {
  const lines: string[] = [];
  lines.push(EXPORT_HEADERS.map((h) => escapeCsvCell(h)).join(","));
  for (const row of rows) {
    lines.push(buildCsvRow(row).map(escapeCsvCell).join(","));
  }
  return "\uFEFF" + lines.join("\r\n");
}

export function downloadCsv(
  rows: EnrichedInventoryRow[],
  filename: string
): void {
  const csv = exportResultsCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(
    blob,
    filename.endsWith(".csv") ? filename : `${filename}.csv`
  );
}

/** Excel number format strings (readable in Excel / 365). */
const XL_FMT = {
  money: '"$"#,##0',
  moneySigned: '"$"#,##0',
  percent: "0.00%",
  km: "#,##0",
  year: "0",
} as const;

function excelCellValue(
  row: EnrichedInventoryRow,
  col: number
): { value: string | number | null; numFmt?: string } {
  switch (col) {
    case 1:
      return { value: row.vin ?? "" };
    case 2:
      return row.year != null && Number.isFinite(row.year)
        ? { value: row.year, numFmt: XL_FMT.year }
        : { value: "" };
    case 3:
      return { value: row.make ?? "" };
    case 4:
      return { value: row.model ?? "" };
    case 5:
      return row.kilometers != null && Number.isFinite(row.kilometers)
        ? { value: row.kilometers, numFmt: XL_FMT.km }
        : { value: "" };
    case 6:
      return row.price != null && Number.isFinite(row.price)
        ? { value: row.price, numFmt: XL_FMT.money }
        : { value: "" };
    case 7:
      return row.appraisal != null && Number.isFinite(row.appraisal)
        ? { value: row.appraisal, numFmt: XL_FMT.money }
        : { value: "" };
    case 8:
      return row.diffDollar != null && Number.isFinite(row.diffDollar)
        ? { value: row.diffDollar, numFmt: XL_FMT.moneySigned }
        : { value: "" };
    case 9:
      return row.diffPercent != null && Number.isFinite(row.diffPercent)
        ? {
            value: row.diffPercent / 100,
            numFmt: XL_FMT.percent,
          }
        : { value: "" };
    case 10:
      return { value: statusLabel(row.status) };
    case 11:
      return { value: row.recommendedAction ?? "" };
    case 12:
      return { value: row.location ?? "" };
    case 13:
      return { value: row.unitId ?? "" };
    case 14:
      return { value: row.equip ?? "" };
    default:
      return { value: "" };
  }
}

/** Width heuristic: header + sample of rows, capped. */
function columnWidths(
  rows: EnrichedInventoryRow[],
  sampleSize: number
): number[] {
  const widths = EXPORT_HEADERS.map((h) =>
    Math.min(48, Math.max(10, h.length + 2))
  );

  const sample = rows.slice(0, sampleSize);
  for (const row of sample) {
    const csv = buildCsvRow(row);
    csv.forEach((cell, i) => {
      const len = Math.min(52, Math.max(widths[i] ?? 10, cell.length + 2));
      widths[i] = len;
    });
  }
  return widths;
}

/**
 * Styled XLSX: bold header row, frozen panes, column widths, number formats.
 * Uses ExcelJS — suitable for review in Excel / 365.
 */
export async function downloadXlsx(
  rows: EnrichedInventoryRow[],
  filename: string
): Promise<void> {
  if (rows.length === 0) return;

  let ExcelJS: { Workbook: new () => import("exceljs").Workbook };
  try {
    const mod = await import("exceljs");
    ExcelJS =
      ((mod as unknown as { default?: typeof ExcelJS }).default ??
        mod) as typeof ExcelJS;
  } catch {
    throw new Error(
      "Could not load the Excel export module. Check your connection and try again."
    );
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "PricePulse";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Inventory Review", {
    properties: { defaultRowHeight: 18 },
  });

  sheet.views = [
    {
      state: "frozen",
      xSplit: 0,
      ySplit: 1,
      topLeftCell: "A2",
      activeCell: "A2",
      showGridLines: true,
    },
  ];

  const headerRow = sheet.addRow([...EXPORT_HEADERS]);
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle", wrapText: false };
  headerRow.height = 22;
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF1F5F9" },
  };
  headerRow.border = {
    bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
  };

  for (const dataRow of rows) {
    const excelRow = sheet.addRow([]);
    excelRow.height = 18;
    for (let c = 1; c <= 14; c++) {
      const cell = excelRow.getCell(c);
      const { value, numFmt } = excelCellValue(dataRow, c);
      const empty =
        value === "" ||
        value == null ||
        (typeof value === "number" && !Number.isFinite(value));
      cell.value = empty ? null : value;
      if (!empty && numFmt) cell.numFmt = numFmt;
      cell.alignment = { vertical: "middle", wrapText: c === 14 };
    }
  }

  const widths = columnWidths(rows, 200);
  widths.forEach((wch, i) => {
    sheet.getColumn(i + 1).width = wch;
  });

  let buf: ArrayBuffer;
  try {
    buf = (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
  } catch {
    throw new Error(
      "Excel export failed (workbook could not be built). Try CSV export or fewer rows."
    );
  }
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const name = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  triggerDownload(blob, name);
}

function triggerDownload(blob: Blob, filename: string): void {
  let url: string | undefined;
  try {
    url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
