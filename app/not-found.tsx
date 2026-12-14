import Link from "next/link";
import { ArrowLeft, LayoutGrid } from "lucide-react";

export default function NotFound() {
  return (
    <div className="bg-ambient-grid flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center text-foreground">
      <div className="max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <span className="inline-flex rounded-md border border-border bg-muted px-2.5 py-1 font-mono text-xs font-medium text-muted-foreground">
          404 · Not found
        </span>
        <h1 className="mt-4 text-balance text-2xl font-semibold tracking-tight text-foreground">
          This visualization doesn&apos;t exist
        </h1>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
          The template or route you requested could not be found. Choose a
          preset from Explore or build a custom view in Studio.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Explore</span>
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-foreground transition-colors hover:border-ring hover:bg-accent active:scale-[0.98]"
          >
            <LayoutGrid className="size-3.5" aria-hidden="true" />
            <span>Open Studio</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
