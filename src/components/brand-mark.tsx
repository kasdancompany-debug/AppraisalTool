"use client";

import * as React from "react";
import { NissanLogo } from "@/components/nissan-logo";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 text-[15px] font-semibold tracking-tight text-foreground",
        className
      )}
    >
      <span className="font-semibold">Sault</span>
      <span className="font-bold">Nissan</span>
    </span>
  );
}

/**
 * Nissan corporate wordmark + dealership name, aligned for header use across the app.
 */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center gap-2.5 text-foreground",
        className
      )}
    >
      <NissanLogo />
      <Wordmark />
    </div>
  );
}
