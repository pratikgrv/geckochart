"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Loader2, Search } from "lucide-react";
import type { CoinSearchResult } from "@/app/api/search/route";

export function CoinSearchInput({
  placeholder,
  supportsMultiAsset,
  selectedAssets,
  onSelectAsset,
}: {
  placeholder: string;
  supportsMultiAsset: boolean;
  selectedAssets: string[];
  onSelectAsset: (value: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CoinSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then(async (res) => {
          if (!res.ok) throw new Error("Search failed");
          const json = (await res.json()) as { results?: CoinSearchResult[] };
          setResults(json.results ?? []);
          setIsOpen(true);
          setActiveIndex(0);
        })
        .catch((err: unknown) => {
          if ((err as Error).name === "AbortError") return;
          setResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearching(false);
          }
        });
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handlePick = (coin: CoinSearchResult) => {
    const value = coin.symbol || coin.id;
    onSelectAsset(value);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOpen && activeIndex >= 0 && results[activeIndex]) {
      handlePick(results[activeIndex]);
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) return;
    onSelectAsset(trimmed);
    setQuery("");
    setResults([]);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative mt-2.5">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (!next.trim()) {
                setResults([]);
                setIsOpen(false);
              }
            }}
            onFocus={() => {
              if (results.length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            role="combobox"
            aria-controls="coin-search-listbox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            className="w-full rounded-lg border border-border bg-background py-2 pr-8 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
          />
          {isSearching && (
            <Loader2 className="absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>

        <button
          type="submit"
          className="cursor-pointer rounded-lg border border-border bg-secondary px-3.5 py-2 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
        >
          {supportsMultiAsset ? "Add" : "Set"}
        </button>
      </form>

      {isOpen && query.trim().length > 0 && (
        <div
          id="coin-search-listbox"
          role="listbox"
          className="absolute z-40 mt-1.5 max-h-72 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
        >
          {results.length === 0 && !isSearching ? (
            <div className="px-3 py-2.5 text-xs text-muted-foreground">
              No matching coins found on CoinGecko.
            </div>
          ) : (
            results.map((coin, idx) => {
              const isSelected = selectedAssets.some(
                (a) => a.toUpperCase() === coin.symbol.toUpperCase()
              );
              const isActive = idx === activeIndex;
              return (
                <button
                  key={coin.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handlePick(coin)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    isActive ? "bg-accent text-accent-foreground" : "hover:bg-accent/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {coin.thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coin.thumb}
                        alt={coin.symbol}
                        className="size-6 shrink-0 rounded-full border border-border bg-muted object-cover"
                      />
                    ) : (
                      <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted font-mono text-[10px] font-semibold">
                        {coin.symbol.slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-foreground">
                          {coin.name}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {coin.symbol}
                        </span>
                        {coin.verified && (
                          <span title="Ranked on CoinGecko">
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                          </span>
                        )}
                      </div>
                      <div className="truncate font-mono text-[10px] text-muted-foreground">
                        id: {coin.id}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isSelected && (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                        Added
                      </span>
                    )}
                    <span className="rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {coin.marketCapRank ? `#${coin.marketCapRank}` : "Unranked"}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
