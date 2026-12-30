import { IndicatorConfig } from "@/types/trading";

export type VelaSection =
  | "favorites"
  | "my-scripts"
  | "bring-script"
  | "basic"
  | "order-flow"
  | "discover"
  | "toolkits"
  | "all-scripts"
  | "concepts"
  | `family:${string}`;

export type VelaPreviewTheme =
  | "ms-fib-quarters"
  | "ny-opens"
  | "choch-sweep"
  | "price-action-concepts"
  | "signals-overlays"
  | "oscillator-matrix"
  | "order-flow-cvd"
  | "volume-bubbles"
  | "supertrend"
  | "macd"
  | "vrvp"
  | "fvg"
  | "ema"
  | "bollinger"
  | "rsi";

export interface VelaCatalogItem {
  id: string;
  name: string;
  shortAlias?: string;
  indicatorKey: keyof IndicatorConfig;
  section: "toolkit" | "order-flow" | "basic" | "library";
  group: string; // e.g. "Indicator toolkits", "Backtesting toolkits", "Delta & trades", "Moving averages", "New releases", "More to explore", "All scripts"
  family: string; // one of the 17 Vela families
  date?: string; // e.g. "Dec 10, 2026"
  badge?: "New" | "Strategy" | "Toolkit" | "Own pane" | "On the chart";
  description: string;
  defaults?: string;
  preview?: VelaPreviewTheme;
  isNewRelease?: boolean;
  isMoreToExplore?: boolean;
}

export interface VelaConceptItem {
  id: string;
  name: string;
  aliases: string;
  scriptCount: number;
  family: string;
  indicatorKey: keyof IndicatorConfig;
  description: string;
}

export interface VelaFamilyDef {
  id: string;
  label: string;
  count: number;
}

export const VELA_FAMILIES: VelaFamilyDef[] = [
  { id: "Trend", label: "Trend", count: 147 },
  { id: "Momentum", label: "Momentum", count: 103 },
  { id: "Volatility", label: "Volatility", count: 62 },
  { id: "Volume & Flow", label: "Volume & Flow", count: 123 },
  { id: "Structure", label: "Structure", count: 89 },
  { id: "SMC / ICT", label: "SMC / ICT", count: 94 },
  { id: "Wyckoff", label: "Wyckoff", count: 15 },
  { id: "Elliott & Harmonics", label: "Elliott & Harmonics", count: 23 },
  { id: "Patterns", label: "Patterns", count: 65 },
  { id: "Levels", label: "Levels", count: 67 },
  { id: "Statistics", label: "Statistics", count: 63 },
  { id: "Machine Learning", label: "Machine Learning", count: 30 },
  { id: "Time & Sessions", label: "Time & Sessions", count: 44 },
  { id: "Sentiment & Breadth", label: "Sentiment & Breadth", count: 25 },
  { id: "Risk & Exits", label: "Risk & Exits", count: 20 },
  { id: "Meta", label: "Meta", count: 34 },
  { id: "Validation", label: "Validation", count: 3 },
];

export const VELA_TOOLKITS: VelaCatalogItem[] = [
  {
    id: "pac-toolkit",
    name: "Price Action Concepts™",
    shortAlias: "PAC [2.3.4]",
    indicatorKey: "priceActionConcepts",
    section: "toolkit",
    group: "Indicator toolkits",
    family: "SMC / ICT",
    date: "Oct 22, 2020",
    badge: "Toolkit",
    preview: "price-action-concepts",
    description:
      "Automates pure price action on any chart. Labels market structure (CHoCH, CHoCH+, BOS) in real time on internal and swing dimensions and draws Volumetric Order Blocks with buy/sell activity and Breaker Blocks. Imbalances (FVG), equal highs/lows, and Premium/Discount zones complete the toolkit.",
    defaults: "Internal: All · Swing: All · Volumetric OBs: 5 · FVG & EQH/EQL: On",
  },
  {
    id: "so-toolkit",
    name: "Signals & Overlays™",
    shortAlias: "S&O [7.3.4]",
    indicatorKey: "smartSignals",
    section: "toolkit",
    group: "Indicator toolkits",
    family: "Trend",
    date: "Apr 11, 2020",
    badge: "Toolkit",
    preview: "signals-overlays",
    description:
      "Flagship LuxAlgo signal toolkit. Generates Confirmation and Contrarian signals with exit marks and an ML Classifier, plus indicator overlays including Smart Trail, Reversal Zones, and Neo Cloud. TP/SL Points, candle coloring modes, and a live Dashboard report Trend Strength, Volatility, Squeeze, and Volume Sentiment.",
    defaults: "Signal Mode: Confirmation + Exits · Sensitivity: 12 · Smart Trail: 3",
  },
  {
    id: "osc-toolkit",
    name: "Oscillator Matrix™",
    shortAlias: "OSC [7.2.3]",
    indicatorKey: "oscillatorMatrix",
    section: "toolkit",
    group: "Indicator toolkits",
    family: "Momentum",
    date: "May 23, 2020",
    badge: "Toolkit",
    preview: "oscillator-matrix",
    description:
      "LuxAlgo oscillator toolkit in a dedicated 0–100 lower pane. The HyperWave adaptive oscillator carries a signal line, turning points, and real-time divergence detection. Smart Money Flow adds Overflow and dynamic thresholds, joined by reversal signals and Upper/Lower Confluence ribbons.",
    defaults: "Money Flow: 35 / 6 · HyperWave: 7 / SMA 3 · Reversal Factor: 5",
  },
  {
    id: "backtester-pac",
    name: "Backtester (PAC)",
    shortAlias: "Strategy · PAC",
    indicatorKey: "priceActionConcepts",
    section: "toolkit",
    group: "Backtesting toolkits",
    family: "SMC / ICT",
    date: "Nov 21, 2023",
    badge: "Strategy",
    preview: "price-action-concepts",
    description:
      "Strategy script converting Price Action Concepts™ features into testable rules (market structure events, order block interactions, imbalance mitigations) using the Step & Match algorithm and TP/SL controls.",
  },
  {
    id: "backtester-so",
    name: "Model · Real-Data Entry / TP / SL",
    shortAlias: "Model · RDA",
    indicatorKey: "tradeLevels",
    section: "toolkit",
    group: "Backtesting toolkits",
    family: "Trend",
    date: "Dec 21, 2026",
    badge: "Strategy",
    preview: "signals-overlays",
    description:
      "Causal, instrument-agnostic real-data model. Scores every closed candle from EMA trend, slope, RSI momentum and a prior-bar breakout, fills at the next candle open, and manages a 3-way scale-out with breakeven and TP1 stop progression. Models round-trip cost and resolves same-candle stop/target ambiguity conservatively.",
  },
  {
    id: "backtester-osc",
    name: "Backtester (OSC)",
    shortAlias: "Strategy · OSC",
    indicatorKey: "oscillatorMatrix",
    section: "toolkit",
    group: "Backtesting toolkits",
    family: "Momentum",
    date: "Nov 21, 2023",
    badge: "Strategy",
    preview: "oscillator-matrix",
    description:
      "Strategy script building testable strategies from Oscillator Matrix™ components (HyperWave, Smart Money Flow, Overflow, reversal signals, divergences, confluence) via Step & Match.",
  },
];

