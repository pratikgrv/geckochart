import { getTemplateBySlug, type TemplateDefinition } from "@/lib/templates";

const KNOWN_ASSETS: { pattern: RegExp; symbol: string }[] = [
  { pattern: /\b(bitcoin|btc)\b/i, symbol: "BTC" },
  { pattern: /\b(ethereum|eth)\b/i, symbol: "ETH" },
  { pattern: /\b(solana|sol)\b/i, symbol: "SOL" },
  { pattern: /\b(jupiter|jup)\b/i, symbol: "JUP" },
  { pattern: /\b(bonk)\b/i, symbol: "BONK" },
  { pattern: /\b(dogwifhat|wif)\b/i, symbol: "WIF" },
  { pattern: /\b(raydium|ray)\b/i, symbol: "RAY" },
  { pattern: /\b(orca)\b/i, symbol: "ORCA" },
  { pattern: /\b(pyth)\b/i, symbol: "PYTH" },
  { pattern: /\b(render|rndr)\b/i, symbol: "RENDER" },
  { pattern: /\b(sui)\b/i, symbol: "SUI" },
  { pattern: /\b(avalanche|avax)\b/i, symbol: "AVAX" },
  { pattern: /\b(arbitrum|arb)\b/i, symbol: "ARB" },
  { pattern: /\b(optimism|op)\b/i, symbol: "OP" },
  { pattern: /\b(dogecoin|doge)\b/i, symbol: "DOGE" },
  { pattern: /\b(chainlink|link)\b/i, symbol: "LINK" },
  { pattern: /\b(uniswap|uni)\b/i, symbol: "UNI" },
  { pattern: /\b(aave)\b/i, symbol: "AAVE" },
  { pattern: /\b(tether|usdt)\b/i, symbol: "USDT" },
  { pattern: /\b(usdc)\b/i, symbol: "USDC" },
  { pattern: /\b(ripple|xrp)\b/i, symbol: "XRP" },
  { pattern: /\b(cardano|ada)\b/i, symbol: "ADA" },
  { pattern: /\b(bnb|binance)\b/i, symbol: "BNB" },
  { pattern: /\b(polkadot|dot)\b/i, symbol: "DOT" },
  { pattern: /\b(toncoin|ton)\b/i, symbol: "TON" },
  { pattern: /\b(near)\b/i, symbol: "NEAR" },
  { pattern: /\b(aptos|apt)\b/i, symbol: "APT" },
  { pattern: /\b(celestia|tia)\b/i, symbol: "TIA" },
  { pattern: /\b(injective|inj)\b/i, symbol: "INJ" },
];

function extractAssets(query: string): string[] {
  const found: string[] = [];
  for (const entry of KNOWN_ASSETS) {
    if (entry.pattern.test(query) && !found.includes(entry.symbol)) {
      found.push(entry.symbol);
    }
  }

  // Also capture explicit uppercase tickers like $PEPE or PEPE
  const tickerMatches = query.match(/\$?[A-Z]{2,6}\b/g) ?? [];
  const stopWords = new Set([
    "AI",
    "USD",
    "VS",
    "AND",
    "OR",
    "THE",
    "FOR",
    "OVER",
    "WITH",
    "OHLC",
    "TVL",
    "DEX",
    "SOL",
    "ETH",
    "BTC",
    "DAYS",
    "DAY",
    "TOP",
    "NEW",
  ]);
  for (const raw of tickerMatches) {
    const clean = raw.replace(/^\$/, "").toUpperCase();
    if (!stopWords.has(clean) && !found.includes(clean)) {
      found.push(clean);
    }
  }

  return found;
}

function selectTemplateSlug(query: string, extractedAssets: string[]): string {
  const q = query.toLowerCase();

  if (/\b(ohlc|candle|candlestick|kline)\b/.test(q)) {
    return "ohlc-chart";
  }
  if (/\b(dominance|market share|share breakdown)\b/.test(q)) {
    return "market-dominance";
  }
  if (/\b(new pool|new pools|newly created|latest pools)\b/.test(q)) {
    return "new-pool-explorer";
  }
  if (/\b(trending pool|trending pools|top pools|hot pools)\b/.test(q)) {
    return "trending-solana-pools";
  }
  if (/\b(liquidity|tvl|pool depth)\b/.test(q)) {
    return "liquidity-chart";
  }
  if (/\b(gainer|gainers|loser|losers|top mover|biggest mover)\b/.test(q)) {
    return "top-gainers-losers";
  }
  if (/\b(sector|sectors|narrative|narratives|category|categories)\b/.test(q)) {
    return "sector-comparison";
  }
  if (/\b(global|total market cap|macro)\b/.test(q)) {
    return "global-market-overview";
  }
  if (/\b(holder|holders|whale|distribution)\b/.test(q)) {
    return "holder-distribution";
  }
  if (/\b(wallet|transfers|transactions)\b/.test(q)) {
    return "wallet-activity";
  }
  if (
    /\b(volume|compare|vs|versus)\b/.test(q) &&
    (extractedAssets.length >= 2 || /\bvolume\b/.test(q))
  ) {
    return "volume-comparison";
  }
  if (extractedAssets.length >= 2) {
    return "volume-comparison";
  }

  return "price-chart";
}

