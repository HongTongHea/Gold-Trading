"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MarketSymbol, TickerState } from "@/types/trading";
import { formatPrice, GOLD_MARKETS, MARKET_MAP } from "@/lib/marketData";
import { resolveAssetLogo } from "@/lib/symbolLogos";
import {
  GripVertical,
  ChevronDown,
  ChevronUp,
  Plus,
  MoreVertical,
  Maximize2,
  Minimize2,
  X,
  Search,
  SlidersHorizontal,
  Building2,
  BarChart3,
  Globe,
  Coins,
  Minus,
} from "lucide-react";

interface WatchlistPanelProps {
  activeSymbol: string;
  tickers: Record<string, TickerState>;
  extraMarkets?: MarketSymbol[];
  expanded: boolean;
  onToggleExpand: () => void;
  onSelectSymbol: (symbol: string) => void;
  onOpenAddSymbol: () => void;
  onClosePanel: () => void;
}

type FilterTab = "all" | "gainers" | "losers";
type SortMode = "manual" | "pct_desc" | "pct_asc" | "price_desc" | "name_asc";

const GROUP_ORDER: MarketSymbol["category"][] = [
  "Crypto",
  "Stocks",
  "ETFs",
  "Commodities",
  "Macro",
];

function formatCompactVolume(vol: number): string {
  if (!Number.isFinite(vol) || vol <= 0) return "—";
  if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(2)}B`;
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1)}K`;
  return String(Math.round(vol));
}

function formatSigned(val: number, decimals: number): string {
  const sign = val >= 0 ? "+" : "-";
  return `${sign}${Math.abs(val).toFixed(decimals)}`;
}

/** Official real circular SVG asset logos (Watchlist, Tabs, Telemetry Card & Symbol Search) */
export const MarketAssetIcon: React.FC<{
  symbol: string;
  size?: "xs" | "sm" | "md";
  logoUrl?: string;
  secondaryLogoUrl?: string;
}> = ({ symbol, size = "sm", logoUrl, secondaryLogoUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const market = MARKET_MAP[symbol];
  const resolved = resolveAssetLogo(
    symbol,
    logoUrl ?? market?.logoUrl,
    secondaryLogoUrl ?? market?.secondaryLogoUrl
  );

  useEffect(() => {
    setImgFailed(false);
  }, [resolved.primary, resolved.secondary]);

  const dim = size === "xs" ? "w-[18px] h-[18px]" : size === "md" ? "w-8 h-8" : "w-7 h-7";
  const textSz = size === "xs" ? "text-[7px]" : size === "md" ? "text-[11px]" : "text-[9.5px]";
  const symU = symbol.toUpperCase();
  const baseSym = symU.includes(":") ? symU.split(":")[1] : symU;

  // Dual overlapping real logos for cross-currency pairs (e.g., EURUSD, XAUEUR, XAUGBP, XAUJPY)
  if (resolved.primary && resolved.secondary && !imgFailed && size !== "xs") {
    const mainDim = size === "md" ? "w-[22px] h-[22px]" : "w-[20px] h-[20px]";
    const subDim = size === "md" ? "w-[18px] h-[18px]" : "w-[16px] h-[16px]";
    return (
      <span className={`relative ${dim} shrink-0 inline-block`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved.secondary}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`${subDim} rounded-full object-cover absolute bottom-0 right-0 ring-1 ring-tv-surface`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved.primary}
          alt={symbol}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`${mainDim} rounded-full object-cover absolute top-0 left-0 ring-[1.5px] ring-tv-surface bg-[#18181c]`}
        />
      </span>
    );
  }

  if (resolved.primary && !imgFailed) {
    return (
      <span
        className={`${dim} rounded-full overflow-hidden shrink-0 inline-flex items-center justify-center bg-[#18181c] ring-1 ring-white/10`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolved.primary}
          alt={symbol}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      className={`${dim} rounded-full bg-[#27272f] border border-white/10 text-tv-fg flex items-center justify-center shrink-0 font-bold ${textSz}`}
    >
      {baseSym.slice(0, 3)}
    </span>
  );
};

