export type ThemeMode = "obsidian" | "midnight" | "light";

export type Timeframe = "1m" | "5m" | "15m" | "1H" | "4H" | "1D" | "1W";

export type ChartStyle = "candles" | "hollow" | "heikin" | "line" | "area";

export type ChartPrecision = "Default" | "0" | "1" | "2" | "3" | "4" | "5" | "6";

export interface CandleSettings {
  /** Compare each close with the previous close instead of its open. */
  colorBasedOnPrevClose: boolean;
  showBody: boolean;
  showBorders: boolean;
  showWick: boolean;
  upBodyColor: string;
  downBodyColor: string;
  upBorderColor: string;
  downBorderColor: string;
  upWickColor: string;
  downWickColor: string;
  /** "Default" uses the symbol's own price precision. */
  precision: ChartPrecision;
  /** "UTC", "Local" or an IANA timezone name. */
  timezone: string;
}

export const DEFAULT_CANDLE_SETTINGS: CandleSettings = {
  colorBasedOnPrevClose: false,
  showBody: true,
  showBorders: true,
  showWick: true,
  upBodyColor: "#f6c667",
  downBodyColor: "#4cc4e8",
  upBorderColor: "#f6c667",
  downBorderColor: "#4cc4e8",
  upWickColor: "#f6c667",
  downWickColor: "#4cc4e8",
  precision: "Default",
  timezone: "UTC",
};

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
  orderFlowAvailable?: boolean;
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
  // Vela Toolkits, New Releases, Order Flow & Institutional Overlays
  priceActionConcepts?: boolean;
  oscillatorMatrix?: boolean;
  msFibQuarters?: boolean;
  nyOpens?: boolean;
  chochSweep?: boolean;
  superTrend?: boolean;
  macd?: boolean;
  cvd?: boolean;
  volumeBubbles?: boolean;
  vwap?: boolean;
  sma200?: boolean;
  donchian?: boolean;
  autoFvg?: boolean;
  vrvp?: boolean;
  pivots?: boolean;
  keltner?: boolean;
  ichimoku?: boolean;
  parabolicSar?: boolean;
  stochastic?: boolean;
  atrPane?: boolean;
  adxPane?: boolean;
}

export interface IndicatorSettings {
  chochSweep: {
    swingLength: number;
    showBos: boolean;
    showChoch: boolean;
    setupExpiryBars: number;
    showPendingLevels: boolean;
    exitMode: "ATR Stop + ATR Target" | "Swing Stop + 2R Target" | "Fixed R:R (1:2.5)";
    atrLength: number;
    stopAtrMult: number;
    targetAtrMult: number;
    sweepStopBufferAtr: number;
  };
  orderBlocks: {
    structureLookback: number;
    confirmationWindowBars: number;
    rejectionWickPct: number;
    impulseAtrMult: number;
    invalidationBufferAtr: number;
    showSetupLevels: boolean;
    showChecklist: boolean;
  };
  smartSignals: {
    presetFilter: "None" | "Trend Filter" | "Squeeze Filter";
    signalMode: "Confirmation + Exits" | "Confirmation Only" | "Contrarian + Exits";
    sensitivity: number;
    smartTrailStrength: number;
    showSmartTrail: boolean;
    showReversalZones: boolean;
    showNeoCloud: boolean;
    showBadges: boolean;
    showExitMarkers: boolean;
    autopilotSensitivity: "Off" | "Short-Term" | "Mid-Term" | "Long-Term";
    showDashboard: boolean;
  };
  priceActionConcepts: {
    internalStructure: "All" | "BOS Only" | "CHoCH Only" | "None";
    swingStructure: "All" | "None";
    showSwingHL: boolean;
    obShowLast: number;
    showObMetrics: boolean;
    showBreakers: boolean;
    showFvg: boolean;
    showEqhl: boolean;
    showPremiumDiscount: boolean;
  };
  oscillatorMatrix: {
    showMoneyFlow: boolean;
    moneyFlowLength: number;
    moneyFlowSmooth: number;
    showHyperWave: boolean;
    hyperWaveLength: number;
    signalLength: number;
    divergenceSensitivity: number;
    showDivergences: boolean;
    reversalFactor: number;
    showReversals: boolean;
    showConfluence: boolean;
  };
  superTrend: {
    atrLength: number;
    multiplier: number;
  };
  macd: {
    fastLength: number;
    slowLength: number;
    signalLength: number;
  };
  cvd: {
    anchor: "Session" | "Day" | "Week" | "Month";
    style: "Candles" | "Histogram" | "Line";
  };
  volumeBubbles: {
    thresholdMult: number;
    maxRadius: number;
  };
  msFibQuarters: {
    lookbackBars: number;
    showBos: boolean;
    showChoch: boolean;
    showQuarterLevels: boolean;
  };
  nyOpens: {
    showNyOpen: boolean;
    showMidnightUtc: boolean;
    showSessionTint: boolean;
  };
  emaRibbon: {
    fastLength: number;
    slowLength: number;
    showCloudFill: boolean;
  };
  bollinger: {
    length: number;
    mult: number;
  };
  donchian: {
    length: number;
  };
  sma200: {
    length: number;
  };
  rsi: {
    length: number;
  };
  vrvp: {
    bins: number;
    showPoc: boolean;
  };
  keltner: {
    emaLength: number;
    atrLength: number;
    mult: number;
  };
  ichimoku: {
    conversionLength: number;
    baseLength: number;
    spanBLength: number;
  };
  parabolicSar: {
    step: number;
    maxStep: number;
  };
  stochastic: {
    kLength: number;
    smoothK: number;
    dLength: number;
  };
  atrPane: {
    length: number;
  };
  adxPane: {
    length: number;
  };
  tradeLevels: {
    atrLength: number;
    stopAtrMult: number;
    tp1RR: number;
    tp2RR: number;
    tp3RR: number;
    entryThreshold: number;
    costR: number;
    autoReenterOnExit: boolean;
    showWinRate: boolean;
    showHistoryMarks: boolean;
    showPriceOnLines: boolean;
  };
  properties: {
    maxBarsBack: number;
    maxLinesCount: number;
    maxLabelsCount: number;
    maxBoxesCount: number;
    calcBarsCount: number;
  };
}