export const VELA_ORDER_FLOW: VelaCatalogItem[] = [
  // Delta & trades (6)
  {
    id: "of-bar-stats",
    name: "Bar Stats",
    indicatorKey: "cvd",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    preview: "order-flow-cvd",
    description: "Table of per-bar volume, delta, buy/sell volume, and optional trade counts.",
  },
  {
    id: "of-ctcd",
    name: "Cumulative Trade Count Delta",
    shortAlias: "CTCD",
    indicatorKey: "cvd",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    preview: "order-flow-cvd",
    description: "Running total of buy trades minus sell trades.",
    defaults: "Anchor: Day · Style: Candles",
  },
  {
    id: "of-cvd",
    name: "Cumulative Volume Delta",
    shortAlias: "CVD",
    indicatorKey: "cvd",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    preview: "order-flow-cvd",
    description: "Running total of buy volume minus sell volume.",
    defaults: "Mode: Total · Anchor: Month · Style: Candles",
  },
  {
    id: "of-trade-count",
    name: "Trade Count",
    indicatorKey: "volume",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    description: "Number of executed trades in each bar as a histogram.",
  },
  {
    id: "of-trade-count-delta",
    name: "Trade Count Delta",
    indicatorKey: "cvd",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    preview: "order-flow-cvd",
    description: "Number of buy trades minus sell trades in each bar as a histogram.",
  },
  {
    id: "of-volume-delta",
    name: "Volume Delta",
    indicatorKey: "cvd",
    section: "order-flow",
    group: "Delta & trades",
    family: "Volume & Flow",
    badge: "Own pane",
    preview: "order-flow-cvd",
    description: "Aggressive buy volume minus sell volume per bar as a histogram.",
    defaults: "Mode: Total",
  },
  // Volume profile (4)
  {
    id: "of-rolling-vp",
    name: "Rolling Volume Profile",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Volume profile",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Buy/sell volume by price over latest bars with POC and value area.",
    defaults: "Bars: 100 · Rows: 24 · Width %: 30 · Value area %: 70",
  },
  {
    id: "of-session-vp",
    name: "Session Volume Profile",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Volume profile",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Buy/sell volume by price per session with POC and value area.",
    defaults: "Session: Day · Trading hours: All day · Rows: 24 · Width %: 30",
  },
  {
    id: "of-tpo",
    name: "Time Price Opportunity",
    shortAlias: "TPO",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Volume profile",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Market profile per session with lettered time blocks and value area.",
    defaults: "Session: Day · Block interval: 30m · Row size: Auto",
  },
  {
    id: "of-vrvp",
    name: "Visible Range Volume Profile",
    shortAlias: "VRVP",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Volume profile",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Volume by price for visible bars at the right edge with Point of Control (POC).",
    defaults: "Rows: 24 · Width %: 30 · Value area %: 70",
  },
  // Volume tails (4)
  {
    id: "of-fixed-tails",
    name: "Fixed Range Volume Tails",
    indicatorKey: "orderBlocks",
    section: "order-flow",
    group: "Volume tails",
    family: "Volume & Flow",
    badge: "On the chart",
    description: "Supply/demand zones at chosen range's top/bottom.",
    defaults: "Threshold %: 10 · Resolution: 50",
  },
  {
    id: "of-rolling-tails",
    name: "Rolling Volume Tails",
    indicatorKey: "orderBlocks",
    section: "order-flow",
    group: "Volume tails",
    family: "Volume & Flow",
    badge: "On the chart",
    description: "Supply/demand zones over latest bars.",
    defaults: "Bars: 100 · Threshold %: 10 · Resolution: 50",
  },
  {
    id: "of-session-tails",
    name: "Session Volume Tails",
    indicatorKey: "orderBlocks",
    section: "order-flow",
    group: "Volume tails",
    family: "Volume & Flow",
    badge: "On the chart",
    description: "Supply/demand zones at each session's high/low.",
    defaults: "Session: Day · Threshold %: 10 · Resolution: 50",
  },
  {
    id: "of-vr-tails",
    name: "Visible Range Volume Tails",
    indicatorKey: "orderBlocks",
    section: "order-flow",
    group: "Volume tails",
    family: "Volume & Flow",
    badge: "On the chart",
    description: "Supply/demand zones across the visible range.",
    defaults: "Threshold %: 10 · Resolution: 50",
  },
  // Footprint (2)
  {
    id: "of-footprint",
    name: "Footprint",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Footprint",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Sell and buy volume at each price inside every bar.",
    defaults: "Volume Min/Max: 0 · Bid Min/Max: 0 · Ask Min/Max: 0",
  },
  {
    id: "of-vr-footprint",
    name: "Visible Range Footprint",
    shortAlias: "VR FP",
    indicatorKey: "vrvp",
    section: "order-flow",
    group: "Footprint",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "vrvp",
    description: "Sell and buy volume by price across visible bars as a single column at chart edge.",
    defaults: "Volume/Bid/Ask Min/Max: 0",
  },
  // Large trades (1)
  {
    id: "of-volume-bubbles",
    name: "Volume Bubbles",
    indicatorKey: "volumeBubbles",
    section: "order-flow",
    group: "Large trades",
    family: "Volume & Flow",
    badge: "On the chart",
    preview: "volume-bubbles",
    description:
      "Circles at prices in each bar where most volume traded, sized by volume and colored by buyer/seller dominance.",
    defaults: "Threshold: 1.4σ · Max Radius: 20px",
  },
];

