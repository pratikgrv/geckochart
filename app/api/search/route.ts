import { NextResponse } from "next/server";

export interface CoinSearchResult {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  marketCapRank: number | null;
  verified: boolean;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (query.length < 1) {
    return NextResponse.json({ results: [] });
  }

  try {
    const headers: HeadersInit = { Accept: "application/json" };
    const isPro = Boolean(process.env.COINGECKO_PRO_API_KEY?.trim());
    if (isPro) {
      headers["x-cg-pro-api-key"] = process.env.COINGECKO_PRO_API_KEY!.trim();
    } else if (process.env.COINGECKO_API_KEY?.trim()) {
      headers["x-cg-demo-api-key"] = process.env.COINGECKO_API_KEY.trim();
    }

    const baseUrl = isPro
      ? "https://pro-api.coingecko.com/api/v3"
      : "https://api.coingecko.com/api/v3";

    const res = await fetch(
      `${baseUrl}/search?query=${encodeURIComponent(query)}`,
      { headers, next: { revalidate: 120 } }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `CoinGecko search failed (${res.status})` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      coins?: {
        id: string;
        name: string;
        symbol: string;
        thumb: string;
        large?: string;
        market_cap_rank: number | null;
      }[];
    };

    const results: CoinSearchResult[] = (data.coins ?? [])
      .slice(0, 8)
      .map((coin) => ({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol.toUpperCase(),
        thumb: coin.large || coin.thumb,
        marketCapRank: coin.market_cap_rank,
        verified:
          typeof coin.market_cap_rank === "number" &&
          coin.market_cap_rank > 0,
      }));

    return NextResponse.json({ results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to search coins.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
