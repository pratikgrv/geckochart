export const CATEGORIES = [
  "Market",
  "Coins",
  "Solana",
  "Onchain",
  "Categories",
  "Wallets",
] as const;

export type TemplateCategory = (typeof CATEGORIES)[number];

export type TemplateIconKey =
  | "price-chart"
  | "volume-comparison"
  | "market-dominance"
  | "ohlc-chart"
  | "sector-comparison"
  | "liquidity-chart"
  | "global-overview"
  | "gainers-losers"
  | "trending-pools"
  | "new-pools"
  | "holder-distribution"
  | "wallet-activity";

export interface TemplateDefinition {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categories: TemplateCategory[];
  quickStart: boolean;
  icon: TemplateIconKey;
  apiEndpoint: string;
  defaultAssets: string[];
  assetPlaceholder: string;
  supportsMultiAsset: boolean;
  metrics: string[];
  defaultMetric: string;
  timeRanges: string[];
  defaultTimeRange: string;
  chartTypes: string[];
  defaultChartType: string;
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    slug: "price-chart",
    name: "Price chart",
    shortDescription: "Historical price of any coin",
    description: "Track historical spot price for any cryptocurrency over time.",
    categories: ["Coins", "Market"],
    quickStart: true,
    icon: "price-chart",
    apiEndpoint: "/coins/{id}/market_chart",
    defaultAssets: ["SOL"],
    assetPlaceholder: "Search coin by name or symbol (e.g. BTC, ETH, JUP)...",
    supportsMultiAsset: false,
    metrics: ["Price (USD)", "Market cap"],
    defaultMetric: "Price (USD)",
    timeRanges: ["24H", "7D", "30D", "90D", "1Y"],
    defaultTimeRange: "30D",
    chartTypes: ["Line", "Area"],
    defaultChartType: "Line",
  },
  {
    slug: "volume-comparison",
    name: "Volume comparison",
    shortDescription: "Compare trading volume",
    description:
      "Create a chart comparing trading volume of multiple cryptocurrencies.",
    categories: ["Market", "Coins"],
    quickStart: true,
    icon: "volume-comparison",
    apiEndpoint: "/coins/{id}/market_chart",
    defaultAssets: ["SOL", "ETH", "BTC"],
    assetPlaceholder: "Add another coin or search by name/symbol...",
    supportsMultiAsset: true,
    metrics: ["Trading volume", "Market cap"],
    defaultMetric: "Trading volume",
    timeRanges: ["24H", "7D", "30D", "90D", "1Y"],
    defaultTimeRange: "30D",
    chartTypes: ["Line", "Bar", "Area"],
    defaultChartType: "Line",
  },
  {
    slug: "market-dominance",
    name: "Market dominance",
    shortDescription: "Market share breakdown",
    description:
      "Visualize market cap dominance across major assets and ecosystems.",
    categories: ["Market"],
    quickStart: true,
    icon: "market-dominance",
    apiEndpoint: "/global",
    defaultAssets: ["BTC", "ETH", "SOL", "USDT"],
    assetPlaceholder: "Add asset to dominance breakdown...",
    supportsMultiAsset: true,
    metrics: ["Market cap share %", "Total market cap"],
    defaultMetric: "Market cap share %",
    timeRanges: ["24H", "7D", "30D", "90D"],
    defaultTimeRange: "30D",
    chartTypes: ["Donut", "Bar", "Treemap"],
    defaultChartType: "Donut",
  },
  {
    slug: "ohlc-chart",
    name: "OHLC chart",
    shortDescription: "Token price candles",
    description:
      "Inspect open, high, low, and close price candles for any token or pool.",
    categories: ["Coins", "Onchain"],
    quickStart: true,
    icon: "ohlc-chart",
    apiEndpoint: "/onchain/networks/{network}/pools/{pool_address}/ohlcv/{timeframe}",
    defaultAssets: ["SOL/USDC"],
    assetPlaceholder: "Enter token symbol or pool address...",
    supportsMultiAsset: false,
    metrics: ["OHLC + Volume", "OHLC only"],
    defaultMetric: "OHLC + Volume",
    timeRanges: ["1H", "4H", "1D", "7D", "30D"],
    defaultTimeRange: "7D",
    chartTypes: ["Candlestick"],
    defaultChartType: "Candlestick",
  },
  {
    slug: "sector-comparison",
    name: "Sector comparison",
    shortDescription: "Compare narratives",
    description:
      "Compare market cap, volume, and momentum across crypto narratives.",
    categories: ["Categories", "Market"],
    quickStart: true,
    icon: "sector-comparison",
    apiEndpoint: "/coins/categories",
    defaultAssets: ["Solana Ecosystem", "DeFi", "AI", "DePIN"],
    assetPlaceholder: "Add category or narrative...",
    supportsMultiAsset: true,
    metrics: ["24h change %", "Market cap", "24h volume"],
    defaultMetric: "24h change %",
    timeRanges: ["24H", "7D", "30D"],
    defaultTimeRange: "7D",
    chartTypes: ["Bar", "Treemap", "Table"],
    defaultChartType: "Bar",
  },
  {
    slug: "liquidity-chart",
    name: "Liquidity chart",
    shortDescription: "Track pool liquidity",
    description:
      "Monitor DEX pool liquidity, TVL, and recent trading activity.",
    categories: ["Onchain", "Solana"],
    quickStart: true,
    icon: "liquidity-chart",
    apiEndpoint: "/onchain/networks/{network}/pools/{address}",
    defaultAssets: ["SOL-USDC (Orca)"],
    assetPlaceholder: "Paste Solana pool address or search pair...",
    supportsMultiAsset: false,
    metrics: ["Pool liquidity (USD)", "24h volume / TVL"],
    defaultMetric: "Pool liquidity (USD)",
    timeRanges: ["24H", "7D", "30D"],
    defaultTimeRange: "7D",
    chartTypes: ["Bar", "Donut", "KPI + Table"],
    defaultChartType: "Bar",
  },
  {
    slug: "global-market-overview",
    name: "Global market overview",
    shortDescription: "Macro market cap & volume",
    description:
      "Track total crypto market cap, 24h volume, and BTC dominance.",
    categories: ["Market"],
    quickStart: false,
    icon: "global-overview",
    apiEndpoint: "/global + /coins/{id}/market_chart",
    defaultAssets: ["Total Market Cap"],
    assetPlaceholder: "Global market metric...",
    supportsMultiAsset: false,
    metrics: ["Total market cap", "24h global volume"],
    defaultMetric: "Total market cap",
    timeRanges: ["7D", "30D", "90D", "1Y"],
    defaultTimeRange: "90D",
    chartTypes: ["Area", "Line"],
    defaultChartType: "Area",
  },
  {
    slug: "top-gainers-losers",
    name: "Top gainers & losers",
    shortDescription: "Biggest movers by duration",
    description:
      "Rank the strongest and weakest performing tokens over your chosen window.",
    categories: ["Coins", "Market"],
    quickStart: false,
    icon: "gainers-losers",
    apiEndpoint: "/coins/top_gainers_losers",
    defaultAssets: ["Top 1000 Market Cap"],
    assetPlaceholder: "Filter by market cap tier...",
    supportsMultiAsset: false,
    metrics: ["Price change %", "24h volume"],
    defaultMetric: "Price change %",
    timeRanges: ["1H", "24H", "7D", "30D"],
    defaultTimeRange: "24H",
    chartTypes: ["Horizontal Bar", "Leaderboard"],
    defaultChartType: "Horizontal Bar",
  },
  {
    slug: "trending-solana-pools",
    name: "Trending Solana pools",
    shortDescription: "Top active Solana DEX pools",
    description:
      "Discover the highest-velocity Solana pools by volume, transactions, and liquidity.",
    categories: ["Solana", "Onchain"],
    quickStart: false,
    icon: "trending-pools",
    apiEndpoint: "/onchain/networks/solana/trending_pools",
    defaultAssets: ["Solana"],
    assetPlaceholder: "Filter by DEX (Raydium, Orca, Meteora)...",
    supportsMultiAsset: false,
    metrics: ["24h volume", "Transactions", "Liquidity"],
    defaultMetric: "24h volume",
    timeRanges: ["5M", "1H", "6H", "24H"],
    defaultTimeRange: "24H",
    chartTypes: ["Table", "Bar"],
    defaultChartType: "Table",
  },
  {
    slug: "new-pool-explorer",
    name: "New pool explorer",
    shortDescription: "Newly created Solana pools",
    description:
      "Filter newly launched Solana liquidity pools by minimum liquidity and DEX.",
    categories: ["Solana", "Onchain"],
    quickStart: false,
    icon: "new-pools",
    apiEndpoint: "/onchain/networks/solana/new_pools",
    defaultAssets: ["Solana"],
    assetPlaceholder: "Filter by minimum liquidity or DEX...",
    supportsMultiAsset: false,
    metrics: ["Creation time", "Initial liquidity", "24h volume"],
    defaultMetric: "Creation time",
    timeRanges: ["1H", "6H", "24H"],
    defaultTimeRange: "24H",
    chartTypes: ["Table"],
    defaultChartType: "Table",
  },
  {
    slug: "holder-distribution",
    name: "Holder distribution",
    shortDescription: "Top token holder breakdown",
    description:
      "Analyze concentration among the top holders of an onchain token.",
    categories: ["Onchain", "Wallets", "Solana"],
    quickStart: false,
    icon: "holder-distribution",
    apiEndpoint: "/coins/{id} · Supply & Distribution",
    defaultAssets: ["JUP"],
    assetPlaceholder: "Enter coin symbol (e.g. JUP, SOL) or mint address...",
    supportsMultiAsset: false,
    metrics: ["Top 10 share %", "Top 50 share %"],
    defaultMetric: "Top 10 share %",
    timeRanges: ["Current"],
    defaultTimeRange: "Current",
    chartTypes: ["Bar", "Donut", "Table"],
    defaultChartType: "Bar",
  },
  {
    slug: "wallet-activity",
    name: "Wallet activity",
    shortDescription: "Trades & transfer timeline",
    description:
      "Inspect recent swaps, token transfers, and activity summary for a wallet address.",
    categories: ["Wallets", "Onchain"],
    quickStart: false,
    icon: "wallet-activity",
    apiEndpoint: "Solana RPC · getSignaturesForAddress",
    defaultAssets: ["DRpbCBMxVnDK7maPM5tGv6MvB3v1sRMC86PZ8okm21hy"],
    assetPlaceholder: "Paste Solana wallet address (base-58)...",
    supportsMultiAsset: false,
    metrics: ["PnL & Holdings", "Trades", "Transfers"],
    defaultMetric: "PnL & Holdings",
    timeRanges: ["24H", "7D", "30D"],
    defaultTimeRange: "7D",
    chartTypes: ["Timeline", "Table"],
    defaultChartType: "Timeline",
  },
];

export function getQuickStartTemplates(): TemplateDefinition[] {
  return TEMPLATES.filter((t) => t.quickStart);
}

export function getTemplatesByCategory(
  category: TemplateCategory | null
): TemplateDefinition[] {
  if (!category) {
    return TEMPLATES;
  }
  return TEMPLATES.filter((t) => t.categories.includes(category));
}

export function getTemplateBySlug(
  slug: string
): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.slug === slug);
}