// Real 111 Vela Basic Built-In Indicators across all 10 exact subcategories
interface RawBasicDef {
  group: string;
  family: string;
  indicatorKey: keyof IndicatorConfig;
  badge?: "Own pane" | "On the chart";
  items: [string, string?][]; // [name, optional shortAlias]
}

const RAW_BASIC_GROUPS: RawBasicDef[] = [
  {
    group: "Moving averages",
    family: "Trend",
    indicatorKey: "emaRibbon",
    badge: "On the chart",
    items: [
      ["Exponential Moving Average", "EMA"],
      ["Moving Average", "MA"],
      ["Simple Moving Average", "SMA"],
      ["Smoothed Moving Average", "RMA"],
      ["TRAMA"],
      ["Variable Index Dynamic Average", "VIDYA"],
      ["Zero-Lag Exponential Moving Average", "ZLEMA"],
    ],
  },
  {
    group: "Bands & channels",
    family: "Volatility",
    indicatorKey: "bollinger",
    badge: "On the chart",
    items: [
      ["Bollinger Bands", "BB"],
      ["Bollinger Bands %B", "%B"],
      ["Donchian Channels", "DC"],
      ["Keltner Channels", "KC"],
      ["Moving Average Envelope", "MA Env"],
      ["Predictive Ranges"],
    ],
  },
  {
    group: "Trend & stops",
    family: "Trend",
    indicatorKey: "superTrend",
    badge: "On the chart",
    items: [
      ["Chande Kroll Stop", "CKS"],
      ["Chandelier Exit", "CE"],
      ["Parabolic SAR", "SAR"],
      ["SuperTrend"],
      ["Williams Alligator", "Alligator"],
    ],
  },
  {
    group: "Momentum",
    family: "Momentum",
    indicatorKey: "rsi",
    badge: "Own pane",
    items: [
      ["Awesome Oscillator", "AO"],
      ["Balance of Power", "BOP"],
      ["Chande Momentum Oscillator", "CMO"],
      ["Commodity Channel Index", "CCI"],
      ["Connors RSI", "CRSI"],
      ["Coppock Curve", "Coppock"],
      ["Detrended Price Oscillator", "DPO"],
      ["Elder Ray"],
      ["Fisher Transform", "Fisher"],
      ["Know Sure Thing", "KST"],
      ["MACD"],
      ["Percentage Price Oscillator", "PPO"],
      ["Rate of Change", "ROC"],
      ["Relative Strength Index", "RSI"],
      ["Relative Vigor Index", "RVGI"],
      ["Schaff Trend Cycle"],
      ["SMI Ergodic Oscillator", "SMIE"],
      ["Stochastic", "Stoch"],
      ["Stochastic RSI", "Stoch RSI"],
      ["TRIX"],
      ["True Strength Index", "TSI"],
      ["Ultimate Oscillator", "UO"],
      ["Williams %R", "%R"],
    ],
  },
  {
    group: "Trend strength",
    family: "Trend",
    indicatorKey: "adxPane",
    badge: "Own pane",
    items: [
      ["Aroon"],
      ["Average Directional Index", "ADX"],
      ["Choppiness Index", "CHOP"],
      ["Gator Oscillator"],
      ["Vortex Indicator", "VI"],
    ],
  },
  {
    group: "Volatility",
    family: "Volatility",
    indicatorKey: "atrPane",
    badge: "Own pane",
    items: [
      ["Average True Range", "ATR"],
      ["Bollinger Bands Width", "BandWidth"],
      ["Chaikin Volatility", "CHV"],
      ["Historical Volatility", "HV"],
      ["Mass Index", "MI"],
      ["Relative Volatility Index", "RVI"],
      ["Squeeze Index"],
      ["Standard Deviation", "StdDev"],
      ["TTM Squeeze"],
      ["Ulcer Index"],
    ],
  },
  {
    group: "Volume",
    family: "Volume & Flow",
    indicatorKey: "volume",
    badge: "Own pane",
    items: [
      ["Accumulation / Distribution", "A/D"],
      ["Chaikin Money Flow", "CMF"],
      ["Chaikin Oscillator", "Chaikin Osc"],
      ["Ease of Movement", "EOM"],
      ["Force Index", "FI"],
      ["Intraday Intensity"],
      ["Klinger Oscillator", "KVO"],
      ["Money Flow Index", "MFI"],
      ["Negative Volume Index"],
      ["On Balance Volume", "OBV"],
      ["Percentage Volume Oscillator", "PVO"],
      ["Positive Volume Index"],
      ["Price Volume Trend", "PVT"],
      ["Volume"],
      ["Volume Flow Indicator"],
      ["Volume Oscillator", "Vol Osc"],
    ],
  },
  {
    group: "Levels & structure",
    family: "Levels",
    indicatorKey: "pivots",
    badge: "On the chart",
    items: [
      ["52-Week High/Low", "52W H/L"],
      ["Pivot Points Standard", "Pivots"],
      ["Volume Weighted Average Price", "VWAP"],
      ["Williams Fractal", "Fractals"],
      ["ZigZag"],
    ],
  },
  {
    group: "Statistics",
    family: "Statistics",
    indicatorKey: "rsi",
    badge: "Own pane",
    items: [["Correlation Coefficient"]],
  },
  {
    group: "Other",
    family: "Trend",
    indicatorKey: "emaRibbon",
    badge: "On the chart",
    items: [
      ["Accelerator Oscillator", "AC"],
      ["Accumulative Swing Index"],
      ["Advance/Decline"],
      ["Average Price"],
      ["Chop Zone"],
      ["Correlation - Log"],
      ["Correlation Coefficient", "CC"],
      ["EMA Cross"],
      ["Guppy Multiple Moving Average", "GMMA"],
      ["Ichimoku Cloud", "Ichimoku"],
      ["Journal trades"],
      ["Least Squares Moving Average", "LSMA"],
      ["Linear Regression Slope", "LRS"],
      ["MA Cross"],
      ["MA with EMA Cross", "MA/EMA Cross"],
      ["Majority Rule"],
      ["Median Price"],
      ["Momentum", "Mom"],
      ["Moving Average Channel", "MAC"],
      ["Moving Average Double", "MA Double"],
      ["Moving Average Multiple", "MA Multiple"],
      ["Moving Average Triple", "MA Triple"],
      ["Net Volume"],
      ["Rank Correlation Index", "RCI"],
      ["Standard Error", "StdErr"],
      ["Standard Error Bands", "SEB"],
      ["Trading"],
      ["Trend Strength Index"],
      ["Typical Price"],
      ["Volatility Close-to-Close"],
      ["Volatility Index"],
      ["Volatility O-H-L-C"],
      ["Volatility Zero Trend Close-to-Close"],
    ],
  },
];

