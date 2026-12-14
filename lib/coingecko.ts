import type { TemplateDefinition } from "@/lib/templates";
import type {
  CandlePoint,
  CategoryEntry,
  TableRowEntry,
  TimeSeriesEntry,
  VisualizationData,
} from "@/lib/visualization-types";

export const SERIES_COLORS = [
  "#22c55e",
  "#a855f7",
  "#38bdf8",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
];

const SYMBOL_TO_ID: Record<string, string> = {
  BTC: "bitcoin",
  BITCOIN: "bitcoin",
  ETH: "ethereum",
  ETHEREUM: "ethereum",
  SOL: "solana",
  SOLANA: "solana",
  USDT: "tether",
  USDC: "usd-coin",
  BNB: "binancecoin",
  XRP: "ripple",
  ADA: "cardano",
  DOGE: "dogecoin",
  AVAX: "avalanche-2",
  DOT: "polkadot",
  LINK: "chainlink",
  UNI: "uniswap",
  AAVE: "aave",
  SUI: "sui",
  ARB: "arbitrum",
  OP: "optimism",
  JUP: "jupiter-exchange-solana",
  BONK: "bonk",
  WIF: "dogwifcoin",
  RAY: "raydium",
  ORCA: "orca",
  PYTH: "pyth-network",
  RNDR: "render-token",
  RENDER: "render-token",
  TON: "the-open-network",
  NEAR: "near",
  APT: "aptos",
  TIA: "celestia",
  INJ: "injective-protocol",
};

const RANGE_TO_DAYS: Record<string, string> = {
  "1H": "1",
  "4H": "1",
  "1D": "1",
  "24H": "1",
  "7D": "7",
  "14D": "14",
  "30D": "30",
  "90D": "90",
  "1Y": "365",
};

function hasProKey(): boolean {
  return Boolean(process.env.COINGECKO_PRO_API_KEY?.trim());
}

