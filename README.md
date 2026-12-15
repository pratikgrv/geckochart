# GeckoChart

Live cryptocurrency, Solana DEX, and onchain wallet visualization builder powered by the **CoinGecko API**, **GeckoTerminal Solana API**, and **Solana Mainnet JSON-RPC**.

Create interactive charts from natural-language prompts or 12 pre-built templates, combine multiple live panels in **Custom Studio**, export high-resolution PNGs, or embed live widgets anywhere via `<iframe>`.

> **Data Attribution:** Market data, token metadata, and DEX pool analytics are powered by [CoinGecko](https://www.coingecko.com/en/api) and [GeckoTerminal](https://www.geckoterminal.com/), following the [CoinGecko Attribution Guide](https://brand.coingecko.com/resources/attribution-guide).

---

## Features

- **Natural-Language Chart Launcher** — Describe a chart (e.g., *"Compare SOL and ETH trading volume over 30 days"*) and match directly into a configured template.
- **12 Live Visualization Templates** — Price charts, volume comparisons, market dominance, OHLC candlesticks, sector comparisons, top gainers & losers, Solana DEX pools, token supply & venue distribution, and Solana wallet activity.
- **Custom Studio (`/studio`)** — Build and persist multi-panel dashboards (up to 6 live charts side by side) with 1- or 2-column layouts, shareable board URLs (`?panels=...`), and `<iframe>` board embeds (`?embed=1`).
- **Embed & Export** — Shareable URLs, customizable `<iframe>` embeds (dark, light, or transparent themes), and one-click PNG export / clipboard copy.

---

## Setup Steps

### Prerequisites

- Node.js 20+
- `pnpm` or `npm`

### 1. Install dependencies

```bash
cd geckochart
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and optionally add your keys (no keys are required for basic local usage, though a free CoinGecko Demo key helps avoid public rate limits):

```bash
cp .env.example .env.local
```

See [`.env.example`](.env.example) for available variables:
- `COINGECKO_PRO_API_KEY` — CoinGecko Analyst/Pro API key (`x-cg-pro-api-key` on `pro-api.coingecko.com`). Unlocks **Wallet PnL**, **Wallet Trades**, **Top Token Holders**, **Global Market Cap Chart**, and **Top Gainers & Losers**.
- `COINGECKO_API_KEY` — Optional CoinGecko Demo API key (`x-cg-demo-api-key`), used if `COINGECKO_PRO_API_KEY` is not set.
- `SOLANA_RPC_URL` — Optional Solana JSON-RPC endpoint (used as fallback for wallet activity when no Pro key is set; defaults to `https://api.mainnet-beta.solana.com`).

### 3. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for production

```bash
pnpm build
pnpm start
```

---

## How CoinGecko API is used

GeckoChart supports both **CoinGecko Analyst/Pro** (`pro-api.coingecko.com/api/v3` via `COINGECKO_PRO_API_KEY`) and **Demo/Public** (`api.coingecko.com/api/v3` via `COINGECKO_API_KEY`) endpoints, alongside **GeckoTerminal** (`api.geckoterminal.com/api/v2`), across `lib/coingecko.ts` and `app/api/search/route.ts`:

- **Wallet PnL & DEX Trades (`/onchain/wallets/{address}/pnl`, `/onchain/networks/{network}/wallets/{address}/trades`)** *(Analyst/Pro)*: Powers `Wallet activity` with realized/unrealized PnL, per-token buy/sell stats, and DEX trade history across Solana and EVM wallets.
- **Top Token Holders (`/onchain/networks/{network}/tokens/{address}/top_holders`)** *(Analyst/Pro)*: Powers `Holder distribution` with top-10 concentration, holder balances, and USD values (falling back to `/coins/{id}` supply & venue share on free keys).
- **Top Gainers & Losers (`/coins/top_gainers_losers`)** *(Analyst/Pro)*: Ranks top movers across `1H`, `24H`, `7D`, and `30D` windows (falling back to `/coins/markets` on free keys).
- **Global Market Cap Chart & Dominance (`/global/market_cap_chart`, `/global`)**: Powers `Global market overview` and `Market dominance`.
- **Coin Search, Historical Charts & OHLC (`/search`, `/coins/{id}/market_chart`, `/coins/{id}/ohlc`, `/coins/categories`)**: Powers asset autocomplete, `Price chart`, `Volume comparison`, `OHLC chart`, and `Sector comparison`.

Every chart card, PNG export, and embed widget includes visible **"Data by CoinGecko"** / **"Powered by CoinGecko & GeckoChart"** attribution.

---

## How Solana is used

Solana onchain data is integrated through two live sources:

1. **Solana Mainnet JSON-RPC (`lib/coingecko.ts` → `buildWalletActivityData`)**:
   - Queries `getBalance`, `getSignaturesForAddress` (latest 20 transactions), and `getTokenAccountsByOwner` for any base-58 Solana wallet address.
   - Displays live SOL balance, SPL token account count, transaction success rate, and a scannable transaction timeline with slot, commitment level, and confirmation status (`Confirmed` / `Failed`).
2. **GeckoTerminal Solana DEX API (`api.geckoterminal.com/api/v2/networks/solana/...`)**:
   - **`trending_pools`**: Powers `Trending Solana pools` and `Liquidity chart` with live TVL, 24h volume, and 24h price change across Raydium, Orca, Meteora, and other Solana DEXs.
   - **`new_pools`**: Powers `New pool explorer` to surface newly created Solana liquidity pools.

---

## Screenshots

| Explore & AI Prompt | Template Chart Builder |
| --- | --- |
| ![Explore visuals home page](public/screenshots/explore.png) | ![Chart builder and live preview](public/screenshots/chart-builder.png) |

| Custom Studio (Multi-Panel) | Solana Wallet Activity |
| --- | --- |
| ![Custom Studio workspace](public/screenshots/custom-studio.png) | ![Solana Wallet Activity timeline](public/screenshots/wallet-activity.png) |

---

## What was built from 1 Dec onwards

- **Production UI & Typography Redesign**: Replaced prototype/mockup labels and narrow single-column layout with a responsive `Geist` + `Geist_Mono` design system, sticky navigation, ambient surface grid, `tabular-nums` data formatting, accessible focus rings, and a branded 404 page (`app/not-found.tsx`).
- **Custom Studio (`/studio`)**: Built a persistent multi-panel dashboard workspace supporting up to 6 live visualizations side by side with 1- and 2-column grid toggles, URL-encoded board sharing (`?cols=...&panels=...`), and `<iframe>` board embedding (`?embed=1`).
- **CoinGecko Analyst/Pro API Integration**: Added `COINGECKO_PRO_API_KEY` support routing to `pro-api.coingecko.com/api/v3` to unlock Wallet PnL, Wallet DEX Trades, Top Token Holders, Global Market Cap Chart, and Top Gainers & Losers, with automatic free-tier and Solana RPC fallbacks.
- **Real Solana Wallet Activity (`wallet-activity`)**: Added live Solana Mainnet JSON-RPC queries (`getBalance`, `getSignaturesForAddress`, `getTokenAccountsByOwner`) and base-58 address validation with 8s RPC timeouts.
- **Token Holder & Supply Distribution (`holder-distribution`)**: Added onchain top-holder concentration via `/onchain/networks/{network}/tokens/{address}/top_holders` and supply/liquidity venue fallback via `/coins/{id}`.
- **Free-Tier Global Market Overview & Chart Type Fixes**: Added a `/global` + `BTC`/`ETH`/`SOL` fallback when `/global/market_cap_chart` is unavailable on free keys, and aligned `liquidity-chart` chart types (`Bar`, `Donut`, `KPI + Table`).
- **Next.js 16 Partial Prerendering & Lint Fixes**: Wrapped dynamic route `params`/`searchParams` in `<Suspense>` boundaries and resolved React 19 `useSyncExternalStore` lint rules so `next build`, `tsc --noEmit`, and `eslint` pass cleanly.
