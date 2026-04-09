import { cn } from "@/lib/utils";

type PricePulseWordmarkProps = {
  className?: string;
  as?: "h1" | "div" | "span";
};

/**
 * Primary product lockup — typography-only, calm contrast between syllables.
 */
export function PricePulseWordmark({
  className,
  as: Tag = "h1",
}: PricePulseWordmarkProps) {
  return (
    <Tag
      className={cn(
        "text-balance font-semibold tracking-[-0.035em] text-foreground",
        "text-[2.375rem] leading-[1.04] sm:text-[2.625rem] sm:leading-[1.05] md:text-[2.875rem] md:leading-[1.05]",
        className
      )}
    >
      <span className="text-foreground">Price</span>
      <span className="font-medium text-foreground/84">Pulse</span>
    </Tag>
  );
}
