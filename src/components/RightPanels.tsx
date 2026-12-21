"use client";

import React, { useState } from "react";
import {
  Candle,
  ChartCellState,
  IndicatorConfig,
  MarketSymbol,
  OrderBookLevel,
  PriceAlert,
  RightPanelTab,
  TickerState,
} from "@/types/trading";
import {
  formatPrice,
  GOLD_MARKETS,
  MARKET_MAP,
} from "@/lib/marketData";
import { DRAWING_TOOL_MAP } from "@/lib/drawingTools";
import { DrawingToolIcon } from "./LeftToolbar";
import { WatchlistPanel } from "./WatchlistPanel";
import {
  ListFilter,
  BarChart2,
  Bell,
  Layers,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  X,
} from "lucide-react";

interface RightPanelsProps {
  activeTab: RightPanelTab;
  onSelectTab: (tab: RightPanelTab) => void;
  activeCell: ChartCellState;
  activeCandles: Candle[];
  tickers: Record<string, TickerState>;
  extraMarkets?: MarketSymbol[];
  liveOrderBook?: {
    asks: OrderBookLevel[];
    bids: OrderBookLevel[];
    buyPressure: number;
    source: string;
    tiers?: { venue: string; bid: number; ask: number; mid: number; spread: number }[];
  } | null;
  tickCount: number;
  alerts: PriceAlert[];
  onSelectSymbol: (symbol: string) => void;
  onOpenSearch: () => void;
  onAddAlert: (symbol: string, condition: "above" | "below", price: number, note: string) => void;
  onDeleteAlert: (id: string) => void;
  onToggleDrawingVisibility: (id: string) => void;
  onDeleteDrawing: (id: string) => void;
  onToggleIndicator: (key: keyof IndicatorConfig) => void;
}