function selectTimeRange(query: string, template: TemplateDefinition): string {
  const q = query.toLowerCase();
  const candidates: string[] = [];

  if (/\b(1h|1 hour)\b/.test(q)) candidates.push("1H");
  else if (/\b(4h|4 hours)\b/.test(q)) candidates.push("4H");
  else if (/\b(24h|24 hours|1d|1 day|today)\b/.test(q))
    candidates.push("24H", "1D");
  else if (/\b(7d|7 days|1w|week|weekly)\b/.test(q)) candidates.push("7D");
  else if (/\b(14d|14 days|2 weeks)\b/.test(q)) candidates.push("14D", "7D");
  else if (/\b(30d|30 days|1m|month|monthly)\b/.test(q)) candidates.push("30D");
  else if (/\b(90d|90 days|3m|3 months|quarter)\b/.test(q))
    candidates.push("90D");
  else if (/\b(1y|1 year|year|yearly|365)\b/.test(q)) candidates.push("1Y");

  for (const c of candidates) {
    if (template.timeRanges.includes(c)) return c;
  }
  return template.defaultTimeRange;
}

function selectMetric(query: string, template: TemplateDefinition): string {
  const q = query.toLowerCase();

  if (/\bvolume\b/.test(q)) {
    const match = template.metrics.find((m) =>
      m.toLowerCase().includes("volume")
    );
    if (match) return match;
  }
  if (/\b(market cap|mcap|valuation)\b/.test(q)) {
    const match = template.metrics.find((m) =>
      m.toLowerCase().includes("market cap")
    );
    if (match) return match;
  }
  if (/\b(liquidity|tvl)\b/.test(q)) {
    const match = template.metrics.find((m) =>
      m.toLowerCase().includes("liquidity")
    );
    if (match) return match;
  }
  if (/\b(change|performance|growth|gain)\b/.test(q)) {
    const match = template.metrics.find((m) =>
      m.toLowerCase().includes("change")
    );
    if (match) return match;
  }
  if (/\bprice\b/.test(q)) {
    const match = template.metrics.find((m) =>
      m.toLowerCase().includes("price")
    );
    if (match) return match;
  }

  return template.defaultMetric;
}

function selectChartType(query: string, template: TemplateDefinition): string {
  const q = query.toLowerCase();

  const rules: { pattern: RegExp; match: string }[] = [
    { pattern: /\b(donut|pie)\b/, match: "donut" },
    { pattern: /\btreemap\b/, match: "treemap" },
    { pattern: /\b(candle|candlestick|ohlc)\b/, match: "candlestick" },
    { pattern: /\barea\b/, match: "area" },
    { pattern: /\bbar\b/, match: "bar" },
    { pattern: /\bline\b/, match: "line" },
    { pattern: /\b(table|list|leaderboard)\b/, match: "table" },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(q)) {
      const found = template.chartTypes.find((c) =>
        c.toLowerCase().includes(rule.match)
      );
      if (found) return found;
    }
  }

  return template.defaultChartType;
}

export interface InterpretedVisualization {
  slug: string;
  assets: string[];
  metric: string;
  range: string;
  chart: string;
  redirectUrl: string;
}

export function interpretQueryToTemplate(
  query: string
): InterpretedVisualization {
  const extractedAssets = extractAssets(query);
  const slug = selectTemplateSlug(query, extractedAssets);
  const template = getTemplateBySlug(slug) ?? getTemplateBySlug("price-chart")!;

  const assets =
    extractedAssets.length > 0
      ? template.supportsMultiAsset
        ? extractedAssets.slice(0, 6)
        : [extractedAssets[0]]
      : template.defaultAssets;

  const metric = selectMetric(query, template);
  const range = selectTimeRange(query, template);
  const chart = selectChartType(query, template);

  const params = new URLSearchParams({
    assets: assets.join(","),
    metric,
    range,
    chart,
    generated: "1",
  });

  return {
    slug: template.slug,
    assets,
    metric,
    range,
    chart,
    redirectUrl: `/templete/${template.slug}?${params.toString()}`,
  };
}
