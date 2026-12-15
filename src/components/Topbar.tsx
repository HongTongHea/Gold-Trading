"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  ChartCellState,
  ChartStyle,
  IndicatorConfig,
  LayoutMode,
  TickerState,
  Timeframe,
} from "@/types/trading";
import { formatPrice, MARKET_MAP } from "@/lib/marketData";
import {
  Search,
  CandlestickChart,
  SlidersHorizontal,
  LayoutGrid,
  Check,
  ChevronDown,
  Columns2,
  Rows2,
  Square,
  Grid2x2,
  Undo2,
  Redo2,
  ChevronsLeft,
  Command,
} from "lucide-react";

interface TopbarProps {
  activeCell: ChartCellState;
  activeTicker?: TickerState;
  layoutMode: LayoutMode;
  replayMode: "off" | "selecting" | "active";
  onToggleReplay: () => void;
  onOpenSearch: () => void;
  onChangeTimeframe: (tf: Timeframe) => void;
  onChangeChartStyle: (style: ChartStyle) => void;
  onToggleIndicator: (key: keyof IndicatorConfig) => void;
  onChangeLayout: (layout: LayoutMode) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const TIMEFRAMES: Timeframe[] = ["1m", "5m", "15m", "1H", "4H", "1D", "1W"];

const CHART_STYLES: { id: ChartStyle; label: string }[] = [
  { id: "candles", label: "Candles" },
  { id: "hollow", label: "Hollow Candles" },
  { id: "heikin", label: "Heikin Ashi" },
  { id: "line", label: "Line" },
  { id: "area", label: "Area" },
];

const INDICATOR_ITEMS: {
  key: keyof IndicatorConfig;
  name: string;
  desc: string;
  badge: string;
}[] = [
  {
    key: "smartSignals",
    name: "Smart Money Signals",
    desc: "Adaptive trend & reversal confirmation markers",
    badge: "SMC",
  },
  {
    key: "tradeLevels",
    name: "Entry / TP / SL Levels",
    desc: "Real-time Buy/Sell position, Entry, TP1-TP3 & Stop Loss",
    badge: "LIVE",
  },
  {
    key: "orderBlocks",
    name: "Institutional Order Blocks",
    desc: "Unmitigated bullish demand & bearish supply zones",
    badge: "SMC",
  },
  {
    key: "emaRibbon",
    name: "EMA 20 / 50 Trend Cloud",
    desc: "Dynamic shaded momentum trend ribbon",
    badge: "TREND",
  },
  {
    key: "bollinger",
    name: "Bollinger Bands (20, 2)",
    desc: "Volatility envelope & mean reversion channel",
    badge: "VOL",
  },
  {
    key: "volume",
    name: "Volume Histogram",
    desc: "Directional bar volume overlay",
    badge: "FLOW",
  },
  {
    key: "rsi",
    name: "RSI Oscillator (14)",
    desc: "Dedicated lower sub-pane momentum gauge",
    badge: "OSC",
  },
];

export const Topbar: React.FC<TopbarProps> = ({
  activeCell,
  activeTicker,
  layoutMode,
  replayMode,
  onToggleReplay,
  onOpenSearch,
  onChangeTimeframe,
  onChangeChartStyle,
  onToggleIndicator,
  onChangeLayout,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const [openMenu, setOpenMenu] = useState<"tf" | "style" | "indicators" | "layout" | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
    };
  }, []);

  const market = MARKET_MAP[activeCell.symbol] ?? MARKET_MAP["XAUUSD"];
  const activeIndicatorCount = Object.values(activeCell.indicators).filter(Boolean).length;
  const isPos = (activeTicker?.changePercent ?? 0) >= 0;

  return (
    <header
      ref={barRef}
      className="h-[40px] w-full shrink-0 flex items-center justify-between gap-1 px-2 sm:px-2.5 bg-tv-surface border-b border-tv-border z-30 select-none"
    >
      {/* Left Cluster: Symbol Search + Timeframes + Chart Style + Indicators + Replay + Undo/Redo */}
      <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto sm:overflow-visible no-scrollbar">
        {/* Symbol Search Pill */}
        <button
          onClick={onOpenSearch}
          className="group flex items-center gap-2 h-7 px-2.5 rounded-lg bg-tv-elev/90 border border-tv-border hover:bg-tv-hover/70 hover:border-tv-border-strong transition text-left shrink-0"
          title="Search Markets (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5 text-tv-fg-muted group-hover:text-tv-fg-secondary transition shrink-0" />
          <span className="font-semibold text-[12px] sm:text-[12.5px] tracking-tight text-tv-fg whitespace-nowrap max-w-[100px] sm:max-w-none truncate">
            {activeCell.symbol}
          </span>
          <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-tv-fg-muted whitespace-nowrap">
            <span className="w-1 h-1 rounded-full bg-tv-border-strong" />
            <span>{market.exchange}</span>
          </span>
          <kbd className="hidden xl:inline-flex items-center justify-center gap-0.5 h-[18px] px-1.5 ml-0.5 rounded-[4px] bg-tv-bg/90 border border-tv-border-strong/80 text-[10px] font-medium leading-none text-tv-fg-muted whitespace-nowrap shrink-0">
            <Command className="w-[10px] h-[10px] stroke-[2.2]" />
            <span>K</span>
          </kbd>
        </button>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5 sm:mx-1 shrink-0" />

        {/* Mobile Compact Timeframe Dropdown (< sm) */}
        <div className="relative sm:hidden shrink-0">
          <button
            onClick={() => setOpenMenu(openMenu === "tf" ? null : "tf")}
            className={`flex items-center gap-1 h-7 px-2 rounded text-[11.5px] font-semibold transition ${
              openMenu === "tf"
                ? "bg-tv-hover text-tv-fg"
                : "bg-tv-elev border border-tv-border text-tv-fg"
            }`}
            title="Timeframe"
          >
            <span>{activeCell.timeframe}</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
          {openMenu === "tf" && (
            <div className="tv-popover fixed left-2.5 top-[80px] w-44 rounded-xl p-1.5 z-50 grid grid-cols-3 gap-1">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  onClick={() => {
                    onChangeTimeframe(tf);
                    setOpenMenu(null);
                  }}
                  className={`h-8 rounded-lg text-[12px] font-medium transition ${
                    activeCell.timeframe === tf
                      ? "bg-tv-hover text-tv-fg font-semibold border border-tv-border-strong"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Timeframe Strip (sm+) */}
        <div className="hidden sm:flex items-center gap-0.5 shrink-0">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => onChangeTimeframe(tf)}
              className={`h-7 px-2 rounded text-[11.5px] font-medium transition ${
                activeCell.timeframe === tf
                  ? "bg-tv-hover text-tv-fg font-semibold"
                  : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5 sm:mx-1 shrink-0" />

        {/* Chart Style Dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setOpenMenu(openMenu === "style" ? null : "style")}
            className={`flex items-center gap-1 h-7 px-1.5 sm:px-2 rounded text-[11.5px] font-medium transition ${
              openMenu === "style"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
            title="Chart Style"
          >
            <CandlestickChart className="w-4 h-4" />
            <ChevronDown className="w-3 h-3 opacity-60 hidden sm:inline" />
          </button>
          {openMenu === "style" && (
            <div className="tv-popover fixed inset-x-3 top-[80px] sm:inset-x-auto sm:absolute sm:top-9 sm:left-0 sm:w-44 rounded-xl sm:rounded-lg py-1 z-50">
              {CHART_STYLES.map((st) => (
                <button
                  key={st.id}
                  onClick={() => {
                    onChangeChartStyle(st.id);
                    setOpenMenu(null);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 sm:py-1.5 text-[12.5px] sm:text-[12px] text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                >
                  <span>{st.label}</span>
                  {activeCell.chartStyle === st.id && <Check className="w-3.5 h-3.5 text-tv-fg" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Indicators Popover */}
        <div className="relative shrink-0">
          <button
            onClick={() => setOpenMenu(openMenu === "indicators" ? null : "indicators")}
            className={`flex items-center gap-1.5 h-7 px-2 sm:px-2.5 rounded text-[11.5px] font-medium transition ${
              openMenu === "indicators"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
            title="Indicators & Overlays"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Indicators</span>
            <span className="px-1.5 py-0.2 rounded bg-tv-elev border border-tv-border text-[10px] font-mono text-tv-fg-secondary">
              {activeIndicatorCount}
            </span>
          </button>

          {openMenu === "indicators" && (
            <div className="tv-popover fixed inset-x-3 top-[80px] max-h-[70dvh] overflow-y-auto sm:inset-x-auto sm:absolute sm:top-9 sm:left-0 sm:w-80 rounded-xl p-2 z-50">
              <div className="flex items-center justify-between px-2 py-1.5 mb-1 border-b border-tv-border">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                  Indicators &amp; Overlays
                </span>
                <span className="text-[10px] text-tv-fg-secondary font-medium">TH-VIEW-TRADER Suite</span>
              </div>
              <div className="space-y-0.5">
                {INDICATOR_ITEMS.map((item) => {
                  const enabled = activeCell.indicators[item.key];
                  return (
                    <button
                      key={item.key}
                      onClick={() => onToggleIndicator(item.key)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left transition ${
                        enabled ? "bg-tv-hover" : "hover:bg-tv-hover/60"
                      }`}
                    >
                      <div className="pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-medium text-tv-fg">{item.name}</span>
                          <span className="px-1 py-0.2 rounded bg-tv-elev border border-tv-border text-[9px] font-semibold text-tv-fg-secondary">
                            {item.badge}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-tv-fg-muted">{item.desc}</p>
                      </div>
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          enabled
                            ? "bg-tv-fg border-tv-fg text-tv-bg"
                            : "border-tv-border-strong"
                        }`}
                      >
                        {enabled && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5 sm:mx-1 shrink-0" />

        {/* Bar Replay Trigger Button */}
        <button
          onClick={onToggleReplay}
          title={
            replayMode === "off"
              ? "Bar Replay — Replay historical candles bar by bar"
              : "Exit Bar Replay"
          }
          className={`flex items-center gap-1.5 h-7 px-2 rounded text-[11.5px] font-medium border shrink-0 transition ${
            replayMode !== "off"
              ? "bg-[#2563eb]/18 border-[#3b82f6]/50 text-[#60a5fa] font-semibold"
              : "border-transparent text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
          }`}
        >
          <ChevronsLeft className="w-4 h-4" />
          <span className="hidden md:inline">Replay</span>
        </button>

        <div className="hidden sm:block h-4 w-[1px] bg-tv-border mx-1 shrink-0" />

        {/* Undo / Redo Drawing History Controls (shown on sm+ or whenever history exists on mobile) */}
        <div
          className={`${
            canUndo || canRedo ? "flex" : "hidden sm:flex"
          } items-center gap-0.5 shrink-0`}
        >
          <button
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="flex items-center justify-center w-7 h-7 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-tv-fg-secondary transition"
          >
            <Undo2 className="w-[15px] h-[15px]" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
            className="flex items-center justify-center w-7 h-7 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-tv-fg-secondary transition"
          >
            <Redo2 className="w-[15px] h-[15px]" />
          </button>
        </div>
      </div>

      {/* Right Cluster: Live Price Readout (sm+) + Multi-Chart Layout (md+) */}
      <div className="hidden sm:flex items-center gap-1.5 shrink-0">
        {activeTicker && (
          <div className="flex items-center gap-2 h-7 px-2.5 rounded-md bg-tv-elev border border-tv-border font-mono tabular-nums text-[11.5px]">
            <span className="font-semibold text-tv-fg">
              {formatPrice(activeTicker.price, market.decimals)}
            </span>
            <span
              className={`text-[10.5px] font-medium ${
                isPos ? "text-tv-up" : "text-tv-down"
              }`}
            >
              {isPos ? "+" : ""}
              {activeTicker.changePercent.toFixed(2)}%
            </span>
          </div>
        )}

        {/* Multi-Chart Grid Layout Switcher (Desktop / Tablet) */}
        <div className="relative hidden md:block">
          <button
            onClick={() => setOpenMenu(openMenu === "layout" ? null : "layout")}
            className={`flex items-center gap-1 h-7 px-2 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition ${
              openMenu === "layout" ? "bg-tv-hover text-tv-fg" : ""
            }`}
            title="Multi-Chart Layout"
          >
            <LayoutGrid className="w-4 h-4" />
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>
          {openMenu === "layout" && (
            <div className="tv-popover absolute top-9 right-0 w-44 rounded-lg p-1.5 z-50">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                Workspace Grid
              </div>
              {(
                [
                  { id: "1x1", label: "Single Chart", icon: Square },
                  { id: "2v", label: "2-Way Vertical", icon: Columns2 },
                  { id: "2h", label: "2-Way Horizontal", icon: Rows2 },
                  { id: "2x2", label: "4-Cell Sync Grid", icon: Grid2x2 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onChangeLayout(item.id);
                      setOpenMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12px] transition ${
                      layoutMode === item.id
                        ? "bg-tv-hover text-tv-fg font-medium"
                        : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </span>
                    {layoutMode === item.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
