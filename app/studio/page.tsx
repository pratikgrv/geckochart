"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Columns2,
  ExternalLink,
  Plus,
  RotateCcw,
  Rows3,
  Trash2,
} from "lucide-react";
import { ChartRenderer } from "@/components/ChartRenderer";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  TEMPLATES,
  getTemplateBySlug,
  type TemplateDefinition,
} from "@/lib/templates";
import type { VisualizationData } from "@/lib/visualization-types";

interface StudioPanelConfig {
  id: string;
  slug: string;
  assets: string[];
  metric: string;
  timeRange: string;
  chartType: string;
}

interface PanelRuntimeState {
  data: VisualizationData | null;
  isLoading: boolean;
  error: string | null;
}

const STORAGE_KEY = "geckochart-studio-panels-v1";

const DEFAULT_PANELS: StudioPanelConfig[] = [
  {
    id: "panel-1",
    slug: "price-chart",
    assets: ["SOL"],
    metric: "Price (USD)",
    timeRange: "30D",
    chartType: "Area",
  },
  {
    id: "panel-2",
    slug: "volume-comparison",
    assets: ["SOL", "ETH", "BTC"],
    metric: "Trading volume",
    timeRange: "30D",
    chartType: "Bar",
  },
];

function StudioPanel({
  panel,
  canRemove,
  onUpdate,
  onRemove,
}: {
  panel: StudioPanelConfig;
  canRemove: boolean;
  onUpdate: (id: string, next: Partial<StudioPanelConfig>) => void;
  onRemove: (id: string) => void;
}) {
  const template: TemplateDefinition =
    getTemplateBySlug(panel.slug) ?? TEMPLATES[0];

  const [runtime, setRuntime] = useState<PanelRuntimeState>({
    data: null,
    isLoading: true,
    error: null,
  });
  const [reloadTick, setReloadTick] = useState(0);

  const loadData = useCallback(
    async (signal?: AbortSignal) => {
      setRuntime((prev) => ({ ...prev, isLoading: true, error: null }));
      try {
        const res = await fetch("/api/visualizations/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: template.slug,
            assets: panel.assets,
            metric: panel.metric,
            timeRange: panel.timeRange,
          }),
          signal,
        });
        const payload = (await res.json()) as {
          data?: VisualizationData;
          error?: string;
        };
        if (!res.ok || !payload.data) {
          throw new Error(payload.error || "Failed to load panel data.");
        }
        setRuntime({ data: payload.data, isLoading: false, error: null });
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setRuntime((prev) => ({
          ...prev,
          isLoading: false,
          error:
            err instanceof Error ? err.message : "Failed to load panel data.",
        }));
      }
    },
    [template.slug, panel.assets, panel.metric, panel.timeRange]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadTick]);

  const handleTemplateChange = (nextSlug: string) => {
    const nextTemplate = getTemplateBySlug(nextSlug);
    if (!nextTemplate) return;
    onUpdate(panel.id, {
      slug: nextTemplate.slug,
      assets: nextTemplate.defaultAssets,
      metric: nextTemplate.defaultMetric,
      timeRange: nextTemplate.defaultTimeRange,
      chartType: nextTemplate.defaultChartType,
    });
  };

  const fullViewParams = new URLSearchParams({
    assets: panel.assets.join(","),
    metric: panel.metric,
    range: panel.timeRange,
    chart: panel.chartType,
  });

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card/60">
      {/* Panel Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select template"
            value={template.slug}
            onChange={(e) => handleTemplateChange(e.target.value)}
            className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground focus:border-ring focus:outline-none"
          >
            {TEMPLATES.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select time range"
            value={panel.timeRange}
            onChange={(e) => onUpdate(panel.id, { timeRange: e.target.value })}
            className="rounded-lg border border-border bg-background px-2 py-1 font-mono text-xs text-foreground focus:border-ring focus:outline-none"
          >
            {template.timeRanges.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            aria-label="Select chart type"
            value={panel.chartType}
            onChange={(e) => onUpdate(panel.id, { chartType: e.target.value })}
            className="rounded-lg border border-border bg-background px-2 py-1 text-xs text-foreground focus:border-ring focus:outline-none"
          >
            {template.chartTypes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/templete/${template.slug}?${fullViewParams.toString()}`}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
            title="Open in full editor"
          >
            <span>Customize</span>
            <ExternalLink className="size-3" aria-hidden="true" />
          </Link>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemove(panel.id)}
              aria-label="Remove panel"
              title="Remove panel"
              className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Embedded Chart */}
      <div className="p-2">
        <ChartRenderer
          data={runtime.data}
          chartType={panel.chartType}
          isLoading={runtime.isLoading}
          error={runtime.error}
          embedMode
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      </div>
    </div>
  );
}