function resolveBasicIndicatorKey(name: string, fallback: keyof IndicatorConfig): keyof IndicatorConfig {
  const n = name.toLowerCase();
  if (n.includes("simple moving average")) return "sma200";
  if (n.includes("donchian")) return "donchian";
  if (n.includes("keltner")) return "keltner";
  if (n.includes("ichimoku")) return "ichimoku";
  if (n.includes("parabolic sar")) return "parabolicSar";
  if (n.includes("stochastic") || n.includes("williams %r") || n.includes("commodity channel")) return "stochastic";
  if (n.includes("average true range") || n.includes("historical volatility") || n.includes("standard deviation") || n.includes("volatility") || n.includes("bandwidth")) return "atrPane";
  if (n.includes("directional index") || n.includes("aroon") || n.includes("vortex") || n.includes("choppiness")) return "adxPane";
  if (n.includes("macd") || n.includes("percentage price oscillator") || n.includes("awesome oscillator")) return "macd";
  if (n.includes("vwap") || n.includes("volume weighted average")) return "vwap";
  if (n.includes("volume") && !n.includes("weighted")) return "volume";
  if (n.includes("supertrend") || n.includes("chandelier") || n.includes("chande kroll")) return "superTrend";
  if (n.includes("pivot") || n.includes("52-week")) return "pivots";
  if (n.includes("fractal") || n.includes("zigzag")) return "priceActionConcepts";
  if (n.includes("bollinger")) return "bollinger";
  return fallback;
}