function cgUrl(path: string): string {
  const base = hasProKey()
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    Accept: "application/json",
  };
  if (process.env.COINGECKO_PRO_API_KEY?.trim()) {
    headers["x-cg-pro-api-key"] = process.env.COINGECKO_PRO_API_KEY.trim();
  } else if (process.env.COINGECKO_API_KEY?.trim()) {
    headers["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY.trim();
  }
  return headers;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: getHeaders(),
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Upstream API error (${res.status}): ${text.slice(0, 140) || res.statusText}`
    );
  }
  return (await res.json()) as T;
}

export function formatCompactCurrency(value: number, prefix = "$"): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1e12) return `${prefix}${(value / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${prefix}${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${prefix}${(value / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${prefix}${(value / 1e3).toFixed(2)}K`;
  if (abs >= 1) return `${prefix}${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  if (abs === 0) return `${prefix}0.00`;
  return `${prefix}${value.toPrecision(4)}`;
}

function formatPointLabel(timestamp: number, days: string): string {
  const d = new Date(timestamp);
  if (days === "1") {
    return d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

async function resolveCoinId(input: string): Promise<{ id: string; label: string }> {
  const cleaned = input.trim();
  const baseSymbol = cleaned.split("/")[0]?.split("-")[0]?.trim() || cleaned;
  const upper = baseSymbol.toUpperCase();

  if (SYMBOL_TO_ID[upper]) {
    return { id: SYMBOL_TO_ID[upper], label: upper };
  }

  try {
    const search = await fetchJson<{
      coins?: { id: string; symbol: string; name: string }[];
    }>(
      `https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(baseSymbol)}`.replace("https://api.coingecko.com/api/v3", cgUrl("").replace(/\/$/, ""))
    );
    const match = search.coins?.[0];
    if (match) {
      return { id: match.id, label: match.symbol.toUpperCase() };
    }
  } catch {
    // Fall back to lowercase slug
  }

  return { id: baseSymbol.toLowerCase(), label: upper };
}

function downsample<T>(items: T[], maxPoints = 64): T[] {
  if (items.length <= maxPoints) return items;
  const step = Math.ceil(items.length / maxPoints);
  return items.filter((_, idx) => idx % step === 0 || idx === items.length - 1);
}

async function buildMarketChartData(
  template: TemplateDefinition,
  assets: string[],
  metric: string,
  timeRange: string
): Promise<VisualizationData> {
  const days = RANGE_TO_DAYS[timeRange] ?? "30";
  const isVolume = metric.toLowerCase().includes("volume");
  const isMarketCap = metric.toLowerCase().includes("market cap");

  const resolved = await Promise.all(assets.slice(0, 6).map(resolveCoinId));

  const seriesList: TimeSeriesEntry[] = await Promise.all(
    resolved.map(async (coin, idx) => {
      const data = await fetchJson<{
        prices: [number, number][];
        market_caps: [number, number][];
        total_volumes: [number, number][];
      }>(
        cgUrl(`/coins/${encodeURIComponent(coin.id)}/market_chart?vs_currency=usd&days=${days}`)
      );

      const rawPoints = isVolume
        ? data.total_volumes
        : isMarketCap
          ? data.market_caps
          : data.prices;

      const sampled = downsample(rawPoints, 60);

      return {
        id: coin.id,
        label: coin.label,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
        data: sampled.map(([ts, val]) => ({
          timestamp: ts,
          label: formatPointLabel(ts, days),
          value: val,
        })),
      };
    })
  );

  const kpis = seriesList
    .filter((s) => s.data.length > 0)
    .slice(0, 3)
    .map((s) => {
      const first = s.data[0].value;
      const last = s.data[s.data.length - 1].value;
      const pct = first > 0 ? ((last - first) / first) * 100 : 0;
      return {
        label: `${s.label} (${isVolume ? "24h Vol" : isMarketCap ? "MCap" : "Price"})`,
        value: formatCompactCurrency(last),
        change: Number(pct.toFixed(2)),
      };
    });

  return {
    kind: "timeseries",
    title: `${resolved.map((r) => r.label).join(" vs ")} — ${template.name}`,
    subtitle: `${metric} · ${timeRange} · USD`,
    valuePrefix: "$",
    sourceLabel: "CoinGecko API",
    updatedAt: new Date().toISOString(),
    kpis,
    series: seriesList,
  };
}

async function buildGlobalDominanceData(
  template: TemplateDefinition,
  assets: string[],
  timeRange: string
): Promise<VisualizationData> {
  const global = await fetchJson<{
    data: {
      total_market_cap: Record<string, number>;
      total_volume: Record<string, number>;
      market_cap_percentage: Record<string, number>;
      market_cap_change_percentage_24h_usd: number;
    };
  }>(cgUrl("/global"));

  const pctMap = global.data.market_cap_percentage;
  const totalMcap = global.data.total_market_cap.usd ?? 0;
  const totalVol = global.data.total_volume.usd ?? 0;

  const requested = assets.map((a) => a.trim().toLowerCase());
  const entries: CategoryEntry[] = [];
  let accounted = 0;

  for (const [idx, sym] of requested.entries()) {
    const val = pctMap[sym];
    if (typeof val === "number") {
      accounted += val;
      entries.push({
        label: sym.toUpperCase(),
        value: Number(val.toFixed(2)),
        formattedValue: `${val.toFixed(2)}%`,
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
      });
    }
  }

  if (entries.length === 0) {
    Object.entries(pctMap)
      .slice(0, 5)
      .forEach(([sym, val], idx) => {
        accounted += val;
        entries.push({
          label: sym.toUpperCase(),
          value: Number(val.toFixed(2)),
          formattedValue: `${val.toFixed(2)}%`,
          color: SERIES_COLORS[idx % SERIES_COLORS.length],
        });
      });
  }

  const remaining = Math.max(0, 100 - accounted);
  if (remaining > 0.5) {
    entries.push({
      label: "Others",
      value: Number(remaining.toFixed(2)),
      formattedValue: `${remaining.toFixed(2)}%`,
      color: "#52525b",
    });
  }

  return {
    kind: "categorical",
    title: template.name,
    subtitle: `Global market share breakdown · ${timeRange}`,
    valueSuffix: "%",
    sourceLabel: "CoinGecko Global API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "Total Market Cap",
        value: formatCompactCurrency(totalMcap),
        change: Number(
          (global.data.market_cap_change_percentage_24h_usd ?? 0).toFixed(2)
        ),
      },
      {
        label: "24h Global Volume",
        value: formatCompactCurrency(totalVol),
      },
      {
        label: "BTC Dominance",
        value: `${(pctMap.btc ?? 0).toFixed(2)}%`,
      },
    ],
    categories: entries,
  };
}

async function buildGlobalMarketChartData(
  template: TemplateDefinition,
  metric: string,
  timeRange: string
): Promise<VisualizationData> {
  const days = RANGE_TO_DAYS[timeRange] ?? "90";
  const isVol = metric.toLowerCase().includes("volume");

  // Free/Demo CoinGecko keys do not include /global/market_cap_chart (returns 401).
  // Try it first when a Pro key is configured, otherwise aggregate from /global + BTC/ETH/SOL.
  try {
    const chart = await fetchJson<{
      market_cap_chart: {
        market_cap: [number, number][];
        volume: [number, number][];
      };
    }>(cgUrl(`/global/market_cap_chart?days=${days}`));

    const raw = isVol
      ? chart.market_cap_chart.volume
      : chart.market_cap_chart.market_cap;
    const sampled = downsample(raw, 60);

    const first = sampled[0]?.[1] ?? 0;
    const last = sampled[sampled.length - 1]?.[1] ?? 0;
    const pct = first > 0 ? ((last - first) / first) * 100 : 0;

    return {
      kind: "timeseries",
      title: template.name,
      subtitle: `${metric} · ${timeRange} · USD`,
      valuePrefix: "$",
      sourceLabel: "CoinGecko Global API",
      updatedAt: new Date().toISOString(),
      kpis: [
        {
          label: metric,
          value: formatCompactCurrency(last),
          change: Number(pct.toFixed(2)),
        },
      ],
      series: [
        {
          id: "global",
          label: metric,
          color: SERIES_COLORS[0],
          data: sampled.map(([ts, val]) => ({
            timestamp: ts,
            label: formatPointLabel(ts, days),
            value: val,
          })),
        },
      ],
    };
  } catch {
    const [global, btc, eth, sol] = await Promise.all([
      fetchJson<{
        data: {
          total_market_cap: Record<string, number>;
          total_volume: Record<string, number>;
          market_cap_percentage: Record<string, number>;
          market_cap_change_percentage_24h_usd: number;
        };
      }>(cgUrl("/global")),
      fetchJson<{
        market_caps: [number, number][];
        total_volumes: [number, number][];
      }>(cgUrl(`/coins/bitcoin/market_chart?vs_currency=usd&days=${days}`)),
      fetchJson<{
        market_caps: [number, number][];
        total_volumes: [number, number][];
      }>(cgUrl(`/coins/ethereum/market_chart?vs_currency=usd&days=${days}`)),
      fetchJson<{
        market_caps: [number, number][];
        total_volumes: [number, number][];
      }>(cgUrl(`/coins/solana/market_chart?vs_currency=usd&days=${days}`)),
    ]);

    const extract = (c: { market_caps: [number, number][]; total_volumes: [number, number][] }) =>
      downsample(isVol ? c.total_volumes : c.market_caps, 60);

    const btcPts = extract(btc);
    const ethPts = extract(eth);
    const solPts = extract(sol);

    const series: TimeSeriesEntry[] = [
      {
        id: "bitcoin",
        label: "BTC",
        color: SERIES_COLORS[0],
        data: btcPts.map(([ts, val]) => ({
          timestamp: ts,
          label: formatPointLabel(ts, days),
          value: val,
        })),
      },
      {
        id: "ethereum",
        label: "ETH",
        color: SERIES_COLORS[1],
        data: ethPts.map(([ts, val]) => ({
          timestamp: ts,
          label: formatPointLabel(ts, days),
          value: val,
        })),
      },
      {
        id: "solana",
        label: "SOL",
        color: SERIES_COLORS[2],
        data: solPts.map(([ts, val]) => ({
          timestamp: ts,
          label: formatPointLabel(ts, days),
          value: val,
        })),
      },
    ];

    return {
      kind: "timeseries",
      title: template.name,
      subtitle: `Major Assets (${metric}) · ${timeRange} · USD`,
      valuePrefix: "$",
      sourceLabel: "CoinGecko Global & Markets API",
      updatedAt: new Date().toISOString(),
      kpis: [
        {
          label: "Global Market Cap",
          value: formatCompactCurrency(global.data.total_market_cap.usd ?? 0),
          change: Number(
            (global.data.market_cap_change_percentage_24h_usd ?? 0).toFixed(2)
          ),
        },
        {
          label: "24h Global Volume",
          value: formatCompactCurrency(global.data.total_volume.usd ?? 0),
        },
        {
          label: "BTC Dominance",
          value: `${(global.data.market_cap_percentage.btc ?? 0).toFixed(2)}%`,
        },
      ],
      series,
    };
  }
}

async function buildOhlcData(
  template: TemplateDefinition,
  assets: string[],
  timeRange: string
): Promise<VisualizationData> {
  const days = RANGE_TO_DAYS[timeRange] ?? "7";
  const coin = await resolveCoinId(assets[0] ?? "SOL");

  const raw = await fetchJson<[number, number, number, number, number][]>(
    cgUrl(`/coins/${encodeURIComponent(coin.id)}/ohlc?vs_currency=usd&days=${days}`)
  );

  const sampled = downsample(raw, 48);
  const candles: CandlePoint[] = sampled.map(
    ([ts, open, high, low, close]) => ({
      timestamp: ts,
      label: formatPointLabel(ts, days),
      open,
      high,
      low,
      close,
    })
  );

  const first = candles[0]?.open ?? 0;
  const last = candles[candles.length - 1]?.close ?? 0;
  const high = Math.max(...candles.map((c) => c.high));
  const low = Math.min(...candles.map((c) => c.low));
  const pct = first > 0 ? ((last - first) / first) * 100 : 0;

  return {
    kind: "ohlc",
    title: `${coin.label} — ${template.name}`,
    subtitle: `OHLC · ${timeRange} · USD`,
    valuePrefix: "$",
    sourceLabel: "CoinGecko OHLC API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: `${coin.label} Close`,
        value: formatCompactCurrency(last),
        change: Number(pct.toFixed(2)),
      },
      {
        label: "Period High",
        value: formatCompactCurrency(high),
      },
      {
        label: "Period Low",
        value: formatCompactCurrency(low),
      },
    ],
    candles,
  };
}

async function buildSectorData(
  template: TemplateDefinition,
  metric: string
): Promise<VisualizationData> {
  const categories = await fetchJson<
    {
      id: string;
      name: string;
      market_cap: number;
      market_cap_change_24h: number;
      volume_24h: number;
    }[]
  >(cgUrl("/coins/categories?order=market_cap_desc"));

  const top = categories.filter((c) => c.market_cap > 0).slice(0, 8);
  const isVol = metric.toLowerCase().includes("volume");
  const isChange = metric.toLowerCase().includes("change");

  const entries: CategoryEntry[] = top.map((c, idx) => {
    const val = isVol
      ? c.volume_24h
      : isChange
        ? Number((c.market_cap_change_24h ?? 0).toFixed(2))
        : c.market_cap;
    return {
      label: c.name,
      value: val,
      formattedValue: isChange
        ? `${val >= 0 ? "+" : ""}${val.toFixed(2)}%`
        : formatCompactCurrency(val),
      change: Number((c.market_cap_change_24h ?? 0).toFixed(2)),
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    };
  });

  const rows: TableRowEntry[] = top.map((c) => ({
    cells: [
      c.name,
      formatCompactCurrency(c.market_cap),
      formatCompactCurrency(c.volume_24h),
      `${c.market_cap_change_24h >= 0 ? "+" : ""}${(c.market_cap_change_24h ?? 0).toFixed(2)}%`,
    ],
    change: Number((c.market_cap_change_24h ?? 0).toFixed(2)),
  }));

  return {
    kind: "categorical",
    title: template.name,
    subtitle: `${metric} · Top Crypto Sectors`,
    valuePrefix: isChange ? "" : "$",
    valueSuffix: isChange ? "%" : "",
    sourceLabel: "CoinGecko Categories API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "Top Sector",
        value: top[0]?.name ?? "—",
        change: Number((top[0]?.market_cap_change_24h ?? 0).toFixed(2)),
      },
      {
        label: "Sector Market Cap",
        value: formatCompactCurrency(top[0]?.market_cap ?? 0),
      },
    ],
    categories: entries,
    table: {
      columns: ["Sector", "Market Cap", "24h Volume", "24h Change"],
      rows,
    },
  };
}

async function buildTopMoversData(
  template: TemplateDefinition,
  timeRange: string
): Promise<VisualizationData> {
  if (hasProKey()) {
    const durationMap: Record<string, string> = {
      "1H": "1h",
      "24H": "24h",
      "7D": "7d",
      "30D": "30d",
    };
    const duration = durationMap[timeRange] ?? "24h";
    const changeField = `usd_${duration}_change` as const;

    const proData = await fetchJson<{
      top_gainers: Record<string, unknown>[];
      top_losers: Record<string, unknown>[];
    }>(cgUrl(`/coins/top_gainers_losers?vs_currency=usd&duration=${duration}`));

    const gainers = (proData.top_gainers ?? []).slice(0, 5);
    const losers = (proData.top_losers ?? []).slice(0, 3);
    const combined = [...gainers, ...losers];

    const getChange = (c: Record<string, unknown>) =>
      Number(c[changeField] ?? c.usd_24h_change ?? 0);

    const categories: CategoryEntry[] = gainers.map((c, idx) => {
      const chg = getChange(c);
      return {
        label: String(c.symbol ?? "").toUpperCase(),
        value: Number(chg.toFixed(2)),
        formattedValue: `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%`,
        change: Number(chg.toFixed(2)),
        color: SERIES_COLORS[idx % SERIES_COLORS.length],
      };
    });

    const rows: TableRowEntry[] = combined.map((c) => {
      const chg = getChange(c);
      return {
        cells: [
          `${String(c.name ?? "")} (${String(c.symbol ?? "").toUpperCase()})`,
          formatCompactCurrency(Number(c.usd ?? 0)),
          formatCompactCurrency(Number(c.usd_24h_vol ?? 0)),
          `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%`,
        ],
        change: Number(chg.toFixed(2)),
      };
    });

    const topChg = gainers[0] ? getChange(gainers[0]) : 0;

    return {
      kind: "categorical",
      title: template.name,
      subtitle: `Top Gainers & Losers · ${timeRange}`,
      valueSuffix: "%",
      sourceLabel: "CoinGecko Pro API",
      updatedAt: new Date().toISOString(),
      kpis: [
        {
          label: "Top Gainer",
          value: String(gainers[0]?.symbol ?? "—").toUpperCase(),
          change: Number(topChg.toFixed(2)),
        },
        {
          label: "24h Volume",
          value: formatCompactCurrency(Number(gainers[0]?.usd_24h_vol ?? 0)),
        },
      ],
      categories,
      table: {
        columns: ["Token", "Price", "24h Volume", `${timeRange} Change`],
        rows,
      },
    };
  }

  const coins = await fetchJson<
    {
      id: string;
      symbol: string;
      name: string;
      current_price: number;
      price_change_percentage_24h: number;
      total_volume: number;
      market_cap: number;
    }[]
  >(
    cgUrl("/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false")
  );

  const sorted = [...coins]
    .filter((c) => typeof c.price_change_percentage_24h === "number")
    .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);

  const topGainers = sorted.slice(0, 5);
  const topLosers = sorted.slice(-3).reverse();
  const combined = [...topGainers, ...topLosers];

  const categories: CategoryEntry[] = topGainers.map((c, idx) => ({
    label: c.symbol.toUpperCase(),
    value: Number(c.price_change_percentage_24h.toFixed(2)),
    formattedValue: `+${c.price_change_percentage_24h.toFixed(2)}%`,
    change: Number(c.price_change_percentage_24h.toFixed(2)),
    color: SERIES_COLORS[idx % SERIES_COLORS.length],
  }));

  const rows: TableRowEntry[] = combined.map((c) => ({
    cells: [
      `${c.name} (${c.symbol.toUpperCase()})`,
      formatCompactCurrency(c.current_price),
      formatCompactCurrency(c.total_volume),
      `${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h.toFixed(2)}%`,
    ],
    change: Number(c.price_change_percentage_24h.toFixed(2)),
  }));

  return {
    kind: "categorical",
    title: template.name,
    subtitle: `Top 100 Market Cap · ${timeRange}`,
    valueSuffix: "%",
    sourceLabel: "CoinGecko Markets API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "Top Gainer",
        value: topGainers[0]?.symbol.toUpperCase() ?? "—",
        change: Number(
          (topGainers[0]?.price_change_percentage_24h ?? 0).toFixed(2)
        ),
      },
      {
        label: "24h Volume",
        value: formatCompactCurrency(topGainers[0]?.total_volume ?? 0),
      },
    ],
    categories,
    table: {
      columns: ["Token", "Price", "24h Volume", "24h Change"],
      rows,
    },
  };
}

