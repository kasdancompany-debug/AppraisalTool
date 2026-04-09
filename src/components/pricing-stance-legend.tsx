import { PRICING_STANCE_THRESHOLDS } from "@/lib/inventory/pricingStanceConfig";
import { cn } from "@/lib/utils";

const P = PRICING_STANCE_THRESHOLDS.alignedBandHalfWidthPercent;

const ENTRIES = [
  {
    id: "aligned",
    label: "Aligned",
    description: `Priced within ±${P}% of estimated value`,
  },
  {
    id: "over",
    label: "Over Market",
    description: `More than ${P}% above estimated value`,
  },
  {
    id: "under",
    label: "Under Market",
    description: `More than ${P}% below estimated value`,
  },
  {
    id: "none",
    label: "No Estimate",
    description: "Not enough data to generate an estimate",
  },
] as const;

export function PricingStanceLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 text-left sm:max-w-xl",
        className
      )}
      aria-label="Pricing stance definitions"
    >
      {ENTRIES.map((item) => (
        <div key={item.id} className="min-w-0">
          <p className="text-[13px] font-medium leading-tight text-foreground">
            {item.label}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}