export const VELA_BASIC_INDICATORS: VelaCatalogItem[] = RAW_BASIC_GROUPS.flatMap((grp) =>
  grp.items.map(([name, alias], idx) => ({
    id: `basic-${grp.group.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${idx}`,
    name,
    shortAlias: alias,
    indicatorKey: resolveBasicIndicatorKey(name, grp.indicatorKey),
    section: "basic" as const,
    group: grp.group,
    family: grp.family,
    badge: name === "Volume" ? ("On the chart" as const) : grp.badge,
    description: `Built-in Vela ${grp.group.toLowerCase()} indicator${alias ? ` (${alias})` : ""}. Computes real-time values directly from live OHLCV market candles.`,
  }))
);

// Real newest Vela Library Scripts (Discover New Releases + More to Explore + Top 60 All Scripts)
export const VELA_LIBRARY_SCRIPTS: VelaCatalogItem[] = [
  // New releases (3)
  {
    id: "lib-ms-fib-quarters",
    name: "MS Fib Quarters",
    indicatorKey: "msFibQuarters",
    section: "library",
    group: "New releases",
    family: "Structure",
    date: "Dec 10, 2026",
    badge: "New",
    preview: "ms-fib-quarters",
    isNewRelease: true,
    description:
      "Identifies market structure breaks (BOS and CHoCH) to automatically plot Fibonacci quarter zones (25%, 50%, 75% levels based on opposing candles or leg extremes), with mitigation tracking and extension settings.",
  },
  {
    id: "lib-ny-opens",
    name: "NY Opens",
    indicatorKey: "nyOpens",
    section: "library",
    group: "New releases",
    family: "Time & Sessions",
    date: "Dec 8, 2026",
    badge: "New",
    preview: "ny-opens",
    isNewRelease: true,
    description:
      "Tracks critical price levels based on key New York market opening times (including midnight and early morning sessions) with historical volatility and session probability analysis for touching those levels.",
  },
  {
    id: "lib-choch-sweep",
    name: "CHoCH Sweep",
    indicatorKey: "chochSweep",
    section: "library",
    group: "New releases",
    family: "SMC / ICT",
    date: "Dec 2, 2026",
    badge: "New",
    preview: "choch-sweep",
    isNewRelease: true,
    description:
      "Detects CHoCH changes in market trend direction combined with liquidity sweep patterns, plus configurable ATR-based stop loss and take profit levels.",
  },
  // More to explore (6 real Vela Discover items)
  {
    id: "lib-lead-lag-triggers",
    name: "Lead-lag Instrument Triggers",
    indicatorKey: "smartSignals",
    section: "library",
    group: "More to explore",
    family: "Meta",
    date: "May 28, 2026",
    preview: "signals-overlays",
    isMoreToExplore: true,
    description:
      "Detects cross-instrument lead-lag momentum triggers to anticipate directional continuation and sweep reversals ahead of lagging peers.",
  },
  {
    id: "lib-rsi-failure-swing",
    name: "RSI Failure Swing",
    indicatorKey: "rsi",
    section: "library",
    group: "More to explore",
    family: "Momentum",
    date: "Jun 24, 2026",
    preview: "rsi",
    isMoreToExplore: true,
    description:
      "Identifies classic Wilder RSI failure swings in overbought and oversold zones without requiring price divergence confirmation.",
  },
  {
    id: "lib-930-fib-breakout",
    name: "9:30 AM 15m Fib Breakout",
    indicatorKey: "msFibQuarters",
    section: "library",
    group: "More to explore",
    family: "Time & Sessions",
    date: "Jun 22, 2026",
    preview: "ms-fib-quarters",
    isMoreToExplore: true,
    description:
      "Captures the opening 9:30 AM ET 15-minute range and projects Fibonacci breakout extension targets and retest zones.",
  },
  {
    id: "lib-jump-detection",
    name: "Jump Detection",
    indicatorKey: "bollinger",
    section: "library",
    group: "More to explore",
    family: "Volatility",
    date: "Jun 22, 2026",
    preview: "bollinger",
    isMoreToExplore: true,
    description:
      "Flags statistically significant price volatility jumps using realized range vs. bi-power variation thresholds.",
  },
  {
    id: "lib-wyckoff-spring",
    name: "Spring",
    indicatorKey: "chochSweep",
    section: "library",
    group: "More to explore",
    family: "Wyckoff",
    date: "Jun 17, 2026",
    preview: "choch-sweep",
    isMoreToExplore: true,
    description:
      "Automates Wyckoff Spring and Upthrust detection where price sweeps trading-range support/resistance and reclaims structure on expanding volume.",
  },
  {
    id: "lib-lead-lag-detection",
    name: "Lead-lag Detection",
    indicatorKey: "oscillatorMatrix",
    section: "library",
    group: "More to explore",
    family: "Statistics",
    date: "Jun 6, 2026",
    preview: "oscillator-matrix",
    isMoreToExplore: true,
    description:
      "Quantifies rolling cross-correlation lag structure and regime momentum shifts in a normalized oscillator.",
  },
  // Top real All Scripts from Vela Library (Nov 2026 -> Jul 2026)
  {
    id: "lib-multi-day-vp-vwap",
    name: "Multi-Day Volume Profile Vwap",
    indicatorKey: "vwap",
    section: "library",
    group: "All scripts",
    family: "Volume & Flow",
    date: "Nov 30, 2026",
    description: "Combines multi-session Volume Profile value areas with anchored VWAP bands to highlight institutional fair value.",
  },
  {
    id: "lib-nq-es-weekday-prob",
    name: "NQ/ES - Week Day Probability",
    indicatorKey: "nyOpens",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Nov 23, 2026",
    description: "Computes day-of-week directional bias and session high/low sweep probabilities across New York & London windows.",
  },
  {
    id: "lib-10am-open-key-levels",
    name: "10am Open Key Levels",
    indicatorKey: "nyOpens",
    section: "library",
    group: "All scripts",
    family: "Levels",
    date: "Nov 3, 2026",
    description: "Marks the 10:00 AM ET institutional silver-bullet key open levels and intraday liquidity draws.",
  },
  {
    id: "lib-929-fair-price-reversal",
    name: "9:29 ET Fair Price Reversal",
    indicatorKey: "tradeLevels",
    section: "library",
    group: "All scripts",
    family: "Trend",
    date: "Oct 27, 2026",
    description: "Detects opening bell deviations from fair value and plots reversion entry, stop loss, and take profit targets.",
  },
  {
    id: "lib-valid-bos-pullback",
    name: "Valid BOS Pullback",
    indicatorKey: "priceActionConcepts",
    section: "library",
    group: "All scripts",
    family: "Structure",
    date: "Oct 7, 2026",
    description: "Filters genuine Break of Structure impulses and highlights high-probability discount/premium pullback zones.",
  },
  {
    id: "lib-displacement-sweep",
    name: "Displacement Sweep Reversal",
    indicatorKey: "chochSweep",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Oct 5, 2026",
    description: "Identifies stop-run sweeps immediately followed by strong displacement candles and Fair Value Gap creation.",
  },
  {
    id: "lib-st-ob-rejections",
    name: "Order Blocks · OB + CHoCH Confirmation",
    indicatorKey: "orderBlocks",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Dec 21, 2026",
    description:
      "Marks real supply/demand Order Blocks and only validates a BUY/SELL after touch, rejection wick, engulfing candle and CHoCH. Plots Entry, SL beyond the OB and prior-swing TP; a close through the OB invalidates the idea.",
  },
  {
    id: "lib-structure-vp-setups",
    name: "Structure Volume Profile Setups",
    indicatorKey: "vrvp",
    section: "library",
    group: "All scripts",
    family: "Volume & Flow",
    date: "Oct 1, 2026",
    description: "Aligns market structure breaks with High Volume Nodes (HVN) and Point of Control shifts.",
  },
  {
    id: "lib-amd-poc-setup",
    name: "AMD POC Trade Setup",
    indicatorKey: "tradeLevels",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Sep 23, 2026",
    description: "Maps Accumulation, Manipulation, and Distribution (Power of 3) around the session Point of Control.",
  },
  {
    id: "lib-volatility-breakout",
    name: "Volatility Breakout",
    indicatorKey: "donchian",
    section: "library",
    group: "All scripts",
    family: "Volatility",
    date: "Sep 22, 2026",
    description: "Adaptive range compression and volatility expansion breakout channels with trailing stops.",
  },
  {
    id: "lib-spike-rules",
    name: "Spike Rules",
    indicatorKey: "volumeBubbles",
    section: "library",
    group: "All scripts",
    family: "Volume & Flow",
    date: "Sep 17, 2026",
    description: "Marks anomalous institutional volume spikes and absorption bars directly on the price chart.",
  },
  {
    id: "lib-arima-forecasts",
    name: "ARIMA Forecasts",
    indicatorKey: "emaRibbon",
    section: "library",
    group: "All scripts",
    family: "Statistics",
    date: "Sep 16, 2026",
    description: "Autoregressive trend smoothing and forward confidence bands modeled from recent return autocorrelation.",
  },
  {
    id: "lib-no-wick-retest",
    name: "No-Wick Retest Levels",
    indicatorKey: "pivots",
    section: "library",
    group: "All scripts",
    family: "Trend",
    date: "Sep 9, 2026",
    description: "Tracks institutional Marubozu / no-wick candle opens as unmitigated retest magnets.",
  },
  {
    id: "lib-asia-sweep-reversals",
    name: "Asia Sweep Reversals",
    indicatorKey: "nyOpens",
    section: "library",
    group: "All scripts",
    family: "Time & Sessions",
    date: "Aug 26, 2026",
    description: "Detects London/NY sweeps of Asian session highs and lows followed by structural shift reversals.",
  },
  {
    id: "lib-value-area-reversion",
    name: "Value Area Reversion Signals",
    indicatorKey: "vrvp",
    section: "library",
    group: "All scripts",
    family: "Volume & Flow",
    date: "Aug 18, 2026",
    description: "Triggers mean-reversion signals when price re-enters the 70% Value Area after a failed auction outside VAH/VAL.",
  },
  {
    id: "lib-eqh-eql-fvg",
    name: "EQH/EQL FVG Breakouts",
    indicatorKey: "autoFvg",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Aug 17, 2026",
    description: "Pairs Equal Highs/Lows liquidity pools with Fair Value Gap breakout confirmation.",
  },
  {
    id: "lib-htf-stoch-buckets",
    name: "Higher Timeframe Stochastic Buckets",
    indicatorKey: "oscillatorMatrix",
    section: "library",
    group: "All scripts",
    family: "Momentum",
    date: "Aug 17, 2026",
    description: "Displays higher-timeframe momentum regimes and overbought/oversold confluence buckets.",
  },
  {
    id: "lib-adr",
    name: "Average Daily Range",
    indicatorKey: "pivots",
    section: "library",
    group: "All scripts",
    family: "Volatility",
    date: "Aug 12, 2026",
    description: "Projects daily high/low exhaustion levels based on rolling Average Daily Range (ADR).",
  },
  {
    id: "lib-mss-sweeps",
    name: "MSS Sweeps",
    indicatorKey: "chochSweep",
    section: "library",
    group: "All scripts",
    family: "Structure",
    date: "Aug 12, 2026",
    description: "Highlights Market Structure Shifts triggered right after sweeping internal swing liquidity.",
  },
  {
    id: "lib-pdhl-fvg-crt",
    name: "PDH/L FVG (CRT)",
    indicatorKey: "autoFvg",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Aug 11, 2026",
    description: "Combines Previous Day High/Low sweeps with Candle Range Theory (CRT) Fair Value Gaps.",
  },
  {
    id: "lib-universal-backtester",
    name: "Universal Signal Backtester",
    indicatorKey: "tradeLevels",
    section: "library",
    group: "All scripts",
    family: "Meta",
    date: "Aug 6, 2026",
    description: "Evaluates signal entries with automated multi-tier TP1–TP3 and Stop Loss risk-reward tracking.",
  },
  {
    id: "lib-ltf-momentum-proj",
    name: "LTF Momentum Projection",
    indicatorKey: "macd",
    section: "library",
    group: "All scripts",
    family: "Momentum",
    date: "Aug 4, 2026",
    description: "Projects lower-timeframe momentum acceleration and histogram exhaustion.",
  },
  {
    id: "lib-rsi-regime-filter",
    name: "RSI Regime Filter",
    indicatorKey: "rsi",
    section: "library",
    group: "All scripts",
    family: "Momentum",
    date: "Aug 4, 2026",
    description: "Classifies bull/bear momentum regimes using dynamic RSI threshold bands.",
  },
  {
    id: "lib-elder-safezone-stop",
    name: "Elder SafeZone Stop",
    indicatorKey: "superTrend",
    section: "library",
    group: "All scripts",
    family: "Risk & Exits",
    date: "Jul 29, 2026",
    description: "Adaptive noise-filtered trailing stop engineered to protect open trend profits.",
  },
  {
    id: "lib-truncation",
    name: "Truncation",
    indicatorKey: "msFibQuarters",
    section: "library",
    group: "All scripts",
    family: "Elliott & Harmonics",
    date: "Jul 29, 2026",
    description: "Identifies Elliott fifth-wave truncations and Fibonacci retracement exhaustion levels.",
  },
  {
    id: "lib-session-sweep-ifvg",
    name: "Session Sweep & iFVG RR",
    indicatorKey: "autoFvg",
    section: "library",
    group: "All scripts",
    family: "SMC / ICT",
    date: "Jul 27, 2026",
    description: "Maps session liquidity sweeps into Inverted Fair Value Gap (iFVG) risk-reward trade setups.",
  },
  {
    id: "lib-dtw-similarity",
    name: "Dynamic Time Warping Similarity",
    indicatorKey: "smartSignals",
    section: "library",
    group: "All scripts",
    family: "Machine Learning",
    date: "Jul 22, 2026",
    description: "Matches live price trajectories against historical pattern analogs using dynamic time warping distance.",
  },
  {
    id: "lib-htf-swing-signals",
    name: "HTF Swing Structure Signals",
    indicatorKey: "priceActionConcepts",
    section: "library",
    group: "All scripts",
    family: "Structure",
    date: "Jul 22, 2026",
    description: "Tracks higher-timeframe swing BOS/CHoCH structure breaks and directional continuation entries.",
  },
  {
    id: "lib-ms-fib-zones-rr",
    name: "Market Structure & Fibonacci Zones + RR",
    indicatorKey: "msFibQuarters",
    section: "library",
    group: "All scripts",
    family: "Structure",
    date: "Jul 6, 2026",
    description: "Plots BOS/CHoCH legs with Optimal Trade Entry (OTE) Fibonacci zones and R:R target levels.",
  },
];

