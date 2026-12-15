"use client";

import React, { useEffect, useRef, useState } from "react";
import { SearchCategoryTab, SearchSymbolResult, TickerState } from "@/types/trading";
import { MarketAssetIcon } from "./WatchlistPanel";
import { resolveProviderLogo } from "@/lib/symbolLogos";
import { Search, Loader2, Calculator, Plus, Check } from "lucide-react";

interface SymbolSearchModalProps {
  open: boolean;
  onClose: () => void;
  tickers: Record<string, TickerState>;
  activeSymbol: string;
  watchlistSymbols: string[];
  onSelectSymbol: (item: SearchSymbolResult) => void;
  onAddToWatchlist: (item: SearchSymbolResult) => void;
}

const SEARCH_TABS: SearchCategoryTab[] = [
  "All",
  "Stocks",
  "Funds",
  "Futures",
  "Forex",
  "Crypto",
  "Indices",
  "Bonds",
  "Economy",
  "Options",
];

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-[#4c8bf5] font-medium">{text.slice(idx, idx + q.length)}</span>
      {text.slice(idx + q.length)}
    </>
  );
}

/** Official real broker / exchange circular SVG logos */
const ProviderBadge: React.FC<{ exchange: string; providerLogoUrl?: string }> = ({
  exchange,
  providerLogoUrl,
}) => {
  const [failed, setFailed] = useState(false);
  const logoSrc = resolveProviderLogo(exchange, providerLogoUrl);
  const key = exchange.toUpperCase();

  useEffect(() => {
    setFailed(false);
  }, [logoSrc]);

  if (logoSrc && !failed) {
    return (
      <span className="w-[26px] h-[26px] rounded-full overflow-hidden bg-[#18181c] ring-1 ring-white/10 flex items-center justify-center shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={exchange}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span className="w-[26px] h-[26px] rounded-full bg-[#222229] border border-white/10 flex items-center justify-center shrink-0 text-[9px] font-bold text-tv-fg-secondary">
      {key.slice(0, 2)}
    </span>
  );
};

export const SymbolSearchModal: React.FC<SymbolSearchModalProps> = ({
  open,
  onClose,
  activeSymbol,
  watchlistSymbols,
  onSelectSymbol,
  onAddToWatchlist,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SearchCategoryTab>("All");
  const [results, setResults] = useState<SearchSymbolResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<string[]>(["FOREXCOM:XAUUSD"]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
    }
  }, [open]);

  // Real-time debounced search against live TradingView Global Search v3 (/api/market/search)
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const delay = query.trim() ? 160 : 0;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/market/search?q=${encodeURIComponent(query.trim())}&category=${encodeURIComponent(
            category
          )}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { results?: SearchSymbolResult[] };
        if (!cancelled) {
          setResults(data.results ?? []);
          setHighlightIdx(0);
        }
      } catch {
        // ignore transient errors
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, category]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(Math.max(0, results.length - 1), i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[highlightIdx]) {
      e.preventDefault();
      onSelectSymbol(results[highlightIdx]);
      onClose();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const toggleFlag = (id: string) => {
    setFlaggedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-2 sm:px-4 pt-3 sm:pt-[6vh] bg-black/75 backdrop-blur-[2px]"
      onMouseDown={onClose}
    >
      <div
        className="tv-popover w-full max-w-[780px] rounded-xl sm:rounded-2xl overflow-hidden text-tv-fg bg-[#121215]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* 1. Top Search Bar (100% match to screenshot) */}
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-tv-border/80">
          {loading ? (
            <Loader2 className="w-[18px] h-[18px] text-[#4c8bf5] animate-spin shrink-0" />
          ) : (
            <Search className="w-[18px] h-[18px] text-tv-fg-muted shrink-0" />
          )}

          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search symbol (GOLD, XAUUSD, BTC, NVDA, EURUSD, SPY...)"
            className="w-full bg-transparent text-[15px] font-medium text-tv-fg placeholder:text-tv-fg-muted outline-none selection:bg-[#2563eb]/50"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="text-[13px] font-medium text-tv-fg-secondary hover:text-tv-fg transition px-1"
            >
              Clear
            </button>
          )}

          <div className="h-5 w-[1px] bg-tv-border" />

          <button
            type="button"
            onClick={() => setQuery("GOLD")}
            title="Quick search GOLD"
            className="w-8 h-8 rounded-lg border border-tv-border-strong bg-tv-elev flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition shrink-0"
          >
            <Calculator className="w-4 h-4" />
          </button>
        </div>

        {/* 2. Exact Rounded Pill Category Filters */}
        <div className="flex items-center gap-1.5 px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-tv-border/60 overflow-x-auto no-scrollbar">
          {SEARCH_TABS.map((tab) => {
            const active = category === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCategory(tab)}
                className={`h-[30px] px-3.5 rounded-full text-[12.5px] font-medium whitespace-nowrap transition ${
                  active
                    ? "bg-[#ffffff] text-[#0f0f12] font-semibold"
                    : "bg-[#1e1e23] text-[#c4c4cc] hover:bg-[#282830] hover:text-white"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* 3. Live Real-Time Symbol Results List */}
        <div className="max-h-[68dvh] sm:max-h-[520px] overflow-y-auto divide-y divide-white/[0.04]">
          {results.map((item, idx) => {
            const isHighlighted = idx === highlightIdx;
            const isFlagged = flaggedIds.includes(item.id);
            const inWatchlist = watchlistSymbols.includes(item.dataSymbol);
            const isActive = activeSymbol === item.dataSymbol;

            return (
              <div
                key={`${item.id}-${idx}`}
                onClick={() => {
                  onSelectSymbol(item);
                  onClose();
                }}
                onMouseEnter={() => setHighlightIdx(idx)}
                role="button"
                tabIndex={0}
                className={`group flex items-center justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-5 py-2.5 sm:py-3 cursor-pointer transition ${
                  isHighlighted ? "bg-[#1c1c21]" : "hover:bg-[#19191e]"
                }`}
              >
                {/* Left: Asset Circular Logo + Blue Symbol + Optional Red Flag + Description + Asset Type Pill */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <MarketAssetIcon
                    symbol={item.dataSymbol}
                    logoUrl={item.logoUrl}
                    secondaryLogoUrl={item.secondaryLogoUrl}
                    size="md"
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold tracking-tight text-[#4c8bf5]">
                        <HighlightMatch text={item.symbol} query={query} />
                      </span>

                      {/* Red Flag Bookmark (exact match to FOREXCOM row in screenshot) */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFlag(item.id);
                        }}
                        title={isFlagged ? "Remove Flag" : "Flag Symbol"}
                        className={`transition ${
                          isFlagged
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-45 hover:!opacity-100"
                        }`}
                      >
                        <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill={isFlagged ? "#ef4444" : "#71717a"}>
                          <path d="M2.5 2h8.5l-1.8 4.5 1.8 4.5H2.5V2z" />
                        </svg>
                      </button>

                      {isActive && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-tv-up shrink-0"
                          title="Loaded on Chart"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 min-w-0">
                      <span className="text-[12px] text-[#b4b4be] truncate">
                        <HighlightMatch text={item.name} query={query} />
                      </span>
                      <span className="px-1.5 py-[2px] rounded bg-[#232329] text-[9.5px] font-semibold uppercase tracking-wider text-[#8e8e98] shrink-0">
                        {item.assetType}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Hover Watch Button + Exchange/Broker Name + Provider Circular Badge */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToWatchlist(item);
                    }}
                    title={inWatchlist ? "In My Watchlist" : "Add to My Watchlist"}
                    className={`h-6 px-2 rounded border text-[10.5px] flex items-center gap-1 transition ${
                      inWatchlist
                        ? "bg-tv-up/10 border-tv-up/30 text-tv-up opacity-0 group-hover:opacity-100"
                        : "bg-[#222228] border-tv-border text-tv-fg-secondary opacity-0 group-hover:opacity-100 hover:border-tv-border-strong hover:text-white"
                    }`}
                  >
                    {inWatchlist ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Watching</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" />
                        <span>Watch</span>
                      </>
                    )}
                  </button>

                  <span className="text-[13px] font-medium text-[#c4c4cc]">
                    {item.exchange}
                  </span>
                  <ProviderBadge exchange={item.exchange} providerLogoUrl={item.providerLogoUrl} />
                </div>
              </div>
            );
          })}

          {!loading && results.length === 0 && (
            <div className="py-14 text-center space-y-1">
              <div className="text-[13px] font-medium text-tv-fg-secondary">
                No symbols found for &ldquo;{query}&rdquo;
              </div>
              <div className="text-[11.5px] text-tv-fg-muted">
                Try switching category to &ldquo;All&rdquo; or searching GOLD, XAUUSD, BTC, NVDA, EURUSD, SPY
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
