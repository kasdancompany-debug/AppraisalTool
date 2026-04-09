import type { AnalysisSessionMeta } from "@/lib/analysisStorage";
import { cn } from "@/lib/utils";

export function formatSessionTimestamp(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-CA", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return "—";
  }
}

export function SessionMetaLine({
  meta,
  className,
}: {
  meta: AnalysisSessionMeta;
  className?: string;
}) {
  const file = meta.fileName?.trim() || "Unknown file";
  const when = formatSessionTimestamp(meta.analyzedAt ?? meta.persistedAt);
  return (
    <p
      className={cn(
        "text-[11px] leading-relaxed text-muted-foreground tabular-nums",
        className
      )}
    >
      <span className="font-medium text-foreground/85">{file}</span>
      <span className="mx-1.5 text-border/90" aria-hidden>
        ·
      </span>
      <span>{when}</span>
      <span className="mx-1.5 text-border/90" aria-hidden>
        ·
      </span>
      <span>{meta.rowCount} units</span>
    </p>
  );
}

export function SessionMetaStrip({ meta }: { meta: AnalysisSessionMeta }) {
  return (
    <div className="mt-3 rounded-lg border border-border/55 bg-muted/[0.05] px-3 py-2.5 ring-1 ring-black/[0.02]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Session
      </p>
      <SessionMetaLine meta={meta} className="mt-1.5" />
    </div>
  );
}