export const VELA_CONCEPTS: VelaConceptItem[] = [
  {
    id: "con-fvg",
    name: "Fair Value Gap",
    aliases: "FVG · imbalance · inefficiency",
    scriptCount: 33,
    family: "SMC / ICT",
    indicatorKey: "autoFvg",
    description: "3-candle price delivery imbalance where wicks leave an unfilled gap that often acts as a magnet or retest zone.",
  },
  {
    id: "con-vp",
    name: "Volume Profile",
    aliases: "fixed range · visible range · session",
    scriptCount: 30,
    family: "Volume & Flow",
    indicatorKey: "vrvp",
    description: "Horizontal histogram of traded volume at each price level highlighting Point of Control (POC) and Value Area.",
  },
  {
    id: "con-swing-hl",
    name: "Swing High/low",
    aliases: "Swing grammar",
    scriptCount: 23,
    family: "Structure",
    indicatorKey: "priceActionConcepts",
    description: "Pivot extrema that define external and internal market structure boundaries.",
  },
  {
    id: "con-breakout",
    name: "Breakout",
    aliases: "Trend events",
    scriptCount: 21,
    family: "Trend",
    indicatorKey: "donchian",
    description: "Decisive close outside a consolidation range or channel boundary signaling range expansion.",
  },
  {
    id: "con-bos",
    name: "Break of Structure",
    aliases: "Structure events",
    scriptCount: 20,
    family: "Structure",
    indicatorKey: "priceActionConcepts",
    description: "Continuation break beyond a prior swing high in an uptrend or prior swing low in a downtrend.",
  },
  {
    id: "con-sweep",
    name: "Liquidity Sweep",
    aliases: "grab · purge · stop hunt",
    scriptCount: 20,
    family: "SMC / ICT",
    indicatorKey: "chochSweep",
    description: "Price wicks past resting liquidity above highs or below lows before rapidly reversing back inside range.",
  },
  {
    id: "con-choch",
    name: "Change of Character",
    aliases: "CHoCH+ · market structure shift/MSS",
    scriptCount: 19,
    family: "SMC / ICT",
    indicatorKey: "chochSweep",
    description: "First counter-trend break of a key internal/swing pivot signaling a potential trend reversal.",
  },
  {
    id: "con-sr-zone",
    name: "S/R Zone",
    aliases: "Horizontal S/R",
    scriptCount: 19,
    family: "Levels",
    indicatorKey: "pivots",
    description: "Horizontal price zones where historical supply or demand repeatedly halted directional movement.",
  },
  {
    id: "con-swing-grammar",
    name: "Swing Structure Grammar",
    aliases: "HH/HL/LH/LL · uptrend/downtrend/range definitions",
    scriptCount: 16,
    family: "Structure",
    indicatorKey: "priceActionConcepts",
    description: "Formal classification of Higher Highs, Higher Lows, Lower Highs, and Lower Lows.",
  },
  {
    id: "con-rsi",
    name: "RSI",
    aliases: "Cutler's RSI · smoothed variants",
    scriptCount: 14,
    family: "Momentum",
    indicatorKey: "rsi",
    description: "Bounded 0–100 momentum oscillator comparing average up-closes against down-closes.",
  },
  {
    id: "con-liq-pool",
    name: "Liquidity Pool",
    aliases: "Liquidity concepts",
    scriptCount: 13,
    family: "SMC / ICT",
    indicatorKey: "priceActionConcepts",
    description: "Clusters of resting stop orders concentrated near Equal Highs (EQH), Equal Lows (EQL), and session extrema.",
  },
  {
    id: "con-supertrend",
    name: "Supertrend",
    aliases: "Trend-following systems",
    scriptCount: 11,
    family: "Trend",
    indicatorKey: "superTrend",
    description: "ATR-multiplied trailing trend line that flips dynamically between bullish support and bearish resistance.",
  },
  {
    id: "con-hvn-lvn",
    name: "High/low-volume Nodes",
    aliases: "HVN · LVN · volume shelf",
    scriptCount: 11,
    family: "Volume & Flow",
    indicatorKey: "vrvp",
    description: "Volume Profile peaks (acceptance / magnets) and valleys (rejection / rapid price travel).",
  },
  {
    id: "con-vol-delta",
    name: "Volume Delta",
    aliases: "per-bar delta · delta flip · max/min delta",
    scriptCount: 11,
    family: "Volume & Flow",
    indicatorKey: "cvd",
    description: "Net difference between aggressive buying volume and aggressive selling volume per bar.",
  },
  {
    id: "con-ob",
    name: "Bullish/bearish Order Block",
    aliases: "Order blocks",
    scriptCount: 10,
    family: "SMC / ICT",
    indicatorKey: "orderBlocks",
    description: "Last opposing institutional footprint candle prior to a strong displacement break of structure.",
  },
  {
    id: "con-sessions",
    name: "Trading Sessions",
    aliases: "Sydney/Tokyo/London/New York · overlaps",
    scriptCount: 10,
    family: "Time & Sessions",
    indicatorKey: "nyOpens",
    description: "Session open anchors and killzone windows across global FX, commodities, and equity markets.",
  },
  {
    id: "con-fib-retrace",
    name: "Fib Retracement",
    aliases: "anchor-selection rules",
    scriptCount: 8,
    family: "Structure",
    indicatorKey: "msFibQuarters",
    description: "Proportional retracement levels (25%, 50%, 75%) anchored to active structural swing legs.",
  },
];

export const ALL_VELA_CATALOG_ITEMS: VelaCatalogItem[] = [
  ...VELA_TOOLKITS,
  ...VELA_LIBRARY_SCRIPTS,
  ...VELA_ORDER_FLOW,
  ...VELA_BASIC_INDICATORS,
];