async function buildSolanaPoolsData(
  template: TemplateDefinition,
  mode: "trending" | "new" | "liquidity"
): Promise<VisualizationData> {
  const endpoint =
    mode === "new"
      ? "https://api.geckoterminal.com/api/v2/networks/solana/new_pools"
      : "https://api.geckoterminal.com/api/v2/networks/solana/trending_pools";

  const res = await fetchJson<{
    data: {
      id: string;
      attributes: {
        name: string;
        reserve_in_usd: string;
        volume_usd: { h24: string };
        price_change_percentage: { h24: string };
        fdv_usd: string;
      };
    }[];
  }>(endpoint);

  const pools = res.data.slice(0, 8);

  const categories: CategoryEntry[] = pools.slice(0, 6).map((p, idx) => {
    const val =
      mode === "liquidity"
        ? Number(p.attributes.reserve_in_usd ?? 0)
        : Number(p.attributes.volume_usd?.h24 ?? 0);
    const chg = Number(p.attributes.price_change_percentage?.h24 ?? 0);
    return {
      label: p.attributes.name,
      value: val,
      formattedValue: formatCompactCurrency(val),
      change: Number(chg.toFixed(2)),
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    };
  });

  const rows: TableRowEntry[] = pools.map((p) => {
    const tvl = Number(p.attributes.reserve_in_usd ?? 0);
    const vol = Number(p.attributes.volume_usd?.h24 ?? 0);
    const chg = Number(p.attributes.price_change_percentage?.h24 ?? 0);
    return {
      cells: [
        p.attributes.name,
        formatCompactCurrency(tvl),
        formatCompactCurrency(vol),
        `${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%`,
      ],
      change: Number(chg.toFixed(2)),
    };
  });

  const topPool = pools[0];
  const topTvl = Number(topPool?.attributes.reserve_in_usd ?? 0);
  const topVol = Number(topPool?.attributes.volume_usd?.h24 ?? 0);

  return {
    kind: mode === "liquidity" ? "categorical" : "table",
    title: template.name,
    subtitle: "Solana Onchain DEX Pools · USD",
    valuePrefix: "$",
    sourceLabel: "GeckoTerminal Solana API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "Top Pool",
        value: topPool?.attributes.name ?? "—",
        change: Number(
          Number(topPool?.attributes.price_change_percentage?.h24 ?? 0).toFixed(2)
        ),
      },
      {
        label: "Liquidity (TVL)",
        value: formatCompactCurrency(topTvl),
      },
      {
        label: "24h Volume",
        value: formatCompactCurrency(topVol),
      },
    ],
    categories,
    table: {
      columns: ["Pool", "Liquidity", "24h Volume", "24h Change"],
      rows,
    },
  };
}