/** Smooth sparkline with left fade + glowing live endpoint dot */
const Sparkline: React.FC<{ data: number[]; positive: boolean; id: string }> = ({
  data,
  positive,
  id,
}) => {
  if (!data || data.length < 2) {
    return <div className="w-[56px] h-[22px]" />;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(max - min, 1e-6);
  const w = 56;
  const h = 22;

  const coords = data.map((v, i) => ({
    x: (i / (data.length - 1)) * (w - 4) + 1,
    y: h - ((v - min) / span) * (h - 6) - 3,
  }));
  const poly = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const last = coords[coords.length - 1];
  const color = positive ? "#26a69a" : "#f23645";
  const gradId = `sp-${id.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg width={w} height={h} className="overflow-visible shrink-0">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="45%" stopColor={color} stopOpacity="0.72" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={poly}
      />
      <circle cx={last.x} cy={last.y} r="2.2" fill={color} />
    </svg>
  );
};

/** Circular 270° Day Range Gauge */
const DayRangeGauge: React.FC<{
  changePercent: number;
  rangePercent: number;
  openPercent: number;
}> = ({ changePercent, rangePercent, openPercent }) => {
  const positive = changePercent >= 0;
  const accentArc = positive ? "#2ea88e" : "#f23645";
  const cx = 64;
  const cy = 64;
  const rInner = 46;
  const rOuter = 56;
  const startDeg = 135;
  const sweepDeg = 270;

  const pctToPoint = (pct: number, r: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    const deg = startDeg + (clamped / 100) * sweepDeg;
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const arcPath = (pStart: number, pEnd: number, r: number) => {
    const a = Math.max(0, Math.min(100, pStart));
    const b = Math.max(0, Math.min(100, pEnd));
    const diff = Math.abs(b - a);
    if (diff < 0.5) return "";
    const from = Math.min(a, b);
    const to = Math.max(a, b);
    const pt1 = pctToPoint(from, r);
    const pt2 = pctToPoint(to, r);
    const largeArc = (to - from) * (sweepDeg / 100) > 180 ? 1 : 0;
    return `M ${pt1.x.toFixed(2)} ${pt1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${pt2.x.toFixed(2)} ${pt2.y.toFixed(2)}`;
  };

  const openPt = pctToPoint(openPercent, rInner);
  const nowPt = pctToPoint(rangePercent, rInner);

  return (
    <div className="relative w-[128px] h-[128px] shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 128 128" className="w-full h-full">
        {/* Outer thin range track */}
        <path
          d={arcPath(0, 100, rOuter)}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Outer subtle blue progress indicator */}
        {rangePercent > 1 && (
          <path
            d={arcPath(0, rangePercent, rOuter)}
            fill="none"
            stroke="#5b8def"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.85"
          />
        )}

        {/* Inner thick background track */}
        <path
          d={arcPath(0, 100, rInner)}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* Inner active Open -> Now arc */}
        {Math.abs(rangePercent - openPercent) >= 1 && (
          <path
            d={arcPath(openPercent, rangePercent, rInner)}
            fill="none"
            stroke={accentArc}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        )}

        {/* Open position ring marker */}
        <circle
          cx={openPt.x}
          cy={openPt.y}
          r="3.2"
          fill="#18181c"
          stroke="#a1a1aa"
          strokeWidth="1.6"
        />

        {/* Live current price glowing white dot */}
        <circle
          cx={nowPt.x}
          cy={nowPt.y}
          r="4.5"
          fill="#ffffff"
          stroke="#121215"
          strokeWidth="1.8"
        />
      </svg>

      {/* Center Readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-tv-fg-muted">
          TODAY
        </span>
        <span
          className={`text-[15px] font-bold font-mono tabular-nums leading-tight mt-0.5 ${
            positive ? "text-[#2ea88e]" : "text-[#f23645]"
          }`}
        >
          {positive ? "+" : ""}
          {changePercent.toFixed(2)}%
        </span>
        <span className="text-[10px] text-tv-fg-muted mt-0.5 tabular-nums">
          {Math.round(rangePercent)}% of range
        </span>
      </div>
    </div>
  );
};

export const WatchlistPanel: React.FC<WatchlistPanelProps> = ({
  activeSymbol,
  tickers,
  extraMarkets = [],
  expanded,
  onToggleExpand,
  onSelectSymbol,
  onOpenAddSymbol,
  onClosePanel,
}) => {
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [sortMode, setSortMode] = useState<SortMode>("manual");
  const [search, setSearch] = useState("");
  const [showSparkline, setShowSparkline] = useState(true);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [detailCollapsed, setDetailCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [removedSymbols, setRemovedSymbols] = useState<string[]>([]);
  const [wlHydrated, setWlHydrated] = useState(false);

  // Restore saved Watchlist preferences on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("thview_trader_watchlist_v1");
      if (raw) {
        const s = JSON.parse(raw) as {
          filterTab?: FilterTab;
          sortMode?: SortMode;
          showSparkline?: boolean;
          detailCollapsed?: boolean;
          collapsedGroups?: Record<string, boolean>;
          removedSymbols?: string[];
        };
        if (s.filterTab === "all" || s.filterTab === "gainers" || s.filterTab === "losers") {
          setFilterTab(s.filterTab);
        }
        if (
          s.sortMode === "manual" ||
          s.sortMode === "pct_desc" ||
          s.sortMode === "pct_asc" ||
          s.sortMode === "price_desc" ||
          s.sortMode === "name_asc"
        ) {
          setSortMode(s.sortMode);
        }
        if (typeof s.showSparkline === "boolean") setShowSparkline(s.showSparkline);
        if (typeof s.detailCollapsed === "boolean") setDetailCollapsed(s.detailCollapsed);
        if (s.collapsedGroups && typeof s.collapsedGroups === "object") {
          setCollapsedGroups(s.collapsedGroups);
        }
        if (Array.isArray(s.removedSymbols)) setRemovedSymbols(s.removedSymbols);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setWlHydrated(true);
    }
  }, []);

  // Auto-save Watchlist preferences on change
  useEffect(() => {
    if (!wlHydrated) return;
    try {
      window.localStorage.setItem(
        "thview_trader_watchlist_v1",
        JSON.stringify({
          filterTab,
          sortMode,
          showSparkline,
          detailCollapsed,
          collapsedGroups,
          removedSymbols,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [wlHydrated, filterTab, sortMode, showSparkline, detailCollapsed, collapsedGroups, removedSymbols]);

  const allMarkets = useMemo(() => {
    const seen = new Set(GOLD_MARKETS.map((m) => m.symbol));
    const extras = extraMarkets.filter((m) => !seen.has(m.symbol));
    return [...extras, ...GOLD_MARKETS];
  }, [extraMarkets]);

  const visibleMarkets = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allMarkets.filter((m) => !removedSymbols.includes(m.symbol));

    if (q) {
      list = list.filter(
        (m) =>
          m.symbol.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.exchange.toLowerCase().includes(q)
      );
    }

    if (filterTab === "gainers") {
      list = list.filter((m) => (tickers[m.symbol]?.changePercent ?? 0) > 0);
    } else if (filterTab === "losers") {
      list = list.filter((m) => (tickers[m.symbol]?.changePercent ?? 0) < 0);
    }

    if (sortMode !== "manual") {
      list = list.slice().sort((a, b) => {
        const ta = tickers[a.symbol];
        const tb = tickers[b.symbol];
        if (sortMode === "pct_desc") return (tb?.changePercent ?? 0) - (ta?.changePercent ?? 0);
        if (sortMode === "pct_asc") return (ta?.changePercent ?? 0) - (tb?.changePercent ?? 0);
        if (sortMode === "price_desc") return (tb?.price ?? 0) - (ta?.price ?? 0);
        return a.symbol.localeCompare(b.symbol);
      });
    }

    return list;
  }, [allMarkets, search, filterTab, sortMode, tickers, removedSymbols]);

  const grouped = useMemo(() => {
    const map = new Map<MarketSymbol["category"], MarketSymbol[]>();
    for (const cat of GROUP_ORDER) {
      const items = visibleMarkets.filter((m) => m.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return Array.from(map.entries());
  }, [visibleMarkets]);

  const activeMarket = MARKET_MAP[activeSymbol] ?? GOLD_MARKETS[0];
  const activeTicker = tickers[activeSymbol];
  const hasLiveTicker = Boolean(activeTicker && activeTicker.price > 0);
  const livePrice = activeTicker?.price ?? 0;
  const liveChange = activeTicker?.change ?? 0;
  const liveChangePct = activeTicker?.changePercent ?? 0;
  const liveOpen = activeTicker?.open24h ?? (hasLiveTicker ? livePrice - liveChange : 0);
  const liveHigh = hasLiveTicker ? Math.max(activeTicker?.high24h ?? livePrice, livePrice, liveOpen) : 0;
  const liveLow = hasLiveTicker ? Math.min(activeTicker?.low24h ?? livePrice, livePrice, liveOpen) : 0;
  const daySpan = Math.max(liveHigh - liveLow, 1e-6);
  const rangePct = hasLiveTicker ? Math.max(0, Math.min(100, ((livePrice - liveLow) / daySpan) * 100)) : 0;
  const openPct = hasLiveTicker ? Math.max(0, Math.min(100, ((liveOpen - liveLow) / daySpan) * 100)) : 0;

  const renderGroupIcon = (cat: MarketSymbol["category"]) => {
    if (cat === "Crypto") return <span className="text-[11px] font-bold text-tv-fg-muted">₿</span>;
    if (cat === "Stocks") return <Building2 className="w-3 h-3 text-tv-fg-muted" />;
    if (cat === "ETFs") return <BarChart3 className="w-3 h-3 text-tv-fg-muted" />;
    if (cat === "Commodities") return <Coins className="w-3 h-3 text-tv-fg-muted" />;
    return <Globe className="w-3 h-3 text-tv-fg-muted" />;
  };

  const sortLabel =
    sortMode === "manual"
      ? "Manual"
      : sortMode === "pct_desc"
        ? "Top Gainers"
        : sortMode === "pct_asc"
          ? "Top Losers"
          : sortMode === "price_desc"
            ? "Price"
            : "A–Z";

  return (
    <aside
      className={`h-full w-full flex flex-col bg-tv-surface md:border-l border-tv-border overflow-hidden transition-[width] duration-150 ${
        expanded ? "md:w-[420px]" : "md:w-[348px]"
      }`}
    >
      {/* 1. Top Header: My Watchlist */}
      <div className="h-[42px] shrink-0 flex items-center justify-between px-3 border-b border-tv-border">
        <div className="flex items-center gap-1.5">
          <GripVertical className="w-3.5 h-3.5 text-tv-fg-muted" />
          <span className="text-[13.5px] font-semibold tracking-tight text-tv-fg">
            My Watchlist
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-tv-fg-muted" />
        </div>

        <div className="flex items-center gap-0.5 relative">
          <button
            onClick={onOpenAddSymbol}
            title="Add or Switch Symbol (Ctrl+K)"
            className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            onClick={() => setMoreMenuOpen((v) => !v)}
            title="Watchlist Options"
            className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {moreMenuOpen && (
            <div className="tv-popover absolute top-8 right-12 w-48 rounded-lg p-1 z-50 text-[12px]">
              <button
                onClick={() => {
                  setCollapsedGroups({});
                  setMoreMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                Expand All Groups
              </button>
              <button
                onClick={() => {
                  const allClosed: Record<string, boolean> = {};
                  GROUP_ORDER.forEach((g) => (allClosed[g] = true));
                  setCollapsedGroups(allClosed);
                  setMoreMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                Collapse All Groups
              </button>
              {removedSymbols.length > 0 && (
                <button
                  onClick={() => {
                    setRemovedSymbols([]);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded text-tv-up hover:bg-tv-hover"
                >
                  Restore Removed ({removedSymbols.length})
                </button>
              )}
            </div>
          )}

          <button
            onClick={onToggleExpand}
            title={expanded ? "Compact Width" : "Expand Watchlist"}
            className="hidden md:flex w-7 h-7 rounded-md items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onClosePanel}
            title="Close Panel"
            className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Segmented Filter Pills (All | Gainers | Losers) + View Dropdown */}
      <div className="px-3 pt-2.5 pb-2 flex items-center gap-2 shrink-0">
        <div className="flex-1 grid grid-cols-3 p-0.5 rounded-lg bg-tv-bg border border-tv-border text-[11.5px]">
          {(
            [
              { id: "all", label: "All" },
              { id: "gainers", label: "Gainers" },
              { id: "losers", label: "Losers" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`h-7 rounded-md font-medium transition ${
                filterTab === tab.id
                  ? "bg-tv-elev text-tv-fg font-semibold shadow-sm"
                  : "text-tv-fg-secondary hover:text-tv-fg"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <button
            onClick={() => setViewMenuOpen((v) => !v)}
            className="h-8 px-2.5 rounded-lg bg-tv-bg border border-tv-border hover:border-tv-border-strong flex items-center gap-1.5 text-[11.5px] text-tv-fg-secondary hover:text-tv-fg transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>View</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {viewMenuOpen && (
            <div className="tv-popover absolute top-9 right-0 w-44 rounded-lg p-1.5 z-50 text-[11.5px] space-y-0.5">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                Sort Order
              </div>
              {(
                [
                  ["manual", "Manual"],
                  ["pct_desc", "Day % High → Low"],
                  ["pct_asc", "Day % Low → High"],
                  ["price_desc", "Last Price"],
                  ["name_asc", "Symbol A–Z"],
                ] as [SortMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => {
                    setSortMode(id);
                    setViewMenuOpen(false);
                  }}
                  className={`w-full text-left px-2 py-1.5 rounded transition ${
                    sortMode === id
                      ? "bg-tv-hover text-tv-fg font-medium"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  {label}
                </button>
              ))}
              <div className="border-t border-tv-border my-1 pt-1">
                <button
                  onClick={() => {
                    setShowSparkline((v) => !v);
                    setViewMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                >
                  <span>Sparklines</span>
                  <span className="text-[10px] font-mono text-tv-fg">
                    {showSparkline ? "ON" : "OFF"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Search Bar + Column Headers (1M | Last | Day %) */}
      <div className="px-3 pb-2 border-b border-tv-border flex items-center gap-2 shrink-0">
        <div className="flex-1 flex items-center gap-1.5 h-7 px-2 rounded-md bg-tv-elev border border-tv-border focus-within:border-tv-border-strong">
          <Search className="w-3.5 h-3.5 text-tv-fg-muted shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or name"
            className="w-full bg-transparent text-[11.5px] text-tv-fg placeholder:text-tv-fg-muted outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-tv-fg-muted hover:text-tv-fg">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex items-center text-[10.5px] font-medium text-tv-fg-muted shrink-0">
          {showSparkline && <span className="w-[56px] text-center">1M</span>}
          <span className="w-[74px] text-right">Last</span>
          <span className="w-[54px] text-right">Day %</span>
        </div>
      </div>

      {/* 4. Scrollable Grouped Markets List */}
      <div className="flex-1 overflow-y-auto divide-y divide-tv-border/40">
        {grouped.map(([category, items]) => {
          const isCollapsed = Boolean(collapsedGroups[category]);
          return (
            <div key={category} className="py-1">
              {/* Group Header */}
              <button
                onClick={() =>
                  setCollapsedGroups((prev) => ({ ...prev, [category]: !prev[category] }))
                }
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-tv-hover/40 transition"
              >
                {isCollapsed ? (
                  <ChevronDown className="w-3 h-3 text-tv-fg-muted" />
                ) : (
                  <ChevronUp className="w-3 h-3 text-tv-fg-muted" />
                )}
                {renderGroupIcon(category)}
                <span className="text-[11.5px] font-medium text-tv-fg-secondary">{category}</span>
                <span className="px-1.5 py-0.2 rounded bg-tv-elev border border-tv-border text-[10px] font-mono text-tv-fg-muted">
                  {items.length}
                </span>
              </button>

              {/* Group Rows */}
              {!isCollapsed && (
                <div className="divide-y divide-tv-border/30">
                  {items.map((m) => {
                    const t = tickers[m.symbol];
                    const isActiveSym = m.symbol === activeSymbol;
                    const chgPct = t?.changePercent ?? 0;
                    const chg = t?.change ?? 0;
                    const isPos = chgPct >= 0;

                    return (
                      <div
                        key={m.symbol}
                        onClick={() => onSelectSymbol(m.symbol)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectSymbol(m.symbol);
                          }
                        }}
                        className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition ${
                          isActiveSym
                            ? "bg-tv-hover/90"
                            : "hover:bg-tv-hover/55"
                        }`}
                      >
                        {/* Logo + Name */}
                        <MarketAssetIcon symbol={m.symbol} />
                        <div className="flex-1 min-w-0 pr-1">
                          <div className="text-[12.5px] font-semibold text-tv-fg truncate leading-tight">
                            {m.symbol}
                          </div>
                          <div className="text-[10.5px] text-tv-fg-muted truncate leading-tight mt-0.5">
                            {m.category === "Crypto" ? `${m.name} · ${m.exchange}` : m.name}
                          </div>
                        </div>

                        {/* 1M Sparkline */}
                        {showSparkline && (
                          <div className="w-[56px] flex justify-center shrink-0">
                            <Sparkline
                              id={m.symbol}
                              data={t?.sparkline ?? []}
                              positive={isPos}
                            />
                          </div>
                        )}

                        {/* Last Price + Daily Abs Change */}
                        <div className="w-[74px] text-right font-mono tabular-nums shrink-0 leading-tight">
                          <div className="text-[12px] font-semibold text-tv-fg">
                            {t ? formatPrice(t.price, m.decimals) : "—"}
                          </div>
                          <div
                            className={`text-[10.5px] mt-0.5 ${
                              t
                                ? isPos
                                  ? "text-[#2ea88e]"
                                  : "text-[#f23645]"
                                : "text-tv-fg-muted"
                            }`}
                          >
                            {t ? formatSigned(chg, m.decimals) : "—"}
                          </div>
                        </div>

                        {/* Day % (swaps to red remove X on hover, matching TSLA row in screenshot) */}
                        <div className="w-[54px] flex items-center justify-end shrink-0">
                          <span
                            className={`font-mono tabular-nums text-[11.5px] font-medium group-hover:hidden ${
                              t
                                ? isPos
                                  ? "text-[#2ea88e]"
                                  : "text-[#f23645]"
                                : "text-tv-fg-muted"
                            }`}
                          >
                            {t ? `${isPos ? "+" : ""}${chgPct.toFixed(2)}%` : "—"}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRemovedSymbols((prev) => [...prev, m.symbol]);
                            }}
                            title={`Remove ${m.symbol} from watchlist`}
                            className="hidden group-hover:flex w-7 h-7 rounded-md bg-[#f23645]/12 border border-[#f23645]/40 text-[#f23645] items-center justify-center hover:bg-[#f23645]/25 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {grouped.length === 0 && (
          <div className="py-10 text-center text-xs text-tv-fg-muted">
            No live markets match your filter.
          </div>
        )}
      </div>

      {/* 5. Footer Count Strip */}
      <div className="px-3 py-1.5 border-t border-tv-border flex items-center justify-between text-[10.5px] text-tv-fg-muted shrink-0 bg-tv-surface">
        <span>Prices · {sortLabel}</span>
        <span>{visibleMarkets.length} symbols</span>
      </div>

      {/* Grab Divider Handle */}
      <div
        onClick={() => setDetailCollapsed((v) => !v)}
        className="h-3 shrink-0 flex items-center justify-center border-t border-tv-border bg-tv-bg/60 cursor-pointer hover:bg-tv-hover/50 transition"
        title={detailCollapsed ? "Expand Live Summary Card" : "Collapse Live Summary Card"}
      >
        <span className="w-9 h-[3px] rounded-full bg-tv-border-strong" />
      </div>

      {/* 6. Active Symbol Live Telemetry Card */}
      <div className="shrink-0 bg-tv-surface border-t border-tv-border px-3.5 pt-2.5 pb-3">
        {/* Card Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <MarketAssetIcon symbol={activeMarket.symbol} size="md" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-tv-fg truncate leading-tight">
                {activeMarket.name}
              </div>
              <div className="text-[11px] text-tv-fg-muted truncate mt-0.5">
                {activeMarket.symbol} · {activeMarket.category}
              </div>
            </div>
          </div>

          <button
            onClick={() => setDetailCollapsed((v) => !v)}
            title={detailCollapsed ? "Expand" : "Minimize"}
            className="p-1 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Card Body: Circular Gauge + Live Price & OHLCV */}
        {!detailCollapsed && (
          <>
            <div className="mt-3 flex items-center gap-3.5">
              <DayRangeGauge
                changePercent={liveChangePct}
                rangePercent={rangePct}
                openPercent={openPct}
              />

              <div className="flex-1 min-w-0">
                <div className="font-mono tabular-nums text-[22px] font-bold tracking-tight text-tv-fg leading-none">
                  {hasLiveTicker ? formatPrice(livePrice, activeMarket.decimals) : "—"}
                </div>
                <div
                  className={`font-mono tabular-nums text-[12px] font-medium mt-1 ${
                    !hasLiveTicker
                      ? "text-tv-fg-muted"
                      : liveChangePct >= 0
                        ? "text-[#2ea88e]"
                        : "text-[#f23645]"
                  }`}
                >
                  {hasLiveTicker ? `${formatSigned(liveChange, activeMarket.decimals)} today` : "Syncing live feed..."}
                </div>

                <div className="mt-3 space-y-1 text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-tv-fg-muted">Open</span>
                    <span className="font-mono tabular-nums font-semibold text-tv-fg">
                      {hasLiveTicker ? formatPrice(liveOpen, activeMarket.decimals) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-tv-fg-muted">High</span>
                    <span className="font-mono tabular-nums font-semibold text-tv-fg">
                      {hasLiveTicker ? formatPrice(liveHigh, activeMarket.decimals) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-tv-fg-muted">Low</span>
                    <span className="font-mono tabular-nums font-semibold text-tv-fg">
                      {hasLiveTicker ? formatPrice(liveLow, activeMarket.decimals) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-tv-fg-muted">Volume</span>
                    <span className="font-mono tabular-nums font-semibold text-tv-fg">
                      {formatCompactVolume(activeTicker?.volume24h ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Legend */}
            <div className="mt-3 pt-2 border-t border-tv-border/70 flex items-center gap-2 text-[10.5px] text-tv-fg-muted">
              <span
                className="w-3 h-[2.5px] rounded-full shrink-0"
                style={{ backgroundColor: liveChangePct >= 0 ? "#2ea88e" : "#f23645" }}
              />
              <span>Open to now, on today&apos;s range</span>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
