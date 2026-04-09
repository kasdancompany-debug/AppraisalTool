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
        "text-balance font-semibold tracking-tight text-foreground",
        "text-[2.375rem] leading-[1.05] sm:text-[2.625rem] md:text-[2.875rem]",
        className
      )}
    >
      <span className="text-foreground">Price</span>
      <span className="font-medium text-foreground/84">Pulse</span>
    </Tag>
  );
}
