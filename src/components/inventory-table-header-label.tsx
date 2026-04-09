"use client";

import * as React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** Premium dark tooltip for truncated column titles only */
export const inventoryTableHeaderTooltipClassName =
  "border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-zinc-50 shadow-md dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-50";

type InventoryTableHeaderLabelProps = {
  /** Full label shown in tooltip when truncated */
  text: string;
  className?: string;
};

/**
 * Measures the label cell; when CSS truncation applies (`scrollWidth` >
 * `clientWidth`), wraps with a tooltip showing `text`.
 */
export function InventoryTableHeaderLabel({
  text,
  className,
}: InventoryTableHeaderLabelProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = React.useState(false);

  const measure = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setTruncated(el.scrollWidth > el.clientWidth + 1);
  }, []);

  React.useLayoutEffect(() => {
    measure();
    const id = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(id);
  }, [measure, text]);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const span = (
    <span ref={ref} className={cn("block min-w-0 truncate", className)}>
      {text}
    </span>
  );

  if (!truncated) {
    return span;
  }

  return (
    <Tooltip delayDuration={250}>
      <TooltipTrigger asChild>{span}</TooltipTrigger>
      <TooltipContent
        side="bottom"
        sideOffset={4}
        className={cn(
          "z-[100] max-w-[min(18rem,calc(100vw-1rem))] rounded-md",
          inventoryTableHeaderTooltipClassName
        )}
      >
        {text}
      </TooltipContent>
    </Tooltip>
  );
}
