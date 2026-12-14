"use client";

import { useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/ThemeProvider";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCompactCurrency } from "@/lib/coingecko";
import { renderVisualizationToPngBlob } from "@/lib/export-image";
import type {
  CandlePoint,
  CategoryEntry,
  TimeSeriesEntry,
  VisualizationData,
} from "@/lib/visualization-types";

function formatMetricValue(
  value: number,
  prefix = "$",
  suffix = ""
): string {
  if (suffix === "%") {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  }
  return `${formatCompactCurrency(value, prefix)}${suffix}`;
}

function ChangeBadge({ change }: { change?: number }) {
  if (typeof change !== "number" || !Number.isFinite(change)) return null;
  const positive = change >= 0;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${
        positive
          ? "bg-emerald-950/70 text-emerald-400"
          : "bg-red-950/70 text-red-400"
      }`}
    >
      {positive ? "+" : ""}
      {change.toFixed(2)}%
    </span>
  );
}

function RechartsTimeSeries({
  series,
  chartType,
  valuePrefix = "$",
  valueSuffix = "",
}: {
  series: TimeSeriesEntry[];
  chartType: string;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const { chartData, chartConfig } = useMemo(() => {
    const primary = series[0];
    if (!primary) return { chartData: [], chartConfig: {} as ChartConfig };

    const rows = primary.data.map((pt, idx) => {
      const row: Record<string, string | number> = { label: pt.label };
      series.forEach((s) => {
        row[s.id] = s.data[idx]?.value ?? 0;
      });
      return row;
    });

    const config: ChartConfig = {};
    series.forEach((s) => {
      config[s.id] = { label: s.label, color: s.color };
    });

    return { chartData: rows, chartConfig: config };
  }, [series]);

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No time-series data available for this selection.
      </div>
    );
  }

  const type = chartType.toLowerCase();
  const isBar = type.includes("bar");
  const isArea = type.includes("area");

  const tooltipFormatter = (value: unknown, name: unknown) => {
    const num = typeof value === "number" ? value : Number(value ?? 0);
    const label =
      series.find((s) => s.id === String(name))?.label ?? String(name);
    return (
      <div className="flex w-full items-center justify-between gap-4">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-medium text-foreground">
          {formatMetricValue(num, valuePrefix, valueSuffix)}
        </span>
      </div>
    );
  };

  return (
    <ChartContainer config={chartConfig} className="h-64 w-full sm:h-72">
      {isBar ? (
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            fontSize={11}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={62}
            fontSize={11}
            tickFormatter={(v: number) =>
              formatMetricValue(v, valuePrefix, valueSuffix)
            }
          />
          <ChartTooltip
            content={<ChartTooltipContent formatter={tooltipFormatter} />}
          />
          {series.map((s) => (
            <Bar
              key={s.id}
              dataKey={s.id}
              fill={s.color}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      ) : isArea ? (
        <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient
                key={s.id}
                id={`fill-${s.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={s.color} stopOpacity={0.32} />
                <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            fontSize={11}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={62}
            fontSize={11}
            domain={["auto", "auto"]}
            tickFormatter={(v: number) =>
              formatMetricValue(v, valuePrefix, valueSuffix)
            }
          />
          <ChartTooltip
            content={<ChartTooltipContent formatter={tooltipFormatter} />}
          />
          {series.map((s) => (
            <Area
              key={s.id}
              type="monotone"
              dataKey={s.id}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#fill-${s.id})`}
              dot={false}
            />
          ))}
        </AreaChart>
      ) : (
        <LineChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            fontSize={11}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={62}
            fontSize={11}
            domain={["auto", "auto"]}
            tickFormatter={(v: number) =>
              formatMetricValue(v, valuePrefix, valueSuffix)
            }
          />
          <ChartTooltip
            content={<ChartTooltipContent formatter={tooltipFormatter} />}
          />
          {series.map((s) => (
            <Line
              key={s.id}
              type="monotone"
              dataKey={s.id}
              stroke={s.color}
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      )}
    </ChartContainer>
  );
}

interface CandleShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: CandlePoint & { range: [number, number] };
}

function CandlestickShape(props: CandleShapeProps) {
  const { x = 0, y = 0, width = 8, height = 0, payload } = props;
  if (!payload) return null;

  const { open, high, low, close } = payload;
  const up = close >= open;
  const color = up ? "#22c55e" : "#ef4444";
  const span = high - low || 1;

  const pxPerUnit = height / span;
  const bodyTopVal = Math.max(open, close);
  const bodyBottomVal = Math.min(open, close);

  const bodyY = y + (high - bodyTopVal) * pxPerUnit;
  const bodyH = Math.max(2, (bodyTopVal - bodyBottomVal) * pxPerUnit);
  const centerX = x + width / 2;
  const candleW = Math.max(4, Math.min(12, width * 0.7));

  return (
    <g>
      <line
        x1={centerX}
        y1={y}
        x2={centerX}
        y2={y + height}
        stroke={color}
        strokeWidth={1.5}
      />
      <rect
        x={centerX - candleW / 2}
        y={bodyY}
        width={candleW}
        height={bodyH}
        rx={1.5}
        fill={color}
      />
    </g>
  );
}

function RechartsCandlestick({ candles }: { candles: CandlePoint[] }) {
  const chartData = useMemo(
    () =>
      candles.map((c) => ({
        ...c,
        range: [c.low, c.high] as [number, number],
      })),
    [candles]
  );

  if (chartData.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No OHLC candle data available.
      </div>
    );
  }

  const config: ChartConfig = {
    range: { label: "OHLC", color: "#22c55e" },
  };

  return (
    <ChartContainer config={config} className="h-64 w-full sm:h-72">
      <ComposedChart
        data={chartData}
        margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
      >
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          minTickGap={28}
          fontSize={11}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={62}
          fontSize={11}
          domain={["auto", "auto"]}
          tickFormatter={(v: number) => formatCompactCurrency(v)}
        />
        <ChartTooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const pt = payload[0]?.payload as CandlePoint | undefined;
            if (!pt) return null;
            return (
              <div className="rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-lg">
                <div className="font-mono text-[11px] text-muted-foreground">
                  {pt.label}
                </div>
                <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px]">
                  <span className="text-muted-foreground">
                    O: {formatCompactCurrency(pt.open)}
                  </span>
                  <span className="text-muted-foreground">
                    H: {formatCompactCurrency(pt.high)}
                  </span>
                  <span className="text-muted-foreground">
                    L: {formatCompactCurrency(pt.low)}
                  </span>
                  <span className="font-semibold text-foreground">
                    C: {formatCompactCurrency(pt.close)}
                  </span>
                </div>
              </div>
            );
          }}
        />
        <Bar dataKey="range" shape={<CandlestickShape />} isAnimationActive={false} />
      </ComposedChart>
    </ChartContainer>
  );
}