const SOLANA_BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const EVM_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;

const SOLANA_MINT_MAP: Record<string, string> = {
  SOL: "So11111111111111111111111111111111111111112",
  WSOL: "So11111111111111111111111111111111111111112",
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  WIF: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  RAY: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  ORCA: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",
  PYTH: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  USDT: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
};

function formatSignedUsd(value: number): string {
  if (!Number.isFinite(value)) return "$0.00";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatCompactCurrency(Math.abs(value))}`;
}

async function solanaRpc<T>(method: string, params: unknown[]): Promise<T> {
  const endpoint =
    process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 30 },
  });

  if (!res.ok) {
    throw new Error(`Solana RPC error (${res.status}): ${res.statusText}`);
  }

  const json = (await res.json()) as {
    result?: T;
    error?: { message?: string };
  };
  if (json.error) {
    throw new Error(json.error.message || "Solana RPC returned an error.");
  }
  if (json.result === undefined) {
    throw new Error("Empty response from Solana RPC.");
  }
  return json.result;
}

function shortenAddress(addr: string): string {
  if (addr.length <= 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

async function buildWalletActivityData(
  template: TemplateDefinition,
  assets: string[],
  metric: string,
  timeRange: string
): Promise<VisualizationData> {
  const rawAddress = (assets[0] ?? "").trim();
  const isEvm = EVM_ADDR_RE.test(rawAddress);
  const address =
    isEvm || SOLANA_BASE58_RE.test(rawAddress)
      ? rawAddress
      : "DRpbCBMxVnDK7maPM5tGv6MvB3v1sRMC86PZ8okm21hy";
  const network = isEvm ? "eth" : "solana";

  if (hasProKey()) {
    const [pnlRes, tradesRes] = await Promise.all([
      fetchJson<{
        data?: {
          attributes?: {
            total_realized_pnl_usd?: string;
            total_unrealized_pnl_usd?: string;
            total_tokens?: number;
            token_stats?: {
              network?: string;
              symbol?: string;
              name?: string;
              realized_pnl_usd?: string | null;
              unrealized_pnl_usd?: string | null;
              average_buy_price_usd?: string;
              average_sell_price_usd?: string;
              total_buy_count?: number;
              total_sell_count?: number;
            }[];
          };
        };
      }>(
        cgUrl(
          `/onchain/wallets/${encodeURIComponent(address)}/pnl?networks=${network}`
        )
      ).catch(() => null),
      fetchJson<{
        data?: {
          id?: string;
          attributes?: {
            kind?: string;
            volume_in_usd?: string;
            tx_hash?: string;
            block_timestamp?: string;
            from_token_amount?: string;
            to_token_amount?: string;
          };
        }[];
      }>(
        cgUrl(
          `/onchain/networks/${network}/wallets/${encodeURIComponent(address)}/trades`
        )
      ).catch(() => null),
    ]);

    const pnlAttr = pnlRes?.data?.attributes;
    const trades = tradesRes?.data ?? [];
    const tokenStats = pnlAttr?.token_stats ?? [];

    if (tokenStats.length > 0 || trades.length > 0) {
      const realized = Number(pnlAttr?.total_realized_pnl_usd ?? 0);
      const unrealized = Number(pnlAttr?.total_unrealized_pnl_usd ?? 0);
      const totalTokens = pnlAttr?.total_tokens ?? tokenStats.length;

      const wantsTrades = metric.toLowerCase().includes("trade");

      const rows: TableRowEntry[] = wantsTrades
        ? trades.slice(0, 20).map((t) => {
            const attr = t.attributes ?? {};
            const side = (attr.kind ?? "swap").toUpperCase();
            const vol = Number(attr.volume_in_usd ?? 0);
            const ts = attr.block_timestamp
              ? new Date(attr.block_timestamp).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Recent";
            return {
              cells: [
                ts,
                side,
                formatCompactCurrency(vol),
                shortenAddress(attr.tx_hash ?? t.id ?? "—"),
              ],
              change: side === "BUY" ? 1 : -1,
            };
          })
        : tokenStats.slice(0, 20).map((s) => {
            const rPnl = Number(s.realized_pnl_usd ?? 0);
            const uPnl = Number(s.unrealized_pnl_usd ?? 0);
            const totalPnl = rPnl + uPnl;
            return {
              cells: [
                `${s.symbol ?? s.name ?? "Token"}`,
                `${s.total_buy_count ?? 0} / ${s.total_sell_count ?? 0}`,
                formatCompactCurrency(Number(s.average_buy_price_usd ?? 0)),
                formatCompactCurrency(Number(s.average_sell_price_usd ?? 0)),
                formatSignedUsd(totalPnl),
              ],
              change: totalPnl >= 0 ? 1 : -1,
            };
          });

      return {
        kind: "table",
        title: `${shortenAddress(address)} — ${template.name}`,
        subtitle: `${metric} · ${timeRange} · ${network.toUpperCase()}`,
        sourceLabel: "CoinGecko Pro Onchain API",
        updatedAt: new Date().toISOString(),
        kpis: [
          {
            label: "Realized PnL",
            value: formatSignedUsd(realized),
            change: realized !== 0 ? (realized > 0 ? 1 : -1) : undefined,
          },
          {
            label: "Unrealized PnL",
            value: formatSignedUsd(unrealized),
            change: unrealized !== 0 ? (unrealized > 0 ? 1 : -1) : undefined,
          },
          {
            label: wantsTrades ? "Recent DEX Trades" : "Tracked Tokens",
            value: String(wantsTrades ? trades.length : totalTokens),
          },
        ],
        table: {
          columns: wantsTrades
            ? ["Time", "Side", "Volume (USD)", "Tx Hash"]
            : ["Token", "Buys / Sells", "Avg Buy", "Avg Sell", "Total PnL"],
          rows:
            rows.length > 0
              ? rows
              : [
                  {
                    cells: wantsTrades
                      ? ["—", "No recent DEX trades", "—", "—"]
                      : ["—", "No token PnL history", "—", "—", "—"],
                  },
                ],
        },
      };
    }
  }

  if (isEvm) {
    throw new Error(
      "No onchain PnL or DEX trade data found for this EVM wallet on CoinGecko Pro."
    );
  }

  const [balanceRes, signatures, tokenAccountsRes] = await Promise.all([
    solanaRpc<{ value: number }>("getBalance", [address]),
    solanaRpc<
      {
        signature: string;
        slot: number;
        err: unknown | null;
        memo: string | null;
        blockTime: number | null;
        confirmationStatus?: string;
      }[]
    >("getSignaturesForAddress", [address, { limit: 20 }]),
    solanaRpc<{ value: unknown[] }>("getTokenAccountsByOwner", [
      address,
      { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
      { encoding: "base64", dataSlice: { offset: 0, length: 0 } },
    ]).catch(() => ({ value: [] })),
  ]);

  const solBalance = balanceRes.value / 1e9;
  const tokenCount = tokenAccountsRes.value.length;
  const successCount = signatures.filter((s) => s.err === null).length;
  const successRate =
    signatures.length > 0 ? (successCount / signatures.length) * 100 : 100;

  const rows: TableRowEntry[] = signatures.map((sig) => {
    const timeStr = sig.blockTime
      ? new Date(sig.blockTime * 1000).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Pending";
    const ok = sig.err === null;
    return {
      cells: [
        timeStr,
        shortenAddress(sig.signature),
        sig.slot.toLocaleString("en-US"),
        sig.confirmationStatus ?? "confirmed",
        ok ? "Confirmed" : "Failed",
      ],
      change: ok ? 1 : -1,
    };
  });

  // Group transactions by date for chart fallback / summary
  const byDay = new Map<string, number>();
  signatures.forEach((sig) => {
    const day = sig.blockTime
      ? new Date(sig.blockTime * 1000).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        })
      : "Recent";
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  });

  const categories: CategoryEntry[] = Array.from(byDay.entries()).map(
    ([label, count], idx) => ({
      label,
      value: count,
      formattedValue: `${count} txs`,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    })
  );

  return {
    kind: "table",
    title: `${shortenAddress(address)} — ${template.name}`,
    subtitle: `${metric} · ${timeRange} · Solana Mainnet`,
    sourceLabel: "Solana Mainnet RPC",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "SOL Balance",
        value: `${solBalance.toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`,
      },
      {
        label: "SPL Token Accounts",
        value: String(tokenCount),
      },
      {
        label: "Recent Tx Success",
        value: `${successRate.toFixed(1)}% (${successCount}/${signatures.length})`,
        change: Number((successRate - 100).toFixed(1)),
      },
    ],
    categories,
    table: {
      columns: ["Time", "Signature", "Slot", "Commitment", "Status"],
      rows:
        rows.length > 0
          ? rows
          : [{ cells: ["—", "No recent transactions found", "—", "—", "Idle"] }],
    },
  };
}

async function buildHolderDistributionData(
  template: TemplateDefinition,
  assets: string[],
  metric: string
): Promise<VisualizationData> {
  const rawAsset = (assets[0] ?? "JUP").trim();
  const isEvm = EVM_ADDR_RE.test(rawAsset);
  const isSolanaAddr = SOLANA_BASE58_RE.test(rawAsset);
  const mappedSolanaMint = SOLANA_MINT_MAP[rawAsset.toUpperCase()];
  const contractAddr =
    isEvm || isSolanaAddr ? rawAsset : mappedSolanaMint ?? null;
  const network = isEvm ? "eth" : "solana";

  if (hasProKey() && contractAddr) {
    const proHolders = await fetchJson<{
      data?: {
        attributes?: {
          holders?: {
            rank: number;
            address: string;
            label?: string | null;
            amount: string;
            percentage: string;
            value: string;
            realized_pnl_usd?: string | null;
          }[];
        };
      };
    }>(
      cgUrl(
        `/onchain/networks/${network}/tokens/${encodeURIComponent(contractAddr)}/top_holders`
      )
    ).catch(() => null);

    const holders = proHolders?.data?.attributes?.holders ?? [];
    if (holders.length > 0) {
      const top10 = holders.slice(0, 10);
      const top10Pct = top10.reduce(
        (sum, h) => sum + Number(h.percentage ?? 0),
        0
      );

      const categories: CategoryEntry[] = top10.slice(0, 6).map((h, idx) => {
        const pct = Number(h.percentage ?? 0);
        return {
          label: h.label || shortenAddress(h.address),
          value: Number(pct.toFixed(2)),
          formattedValue: `${pct.toFixed(2)}%`,
          color: SERIES_COLORS[idx % SERIES_COLORS.length],
        };
      });

      const restPct = Math.max(0, 100 - top10Pct);
      if (restPct > 0.5) {
        categories.push({
          label: "Other Holders",
          value: Number(restPct.toFixed(2)),
          formattedValue: `${restPct.toFixed(2)}%`,
          color: "#52525b",
        });
      }

      const rows: TableRowEntry[] = top10.map((h) => ({
        cells: [
          `#${h.rank} ${h.label || shortenAddress(h.address)}`,
          formatCompactCurrency(Number(h.amount ?? 0), ""),
          formatCompactCurrency(Number(h.value ?? 0)),
          `${Number(h.percentage ?? 0).toFixed(2)}%`,
        ],
      }));

      return {
        kind: "categorical",
        title: `${rawAsset.toUpperCase()} — ${template.name}`,
        subtitle: `${metric} · Top Onchain Holders (${network.toUpperCase()})`,
        valueSuffix: "%",
        sourceLabel: "CoinGecko Pro Onchain API",
        updatedAt: new Date().toISOString(),
        kpis: [
          {
            label: "Top 10 Concentration",
            value: `${top10Pct.toFixed(2)}%`,
          },
          {
            label: "Top Holder Share",
            value: `${Number(holders[0]?.percentage ?? 0).toFixed(2)}%`,
          },
          {
            label: "Top Holder Value",
            value: formatCompactCurrency(Number(holders[0]?.value ?? 0)),
          },
        ],
        categories,
        table: {
          columns: ["Rank / Holder", "Token Balance", "USD Value", "Share %"],
          rows,
        },
      };
    }
  }

  const coin = await resolveCoinId(rawAsset);
  const coinData = await fetchJson<{
    name: string;
    symbol: string;
    market_data?: {
      circulating_supply?: number;
      total_supply?: number;
      max_supply?: number;
      current_price?: { usd?: number };
    };
    tickers?: {
      market?: { name?: string };
      converted_volume?: { usd?: number };
      trust_score?: string;
    }[];
  }>(
    cgUrl(
      `/coins/${encodeURIComponent(coin.id)}?localization=false&tickers=true&market_data=true&community_data=false&developer_data=false`
    )
  );

  const circulating = coinData.market_data?.circulating_supply ?? 0;
  const total =
    coinData.market_data?.total_supply ??
    coinData.market_data?.max_supply ??
    circulating;
  const locked = Math.max(0, total - circulating);
  const circPct = total > 0 ? (circulating / total) * 100 : 100;
  const lockedPct = total > 0 ? (locked / total) * 100 : 0;

  // Aggregate top venue liquidity distribution from CoinGecko tickers
  const venueMap = new Map<string, number>();
  (coinData.tickers ?? []).forEach((t) => {
    const venue = t.market?.name;
    const vol = t.converted_volume?.usd ?? 0;
    if (venue && vol > 0) {
      venueMap.set(venue, (venueMap.get(venue) ?? 0) + vol);
    }
  });

  const topVenues = Array.from(venueMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  const totalVenueVol = topVenues.reduce((sum, [, v]) => sum + v, 0);

  const categories: CategoryEntry[] =
    topVenues.length > 0
      ? topVenues.map(([venue, vol], idx) => {
          const share = totalVenueVol > 0 ? (vol / totalVenueVol) * 100 : 0;
          return {
            label: venue,
            value: Number(share.toFixed(2)),
            formattedValue: `${share.toFixed(1)}%`,
            color: SERIES_COLORS[idx % SERIES_COLORS.length],
          };
        })
      : [
          {
            label: "Circulating Supply",
            value: Number(circPct.toFixed(2)),
            formattedValue: `${circPct.toFixed(1)}%`,
            color: SERIES_COLORS[0],
          },
          {
            label: "Locked / Reserve",
            value: Number(lockedPct.toFixed(2)),
            formattedValue: `${lockedPct.toFixed(1)}%`,
            color: SERIES_COLORS[1],
          },
        ];

  const rows: TableRowEntry[] = topVenues.map(([venue, vol], idx) => {
    const share = totalVenueVol > 0 ? (vol / totalVenueVol) * 100 : 0;
    return {
      cells: [
        `#${idx + 1} ${venue}`,
        formatCompactCurrency(vol),
        `${share.toFixed(2)}%`,
      ],
    };
  });

  return {
    kind: "categorical",
    title: `${coinData.name} (${coinData.symbol.toUpperCase()}) — ${template.name}`,
    subtitle: `${metric} · Supply & Liquidity Venue Share`,
    valueSuffix: "%",
    sourceLabel: "CoinGecko Coins & Tickers API",
    updatedAt: new Date().toISOString(),
    kpis: [
      {
        label: "Circulating Supply",
        value: `${formatCompactCurrency(circulating, "")} (${circPct.toFixed(1)}%)`,
      },
      {
        label: "Total Supply",
        value: formatCompactCurrency(total, ""),
      },
      {
        label: "Top Liquidity Venue",
        value: topVenues[0]?.[0] ?? "—",
      },
    ],
    categories,
    table: {
      columns: ["Venue / Holder Pool", "24h Volume (USD)", "Share %"],
      rows,
    },
  };
}

