"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, LayoutGrid, Sparkles } from "lucide-react";
import { TemplateIcon } from "@/components/TemplateIcon";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  CATEGORIES,
  TEMPLATES,
  getQuickStartTemplates,
  getTemplatesByCategory,
  type TemplateCategory,
} from "@/lib/templates";

const QUICK_START_TEMPLATES = getQuickStartTemplates();

const SAMPLE_PROMPTS = [
  "Compare SOL and ETH trading volume over 30 days",
  "Bitcoin price history over 90 days",
  "Trending Solana DEX pools",
  "Top crypto gainers and losers today",
];

export default function Home() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<TemplateCategory | null>("Market");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isInterpreting, setIsInterpreting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const categoryTemplates = getTemplatesByCategory(selectedCategory);

  const handleCreateWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      textareaRef.current?.focus();
      setStatusMessage("Enter a prompt or choose a template below to get started.");
      return;
    }

    setIsInterpreting(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/ai/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const payload = (await res.json()) as {
        redirectUrl?: string;
        error?: string;
      };

      if (!res.ok || !payload.redirectUrl) {
        throw new Error(payload.error || "Could not interpret query.");
      }

      router.push(payload.redirectUrl);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not interpret query."
      );
      setIsInterpreting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <nav
          aria-label="Primary"
          className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6"
        >
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground"
            >
              <span className="flex size-7 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4"
                  aria-hidden="true"
                >
                  <path d="M4 17l5-6 4 3 7-8" />
                  <circle cx="20" cy="6" r="1.5" fill="currentColor" />
                </svg>
              </span>
              <span>GeckoChart</span>
            </Link>

            <div className="hidden items-center gap-1 sm:flex">
              <Link
                href="/"
                aria-current="page"
                className="rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-foreground"
              >
                Explore
              </Link>
              <Link
                href="/studio"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground"
              >
                Custom Studio
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 sm:inline-flex dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              Live market feed
            </span>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero & AI Prompt Section */}
        <section className="bg-ambient-grid border-b border-border/70">
          <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
            <div className="max-w-2xl">
              <h1 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                What do you want to visualize?
              </h1>
              <p className="mt-2 max-w-[65ch] text-pretty text-sm leading-relaxed text-muted-foreground">
                Search a template, token, or onchain metric—or describe the
                chart you need in plain language to launch a live, embeddable
                view.
              </p>
            </div>

            <form
              onSubmit={handleCreateWithAI}
              className="mt-6 max-w-3xl space-y-3"
            >
              <div className="rounded-xl border border-border bg-card/95 px-4 pt-3.5 pb-3 shadow-xs transition-colors duration-200 focus-within:border-ring">
                <textarea
                  ref={textareaRef}
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    if (statusMessage) setStatusMessage(null);
                  }}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      handleCreateWithAI(e);
                    }
                  }}
                  rows={2}
                  placeholder="Compare SOL and ETH trading volume over 30 days..."
                  aria-label="Describe the visualization you want to create"
                  className="w-full resize-none bg-transparent text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                    <span>Natural-language template matching</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                      ⌘ / Ctrl + Enter
                    </kbd>
                    <button
                      type="submit"
                      disabled={isInterpreting}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span>
                        {isInterpreting ? "Matching template..." : "Create chart"}
                      </span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick prompt suggestions */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="mr-1 text-[11px] font-medium text-muted-foreground">
                  Try:
                </span>
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setPrompt(sample);
                      setStatusMessage(null);
                      textareaRef.current?.focus();
                    }}
                    className="rounded-full border border-border bg-card/70 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors duration-200 hover:border-ring hover:text-foreground active:scale-[0.98]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>

            {statusMessage && (
              <p
                role="status"
                className="mt-3 max-w-3xl rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground"
              >
                {statusMessage}
              </p>
            )}
          </div>
        </section>

        <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-12">
          {/* Quick start */}
          <section aria-labelledby="quick-start-heading">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h2
                  id="quick-start-heading"
                  className="text-base font-semibold tracking-tight text-foreground"
                >
                  Quick start
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Launch a pre-configured chart with live CoinGecko data.
                </p>
              </div>
              <span className="tabular-nums font-mono text-xs text-muted-foreground">
                {QUICK_START_TEMPLATES.length} presets
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_START_TEMPLATES.map((item) => (
                <Link
                  key={item.slug}
                  href={`/templete/${item.slug}`}
                  className="group flex flex-col rounded-xl border border-border bg-card p-4 text-left transition-all duration-200 hover:border-ring hover:bg-accent/40 active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg border border-border bg-muted/70 p-2 text-muted-foreground transition-colors duration-200 group-hover:text-foreground">
                      <TemplateIcon icon={item.icon} />
                    </div>
                    <ArrowRight
                      className="size-3.5 text-muted-foreground/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-foreground">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.shortDescription}
                  </p>
                  <div className="mt-auto pt-3 font-mono text-[10px] text-muted-foreground/80">
                    {item.defaultAssets.join(", ")} · {item.defaultTimeRange}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Explore by category */}
          <section aria-labelledby="explore-category-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="explore-category-heading"
                  className="text-base font-semibold tracking-tight text-foreground"
                >
                  Explore by category
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Browse all {TEMPLATES.length} visualization templates across
                  spot, DEX, and wallet analytics.
                </p>
              </div>
              <span className="tabular-nums font-mono text-xs text-muted-foreground">
                {selectedCategory
                  ? `${selectedCategory} (${categoryTemplates.length})`
                  : `All (${categoryTemplates.length})`}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                aria-pressed={selectedCategory === null}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.98] ${
                  selectedCategory === null
                    ? "border-ring bg-secondary text-secondary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-ring hover:text-foreground"
                }`}
              >
                All
              </button>
              {CATEGORIES.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    aria-pressed={isSelected}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.98] ${
                      isSelected
                        ? "border-ring bg-secondary text-secondary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-ring hover:text-foreground"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {categoryTemplates.map((item) => (
                <Link
                  key={item.slug}
                  href={`/templete/${item.slug}`}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-4 text-left transition-all duration-200 hover:border-ring hover:bg-accent/40 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg border border-border bg-muted/70 p-2 text-muted-foreground transition-colors duration-200 group-hover:text-foreground">
                        <TemplateIcon icon={item.icon} />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {item.shortDescription}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="mt-1 size-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                    <span>{item.categories.join(" · ")}</span>
                    <span className="font-mono text-[10px]">
                      {item.chartTypes[0]}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Custom Studio */}
          <section aria-labelledby="custom-studio-heading">
            <div className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="max-w-xl">
                <div className="flex items-center gap-2">
                  <LayoutGrid
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2
                    id="custom-studio-heading"
                    className="text-base font-semibold tracking-tight text-foreground"
                  >
                    Custom Studio
                  </h2>
                  <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                    Multi-panel
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Combine multiple live charts, comparison tables, and onchain
                  panels into a single side-by-side workspace.
                </p>
              </div>

              <Link
                href="/studio"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-5 py-2.5 text-xs font-medium text-foreground transition-all duration-200 hover:border-ring hover:bg-accent active:scale-[0.98] sm:text-sm"
              >
                <span>Open Custom Studio</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      {/* Production Footer */}
      <footer className="border-t border-border/80 bg-card/40">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground">GeckoChart</span>
            <span aria-hidden="true">·</span>
            <span>Market and onchain data powered by CoinGecko API</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/" className="transition-colors hover:text-foreground">
              Explore
            </Link>
            <Link
              href="/studio"
              className="transition-colors hover:text-foreground"
            >
              Custom Studio
            </Link>
            <Link
              href="/templete/price-chart"
              className="transition-colors hover:text-foreground"
            >
              Price Chart
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