const STUDIO_STORAGE_EVENT = "geckochart-studio-storage";

function subscribeStudioStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STUDIO_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STUDIO_STORAGE_EVENT, callback);
  };
}

function getStudioSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getStudioServerSnapshot(): string | null {
  return null;
}

export default function StudioPage() {
  const [columns, setColumns] = useState<1 | 2>(2);
  const rawSaved = useSyncExternalStore(
    subscribeStudioStorage,
    getStudioSnapshot,
    getStudioServerSnapshot
  );

  const panels = useMemo<StudioPanelConfig[]>(() => {
    if (!rawSaved) return DEFAULT_PANELS;
    try {
      const parsed = JSON.parse(rawSaved) as StudioPanelConfig[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // ignore invalid storage JSON
    }
    return DEFAULT_PANELS;
  }, [rawSaved]);

  const persistPanels = useCallback((next: StudioPanelConfig[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STUDIO_STORAGE_EVENT));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleAddPanel = () => {
    if (panels.length >= 6) return;
    const nextTemplate = TEMPLATES[panels.length % TEMPLATES.length];
    const newPanel: StudioPanelConfig = {
      id: `panel-${Date.now()}`,
      slug: nextTemplate.slug,
      assets: nextTemplate.defaultAssets,
      metric: nextTemplate.defaultMetric,
      timeRange: nextTemplate.defaultTimeRange,
      chartType: nextTemplate.defaultChartType,
    };
    persistPanels([...panels, newPanel]);
  };

  const handleUpdatePanel = (
    id: string,
    patch: Partial<StudioPanelConfig>
  ) => {
    persistPanels(
      panels.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleRemovePanel = (id: string) => {
    if (panels.length > 1) {
      persistPanels(panels.filter((p) => p.id !== id));
    }
  };

  const handleReset = () => {
    persistPanels(DEFAULT_PANELS);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <nav
          aria-label="Primary"
          className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6"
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
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-accent hover:text-foreground"
              >
                Explore
              </Link>
              <Link
                href="/studio"
                aria-current="page"
                className="rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-foreground"
              >
                Custom Studio
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </nav>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Custom Studio
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Monitor multiple live visualizations side by side. Changes are
              saved automatically in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="hidden items-center rounded-lg border border-border bg-card p-0.5 sm:inline-flex"
              role="group"
              aria-label="Grid layout"
            >
              <button
                type="button"
                onClick={() => setColumns(1)}
                aria-pressed={columns === 1}
                title="Single column"
                className={`rounded-md p-1.5 transition-colors ${
                  columns === 1
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Rows3 className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setColumns(2)}
                aria-pressed={columns === 2}
                title="Two columns"
                className={`rounded-md p-1.5 transition-colors ${
                  columns === 2
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Columns2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground active:scale-[0.98]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleAddPanel}
              disabled={panels.length >= 6}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Add panel ({panels.length}/6)</span>
            </button>
          </div>
        </div>

        <div
          className={`mt-6 grid grid-cols-1 gap-5 ${
            columns === 2 ? "lg:grid-cols-2" : ""
          }`}
        >
          {panels.map((panel) => (
            <StudioPanel
              key={panel.id}
              panel={panel}
              canRemove={panels.length > 1}
              onUpdate={handleUpdatePanel}
              onRemove={handleRemovePanel}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
