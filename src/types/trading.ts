export type ThemeMode = "obsidian" | "midnight" | "light";

export type Timeframe = "1m" | "5m" | "15m" | "1H" | "4H" | "1D" | "1W";

export type ChartStyle = "candles" | "hollow" | "heikin" | "line" | "area";

export type LayoutMode = "1x1" | "2v" | "2h" | "2x2";

export type PriceScaleMode = "normal" | "percent" | "log";

export type DrawingTool =
  // Cursor
  | "cursor"
  // Lines (9)
  | "trendline"
  | "hline"
  | "ray"
  | "extended_line"
  | "vline"
  | "hray"
  | "cross_line"
  | "info_line"
  | "trend_angle"
  // Channels (4)
  | "parallel_channel"
  | "disjoint_channel"
  | "flat_channel"
  | "linear_regression"
  // Pitchforks (4)
  | "pitchfork"
  | "schiff_pitchfork"
  | "mod_schiff_pitchfork"
  | "inside_pitchfork"
  // Fibonacci (12)
  | "fib"
  | "fib_extension"
  | "trend_fib_ext"
  | "fib_fan"
  | "fib_time_zones"
  | "fib_channel"
  | "fib_speed_fan"
  | "trend_fib_time"
  | "fib_circles"
  | "fib_speed_arcs"
  | "fib_wedge"
  | "fib_spiral"
  // Price Action (3)
  | "fvg"
  | "order_block"
  | "liquidity"
  // Measurements (3)
  | "long_short"
  | "measure"
  | "magnifier"
  // Volume (2)
  | "anchored_vwap"
  | "fixed_range_vp"
  // Shapes & Brushes
  | "brush"
  | "highlighter"
  | "rect"
  | "circle"
  | "triangle"
  | "arrow_marker"
  // Text (9)
  | "text"
  | "callout"
  | "note"
  | "price_note"
  | "comment"
  | "price_label"
  | "signpost"
  | "journal_trade"
  | "journal_note"
  // Markers
  | "flag"
  | "arrow_up"
  | "arrow_down"
  | "star_marker";

export type RightPanelTab =
  | "watchlist"
  | "orderflow"
  | "alerts"
  | "objects"
  | null;

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  buyVolume: number;
  sellVolume: number;
}

export interface MarketSymbol {
  symbol: string;
  name: string;
  exchange: string;
  category: "Commodities" | "Crypto" | "Stocks" | "ETFs" | "Macro";
  basePrice: number;
  decimals: number;
  pipSize: number;
  spread: number;
  volatility: number;
  contractSize: number;
  logoUrl?: string;
  secondaryLogoUrl?: string;
}

export interface TickerState {
  symbol: string;
  price: number;
  open24h?: number;
  bid: number;
  ask: number;
  change: number;
  changePercent: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  sparkline: number[];
}

export interface IndicatorConfig {
  emaRibbon: boolean;
  bollinger: boolean;
  smartSignals: boolean;
  tradeLevels: boolean;
  orderBlocks: boolean;
  volume: boolean;
  rsi: boolean;
}

export interface DrawingPoint {
  index: number; // bar index
  price: number;
}

export type DrawingLineStyle = "solid" | "dashed" | "dotted";

export interface DrawingObject {
  id: string;
  tool: Exclude<DrawingTool, "cursor" | "magnifier">;
  points: DrawingPoint[];
  color: string;
  lineWidth?: number;
  lineStyle?: DrawingLineStyle;
  opacity?: number;
  locked?: boolean;
  label?: string;
  visible: boolean;
}

export interface ChartCellState {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  chartStyle: ChartStyle;
  indicators: IndicatorConfig;
  drawings: DrawingObject[];
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: "above" | "below";
  price: number;
  note: string;
  active: boolean;
  triggeredAt?: number;
  createdAt: number;
}

export interface OrderBookLevel {
  price: number;
  size: number;
  total: number;
  depthPercent: number;
}

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
  tone: "up" | "down" | "gold" | "accent";
}

export type SearchCategoryTab =
  | "All"
  | "Stocks"
  | "Funds"
  | "Futures"
  | "Forex"
  | "Crypto"
  | "Indices"
  | "Bonds"
  | "Economy"
  | "Options";

export interface SearchSymbolResult {
  id: string; // unique e.g. "OANDA:XAUUSD"
  symbol: string; // display ticker e.g. "XAUUSD"
  dataSymbol: string; // canonical symbol used to fetch real live candles/quotes
  name: string;
  exchange: string;
  assetType: string;
  tabCategory: Exclude<SearchCategoryTab, "All">;
  marketCategory: MarketSymbol["category"];
  decimals: number;
  source: "Swissquote" | "Binance" | "Yahoo" | "Pyth" | "TradingView" | "Coinbase";
  isGold?: boolean;
  logoUrl?: string;
  secondaryLogoUrl?: string;
  providerLogoUrl?: string;
}
