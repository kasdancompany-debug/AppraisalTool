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
        "text-[11px] font-normal leading-[1.5] text-muted-foreground tabular-nums",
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
    <div className="pp-glass-sheen mt-2.5 rounded-lg border border-border/50 bg-background/[0.55] px-3 py-2 ring-1 ring-black/[0.02] backdrop-blur-sm supports-[backdrop-filter]:bg-background/[0.48] dark:border-border/50 dark:bg-background/[0.25] dark:ring-white/[0.04] dark:supports-[backdrop-filter]:bg-background/[0.2]">
      <p className="pp-micro-label-sm">Session</p>
      <SessionMetaLine meta={meta} className="mt-1" />
    </div>
  );
}