export const RightPanels: React.FC<RightPanelsProps> = ({
  activeTab,
  onSelectTab,
  activeCell,
  activeCandles,
  tickers,
  extraMarkets,
  liveOrderBook,
  tickCount,
  alerts,
  onSelectSymbol,
  onOpenSearch,
  onAddAlert,
  onDeleteAlert,
  onToggleDrawingVisibility,
  onDeleteDrawing,
  onToggleIndicator,
}) => {
  const market = MARKET_MAP[activeCell.symbol] ?? GOLD_MARKETS[0];
  const ticker = tickers[activeCell.symbol];
  const currentPrice = ticker?.price ?? 0;

  const [watchlistExpanded, setWatchlistExpanded] = useState(false);
  const [alertCond, setAlertCond] = useState<"above" | "below">("above");
  const [alertPrice, setAlertPrice] = useState<string>("");
  const [alertNote, setAlertNote] = useState<string>("Price breakout level");

  const hasL2Book = Boolean(liveOrderBook && liveOrderBook.asks.length > 0 && liveOrderBook.bids.length > 0);
  const bboTiers = liveOrderBook?.tiers ?? [];

  const liveSpread =
    ticker && ticker.ask > ticker.bid ? ticker.ask - ticker.bid : 0;

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseFloat(alertPrice) || currentPrice + (alertCond === "above" ? 5 : -5);
    onAddAlert(
      activeCell.symbol,
      alertCond,
      p,
      alertNote || `${activeCell.symbol} ${alertCond} ${p}`
    );
    setAlertPrice("");
  };

  const lastCandle = activeCandles[activeCandles.length - 1];

  const railItems: {
    id: Exclude<RightPanelTab, null>;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: "watchlist", label: "Watchlist", icon: ListFilter },
    { id: "orderflow", label: "Live Orderflow Depth", icon: BarChart2 },
    { id: "alerts", label: "Price Alerts", icon: Bell, badge: alerts.filter((a) => a.active).length },
    { id: "objects", label: "Object Tree & Data Window", icon: Layers },
  ];

  return (
    <div
      className={`${
        activeTab
          ? "absolute inset-0 z-40 flex md:static md:inset-auto md:z-auto"
          : "hidden md:flex"
      } h-full shrink-0 select-none`}
    >
      {/* 1. WATCHLIST PANEL */}
      {activeTab === "watchlist" && (
        <WatchlistPanel
          activeSymbol={activeCell.symbol}
          tickers={tickers}
          extraMarkets={extraMarkets}
          expanded={watchlistExpanded}
          onToggleExpand={() => setWatchlistExpanded((v) => !v)}
          onSelectSymbol={(sym) => {
            onSelectSymbol(sym);
            if (typeof window !== "undefined" && window.innerWidth < 768) {
              onSelectTab(null);
            }
          }}
          onOpenAddSymbol={onOpenSearch}
          onClosePanel={() => onSelectTab(null)}
        />
      )}

      {/* 2-4. OTHER SLIDING UTILITY PANELS */}
      {activeTab && activeTab !== "watchlist" && (
        <aside className="w-full md:w-[300px] h-full flex flex-col bg-tv-surface md:border-l border-tv-border overflow-hidden">
          {/* Panel Header */}
          <div className="h-[38px] shrink-0 flex items-center justify-between px-3 border-b border-tv-border">
            <span className="text-[12px] font-semibold tracking-tight text-tv-fg">
              {activeTab === "orderflow" && `Live Depth · ${activeCell.symbol}`}
              {activeTab === "alerts" && "Price Alerts"}
              {activeTab === "objects" && "Object Tree & Data"}
            </span>
            <button
              onClick={() => onSelectTab(null)}
              className="p-1 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
              title="Close Panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 2. READ-ONLY LIVE ORDERFLOW / REAL L2 BOOK OR INSTITUTIONAL SPOT BBO */}
          {activeTab === "orderflow" && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-tv-fg">
                  {hasL2Book ? "Real-Time L2 Order Book" : "Institutional Spot BBO"}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-tv-elev border border-tv-border text-tv-fg-secondary">
                  {liveOrderBook?.source ?? "Live Quote"}
                </span>
              </div>

              {hasL2Book && liveOrderBook ? (
                <>
                  {/* Imbalance Bar */}
                  <div>
                    <div className="flex justify-between text-[10px] font-mono mb-1">
                      <span className="text-tv-up font-semibold">
                        BIDS {liveOrderBook.buyPressure}%
                      </span>
                      <span className="text-tv-down font-semibold">
                        ASKS {100 - liveOrderBook.buyPressure}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden flex bg-tv-down/40">
                      <div
                        className="h-full bg-tv-up transition-all duration-300"
                        style={{ width: `${liveOrderBook.buyPressure}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 text-[9.5px] font-semibold uppercase text-tv-fg-muted pb-1 border-b border-tv-border">
                    <span>Price</span>
                    <span className="text-right">Size</span>
                    <span className="text-right">Total</span>
                  </div>

                  {/* Asks */}
                  <div className="space-y-0.5 font-mono text-[10.5px] tabular-nums">
                    {liveOrderBook.asks.map((lvl, idx) => (
                      <div
                        key={`ask-${idx}`}
                        className="relative grid grid-cols-3 px-1.5 py-1 rounded overflow-hidden"
                      >
                        <div
                          className="absolute right-0 top-0 bottom-0 bg-tv-down/15 transition-all"
                          style={{ width: `${lvl.depthPercent}%` }}
                        />
                        <span className="relative text-tv-down font-medium">
                          {formatPrice(lvl.price, market.decimals)}
                        </span>
                        <span className="relative text-right text-tv-fg-secondary">
                          {lvl.size.toFixed(3)}
                        </span>
                        <span className="relative text-right text-tv-fg-muted">
                          {lvl.total.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Mid Price Divider */}
                  <div className="py-1.5 px-2.5 rounded-md bg-tv-elev border border-tv-border flex items-center justify-between font-mono text-[11.5px]">
                    <span className="font-bold text-tv-fg">
                      {currentPrice > 0 ? formatPrice(currentPrice, market.decimals) : "—"}
                    </span>
                    <span className="text-[9.5px] text-tv-fg-muted">
                      SPREAD {liveSpread.toFixed(market.decimals > 2 ? 3 : 2)}
                    </span>
                  </div>

                  {/* Bids */}
                  <div className="space-y-0.5 font-mono text-[10.5px] tabular-nums">
                    {liveOrderBook.bids.map((lvl, idx) => (
                      <div
                        key={`bid-${idx}`}
                        className="relative grid grid-cols-3 px-1.5 py-1 rounded overflow-hidden"
                      >
                        <div
                          className="absolute right-0 top-0 bottom-0 bg-tv-up/15 transition-all"
                          style={{ width: `${lvl.depthPercent}%` }}
                        />
                        <span className="relative text-tv-up font-medium">
                          {formatPrice(lvl.price, market.decimals)}
                        </span>
                        <span className="relative text-right text-tv-fg-secondary">
                          {lvl.size.toFixed(3)}
                        </span>
                        <span className="relative text-right text-tv-fg-muted">
                          {lvl.total.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  {/* Live Top-of-Book Bid / Ask Box */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-tv-up/10 border border-tv-up/25 p-2.5">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-tv-up">
                        Live Bid
                      </div>
                      <div className="font-mono tabular-nums text-[15px] font-bold text-tv-up mt-0.5">
                        {ticker?.bid ? formatPrice(ticker.bid, market.decimals) : "—"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-tv-down/10 border border-tv-down/25 p-2.5">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-tv-down">
                        Live Ask
                      </div>
                      <div className="font-mono tabular-nums text-[15px] font-bold text-tv-down mt-0.5">
                        {ticker?.ask ? formatPrice(ticker.ask, market.decimals) : "—"}
                      </div>
                    </div>
                  </div>

                  <div className="py-1.5 px-2.5 rounded-md bg-tv-elev border border-tv-border flex items-center justify-between font-mono text-[11px]">
                    <span className="text-tv-fg-muted font-sans">Live Mid</span>
                    <span className="font-bold text-tv-fg">
                      {currentPrice > 0 ? formatPrice(currentPrice, market.decimals) : "—"}
                    </span>
                    <span className="text-[10px] text-tv-fg-muted">
                      SPREAD {liveSpread.toFixed(market.decimals > 2 ? 3 : 2)}
                    </span>
                  </div>

                  {bboTiers.length > 0 ? (
                    <div className="space-y-1">
                      <div className="text-[9.5px] font-semibold uppercase tracking-wider text-tv-fg-muted pt-1">
                        Verified Liquidity Venues
                      </div>
                      <div className="grid grid-cols-3 text-[9.5px] font-semibold uppercase text-tv-fg-muted pb-1 border-b border-tv-border">
                        <span>Venue</span>
                        <span className="text-right">Bid / Ask</span>
                        <span className="text-right">Spread</span>
                      </div>
                      {bboTiers.map((t, idx) => (
                        <div
                          key={`${t.venue}-${idx}`}
                          className="grid grid-cols-3 items-center px-1.5 py-1.5 rounded bg-tv-bg/70 border border-tv-border/50 font-mono text-[10px] tabular-nums"
                        >
                          <span className="font-sans text-tv-fg-secondary truncate pr-1">
                            {t.venue}
                          </span>
                          <span className="text-right">
                            <span className="text-tv-up">{formatPrice(t.bid, market.decimals)}</span>
                            <span className="text-tv-fg-muted"> / </span>
                            <span className="text-tv-down">{formatPrice(t.ask, market.decimals)}</span>
                          </span>
                          <span className="text-right text-tv-fg-muted">
                            {t.spread.toFixed(market.decimals > 2 ? 3 : 2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-tv-fg-muted leading-relaxed">
                      OTC and equity feeds publish real-time top-of-book Bid/Ask quotes rather than an open L2 order book. Switch to BTC-USD, ETH-USD, SOL-USD, XRP-USD, or PAXGUSDT for full real L2 depth.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. PRICE ALERTS PANEL */}
          {activeTab === "alerts" && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <form
                onSubmit={handleCreateAlert}
                className="p-3 border-b border-tv-border space-y-2 bg-tv-elev/40"
              >
                <div className="text-[11px] font-semibold text-tv-fg">
                  New Alert on {activeCell.symbol}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={alertCond}
                    onChange={(e) => setAlertCond(e.target.value as "above" | "below")}
                    className="h-8 px-2 rounded-md bg-tv-bg border border-tv-border text-[11.5px] text-tv-fg outline-none"
                  >
                    <option value="above">Crosses Above</option>
                    <option value="below">Crosses Below</option>
                  </select>
                  <input
                    type="number"
                    step={market.pipSize}
                    value={alertPrice}
                    onChange={(e) => setAlertPrice(e.target.value)}
                    placeholder={formatPrice(
                      currentPrice + (alertCond === "above" ? 5 : -5),
                      market.decimals
                    )}
                    className="h-8 px-2 rounded-md bg-tv-bg border border-tv-border focus:border-tv-border-strong text-[11.5px] font-mono text-tv-fg outline-none"
                  />
                </div>
                <input
                  value={alertNote}
                  onChange={(e) => setAlertNote(e.target.value)}
                  placeholder="Alert message..."
                  className="w-full h-8 px-2.5 rounded-md bg-tv-bg border border-tv-border focus:border-tv-border-strong text-[11.5px] text-tv-fg outline-none"
                />
                <button
                  type="submit"
                  className="w-full h-8 rounded-md bg-tv-fg text-tv-bg font-semibold text-[11.5px] flex items-center justify-center gap-1.5 hover:opacity-90 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Alert
                </button>
              </form>

              <div className="flex-1 overflow-y-auto divide-y divide-tv-border/60">
                {alerts.map((al) => {
                  const am = MARKET_MAP[al.symbol] ?? market;
                  return (
                    <div key={al.id} className="p-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[12px] text-tv-fg">
                            {al.symbol}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9.5px] font-semibold uppercase ${
                              al.active
                                ? "bg-tv-elev border border-tv-border text-tv-fg-secondary"
                                : "bg-tv-up/15 text-tv-up"
                            }`}
                          >
                            {al.active ? "Active" : "Triggered"}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-tv-fg-secondary mt-0.5">
                          {al.condition === "above" ? "≥" : "≤"}{" "}
                          {formatPrice(al.price, am.decimals)}
                        </div>
                        <p className="text-[10.5px] text-tv-fg-muted truncate mt-0.5">
                          {al.note}
                        </p>
                      </div>
                      <button
                        onClick={() => onDeleteAlert(al.id)}
                        className="p-1 rounded text-tv-fg-muted hover:text-tv-down hover:bg-tv-down/10 transition"
                        title="Delete Alert"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                {alerts.length === 0 && (
                  <div className="p-6 text-center text-xs text-tv-fg-muted">
                    No active alerts. Set a price target above.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. OBJECT TREE & LIVE DATA WINDOW */}
          {activeTab === "objects" && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted mb-2">
                  Live Candle Data Window
                </div>
                {lastCandle && (
                  <div className="rounded-lg bg-tv-bg border border-tv-border p-2.5 space-y-1.5 font-mono text-[11px] tabular-nums">
                    <div className="flex justify-between">
                      <span className="font-sans text-tv-fg-muted">Open</span>
                      <span>{formatPrice(lastCandle.open, market.decimals)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-tv-fg-muted">High</span>
                      <span className="text-tv-up">
                        {formatPrice(lastCandle.high, market.decimals)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-tv-fg-muted">Low</span>
                      <span className="text-tv-down">
                        {formatPrice(lastCandle.low, market.decimals)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-sans text-tv-fg-muted">Close</span>
                      <span className="font-bold text-tv-fg">
                        {formatPrice(lastCandle.close, market.decimals)}
                      </span>
                    </div>
                    {lastCandle.orderFlowAvailable ? (
                      <>
                        <div className="border-t border-tv-border my-1 pt-1 flex justify-between">
                          <span className="font-sans text-tv-fg-muted">Buy Volume</span>
                          <span className="text-tv-up">{lastCandle.buyVolume.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-sans text-tv-fg-muted">Sell Volume</span>
                          <span className="text-tv-down">{lastCandle.sellVolume.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-sans text-tv-fg-muted">Volume Delta</span>
                          <span
                            className={
                              lastCandle.buyVolume - lastCandle.sellVolume >= 0
                                ? "text-tv-up font-semibold"
                                : "text-tv-down font-semibold"
                            }
                          >
                            {lastCandle.buyVolume - lastCandle.sellVolume >= 0 ? "+" : ""}
                            {(lastCandle.buyVolume - lastCandle.sellVolume).toLocaleString()}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="border-t border-tv-border my-1 pt-2 font-sans text-[10px] text-tv-fg-muted">
                        Trade-side volume is not provided by this feed.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted mb-2">
                  Indicators ({Object.values(activeCell.indicators).filter(Boolean).length})
                </div>
                <div className="space-y-1">
                  {(
                    [
                      ["smartSignals", "Smart Money Signals"],
                      ["tradeLevels", "Model · Entry / TP / SL"],
                      ["orderBlocks", "Institutional Order Blocks"],
                      ["emaRibbon", "EMA 20 / 50 Trend Cloud"],
                      ["bollinger", "Bollinger Bands (20, 2)"],
                      ["volume", "Volume Histogram"],
                      ["rsi", "RSI Oscillator (14)"],
                    ] as [keyof IndicatorConfig, string][]
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-tv-elev border border-tv-border text-[11.5px]"
                    >
                      <span
                        className={
                          activeCell.indicators[key]
                            ? "text-tv-fg"
                            : "text-tv-fg-muted line-through"
                        }
                      >
                        {label}
                      </span>
                      <button
                        onClick={() => onToggleIndicator(key)}
                        className="p-1 text-tv-fg-muted hover:text-tv-fg"
                      >
                        {activeCell.indicators[key] ? (
                          <Eye className="w-3.5 h-3.5 text-tv-fg" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted mb-2">
                  Chart Drawings ({activeCell.drawings.length})
                </div>
                <div className="space-y-1">
                  {activeCell.drawings.map((d) => {
                    const def = DRAWING_TOOL_MAP[d.tool];
                    return (
                      <div
                        key={d.id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-tv-elev border border-tv-border text-[11.5px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <DrawingToolIcon tool={d.tool} className="w-3.5 h-3.5 text-tv-fg-secondary shrink-0" />
                          <span className="truncate text-tv-fg">
                            {def?.label ?? d.tool} · {formatPrice(d.points[0].price, market.decimals)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onToggleDrawingVisibility(d.id)}
                            className="p-1 text-tv-fg-muted hover:text-tv-fg"
                          >
                            {d.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            onClick={() => onDeleteDrawing(d.id)}
                            className="p-1 text-tv-fg-muted hover:text-tv-down"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {activeCell.drawings.length === 0 && (
                    <p className="text-[11px] text-tv-fg-muted italic">
                      Select any tool from the left TH-VIEW-TRADER toolbar to annotate the live chart.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Right Vertical Icon Rail (44px Chrome, desktop only — mobile uses bottom nav bar) */}
      <nav className="hidden md:flex w-[44px] h-full flex-col items-center py-2 gap-1 bg-tv-surface border-l border-tv-border">
        {railItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(active ? null : item.id)}
              title={item.label}
              className={`relative w-8 h-8 rounded-[7px] flex items-center justify-center transition ${
                active
                  ? "bg-tv-hover text-tv-fg"
                  : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              }`}
            >
              {active && (
                <span className="absolute right-0 top-1.5 bottom-1.5 w-[2px] rounded-l bg-tv-fg" />
              )}
              <Icon className="w-[17px] h-[17px]" />
              {item.badge != null && item.badge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-tv-fg text-tv-bg text-[9px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
