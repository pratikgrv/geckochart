"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TemplateSearchParams } from "@/app/templete/[name]/page";
import { ChartRenderer } from "@/components/ChartRenderer";
import { CoinSearchInput } from "@/components/CoinSearchInput";
import { EmbedDialog } from "@/components/EmbedDialog";
import { TemplateIcon } from "@/components/TemplateIcon";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { TemplateDefinition } from "@/lib/templates";
import type { VisualizationData } from "@/lib/visualization-types";

function getParamValue(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function parseInitialConfig(
  template: TemplateDefinition,
  searchParams?: TemplateSearchParams
) {
  const rawAssets = getParamValue(searchParams?.assets);
  const parsedAssets = rawAssets
    ? rawAssets
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const assets =
    parsedAssets.length > 0
      ? template.supportsMultiAsset
        ? parsedAssets
        : [parsedAssets[0]]
      : template.defaultAssets;

  const rawMetric = getParamValue(searchParams?.metric);
  const metric =
    rawMetric && template.metrics.includes(rawMetric)
      ? rawMetric
      : template.defaultMetric;

  const rawRange = getParamValue(searchParams?.range);
  const timeRange =
    rawRange && template.timeRanges.includes(rawRange)
      ? rawRange
      : template.defaultTimeRange;

  const rawChart = getParamValue(searchParams?.chart);
  const chartType =
    rawChart && template.chartTypes.includes(rawChart)
      ? rawChart
      : template.defaultChartType;

  const rawGenerated = getParamValue(searchParams?.generated);
  const isGenerated = rawGenerated === "1" || rawGenerated === "true";

  return { assets, metric, timeRange, chartType, isGenerated };
}

export function TemplateSetupClient({
  template,
  initialSearchParams,
}: {
  template: TemplateDefinition;
  initialSearchParams?: TemplateSearchParams;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const initial = parseInitialConfig(template, initialSearchParams);

  const [assets, setAssets] = useState<string[]>(initial.assets);
  const [metric, setMetric] = useState(initial.metric);
  const [timeRange, setTimeRange] = useState(initial.timeRange);
  const [chartType, setChartType] = useState(initial.chartType);
  const [isGenerated, setIsGenerated] = useState(initial.isGenerated);

  const [visualData, setVisualData] = useState<VisualizationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [embedOpen, setEmbedOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const syncUrl = (next: {
    assets?: string[];
    metric?: string;
    timeRange?: string;
    chartType?: string;
    isGenerated?: boolean;
  }) => {
    const nextAssets = next.assets ?? assets;
    const nextMetric = next.metric ?? metric;
    const nextRange = next.timeRange ?? timeRange;
    const nextChart = next.chartType ?? chartType;
    const nextGenerated = next.isGenerated ?? isGenerated;

    const params = new URLSearchParams();
    params.set("assets", nextAssets.join(","));
    params.set("metric", nextMetric);
    params.set("range", nextRange);
    params.set("chart", nextChart);
    if (nextGenerated) {
      params.set("generated", "1");
    }

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const fetchPreview = useCallback(
    async (
      params: {
        assets: string[];
        metric: string;
        timeRange: string;
      },
      signal?: AbortSignal
    ) => {
      try {
        const res = await fetch("/api/visualizations/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: template.slug,
            assets: params.assets,
            metric: params.metric,
            timeRange: params.timeRange,
          }),
          signal,
        });

        const payload = (await res.json()) as {
          data?: VisualizationData;
          error?: string;
        };

        if (!res.ok || !payload.data) {
          throw new Error(payload.error || "Failed to load visualization.");
        }

        setError(null);
        setVisualData(payload.data);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load visualization."
        );
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [template.slug]
  );

  useEffect(() => {
    const controller = new AbortController();
    abortRef.current = controller;

    fetch("/api/visualizations/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: template.slug,
        assets,
        metric,
        timeRange,
      }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const payload = (await res.json()) as {
          data?: VisualizationData;
          error?: string;
        };
        if (!res.ok || !payload.data) {
          throw new Error(payload.error || "Failed to load visualization.");
        }
        setError(null);
        setVisualData(payload.data);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load visualization."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [template.slug, assets, metric, timeRange]);

  const triggerManualRefresh = (next: {
    assets: string[];
    metric: string;
    timeRange: string;
  }) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setError(null);
    void fetchPreview(next, controller.signal);
  };

  const handleSelectAsset = (rawValue: string) => {
    const value = rawValue.trim();
    if (!value) return;

    const nextAssets = template.supportsMultiAsset
      ? assets.some((a) => a.toUpperCase() === value.toUpperCase())
        ? assets
        : [...assets, value]
      : [value];

    setIsLoading(true);
    setAssets(nextAssets);
    syncUrl({ assets: nextAssets });
  };

  const handleRemoveAsset = (asset: string) => {
    if (assets.length <= 1) return;
    const nextAssets = assets.filter((item) => item !== asset);
    setIsLoading(true);
    setAssets(nextAssets);
    syncUrl({ assets: nextAssets });
  };

  const handleGenerate = () => {
    setIsGenerated(true);
    syncUrl({ isGenerated: true });
    triggerManualRefresh({ assets, metric, timeRange });
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span aria-hidden="true">←</span>
              <span>Explore visuals</span>
            </Link>
            <span className="text-border" aria-hidden="true">/</span>
            <Link
              href="/studio"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Custom Studio
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {template.categories.map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {cat}
              </span>
            ))}
            <ThemeToggle />
          </div>
        </div>

        <header className="mt-6 flex items-start gap-3.5">
          <div className="rounded-xl border border-border bg-card p-3 text-foreground">
            <TemplateIcon icon={template.icon} className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {template.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {template.description}
            </p>
          </div>
        </header>

        {/* Mobile: top visual, bottom configuration. Desktop: 2:5 ratio (left config, right visual) */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_5fr] lg:items-start">
          {/* Configuration Panel */}
          <section className="order-2 rounded-xl border border-border bg-card p-5 lg:order-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">
                Configure your chart
              </h2>
              <code className="max-w-full truncate rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                {template.apiEndpoint}
              </code>
            </div>

            <div className="mt-5 space-y-5">
              {/* Assets / Target */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground">
                  {template.supportsMultiAsset ? "Select assets" : "Target"}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {assets.map((asset) => (
                    <span
                      key={asset}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                    >
                      <span>{asset}</span>
                      {assets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAsset(asset)}
                          aria-label={`Remove ${asset}`}
                          className="cursor-pointer text-muted-foreground hover:text-foreground"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
                <CoinSearchInput
                  placeholder={template.assetPlaceholder}
                  supportsMultiAsset={template.supportsMultiAsset}
                  selectedAssets={assets}
                  onSelectAsset={handleSelectAsset}
                />
              </div>

              {/* Metric */}
              <div>
                <span className="block text-xs font-medium text-muted-foreground">
                  Metric
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {template.metrics.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setIsLoading(true);
                        setMetric(m);
                        syncUrl({ metric: m });
                      }}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        metric === m
                          ? "border-ring bg-secondary text-secondary-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-ring hover:text-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Range */}
              <div>
                <span className="block text-xs font-medium text-muted-foreground">
                  Time range
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {template.timeRanges.map((range) => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => {
                        setIsLoading(true);
                        setTimeRange(range);
                        syncUrl({ timeRange: range });
                      }}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        timeRange === range
                          ? "border-ring bg-secondary text-secondary-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-ring hover:text-foreground"
                      }`}
                    >
                      {range}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart Type (switches presentation without refetching data) */}
              <div>
                <span className="block text-xs font-medium text-muted-foreground">
                  Chart type
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {template.chartTypes.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setChartType(type);
                        syncUrl({ chartType: type });
                      }}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        chartType === type
                          ? "border-ring bg-secondary text-secondary-foreground"
                          : "border-border bg-background text-muted-foreground hover:border-ring hover:text-foreground"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={isLoading}
                className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>
                  {isLoading ? "Generating..." : "Refresh visualization"}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>

          {/* Visual Preview Panel */}
          <section className="order-1 lg:order-2">
            <ChartRenderer
              data={visualData}
              chartType={chartType}
              isLoading={isLoading}
              error={error}
              onRetry={() => triggerManualRefresh({ assets, metric, timeRange })}
              onOpenEmbed={() => setEmbedOpen(true)}
            />
          </section>
        </div>
      </main>

      <EmbedDialog
        open={embedOpen}
        onClose={() => setEmbedOpen(false)}
        slug={template.slug}
        assets={assets}
        metric={metric}
        timeRange={timeRange}
        chartType={chartType}
      />
    </div>
  );
}
