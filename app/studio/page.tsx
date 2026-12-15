"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Check,
  Code2,
  Columns2,
  Copy,
  ExternalLink,
  Plus,
  RotateCcw,
  Rows3,
  Trash2,
  X,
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
const STUDIO_STORAGE_EVENT = "geckochart-studio-storage";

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

function parsePanelsJson(raw: string | null): StudioPanelConfig[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StudioPanelConfig[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 6);
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

function StudioPanel({
  panel,
  canRemove,
  embedMode,
  onUpdate,
  onRemove,
}: {
  panel: StudioPanelConfig;
  canRemove: boolean;
  embedMode: boolean;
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
      {!embedMode && (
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
      )}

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

function StudioEmbedModal({
  open,
  onClose,
  sharePath,
  embedPath,
}: {
  open: boolean;
  onClose: () => void;
  sharePath: string;
  embedPath: string;
}) {
  const [width, setWidth] = useState("100%");
  const [height, setHeight] = useState("760");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!open) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const fullEmbedUrl = `${origin}${embedPath}`;
  const fullShareUrl = `${origin}${sharePath}`;
  const iframeCode = `<iframe src="${fullEmbedUrl}" width="${width}" height="${height}" frameborder="0" style="border:0;border-radius:12px;overflow:hidden;" loading="lazy"></iframe>`;

  const copyText = async (text: string, which: "code" | "url") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-embed-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-5 text-foreground shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
          <div>
            <h3
              id="studio-embed-title"
              className="flex items-center gap-2 text-base font-semibold"
            >
              <Code2 className="h-4 w-4 text-primary" />
              Embed Custom Studio board
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Embed this multi-panel dashboard in Notion, docs, or any website.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close embed dialog"
            className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground">
                Width
              </label>
              <input
                type="text"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:border-ring focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground">
                Height (px)
              </label>
              <input
                type="text"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-1.5 font-mono text-xs text-foreground focus:border-ring focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Embed iframe code
              </span>
              <button
                type="button"
                onClick={() => void copyText(iframeCode, "code")}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy code
                  </>
                )}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] text-muted-foreground">
              {iframeCode}
            </pre>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => void copyText(fullShareUrl, "url")}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              {copiedUrl ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Share URL copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy share URL
                </>
              )}
            </button>

            <a
              href={embedPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <span>Preview embed</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function StudioContent() {
  const searchParams = useSearchParams();
  const embedMode = searchParams.get("embed") === "1";
  const urlCols = searchParams.get("cols");
  const urlPanelsRaw = searchParams.get("panels");

  const [columns, setColumns] = useState<1 | 2>(urlCols === "1" ? 1 : 2);
  const [copiedShare, setCopiedShare] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);

  const rawSaved = useSyncExternalStore(
    subscribeStudioStorage,
    getStudioSnapshot,
    getStudioServerSnapshot
  );

  const urlPanels = useMemo(
    () => parsePanelsJson(urlPanelsRaw),
    [urlPanelsRaw]
  );

  const panels = useMemo<StudioPanelConfig[]>(() => {
    if (urlPanels) return urlPanels;
    return parsePanelsJson(rawSaved) ?? DEFAULT_PANELS;
  }, [urlPanels, rawSaved]);

  const persistPanels = useCallback((next: StudioPanelConfig[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STUDIO_STORAGE_EVENT));
    } catch {
      // ignore storage errors
    }
    if (typeof window !== "undefined" && window.location.search.includes("panels=")) {
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.set("panels", JSON.stringify(next));
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}?${nextParams.toString()}`
      );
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

  const shareParams = new URLSearchParams({
    cols: String(columns),
    panels: JSON.stringify(panels),
  });
  const sharePath = `/studio?${shareParams.toString()}`;
  const embedParams = new URLSearchParams({
    embed: "1",
    cols: String(columns),
    panels: JSON.stringify(panels),
  });
  const embedPath = `/studio?${embedParams.toString()}`;

  const handleCopyShareUrl = async () => {
    try {
      const full = `${window.location.origin}${sharePath}`;
      await navigator.clipboard.writeText(full);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {!embedMode && (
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
      )}

      <main
        id="main-content"
        className={`mx-auto w-full max-w-7xl flex-1 ${
          embedMode ? "p-3 sm:p-4" : "px-4 py-6 sm:px-6 sm:py-8"
        }`}
      >
        {!embedMode && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Custom Studio
              </h1>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Combine up to 6 live charts side by side, then share the board
                URL or embed it via iframe.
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
                onClick={() => void handleCopyShareUrl()}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground active:scale-[0.98]"
              >
                {copiedShare ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied URL</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Share URL</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setEmbedOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground active:scale-[0.98]"
              >
                <Code2 className="size-3.5" aria-hidden="true" />
                <span>Embed</span>
              </button>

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
        )}

        <div
          className={`${embedMode ? "" : "mt-6"} grid grid-cols-1 gap-5 ${
            columns === 2 ? "lg:grid-cols-2" : ""
          }`}
        >
          {panels.map((panel) => (
            <StudioPanel
              key={panel.id}
              panel={panel}
              canRemove={panels.length > 1}
              embedMode={embedMode}
              onUpdate={handleUpdatePanel}
              onRemove={handleRemovePanel}
            />
          ))}
        </div>

        {embedMode && (
          <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
            <span>Powered by CoinGecko &amp; GeckoChart</span>
            <Link
              href={sharePath}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              Open in Studio →
            </Link>
          </div>
        )}
      </main>

      <StudioEmbedModal
        open={embedOpen}
        onClose={() => setEmbedOpen(false)}
        sharePath={sharePath}
        embedPath={embedPath}
      />
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-dvh w-full max-w-7xl px-4 py-8 sm:px-6">
          <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="h-[420px] animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-[420px] animate-pulse rounded-xl border border-border bg-card" />
          </div>
        </div>
      }
    >
      <StudioContent />
    </Suspense>
  );
}
