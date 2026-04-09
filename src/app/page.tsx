"use client";

import * as React from "react";
import Image from "next/image";
import {
  Download,
  FileUp,
  Search,
  Trash2,
  History,
} from "lucide-react";
import {
  AnalysisErrorCallout,
  InitialUploadAside,
  InventoryEmptyFilterState,
  InventoryEmptySearchState,
} from "@/components/inventory-empty-states";
import { UploadZone } from "@/components/upload-zone";
import { AnalysisProcessingView } from "@/components/analysis-processing-view";
import { SummaryCards } from "@/components/summary-cards";
import { ReviewSnapshot } from "@/components/review-snapshot";
import { FilterBar } from "@/components/filter-bar";
import { InventoryVehicleSheet } from "@/components/inventory-vehicle-sheet";
import { ResultsTable } from "@/components/results-table";
import { Button } from "@/components/ui/button";
import { enrichInventory } from "@/lib/valuation";
import {
  filterRowsBySearch,
  sortRows,
  type SortableColumn,
  type SortDirection,
} from "@/lib/inventoryTableQuery";
import type { EnrichedInventoryRow, StatusFilter } from "@/lib/inventory/types";
import { STATUS_LABEL } from "@/lib/statusLabels";
import { PRICING_STANCE_SUBTITLE } from "@/lib/uxCopy";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { PricePulseWordmark } from "@/components/price-pulse-wordmark";
import { PricingStanceLegend } from "@/components/pricing-stance-legend";
import {
  SessionMetaLine,
  SessionMetaStrip,
} from "@/components/session-meta-strip";
import type { AnalysisSessionMeta } from "@/lib/analysisStorage";
import {
  clearStoredAnalysis,
  hasBackupAnalysis,
  loadBackupSession,
  loadStoredSession,
  peekBackupSession,
  removeBackup,
  restoreBackupToPrimary,
  saveAnalysis,
} from "@/lib/analysisStorage";
import { clampDetailIndexToList } from "@/lib/inventoryDetailPanel";
import { MAX_ANALYZE_ROWS_PER_REQUEST } from "@/lib/analysisLimits";

type PageError = { message: string; variant: "analysis" | "file" };

