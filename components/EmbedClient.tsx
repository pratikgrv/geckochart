"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ChartRenderer } from "@/components/ChartRenderer";
import type { TemplateDefinition } from "@/lib/templates";
import type { VisualizationData } from "@/lib/visualization-types";

export interface EmbedSearchParams {
  assets?: string | string[];
  metric?: string | string[];
  range?: string | string[];
  chart?: string | string[];
  theme?: string | string[];
  branding?: string | string[];
}

function getParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function EmbedClient({
  template,
  searchParams,
}: {
  template: TemplateDefinition;
  searchParams: EmbedSearchParams;
}) {
  const rawAssets = getParam(searchParams.assets);
  const assets = useMemo(() => {
    const parsedAssets = rawAssets
      ? rawAssets
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    return parsedAssets.length > 0
      ? template.supportsMultiAsset
        ? parsedAssets
        : [parsedAssets[0]]
      : template.defaultAssets;
  }, [rawAssets, template.supportsMultiAsset, template.defaultAssets]);

  const rawMetric = getParam(searchParams.metric);
  const metric =
    rawMetric && template.metrics.includes(rawMetric)
      ? rawMetric
      : template.defaultMetric;

  const rawRange = getParam(searchParams.range);
  const timeRange =
    rawRange && template.timeRanges.includes(rawRange)
      ? rawRange
      : template.defaultTimeRange;

  const rawChart = getParam(searchParams.chart);
  const chartType =
    rawChart && template.chartTypes.includes(rawChart)
      ? rawChart
      : template.defaultChartType;

  const embedTheme = getParam(searchParams.theme) ?? "dark";
  const showBranding = getParam(searchParams.branding) !== "0";

  const [data, setData] = useState<VisualizationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (embedTheme === "light") {
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
    }
  }, [embedTheme]);

  useEffect(() => {
    const controller = new AbortController();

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
          throw new Error(payload.error || "Failed to load embedded visual.");
        }
        setError(null);
        setData(payload.data);
      })
      .catch((err: unknown) => {
        if ((err as Error).name === "AbortError") return;
        setError(
          err instanceof Error ? err.message : "Failed to load embedded visual."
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
  }, [template.slug, assets, metric, timeRange, reloadTick]);

  const bgClass =
    embedTheme === "transparent"
      ? "bg-transparent"
      : embedTheme === "light"
        ? "bg-white text-zinc-950"
        : "bg-zinc-950 text-white";

  const fullPageParams = new URLSearchParams({
    assets: assets.join(","),
    metric,
    range: timeRange,
    chart: chartType,
  });

  return (
    <div className={`min-h-screen p-3 sm:p-4 ${bgClass}`}>
      <ChartRenderer
        data={data}
        chartType={chartType}
        isLoading={isLoading}
        error={error}
        embedMode
        transparent={embedTheme === "transparent"}
        onRetry={() => {
          setIsLoading(true);
          setReloadTick((t) => t + 1);
        }}
      />
      {showBranding && (
        <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
          <span>Powered by CoinGecko &amp; GeckoChart</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
            <Link
              href={`/templete/${template.slug}?${fullPageParams.toString()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              Open in GeckoChart →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