export async function fetchTemplateVisualizationData({
  template,
  assets,
  metric,
  timeRange,
}: {
  template: TemplateDefinition;
  assets: string[];
  metric: string;
  timeRange: string;
}): Promise<VisualizationData> {
  switch (template.slug) {
    case "price-chart":
    case "volume-comparison":
      return buildMarketChartData(template, assets, metric, timeRange);
    case "market-dominance":
      return buildGlobalDominanceData(template, assets, timeRange);
    case "global-market-overview":
      return buildGlobalMarketChartData(template, metric, timeRange);
    case "ohlc-chart":
      return buildOhlcData(template, assets, timeRange);
    case "sector-comparison":
      return buildSectorData(template, metric);
    case "top-gainers-losers":
      return buildTopMoversData(template, timeRange);
    case "liquidity-chart":
      return buildSolanaPoolsData(template, "liquidity");
    case "trending-solana-pools":
      return buildSolanaPoolsData(template, "trending");
    case "new-pool-explorer":
      return buildSolanaPoolsData(template, "new");
    case "holder-distribution":
      return buildHolderDistributionData(template, assets, metric);
    case "wallet-activity":
      return buildWalletActivityData(template, assets, metric, timeRange);
    default:
      return buildMarketChartData(template, assets, metric, timeRange);
  }
}