export default function HomePage() {
  const analyzeAbortRef = React.useRef<AbortController | null>(null);
  const analyzeGenRef = React.useRef(0);
  const skipPersistRef = React.useRef(true);
  const [loading, setLoading] = React.useState(false);
  const [processingRowCount, setProcessingRowCount] = React.useState<
    number | null
  >(null);
  const [error, setError] = React.useState<PageError | null>(null);
  const [warnings, setWarnings] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<EnrichedInventoryRow[] | null>(null);
  const [filter, setFilter] = React.useState<StatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sort, setSort] = React.useState<{
    column: SortableColumn | null;
    direction: SortDirection;
  }>({ column: null, direction: "desc" });
  const [persistNotice, setPersistNotice] = React.useState<string | null>(null);
  const [backupAvailable, setBackupAvailable] = React.useState(false);
  const [sessionMeta, setSessionMeta] =
    React.useState<AnalysisSessionMeta | null>(null);
  const [detailIndex, setDetailIndex] = React.useState<number | null>(null);

  const backupPeek = React.useMemo(() => {
    if (!backupAvailable) return null;
    return peekBackupSession();
  }, [backupAvailable]);

  React.useEffect(() => {
    const session = loadStoredSession();
    if (session?.rows.length) {
      skipPersistRef.current = true;
      setRows(session.rows);
      setSessionMeta(session.meta);
    } else {
      setSessionMeta(null);
    }
    setBackupAvailable(hasBackupAnalysis());
  }, []);

  React.useEffect(() => {
    if (!rows?.length) return;
    if (skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }
    const out = saveAnalysis(rows, {
      fileName: sessionMeta?.fileName ?? null,
      analyzedAt: sessionMeta?.analyzedAt ?? null,
      mergeFromStored: true,
    });
    if (!out.ok) {
      if (out.reason === "too_large") {
        setPersistNotice(
          "This run is too large to save in the browser after refresh. Export CSV or Excel to keep a copy."
        );
      } else {
        setPersistNotice(
          "Could not save in browser storage. Export your results so you do not lose them after closing this tab."
        );
      }
    } else {
      setPersistNotice(null);
    }
  }, [rows, sessionMeta]);

  const filteredByStatus = React.useMemo(() => {
    if (!rows) return [];
    if (filter === "ALL") return rows;
    return rows.filter((r) => r.status === filter);
  }, [rows, filter]);

  const filteredBySearch = React.useMemo(
    () => filterRowsBySearch(filteredByStatus, searchQuery),
    [filteredByStatus, searchQuery]
  );

  const displayedRows = React.useMemo(
    () => sortRows(filteredBySearch, sort.column, sort.direction),
    [filteredBySearch, sort.column, sort.direction]
  );

  React.useEffect(() => {
    const next = clampDetailIndexToList(detailIndex, displayedRows.length);
    if (next !== detailIndex) setDetailIndex(next);
  }, [displayedRows, detailIndex]);

  const reviewCounts = React.useMemo(() => {
    if (!rows?.length) return { over: 0, under: 0, none: 0 };
    let over = 0;
    let under = 0;
    let none = 0;
    for (const r of rows) {
      if (r.status === "OVER_MARKET") over++;
      else if (r.status === "UNDER_MARKET") under++;
      else if (r.status === "NO_APPRAISAL") none++;
    }
    return { over, under, none };
  }, [rows]);

  const handleSort = React.useCallback((column: SortableColumn) => {
    setSort((s) => {
      if (s.column !== column) return { column, direction: "desc" };
      return {
        column,
        direction: s.direction === "desc" ? "asc" : "desc",
      };
    });
  }, []);

  const handleFile = React.useCallback(async (file: File) => {
    analyzeGenRef.current += 1;
    const gen = analyzeGenRef.current;
    analyzeAbortRef.current?.abort();
    const ac = new AbortController();
    analyzeAbortRef.current = ac;

    setError(null);
    setWarnings([]);
    setProcessingRowCount(null);
    setLoading(true);
    try {
      let parseMod: typeof import("@/lib/parseInventory");
      try {
        parseMod = await import("@/lib/parseInventory");
      } catch {
        if (analyzeGenRef.current !== gen) return;
        setError({
          message:
            "Could not load the file parser. Refresh the page and try your upload again.",
          variant: "file",
        });
        return;
      }

      const parsed = await parseMod.parseInventoryFile(file);
      if (analyzeGenRef.current !== gen) return;

      setWarnings(parsed.warnings);
      if (parsed.rows.length === 0) {
        clearStoredAnalysis();
        setRows(null);
        setDetailIndex(null);
        setSessionMeta(null);
        setError({
          message:
            parsed.warnings[0] ??
            "No vehicle rows were found. The file should include a header row and at least one unit line.",
          variant: "file",
        });
        return;
      }
      if (parsed.rows.length > MAX_ANALYZE_ROWS_PER_REQUEST) {
        clearStoredAnalysis();
        setRows(null);
        setDetailIndex(null);
        setSessionMeta(null);
        setError({
          message: `This file has ${parsed.rows.length.toLocaleString("en-CA")} rows. Maximum per run is ${MAX_ANALYZE_ROWS_PER_REQUEST.toLocaleString("en-CA")}. Split or filter the file and try again.`,
          variant: "file",
        });
        return;
      }
      setProcessingRowCount(parsed.rows.length);
      const valuation = await enrichInventory(parsed.rows, {
        signal: ac.signal,
      });
      if (analyzeGenRef.current !== gen) return;

      removeBackup();
      setDetailIndex(null);
      const analyzedAt = new Date().toISOString();
      setSessionMeta({
        persistedAt: analyzedAt,
        fileName: file.name,
        analyzedAt,
        rowCount: valuation.rows.length,
      });
      setRows(valuation.rows);
      setWarnings(
        valuation.batchWarning
          ? [...parsed.warnings, valuation.batchWarning]
          : parsed.warnings
      );
    } catch (e) {
      if (analyzeGenRef.current !== gen) return;
      if (e instanceof DOMException && e.name === "AbortError") return;
      clearStoredAnalysis();
      setRows(null);
      setDetailIndex(null);
      setSessionMeta(null);
      const message =
        e instanceof Error && e.message.trim()
          ? e.message
          : "The valuation step did not finish. This is usually a temporary network or service issue.";
      setError({ message, variant: "analysis" });
    } finally {
      if (analyzeGenRef.current === gen) {
        setLoading(false);
        setProcessingRowCount(null);
      }
    }
  }, []);

  const handleExportCsv = React.useCallback(async () => {
    if (!displayedRows.length) return;
    try {
      const { downloadCsv } = await import("@/lib/exportResults");
      const stamp = new Date().toISOString().slice(0, 10);
      downloadCsv(displayedRows, `pricepulse-inventory-${stamp}.csv`);
    } catch (e) {
      const message =
        e instanceof Error && e.message.trim()
          ? e.message
          : "CSV export did not complete.";
      setError({ message, variant: "file" });
    }
  }, [displayedRows]);

  const handleExportXlsx = React.useCallback(async () => {
    if (!displayedRows.length) return;
    try {
      const { downloadXlsx } = await import("@/lib/exportResults");
      const stamp = new Date().toISOString().slice(0, 10);
      await downloadXlsx(displayedRows, `pricepulse-inventory-${stamp}.xlsx`);
    } catch (e) {
      const message =
        e instanceof Error && e.message.trim()
          ? e.message
          : "Excel export did not complete.";
      setError({ message, variant: "file" });
    }
  }, [displayedRows]);

  const handleNewFile = React.useCallback(() => {
    clearStoredAnalysis();
    setRows(null);
    setDetailIndex(null);
    setSessionMeta(null);
    setError(null);
    setWarnings([]);
    setFilter("ALL");
    setSearchQuery("");
    setSort({ column: null, direction: "desc" });
    setPersistNotice(null);
    setBackupAvailable(hasBackupAnalysis());
  }, []);

  const handleClearAnalysis = React.useCallback(() => {
    clearStoredAnalysis({ snapshotCurrent: rows, sessionMeta });
    setRows(null);
    setDetailIndex(null);
    setSessionMeta(null);
    setError(null);
    setWarnings([]);
    setFilter("ALL");
    setSearchQuery("");
    setSort({ column: null, direction: "desc" });
    setPersistNotice(null);
    setBackupAvailable(hasBackupAnalysis());
  }, [rows, sessionMeta]);

  const handleRestoreBackup = React.useCallback(() => {
    const backup = loadBackupSession();
    if (!backup?.rows.length) {
      setBackupAvailable(hasBackupAnalysis());
      return;
    }
    skipPersistRef.current = true;
    setDetailIndex(null);
    setRows(backup.rows);
    setSessionMeta(backup.meta);
    const out = restoreBackupToPrimary();
    if (!out.ok) {
      if (out.reason === "too_large") {
        setPersistNotice(
          "Restored from backup, but the dataset is too large to persist after refresh. Export to keep a copy."
        );
      } else {
        setPersistNotice(
          "Restored from backup, but saving to primary storage failed. Export your results."
        );
      }
    } else {
      setPersistNotice(null);
    }
    setBackupAvailable(hasBackupAnalysis());
  }, []);

  const showResults = rows && rows.length > 0;

  return (
    <div
      className="relative min-h-screen min-w-0 overflow-x-hidden"
      aria-busy={loading}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-15%,hsl(var(--primary)/0.04),transparent)]"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,hsl(var(--muted)/0.35),transparent_38%)]" aria-hidden />

      <main className="relative mx-auto min-w-0 max-w-[1440px] px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-10 lg:pb-24 lg:pt-12 xl:px-12">
        <header className="mx-auto mb-12 max-w-4xl lg:mb-14">
          <div className="rounded-2xl border border-border/60 bg-card/50 px-5 py-8 shadow-sm ring-1 ring-black/[0.03] backdrop-blur-[2px] sm:px-8 sm:py-9 lg:px-10 lg:py-10">
            <div className="min-w-0 space-y-4 text-center sm:text-left">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-x-8">
                <div className="flex flex-col items-center gap-3 sm:items-start">
                  <p className="inline-flex shrink-0 items-center justify-center rounded-md border border-border/80 bg-background/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    Internal · Sault Nissan
                  </p>
                  <h1 className="m-0 flex items-center justify-center gap-2 sm:justify-start sm:gap-2.5">
                    <Image
                      src="/pricepulse-logo.png"
                      alt=""
                      width={176}
                      height={176}
                      priority
                      className="h-11 w-11 shrink-0 object-contain"
                      aria-hidden
                    />
                    <PricePulseWordmark as="span" />
                  </h1>
                </div>
                <div className="flex flex-1 flex-wrap items-center justify-center gap-2 sm:justify-end sm:pt-1">
                  {showResults && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-muted-foreground hover:text-foreground"
                      onClick={handleClearAnalysis}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5 opacity-70" aria-hidden />
                      Clear analysis
                    </Button>
                  )}
                  {!showResults && backupAvailable && (
                    <div className="flex w-full max-w-md flex-col items-stretch gap-2 sm:ml-auto sm:w-auto sm:items-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 shrink-0 text-xs"
                        disabled={loading}
                        onClick={handleRestoreBackup}
                      >
                        <History
                          className="mr-1.5 h-3.5 w-3.5 opacity-70"
                          aria-hidden
                        />
                        Restore last analysis
                      </Button>
                      {backupPeek ? (
                        <div className="w-full space-y-1 rounded-lg border border-border/50 bg-background/60 px-3 py-2 text-left shadow-sm ring-1 ring-black/[0.02] sm:max-w-[20rem] sm:text-right">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            Cleared run
                          </p>
                          <SessionMetaLine
                            meta={backupPeek.meta}
                            className="text-[11px]"
                          />
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
              <p className="mx-auto max-w-xl text-sm font-normal leading-[1.72] text-muted-foreground sm:mx-0">
                Instantly see where your pricing stands, surface hidden
                opportunities, and make faster, smarter inventory decisions.
              </p>
            </div>
          </div>
        </header>

        {persistNotice && (
          <div
            className="mx-auto mb-8 max-w-3xl rounded-2xl border border-amber-200/90 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-sm ring-1 ring-amber-100/80 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-50 dark:ring-amber-900/50"
            role="status"
          >
            {persistNotice}
          </div>
        )}

        {error && (
          <div className="mx-auto mb-10 max-w-2xl">
            <AnalysisErrorCallout
              message={error.message}
              variant={error.variant}
            />
          </div>
        )}

        {warnings.length > 0 && !error && (
          <div className="mx-auto mb-10 max-w-2xl rounded-2xl border border-amber-200/90 bg-amber-50/90 px-5 py-4 text-sm text-amber-950 shadow-soft ring-1 ring-amber-100/80 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-50">
            {warnings.map((w, i) => (
              <p key={`${i}-${w}`} className="leading-relaxed">
                {w}
              </p>
            ))}
          </div>
        )}

        {!showResults && (
          <section
              className={cn(
              "mx-auto w-full max-w-3xl",
              loading && "max-w-[1440px]",
              !loading && "flex flex-col items-center animate-in fade-in duration-500"
            )}
          >
            {loading ? (
              <AnalysisProcessingView
                phase={
                  processingRowCount != null ? "valuing" : "parsing"
                }
                rowCount={processingRowCount}
              />
            ) : (
              <>
                <UploadZone
                  onFileSelected={handleFile}
                  onFileRejected={(message) => {
                    setWarnings([]);
                    setError({ message, variant: "file" });
                  }}
                  disabled={loading}
                />

                <InitialUploadAside />
              </>
            )}
          </section>
        )}

        {showResults && (
          <section className="space-y-10 animate-in fade-in slide-in-from-bottom-1 duration-700">
            <div className="flex flex-col gap-6 border-b border-border/60 pb-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Overview
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                  Inventory overview
                </h2>
                {sessionMeta ? <SessionMetaStrip meta={sessionMeta} /> : null}
              </div>
              <div className="flex min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={handleNewFile}>
                    <FileUp className="mr-2 h-4 w-4 opacity-80" />
                    Upload new file
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleExportCsv}
                    disabled={!displayedRows.length}
                  >
                    <Download className="mr-2 h-4 w-4 opacity-80" />
                    Download CSV
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleExportXlsx}
                    disabled={!displayedRows.length}
                  >
                    <Download className="mr-2 h-4 w-4 opacity-80" />
                    Download Excel
                  </Button>
                </div>
                <p className="text-left text-sm tabular-nums text-muted-foreground sm:text-right">
                  <span className="font-medium text-foreground">
                    {displayedRows.length}
                  </span>{" "}
                  of {rows!.length} units
                  {filter !== "ALL" && (
                    <span className="text-muted-foreground/80">
                      {" "}
                      · {filterLabel(filter)}
                    </span>
                  )}
                  {searchQuery.trim() && (
                    <span className="text-muted-foreground/80">
                      {" "}
                      · Filtered search
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <SummaryCards
                rows={rows!}
                activeFilter={filter}
                onFilterChange={setFilter}
              />
              <ReviewSnapshot
                overMarket={reviewCounts.over}
                underMarket={reviewCounts.under}
                noAppraisal={reviewCounts.none}
                activeFilter={filter}
                onSelectFilter={setFilter}
              />
            </div>

            <div
              className={cn(
                "overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft ring-1 ring-black/[0.03]"
              )}
            >
              <div className="border-b border-border/60 bg-muted/[0.06] px-4 py-4 lg:px-6 lg:py-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Pricing stance
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {PRICING_STANCE_SUBTITLE}
                      </p>
                    </div>
                    <FilterBar value={filter} onChange={setFilter} />
                    <PricingStanceLegend />
                  </div>
                  <div className="w-full shrink-0 lg:max-w-sm">
                    <label
                      htmlFor="inventory-search"
                      className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                    >
                      Search inventory
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/80"
                        aria-hidden
                      />
                      <Input
                        id="inventory-search"
                        type="search"
                        placeholder="Search VIN, make, model, stock #, lot…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-10 rounded-xl border-border/70 bg-background/85 pl-9 pr-3 shadow-inner transition-shadow focus-visible:ring-offset-0"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {filteredByStatus.length === 0 ? (
                <InventoryEmptyFilterState
                  statusLabel={filterLabel(filter)}
                />
              ) : displayedRows.length === 0 ? (
                <InventoryEmptySearchState
                  onClearSearch={() => setSearchQuery("")}
                />
              ) : (
                <ResultsTable
                  embedded
                  rows={displayedRows}
                  sortColumn={sort.column}
                  sortDirection={sort.direction}
                  onSort={handleSort}
                  onRowSelect={(_, index) => setDetailIndex(index)}
                  selectedRowIndex={detailIndex}
                />
              )}
            </div>
          </section>
        )}
      </main>

      <InventoryVehicleSheet
        open={detailIndex !== null && displayedRows.length > 0}
        onOpenChange={(open) => {
          if (!open) setDetailIndex(null);
        }}
        row={
          detailIndex != null ? displayedRows[detailIndex] ?? null : null
        }
        index={detailIndex ?? 0}
        total={displayedRows.length}
        onPrevious={() => {
          setDetailIndex((i) => {
            if (i == null || i <= 0) return i;
            return i - 1;
          });
        }}
        onNext={() => {
          setDetailIndex((i) => {
            if (i == null) return i;
            const max = displayedRows.length - 1;
            if (max < 0) return null;
            return Math.min(max, i + 1);
          });
        }}
      />
    </div>
  );
}

function filterLabel(f: StatusFilter): string {
  if (f === "ALL") return "All";
  return STATUS_LABEL[f];
}