export const DEFAULT_INDICATOR_SETTINGS: IndicatorSettings = {
  chochSweep: {
    swingLength: 5,
    showBos: true,
    showChoch: true,
    setupExpiryBars: 100,
    showPendingLevels: true,
    exitMode: "ATR Stop + ATR Target",
    atrLength: 14,
    stopAtrMult: 1.5,
    targetAtrMult: 3,
    sweepStopBufferAtr: 0,
  },
  orderBlocks: {
    structureLookback: 8,
    confirmationWindowBars: 30,
    rejectionWickPct: 35,
    impulseAtrMult: 0.9,
    invalidationBufferAtr: 0.05,
    showSetupLevels: true,
    showChecklist: true,
  },
  smartSignals: {
    presetFilter: "None",
    signalMode: "Confirmation + Exits",
    sensitivity: 12,
    smartTrailStrength: 3,
    showSmartTrail: true,
    showReversalZones: false,
    showNeoCloud: false,
    showBadges: true,
    showExitMarkers: true,
    autopilotSensitivity: "Off",
    showDashboard: true,
  },
  priceActionConcepts: {
    internalStructure: "All",
    swingStructure: "All",
    showSwingHL: true,
    obShowLast: 5,
    showObMetrics: true,
    showBreakers: true,
    showFvg: true,
    showEqhl: true,
    showPremiumDiscount: true,
  },
  oscillatorMatrix: {
    showMoneyFlow: true,
    moneyFlowLength: 35,
    moneyFlowSmooth: 6,
    showHyperWave: true,
    hyperWaveLength: 7,
    signalLength: 3,
    divergenceSensitivity: 20,
    showDivergences: true,
    reversalFactor: 5,
    showReversals: true,
    showConfluence: true,
  },
  superTrend: {
    atrLength: 10,
    multiplier: 3,
  },
  macd: {
    fastLength: 12,
    slowLength: 26,
    signalLength: 9,
  },
  cvd: {
    anchor: "Month",
    style: "Histogram",
  },
  volumeBubbles: {
    thresholdMult: 1.4,
    maxRadius: 20,
  },
  msFibQuarters: {
    lookbackBars: 80,
    showBos: true,
    showChoch: true,
    showQuarterLevels: true,
  },
  nyOpens: {
    showNyOpen: true,
    showMidnightUtc: true,
    showSessionTint: true,
  },
  emaRibbon: {
    fastLength: 20,
    slowLength: 50,
    showCloudFill: true,
  },
  bollinger: {
    length: 20,
    mult: 2,
  },
  donchian: {
    length: 20,
  },
  sma200: {
    length: 200,
  },
  rsi: {
    length: 14,
  },
  vrvp: {
    bins: 24,
    showPoc: true,
  },
  keltner: {
    emaLength: 20,
    atrLength: 10,
    mult: 2,
  },
  ichimoku: {
    conversionLength: 9,
    baseLength: 26,
    spanBLength: 52,
  },
  parabolicSar: {
    step: 0.02,
    maxStep: 0.2,
  },
  stochastic: {
    kLength: 14,
    smoothK: 3,
    dLength: 3,
  },
  atrPane: {
    length: 14,
  },
  adxPane: {
    length: 14,
  },
  tradeLevels: {
    atrLength: 14,
    stopAtrMult: 1.25,
    tp1RR: 1,
    tp2RR: 2,
    tp3RR: 3,
    entryThreshold: 0.4,
    costR: 0.05,
    autoReenterOnExit: false,
    showWinRate: true,
    showHistoryMarks: true,
    showPriceOnLines: false,
  },
  properties: {
    maxBarsBack: 0,
    maxLinesCount: 500,
    maxLabelsCount: 50,
    maxBoxesCount: 50,
    calcBarsCount: 25000,
  },
};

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

export interface CustomPineScript {
  id: string;
  name: string;
  version: number;
  overlay: boolean;
  code: string;
  enabled: boolean;
  createdAt: number;
}

export interface ChartCellState {
  id: string;
  symbol: string;
  timeframe: Timeframe;
  chartStyle: ChartStyle;
  indicators: IndicatorConfig;
  hiddenIndicators?: Partial<Record<keyof IndicatorConfig, boolean>>;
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
