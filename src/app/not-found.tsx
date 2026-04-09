import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-10 bg-background px-6 py-16 text-center">
      <BrandMark />
      <div className="max-w-md space-y-2">
        <h1 className="text-xl font-semibold text-foreground">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          That page doesn&apos;t exist. Return to the inventory review.
        </p>
      </div>
      <Button asChild variant="default" className="rounded-xl">
        <Link href="/">Return to inventory review</Link>
      </Button>
    </div>
  );
}
