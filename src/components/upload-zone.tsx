"use client";

import * as React from "react";
import { FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  isAllowedInventoryFilename,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
} from "@/lib/uploadLimits";

const ACCEPT =
  ".csv,.xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv";

export interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  /** Called when the chosen file fails client-side validation (type, size). */
  onFileRejected?: (message: string) => void;
  disabled?: boolean;
  className?: string;
}

function validateClientFile(file: File): string | null {
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `File is too large. Maximum size is ${MAX_UPLOAD_LABEL}.`;
  }
  if (!isAllowedInventoryFilename(file.name)) {
    return "Please use a CSV, XLS, or XLSX file.";
  }
  return null;
}

export function UploadZone({
  onFileSelected,
  onFileRejected,
  disabled,
  className,
}: UploadZoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const dragDepthRef = React.useRef(0);

  const processFile = React.useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const err = validateClientFile(file);
      if (err) {
        onFileRejected?.(err);
        return;
      }
      onFileSelected(file);
    },
    [onFileRejected, onFileSelected]
  );

  const handleFiles = React.useCallback(
    (files: FileList | null) => {
      if (!files?.length) return;
      processFile(files[0]);
    },
    [processFile]
  );

  return (
    <div className={cn("w-full max-w-3xl min-w-0", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        style={{ display: "none" }}
        aria-hidden
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        className={cn(
          "rounded-3xl border border-border/70 bg-card p-2 shadow-elevated",
          "ring-1 ring-black/[0.03]"
        )}
      >
        <div
          role="button"
          tabIndex={0}
          aria-label="Import inventory file"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!disabled) inputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current += 1;
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current -= 1;
            if (dragDepthRef.current <= 0) {
              dragDepthRef.current = 0;
              setDragOver(false);
            }
          }}
          onDragOver={(e) => {
            if (disabled) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragDepthRef.current = 0;
            setDragOver(false);
            if (disabled) return;
            const f = e.dataTransfer.files?.[0];
            processFile(f);
          }}
          onClick={() => !disabled && inputRef.current?.click()}
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-14 transition-all duration-300 sm:px-8 sm:py-16",
            dragOver
              ? "border-primary/50 bg-primary/[0.04] shadow-inner"
              : "border-border/80 bg-muted/25 hover:border-primary/35 hover:bg-muted/40",
            disabled && "pointer-events-none cursor-not-allowed opacity-[0.65]"
          )}
        >
          <div
            className={cn(
              "absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100",
              "bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.035)_0%,_transparent_50%)]"
            )}
            aria-hidden
          />

          <div className="relative flex flex-col items-center">
            <div
              className={cn(
                "mb-6 flex h-16 w-16 items-center justify-center rounded-2xl shadow-soft",
                "bg-gradient-to-br from-white to-muted ring-1 ring-border/60"
              )}
            >
              <FileSpreadsheet
                className="h-7 w-7 text-primary/70"
                strokeWidth={1.5}
                aria-hidden
              />
            </div>

            <p className="text-center text-lg font-semibold tracking-tight text-foreground">
              Import inventory
            </p>
            <p className="mt-2 max-w-md px-1 text-center text-[15px] leading-relaxed text-muted-foreground">
              CSV, XLS, or XLSX from your DMS or spreadsheet. Files are read in
              this browser before valuation.
            </p>

            <div
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
              aria-label="Supported file formats"
            >
              {(["CSV", "XLS", "XLSX"] as const).map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-lg bg-background/90 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm ring-1 ring-border/70"
                >
                  {fmt}
                </span>
              ))}
            </div>

            <span
              className={cn(
                "mt-8 inline-flex h-10 items-center rounded-xl px-5 text-sm font-medium",
                "bg-primary text-primary-foreground shadow-soft",
                "transition-shadow duration-200 group-hover:shadow-elevated"
              )}
            >
              Browse
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