interface TreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  formattedValue?: string;
  color?: string;
}

function CustomTreemapCell(props: TreemapContentProps) {
  const {
    x = 0,
    y = 0,
    width = 0,
    height = 0,
    name = "",
    formattedValue = "",
    color = "#22c55e",
  } = props;
  if (width < 20 || height < 20) return null;

  return (
    <g>
      <rect
        x={x + 2}
        y={y + 2}
        width={Math.max(0, width - 4)}
        height={Math.max(0, height - 4)}
        rx={6}
        fill={`${color}2a`}
        stroke={color}
        strokeOpacity={0.5}
        strokeWidth={1}
      />
      {width > 64 && height > 44 && (
        <>
          <text
            x={x + 10}
            y={y + 22}
            className="fill-foreground text-[11px] font-semibold"
          >
            {name.slice(0, 16)}
          </text>
          <text
            x={x + 10}
            y={y + 40}
            className="fill-muted-foreground font-mono text-[11px]"
          >
            {formattedValue}
          </text>
        </>
      )}
    </g>
  );
}

function RechartsCategorical({
  categories,
  chartType,
}: {
  categories: CategoryEntry[];
  chartType: string;
}) {
  const type = chartType.toLowerCase();

  const chartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    categories.forEach((c) => {
      cfg[c.label] = { label: c.label, color: c.color };
    });
    return cfg;
  }, [categories]);

  if (categories.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        No category data available.
      </div>
    );
  }

  if (type.includes("donut")) {
    return (
      <div className="flex flex-col items-center gap-6 py-2 sm:flex-row sm:justify-around">
        <ChartContainer config={chartConfig} className="h-56 w-56 shrink-0">
          <PieChart>
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value, name) => {
                    const cat = categories.find((c) => c.label === String(name));
                    return (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground">{String(name)}</span>
                        <span className="font-mono font-medium text-foreground">
                          {cat?.formattedValue ?? String(value)}
                        </span>
                      </div>
                    );
                  }}
                />
              }
            />
            <Pie
              data={categories}
              dataKey="value"
              nameKey="label"
              innerRadius={56}
              outerRadius={88}
              paddingAngle={2}
              strokeWidth={0}
            >
              {categories.map((cat) => (
                <Cell key={cat.label} fill={cat.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>

        <div className="w-full max-w-xs space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.label}
              className="flex items-center justify-between rounded-lg border border-border bg-background/60 px-3 py-1.5 text-xs"
            >
              <span className="flex items-center gap-2 text-foreground">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.label}
              </span>
              <span className="font-mono font-medium text-foreground">
                {cat.formattedValue}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type.includes("treemap")) {
    const treemapData = categories.map((c) => ({
      name: c.label,
      size: Math.max(1, Math.abs(c.value)),
      formattedValue: c.formattedValue,
      color: c.color,
    }));

    return (
      <ChartContainer config={chartConfig} className="h-64 w-full sm:h-72">
        <Treemap
          data={treemapData}
          dataKey="size"
          nameKey="name"
          content={<CustomTreemapCell />}
          isAnimationActive={false}
        >
          <ChartTooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const item = payload[0]?.payload as
                | { name: string; formattedValue: string }
                | undefined;
              if (!item) return null;
              return (
                <div className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs shadow-md">
                  <span className="font-medium text-foreground">{item.name}: </span>
                  <span className="font-mono text-foreground">
                    {item.formattedValue}
                  </span>
                </div>
              );
            }}
          />
        </Treemap>
      </ChartContainer>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-64 w-full sm:h-72">
      <BarChart
        data={categories}
        layout="vertical"
        margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
      >
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          tickLine={false}
          axisLine={false}
          width={120}
          fontSize={11}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, _name, item) => {
                const cat = item?.payload as CategoryEntry | undefined;
                return (
                  <span className="font-mono font-medium text-foreground">
                    {cat?.formattedValue ?? String(value)}
                  </span>
                );
              }}
            />
          }
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]}>
          {categories.map((cat) => (
            <Cell key={cat.label} fill={cat.color} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function DataTableView({
  data,
}: {
  data: NonNullable<VisualizationData["table"]>;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-border bg-muted/50 text-[11px] font-medium text-muted-foreground">
            {data.columns.map((col, idx) => (
              <th
                key={col}
                className={`px-3.5 py-2.5 ${idx > 0 ? "text-right" : ""}`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="border-b border-border/60 last:border-b-0 hover:bg-muted/30"
            >
              {row.cells.map((cell, cIdx) => {
                const isLast = cIdx === row.cells.length - 1;
                return (
                  <td
                    key={cIdx}
                    className={`px-3.5 py-2.5 ${
                      cIdx === 0
                        ? "font-medium text-foreground"
                        : "text-right font-mono text-muted-foreground"
                    } ${
                      isLast && typeof row.change === "number"
                        ? row.change >= 0
                          ? "!text-emerald-500 dark:!text-emerald-400"
                          : "!text-red-500 dark:!text-red-400"
                        : ""
                    }`}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartRenderer({
  data,
  chartType,
  isLoading,
  error,
  onRetry,
  embedMode = false,
  transparent = false,
  onOpenEmbed,
}: {
  data: VisualizationData | null;
  chartType: string;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  embedMode?: boolean;
  transparent?: boolean;
  onOpenEmbed?: () => void;
}) {
  const { theme } = useTheme();
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [exporting, setExporting] = useState(false);

  const getChartSvg = () =>
    chartContainerRef.current?.querySelector<SVGSVGElement>(
      "svg.recharts-surface"
    ) ??
    chartContainerRef.current?.querySelector<SVGSVGElement>("svg") ??
    null;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportPng = async () => {
    if (!data || exporting) return;
    setExporting(true);
    try {
      const blob = await renderVisualizationToPngBlob({
        data,
        chartType,
        svgElement: getChartSvg(),
        theme,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `${data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleCopyImage = async () => {
    if (!data || exporting) return;
    setExporting(true);
    try {
      const blob = await renderVisualizationToPngBlob({
        data,
        chartType,
        svgElement: getChartSvg(),
        theme,
      });
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopiedImage(true);
        setTimeout(() => setCopiedImage(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    } finally {
      setExporting(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="flex min-h-[420px] flex-col justify-between rounded-xl border border-border bg-card p-5 lg:min-h-[540px]">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-2">
            <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-3.5 w-32 animate-pulse rounded-md bg-muted/80" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 rounded-lg bg-muted/30 p-2 sm:grid-cols-3">
          <div className="h-11 animate-pulse rounded-md bg-muted/70" />
          <div className="h-11 animate-pulse rounded-md bg-muted/70" />
          <div className="h-11 animate-pulse rounded-md bg-muted/70" />
        </div>
        <div className="my-4 flex-1 animate-pulse rounded-lg bg-muted/50" />
        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="h-3 w-32 animate-pulse rounded bg-muted" />
          <div className="h-3 w-24 animate-pulse rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-xl border border-destructive/40 bg-card p-6 text-center lg:min-h-[540px]">
        <p className="text-sm font-medium text-destructive">
          Could not load live data
        </p>
        <p className="max-w-md text-xs text-muted-foreground">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const normalizedType = chartType.toLowerCase();
  const wantsTable =
    normalizedType.includes("table") ||
    normalizedType.includes("leaderboard") ||
    normalizedType.includes("timeline");

  const updatedLabel = new Date(data.updatedAt).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`flex h-full min-h-[380px] flex-col justify-between rounded-xl border p-5 ${
        embedMode ? "" : "lg:min-h-[540px]"
      } ${
        transparent
          ? "border-transparent bg-transparent"
          : "border-border bg-card"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">{data.title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {data.subtitle} · {chartType}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            {isLoading ? "Updating..." : "Live data"}
          </span>
          {!embedMode && (
            <>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Share URL
                  </>
                )}
              </button>
              {onOpenEmbed && (
                <button
                  type="button"
                  onClick={onOpenEmbed}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
                >
                  <Code2 className="h-3 w-3" />
                  Embed
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleCopyImage()}
                disabled={exporting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground disabled:opacity-50"
              >
                {copiedImage ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />
                    Copied PNG
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-3 w-3" />
                    Copy Image
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleExportPng()}
                disabled={exporting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-ring hover:text-foreground disabled:opacity-50"
              >
                <Download className="h-3 w-3" />
                {exporting ? "Exporting..." : "Export PNG"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      {data.kpis && data.kpis.length > 0 && (
        <div className="mt-4 grid grid-cols-1 divide-y divide-border rounded-lg bg-muted/40 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {data.kpis.map((kpi) => (
            <div key={kpi.label} className="px-3.5 py-2.5">
              <div className="text-[11px] text-muted-foreground">{kpi.label}</div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="tabular-nums font-mono text-sm font-semibold text-foreground">
                  {kpi.value}
                </span>
                <ChangeBadge change={kpi.change} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend for timeseries */}
      {data.kind === "timeseries" && data.series && data.series.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          {data.series.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Visualization */}
      <div ref={chartContainerRef} className="my-4 flex-1">
        {wantsTable && data.table ? (
          <DataTableView data={data.table} />
        ) : data.kind === "timeseries" && data.series ? (
          <RechartsTimeSeries
            series={data.series}
            chartType={chartType}
            valuePrefix={data.valuePrefix}
            valueSuffix={data.valueSuffix}
          />
        ) : data.kind === "ohlc" && data.candles ? (
          <RechartsCandlestick candles={data.candles} />
        ) : data.kind === "categorical" && data.categories ? (
          <RechartsCategorical
            categories={data.categories}
            chartType={chartType}
          />
        ) : data.table ? (
          <DataTableView data={data.table} />
        ) : null}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span>Data by {data.sourceLabel}</span>
        <span className="font-mono">Updated {updatedLabel}</span>
      </div>
    </div>
  );
}
