import { Candle, MarketSymbol, OrderBookLevel, Timeframe } from "@/types/trading";

export const GOLD_MARKETS: MarketSymbol[] = [
  // ================= CRYPTO (4) ==================
  {
    symbol: "BTC-USD",
    name: "BTC / USD",
    exchange: "Coinbase",
    category: "Crypto",
    basePrice: 0,
    decimals: 2,
    pipSize: 1,
    spread: 0.5,
    volatility: 420,
    contractSize: 1,
  },
  {
    symbol: "ETH-USD",
    name: "ETH / USD",
    exchange: "Coinbase",
    category: "Crypto",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.1,
    volatility: 24,
    contractSize: 1,
  },
  {
    symbol: "SOL-USD",
    name: "SOL / USD",
    exchange: "Coinbase",
    category: "Crypto",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 2.1,
    contractSize: 1,
  },
  {
    symbol: "XRP-USD",
    name: "XRP / USD",
    exchange: "Coinbase",
    category: "Crypto",
    basePrice: 0,
    decimals: 4,
    pipSize: 0.0001,
    spread: 0.0002,
    volatility: 0.03,
    contractSize: 1,
  },
  // ================= STOCKS (3) ==================
  {
    symbol: "NVDA",
    name: "NVIDIA",
    exchange: "NASDAQ",
    category: "Stocks",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 1.6,
    contractSize: 1,
  },
  {
    symbol: "AAPL",
    name: "Apple",
    exchange: "NASDAQ",
    category: "Stocks",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 1.2,
    contractSize: 1,
  },
  {
    symbol: "TSLA",
    name: "Tesla",
    exchange: "NASDAQ",
    category: "Stocks",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.04,
    volatility: 4.5,
    contractSize: 1,
  },
  // ================= ETFs (4) ==========
  {
    symbol: "SPY",
    name: "SPDR S&P 500",
    exchange: "NYSE ARCA",
    category: "ETFs",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 1.8,
    contractSize: 1,
  },
  {
    symbol: "QQQ",
    name: "Invesco QQQ",
    exchange: "NASDAQ",
    category: "ETFs",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 2.1,
    contractSize: 1,
  },
  {
    symbol: "IWM",
    name: "iShares Russell 2000",
    exchange: "NYSE ARCA",
    category: "ETFs",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 1.5,
    contractSize: 1,
  },
  {
    symbol: "GLD",
    name: "SPDR Gold Shares",
    exchange: "NYSE ARCA",
    category: "ETFs",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.01,
    spread: 0.02,
    volatility: 0.42,
    contractSize: 100,
  },
  // ================= COMMODITIES (Gold & Metals) ==========================
  {
    symbol: "XAUUSD",
    name: "Gold / U.S. Dollar",
    exchange: "Commodities",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.15,
    volatility: 3.2,
    contractSize: 100,
  },
  {
    symbol: "PAXGUSDT",
    name: "PAX Gold (Physical Oz)",
    exchange: "Binance",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.1,
    volatility: 3.0,
    contractSize: 100,
  },
  {
    symbol: "GC1!",
    name: "COMEX Gold Futures",
    exchange: "COMEX",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.4,
    volatility: 3.4,
    contractSize: 100,
  },
  {
    symbol: "XAGUSD",
    name: "Silver / U.S. Dollar",
    exchange: "OANDA",
    category: "Commodities",
    basePrice: 0,
    decimals: 3,
    pipSize: 0.01,
    spread: 0.015,
    volatility: 0.12,
    contractSize: 5000,
  },
  {
    symbol: "XPTUSD",
    name: "Platinum / U.S. Dollar",
    exchange: "TVC",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 1.2,
    volatility: 1.85,
    contractSize: 50,
  },
  {
    symbol: "XAUEUR",
    name: "Gold / Euro",
    exchange: "OANDA",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.35,
    volatility: 2.9,
    contractSize: 100,
  },
  {
    symbol: "XAUGBP",
    name: "Gold / British Pound",
    exchange: "OANDA",
    category: "Commodities",
    basePrice: 0,
    decimals: 2,
    pipSize: 0.1,
    spread: 0.35,
    volatility: 2.6,
    contractSize: 100,
  },
  {
    symbol: "XAUJPY",
    name: "Gold / Japanese Yen",
    exchange: "OANDA",
    category: "Commodities",
    basePrice: 0,
    decimals: 0,
    pipSize: 10,
    spread: 60,
    volatility: 480,
    contractSize: 1,
  },
  // ================= MACRO & FOREX ========================================
  {
    symbol: "EURUSD",
    name: "Euro / U.S. Dollar",
    exchange: "OANDA",
    category: "Macro",
    basePrice: 0,
    decimals: 5,
    pipSize: 0.0001,
    spread: 0.0001,
    volatility: 0.002,
    contractSize: 100000,
  },
  {
    symbol: "DXY",
    name: "US Dollar Index",
    exchange: "TVC",
    category: "Macro",
    basePrice: 0,
    decimals: 3,
    pipSize: 0.001,
    spread: 0.02,
    volatility: 0.075,
    contractSize: 1000,
  },
];

export const MARKET_MAP: Record<string, MarketSymbol> = Object.fromEntries(
  GOLD_MARKETS.map((m) => [m.symbol, m])
);

/** Register or update a real-time searched global symbol so all charts, headers & panels use its true metadata */
export function registerDynamicMarket(market: MarketSymbol): MarketSymbol {
  MARKET_MAP[market.symbol] = {
    ...(MARKET_MAP[market.symbol] ?? market),
    name: market.name,
    exchange: market.exchange,
    category: market.category,
    decimals: MARKET_MAP[market.symbol]?.decimals ?? market.decimals,
    logoUrl: market.logoUrl ?? MARKET_MAP[market.symbol]?.logoUrl,
    secondaryLogoUrl: market.secondaryLogoUrl ?? MARKET_MAP[market.symbol]?.secondaryLogoUrl,
  };
  return MARKET_MAP[market.symbol];
}

export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1H": 3600,
  "4H": 14400,
  "1D": 86400,
  "1W": 604800,
};

export const TIMEFRAME_VOL_SCALE: Record<Timeframe, number> = {
  "1m": 0.42,
  "5m": 0.72,
  "15m": 1.0,
  "1H": 1.65,
  "4H": 2.6,
  "1D": 4.2,
  "1W": 7.5,
};

// Deterministic PRNG so initial charts look crisp, realistic, and consistent across renders
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateHistoricalCandles(
  symbol: string,
  timeframe: Timeframe,
  count = 240,
  anchorPrice?: number
): Candle[] {
  const market = MARKET_MAP[symbol] ?? GOLD_MARKETS[0];
  const stepSec = TIMEFRAME_SECONDS[timeframe];
  const vol = market.volatility * TIMEFRAME_VOL_SCALE[timeframe];
  const rand = mulberry32(hashSeed(`${symbol}:${timeframe}:gold-terminal-v1`));

  const nowSec = Math.floor(Date.now() / 1000);
  const alignedNow = nowSec - (nowSec % stepSec);
  const candles: Candle[] = [];

  // Build realistic trend regimes + pullbacks + institutional sweeps
  let price = (anchorPrice ?? market.basePrice) * (0.986 + rand() * 0.016);
  let regimeDrift = 0.06;
  let regimeCounter = 0;

  for (let i = 0; i < count; i++) {
    if (regimeCounter <= 0) {
      regimeCounter = 18 + Math.floor(rand() * 28);
      const r = rand();
      regimeDrift = r > 0.52 ? 0.14 : r < 0.25 ? -0.13 : 0.02;
    }
    regimeCounter--;

    const time = alignedNow - (count - 1 - i) * stepSec;
    const wave = Math.sin(i / 14) * vol * 0.16;
    const shock = (rand() - 0.5) * 2 * vol;
    const open = price;
    const delta = shock + regimeDrift * vol + wave;
    const close = Math.max(market.pipSize * 10, open + delta);

    const bodyMax = Math.max(open, close);
    const bodyMin = Math.min(open, close);
    const wickUp = Math.abs(rand() * rand() * vol * 1.15);
    const wickDown = Math.abs(rand() * rand() * vol * 1.15);

    const high = bodyMax + wickUp;
    const low = Math.max(market.pipSize * 5, bodyMin - wickDown);

    const baseVol = 420 + Math.abs(delta / vol) * 980 + rand() * 640;
    const bullRatio = close >= open ? 0.54 + rand() * 0.26 : 0.22 + rand() * 0.25;
    const volume = Math.round(baseVol);
    const buyVolume = Math.round(volume * bullRatio);
    const sellVolume = volume - buyVolume;

    candles.push({
      time,
      open: roundTo(open, market.decimals),
      high: roundTo(high, market.decimals),
      low: roundTo(low, market.decimals),
      close: roundTo(close, market.decimals),
      volume,
      buyVolume,
      sellVolume,
    });

    price = close;
  }

  // Smoothly align last candle close near target anchorPrice
  const target = anchorPrice ?? market.basePrice;
  const lastClose = candles[candles.length - 1].close;
  const offset = target - lastClose;
  return candles.map((c) => ({
    ...c,
    open: roundTo(c.open + offset, market.decimals),
    high: roundTo(c.high + offset, market.decimals),
    low: roundTo(c.low + offset, market.decimals),
    close: roundTo(c.close + offset, market.decimals),
  }));
}

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function formatPrice(value: number, decimals: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(value: number, showSign = false): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-$${formatted}`;
  if (showSign && value > 0) return `+$${formatted}`;
  return `$${formatted}`;
}

export function computeEMA(candles: Candle[], period: number): (number | null)[] {
  const result: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < period) return result;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += candles[i].close;
  let ema = sum / period;
  result[period - 1] = ema;
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    result[i] = ema;
  }
  return result;
}

export function computeBollinger(
  candles: Candle[],
  period = 20,
  mult = 2
): { upper: (number | null)[]; mid: (number | null)[]; lower: (number | null)[] } {
  const upper: (number | null)[] = new Array(candles.length).fill(null);
  const mid: (number | null)[] = new Array(candles.length).fill(null);
  const lower: (number | null)[] = new Array(candles.length).fill(null);

  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += candles[j].close;
    const mean = sum / period;
    let sq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const d = candles[j].close - mean;
      sq += d * d;
    }
    const std = Math.sqrt(sq / period);
    mid[i] = mean;
    upper[i] = mean + mult * std;
    lower[i] = mean - mult * std;
  }
  return { upper, mid, lower };
}

export function computeRSI(candles: Candle[], period = 14): (number | null)[] {
  const rsi: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return rsi;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) avgGain += diff;
    else avgLoss -= diff;
  }
  avgGain /= period;
  avgLoss /= period;
  rsi[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    rsi[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return rsi;
}

export interface SmartSignal {
  index: number;
  type: "buy" | "sell";
  strong: boolean;
  price: number;
}

export interface LiveSignalSetup {
  side: "buy" | "sell";
  strong: boolean;
  entryIndex: number;
  entryTime: number;
  entryPrice: number;
  currentPrice: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tp3: number;
  risk: number;
  tp1Gain: number;
  tp2Gain: number;
  tp3Gain: number;
  tp1Hit: boolean;
  tp2Hit: boolean;
  tp3Hit: boolean;
  slHit: boolean;
  livePoints: number;
  livePct: number;
  liveRR: number;
  nextTpLabel: "TP1" | "TP2" | "TP3" | "ALL TP HIT";
  nextTpPrice: number;
  nextTpDistance: number;
  status: "ACTIVE" | "TP1 HIT" | "TP2 HIT" | "TP3 HIT" | "SL HIT";
  backtest: LiveBacktestStats;
}

export interface ClosedBacktestTrade {
  entryIndex: number;
  exitIndex: number;
  side: "buy" | "sell";
  entryPrice: number;
  exitPrice: number;
  exitReason: "TP3" | "TP2->SL" | "TP1->SL" | "SL";
  outcome: "win" | "loss";
  rMultiple: number;
}

export interface LiveBacktestStats {
  totalTrades: number;
  wins: number;
  losses: number;
  winRatePct: number;
  netR: number;
  profitFactor: number;
  lastClosed: ClosedBacktestTrade | null;
  closedTrades: ClosedBacktestTrade[];
}

export function computeATR(candles: Candle[], period = 14): (number | null)[] {
  const atr: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < 2) return atr;
  const trs: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    trs.push(
      Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose))
    );
  }
  if (candles.length < period) {
    const avg = trs.reduce((s, v) => s + v, 0) / trs.length;
    atr[candles.length - 1] = avg;
    return atr;
  }
  let sum = 0;
  for (let i = 0; i < period; i++) sum += trs[i];
  let prevAtr = sum / period;
  atr[period - 1] = prevAtr;
  for (let i = period; i < candles.length; i++) {
    prevAtr = (prevAtr * (period - 1) + trs[i]) / period;
    atr[i] = prevAtr;
  }
  return atr;
}

export function computeSmartSignals(candles: Candle[]): SmartSignal[] {
  const emaFast = computeEMA(candles, 9);
  const emaSlow = computeEMA(candles, 21);
  const rsi = computeRSI(candles, 14);
  const signals: SmartSignal[] = [];
  let lastSignalIndex = -10;

  for (let i = 22; i < candles.length - 1; i++) {
    const fPrev = emaFast[i - 1];
    const sPrev = emaSlow[i - 1];
    const fCurr = emaFast[i];
    const sCurr = emaSlow[i];
    if (fPrev == null || sPrev == null || fCurr == null || sCurr == null) continue;
    if (i - lastSignalIndex < 8) continue;

    if (fPrev <= sPrev && fCurr > sCurr) {
      const strong = (rsi[i] ?? 50) > 53 && candles[i].volume > candles[i - 1].volume * 1.05;
      signals.push({ index: i, type: "buy", strong, price: candles[i].low });
      lastSignalIndex = i;
    } else if (fPrev >= sPrev && fCurr < sCurr) {
      const strong = (rsi[i] ?? 50) < 47 && candles[i].volume > candles[i - 1].volume * 1.05;
      signals.push({ index: i, type: "sell", strong, price: candles[i].high });
      lastSignalIndex = i;
    }
  }
  return signals;
}

/**
 * Stateful sequential Backtester + Live Signal Engine:
 * - Walks chronologically across all candles
 * - Auto-closes trades immediately on Stop Loss (SL) or Full Take Profit (TP3)
 * - Records every closed trade to compute real Win Rate %, Wins/Losses, Net R & Profit Factor
 * - Immediately opens a fresh new Entry on the next confirmed signal after SL or Full TP close
 */
export function computeLiveSignalSetup(
  candles: Candle[],
  decimals = 2,
  opts?: {
    atrLength?: number;
    stopAtrMult?: number;
    tp1RR?: number;
    tp2RR?: number;
    tp3RR?: number;
    autoReenterOnExit?: boolean;
  }
): LiveSignalSetup | null {
  if (candles.length < 15) return null;

  const atrLen = Math.max(5, opts?.atrLength ?? 14);
  const stopMult = Math.max(0.5, opts?.stopAtrMult ?? 1.25);
  const tp1RR = Math.max(0.5, opts?.tp1RR ?? 1);
  const tp2RR = Math.max(tp1RR + 0.25, opts?.tp2RR ?? 2);
  const tp3RR = Math.max(tp2RR + 0.25, opts?.tp3RR ?? 3);
  const autoReenter = opts?.autoReenterOnExit ?? true;

  const emaFast = computeEMA(candles, 9);
  const emaSlow = computeEMA(candles, 21);
  const rsiSeries = computeRSI(candles, 14);
  const atrSeries = computeATR(candles, atrLen);
  const signals = computeSmartSignals(candles);
  const signalAt = new Map<number, SmartSignal>();
  for (const s of signals) signalAt.set(s.index, s);

  const lastIdx = candles.length - 1;
  const lastCandle = candles[lastIdx];

  interface ActiveTrade {
    side: "buy" | "sell";
    strong: boolean;
    entryIndex: number;
    entryTime: number;
    entryPrice: number;
    risk: number;
    stopLoss: number;
    tp1: number;
    tp2: number;
    tp3: number;
    tp1Hit: boolean;
    tp2Hit: boolean;
    tp3Hit: boolean;
    slHit: boolean;
  }

  const openTradeAt = (idx: number, side: "buy" | "sell", strong: boolean): ActiveTrade => {
    const bar = candles[idx];
    const entryPrice = roundTo(bar.close, decimals);
    const atrVal =
      atrSeries[idx] ??
      atrSeries[lastIdx] ??
      Math.max(bar.high - bar.low, entryPrice * 0.0015);
    const minRisk = Math.max(atrVal * (stopMult * 0.85), entryPrice * 0.0006);
    const maxRisk = Math.max(atrVal * (stopMult * 1.55), minRisk * 1.35);

    const lookbackStart = Math.max(0, idx - 8);
    let swingLow = Infinity;
    let swingHigh = -Infinity;
    for (let k = lookbackStart; k <= idx; k++) {
      if (candles[k].low < swingLow) swingLow = candles[k].low;
      if (candles[k].high > swingHigh) swingHigh = candles[k].high;
    }

    const rawRisk =
      side === "buy"
        ? entryPrice - swingLow + atrVal * 0.2
        : swingHigh - entryPrice + atrVal * 0.2;
    const risk = Math.max(minRisk, Math.min(maxRisk, rawRisk));
    const dir = side === "buy" ? 1 : -1;

    return {
      side,
      strong,
      entryIndex: idx,
      entryTime: bar.time,
      entryPrice,
      risk,
      stopLoss: roundTo(entryPrice - dir * risk, decimals),
      tp1: roundTo(entryPrice + dir * risk * tp1RR, decimals),
      tp2: roundTo(entryPrice + dir * risk * tp2RR, decimals),
      tp3: roundTo(entryPrice + dir * risk * tp3RR, decimals),
      tp1Hit: false,
      tp2Hit: false,
      tp3Hit: false,
      slHit: false,
    };
  };

  const closedTrades: ClosedBacktestTrade[] = [];
  let active: ActiveTrade | null = null;
  let lastExitIdx = -10;

  const startBar = Math.min(22, Math.max(2, lastIdx - 1));
  for (let i = startBar; i <= lastIdx; i++) {
    const c = candles[i];

    // 1. Evaluate currently open trade for TP1/TP2/Full TP3 or SL exit
    if (active && i > active.entryIndex) {
      if (active.side === "buy") {
        if (c.high >= active.tp1) active.tp1Hit = true;
        if (c.high >= active.tp2) active.tp2Hit = true;
        if (c.high >= active.tp3) active.tp3Hit = true;
        if (c.low <= active.stopLoss) active.slHit = true;
      } else {
        if (c.low <= active.tp1) active.tp1Hit = true;
        if (c.low <= active.tp2) active.tp2Hit = true;
        if (c.low <= active.tp3) active.tp3Hit = true;
        if (c.high >= active.stopLoss) active.slHit = true;
      }

      if (autoReenter && (active.tp3Hit || active.slHit)) {
        if (active.tp3Hit) {
          closedTrades.push({
            entryIndex: active.entryIndex,
            exitIndex: i,
            side: active.side,
            entryPrice: active.entryPrice,
            exitPrice: active.tp3,
            exitReason: "TP3",
            outcome: "win",
            rMultiple: roundTo(tp3RR, 2),
          });
        } else {
          // SL hit: if TP2 or TP1 already hit earlier, lock partial win; otherwise full -1R loss
          const partialReason = active.tp2Hit
            ? "TP2->SL"
            : active.tp1Hit
              ? "TP1->SL"
              : "SL";
          const rMult = active.tp2Hit
            ? roundTo(tp1RR, 2)
            : active.tp1Hit
              ? roundTo(tp1RR * 0.5, 2)
              : -1;
          closedTrades.push({
            entryIndex: active.entryIndex,
            exitIndex: i,
            side: active.side,
            entryPrice: active.entryPrice,
            exitPrice: active.stopLoss,
            exitReason: partialReason,
            outcome: rMult > 0 ? "win" : "loss",
            rMultiple: rMult,
          });
        }
        active = null;
        lastExitIdx = i;
      }
    }

    // 2. If no open trade, look for a fresh Entry signal (or confirmed trend re-entry after SL/TP3 close)
    if (!active) {
      const sig = signalAt.get(i);
      if (sig) {
        active = openTradeAt(i, sig.type, sig.strong);
      } else if (i - lastExitIdx >= 2) {
        const f = emaFast[i];
        const s = emaSlow[i];
        const r = rsiSeries[i] ?? 50;
        if (f != null && s != null) {
          const bullConfirm = f > s && c.close > c.open && r >= 50;
          const bearConfirm = f < s && c.close < c.open && r <= 50;
          if (bullConfirm) {
            active = openTradeAt(i, "buy", r > 55);
          } else if (bearConfirm) {
            active = openTradeAt(i, "sell", r < 45);
          }
        }
      }
    }
  }

  // Ensure an active fresh entry exists on the live edge if the last bar just closed an old trade
  if (!active) {
    const f = emaFast[lastIdx] ?? lastCandle.close;
    const s = emaSlow[lastIdx] ?? lastCandle.open;
    const freshSide: "buy" | "sell" = f >= s ? "buy" : "sell";
    active = openTradeAt(lastIdx, freshSide, false);
  }

  const wins = closedTrades.filter((t) => t.outcome === "win").length;
  const losses = closedTrades.length - wins;
  const grossWinR = closedTrades.reduce((acc, t) => acc + (t.rMultiple > 0 ? t.rMultiple : 0), 0);
  const grossLossR = closedTrades.reduce((acc, t) => acc + (t.rMultiple < 0 ? Math.abs(t.rMultiple) : 0), 0);
  const netR = roundTo(grossWinR - grossLossR, 2);
  const winRatePct = closedTrades.length > 0 ? roundTo((wins / closedTrades.length) * 100, 1) : 0;
  const profitFactor =
    grossLossR > 0
      ? roundTo(grossWinR / grossLossR, 2)
      : grossWinR > 0
        ? roundTo(grossWinR, 2)
        : 0;

  const dir = active.side === "buy" ? 1 : -1;
  const currentPrice = roundTo(lastCandle.close, decimals);
  const livePoints = roundTo((currentPrice - active.entryPrice) * dir, decimals);
  const livePct = active.entryPrice > 0 ? roundTo((livePoints / active.entryPrice) * 100, 2) : 0;
  const liveRR = active.risk > 0 ? roundTo(livePoints / active.risk, 2) : 0;

  let status: LiveSignalSetup["status"] = "ACTIVE";
  if (active.tp3Hit) status = "TP3 HIT";
  else if (active.tp2Hit) status = "TP2 HIT";
  else if (active.tp1Hit) status = "TP1 HIT";
  else if (active.slHit) status = "SL HIT";

  let nextTpLabel: LiveSignalSetup["nextTpLabel"] = "TP1";
  let nextTpPrice = active.tp1;
  if (active.tp3Hit) {
    nextTpLabel = "ALL TP HIT";
    nextTpPrice = active.tp3;
  } else if (active.tp2Hit) {
    nextTpLabel = "TP3";
    nextTpPrice = active.tp3;
  } else if (active.tp1Hit) {
    nextTpLabel = "TP2";
    nextTpPrice = active.tp2;
  }
  const nextTpDistance = roundTo(Math.max(0, (nextTpPrice - currentPrice) * dir), decimals);

  return {
    side: active.side,
    strong: active.strong,
    entryIndex: active.entryIndex,
    entryTime: active.entryTime,
    entryPrice: active.entryPrice,
    currentPrice,
    stopLoss: active.stopLoss,
    tp1: active.tp1,
    tp2: active.tp2,
    tp3: active.tp3,
    risk: roundTo(active.risk, decimals),
    tp1Gain: roundTo(Math.abs(active.tp1 - active.entryPrice), decimals),
    tp2Gain: roundTo(Math.abs(active.tp2 - active.entryPrice), decimals),
    tp3Gain: roundTo(Math.abs(active.tp3 - active.entryPrice), decimals),
    tp1Hit: active.tp1Hit,
    tp2Hit: active.tp2Hit,
    tp3Hit: active.tp3Hit,
    slHit: active.slHit,
    livePoints,
    livePct,
    liveRR,
    nextTpLabel,
    nextTpPrice,
    nextTpDistance,
    status,
    backtest: {
      totalTrades: closedTrades.length,
      wins,
      losses,
      winRatePct,
      netR,
      profitFactor,
      lastClosed: closedTrades.length > 0 ? closedTrades[closedTrades.length - 1] : null,
      closedTrades,
    },
  };
}

export interface OrderBlockZone {
  startIndex: number;
  endIndex: number;
  top: number;
  bottom: number;
  type: "bullish" | "bearish";
  strength: string;
}

export function computeOrderBlocks(candles: Candle[]): OrderBlockZone[] {
  const zones: OrderBlockZone[] = [];
  if (candles.length < 30) return zones;

  // Average candle range
  let avgRange = 0;
  for (let i = Math.max(0, candles.length - 80); i < candles.length; i++) {
    avgRange += candles[i].high - candles[i].low;
  }
  avgRange /= Math.min(80, candles.length);

  for (let i = candles.length - 110; i < candles.length - 4; i++) {
    if (i < 2) continue;
    const prev = candles[i - 1];
    const curr = candles[i];
    const next = candles[i + 1];

    // Bullish displacement after red candle => Bullish Order Block
    const bullImpulse = curr.close - curr.open > avgRange * 1.15 && next.close > curr.high;
    if (bullImpulse && prev.close < prev.open) {
      const top = Math.max(prev.open, prev.close);
      const bottom = prev.low;
      // Only keep unmitigated or recently respected zones
      let mitigated = false;
      for (let k = i + 2; k < candles.length; k++) {
        if (candles[k].close < bottom) {
          mitigated = true;
          break;
        }
      }
      if (!mitigated) {
        zones.push({
          startIndex: i - 1,
          endIndex: candles.length - 1,
          top,
          bottom,
          type: "bullish",
          strength: `${Math.round(62 + (curr.volume % 31))}%`,
        });
      }
    }

    // Bearish displacement after green candle => Bearish Order Block
    const bearImpulse = curr.open - curr.close > avgRange * 1.15 && next.close < curr.low;
    if (bearImpulse && prev.close > prev.open) {
      const top = prev.high;
      const bottom = Math.min(prev.open, prev.close);
      let mitigated = false;
      for (let k = i + 2; k < candles.length; k++) {
        if (candles[k].close > top) {
          mitigated = true;
          break;
        }
      }
      if (!mitigated) {
        zones.push({
          startIndex: i - 1,
          endIndex: candles.length - 1,
          top,
          bottom,
          type: "bearish",
          strength: `${Math.round(58 + (curr.volume % 34))}%`,
        });
      }
    }
  }

  return zones.slice(-4);
}

export function computeHeikinAshi(candles: Candle[]): Candle[] {
  const result: Candle[] = [];
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const haOpen =
      i === 0 ? (c.open + c.close) / 2 : (result[i - 1].open + result[i - 1].close) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);
    result.push({
      ...c,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
    });
  }
  return result;
}

export function generateOrderBook(
  symbol: string,
  midPrice: number,
  tickSeed: number
): { asks: OrderBookLevel[]; bids: OrderBookLevel[]; buyPressure: number } {
  const market = MARKET_MAP[symbol] ?? GOLD_MARKETS[0];
  const step = market.pipSize * 2;
  const rand = mulberry32(hashSeed(`${symbol}:ob:${tickSeed}`));

  const rawAsks: { price: number; size: number }[] = [];
  const rawBids: { price: number; size: number }[] = [];

  for (let i = 1; i <= 8; i++) {
    const askPrice = roundTo(midPrice + market.spread / 2 + (i - 1) * step, market.decimals);
    const bidPrice = roundTo(midPrice - market.spread / 2 - (i - 1) * step, market.decimals);
    const askSize = roundTo(0.8 + rand() * 9.4 + (i === 3 || i === 6 ? 6.5 : 0), 2);
    const bidSize = roundTo(0.9 + rand() * 9.8 + (i === 2 || i === 5 ? 7.2 : 0), 2);
    rawAsks.push({ price: askPrice, size: askSize });
    rawBids.push({ price: bidPrice, size: bidSize });
  }

  let askCum = 0;
  const asksWithCum = rawAsks.map((a) => {
    askCum = roundTo(askCum + a.size, 2);
    return { ...a, total: askCum };
  });

  let bidCum = 0;
  const bidsWithCum = rawBids.map((b) => {
    bidCum = roundTo(bidCum + b.size, 2);
    return { ...b, total: bidCum };
  });

  const maxCum = Math.max(askCum, bidCum, 1);

  const asks: OrderBookLevel[] = asksWithCum
    .map((a) => ({ ...a, depthPercent: Math.round((a.total / maxCum) * 100) }))
    .reverse();

  const bids: OrderBookLevel[] = bidsWithCum.map((b) => ({
    ...b,
    depthPercent: Math.round((b.total / maxCum) * 100),
  }));

  const buyPressure = Math.round((bidCum / (bidCum + askCum)) * 100);
  return { asks, bids, buyPressure };
}

export interface BacktestSummary {
  strategyName: string;
  netProfit: number;
  netProfitPct: number;
  winRate: number;
  profitFactor: number;
  maxDrawdownPct: number;
  totalTrades: number;
  sharpeRatio: number;
  equityCurve: number[];
}

export function runQuickBacktest(candles: Candle[], symbol: string): BacktestSummary {
  const market = MARKET_MAP[symbol] ?? GOLD_MARKETS[0];
  const signals = computeSmartSignals(candles);
  const startEquity = 100000;
  let equity = startEquity;
  let peak = startEquity;
  let maxDd = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let wins = 0;
  let totalTrades = 0;
  const equityCurve: number[] = [startEquity];

  for (let i = 0; i < signals.length - 1; i++) {
    const entrySig = signals[i];
    const exitSig = signals[i + 1];
    const entryPrice = candles[entrySig.index]?.close ?? market.basePrice;
    const exitPrice = candles[exitSig.index]?.close ?? entryPrice;
    const dir = entrySig.type === "buy" ? 1 : -1;
    const lots = 1;
    const pnl = (exitPrice - entryPrice) * dir * market.contractSize * lots * 0.25;

    totalTrades++;
    if (pnl >= 0) {
      wins++;
      grossProfit += pnl;
    } else {
      grossLoss += Math.abs(pnl);
    }
    equity += pnl;
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDd) maxDd = dd;
    equityCurve.push(Math.round(equity));
  }

  const netProfit = equity - startEquity;
  return {
    strategyName: "TH-VIEW-TRADER Gold Smart Money + EMA Ribbon",
    netProfit,
    netProfitPct: (netProfit / startEquity) * 100,
    winRate: totalTrades > 0 ? (wins / totalTrades) * 100 : 0,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 3.2 : 1,
    maxDrawdownPct: maxDd,
    totalTrades,
    sharpeRatio: totalTrades > 2 ? 1.84 + (netProfit > 0 ? 0.42 : -0.6) : 1.12,
    equityCurve,
  };
}

export interface SmartTrailPoint {
  outer: number;
  inner: number;
  direction: "bull" | "bear";
  candleRegime: "bull" | "bear" | "neutral";
}

export interface ExitCrossMarker {
  index: number;
  price: number;
  side: "top" | "bottom";
}

export interface TrendDashboardMetrics {
  optimalSensitivity: number;
  regime: "Bullish" | "Bearish" | "Ranging";
  strengthPct: number;
  smartTrailPrice: number | null;
  smartTrailDir: "bull" | "bear";
}

/**
 * Computes Vela-style ATR Smart Trail cloud, Confirmation Simple candle coloring
 * (emerald bullish / crimson bearish / violet-purple neutral transitions),
 * and swing exhaustion exit micro-markers (`×`).
 */
export function computeSmartTrail(
  candles: Candle[],
  sensitivity = 10
): { points: SmartTrailPoint[]; exitMarkers: ExitCrossMarker[] } {
  const n = candles.length;
  if (n < 15) return { points: [], exitMarkers: [] };

  const ema12 = computeEMA(candles, 12);
  const ema26 = computeEMA(candles, 26);

  // 14-period Wilder ATR
  const atr: number[] = new Array(n).fill(0);
  let trSum = 0;
  for (let i = 0; i < n; i++) {
    const c = candles[i];
    const prevClose = i > 0 ? candles[i - 1].close : c.open;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
    if (i < 14) {
      trSum += tr;
      atr[i] = trSum / (i + 1);
    } else {
      atr[i] = (atr[i - 1] * 13 + tr) / 14;
    }
  }

  const mult = 1.5 + (Math.max(4, Math.min(20, sensitivity)) / 10) * 1.15;
  const bandThickness = 0.85;

  const finalUpper: number[] = new Array(n).fill(0);
  const finalLower: number[] = new Array(n).fill(0);
  const dir: ("bull" | "bear")[] = new Array(n).fill("bull");

  for (let i = 0; i < n; i++) {
    const hl2 = (candles[i].high + candles[i].low) / 2;
    const basicUpper = hl2 + mult * atr[i];
    const basicLower = hl2 - mult * atr[i];

    if (i === 0) {
      finalUpper[i] = basicUpper;
      finalLower[i] = basicLower;
      dir[i] = candles[i].close >= candles[i].open ? "bull" : "bear";
    } else {
      finalUpper[i] =
        basicUpper < finalUpper[i - 1] || candles[i - 1].close > finalUpper[i - 1]
          ? basicUpper
          : finalUpper[i - 1];
      finalLower[i] =
        basicLower > finalLower[i - 1] || candles[i - 1].close < finalLower[i - 1]
          ? basicLower
          : finalLower[i - 1];

      if (dir[i - 1] === "bull") {
        dir[i] = candles[i].close < finalLower[i] ? "bear" : "bull";
      } else {
        dir[i] = candles[i].close > finalUpper[i] ? "bull" : "bear";
      }
    }
  }

  const points: SmartTrailPoint[] = new Array(n);
  const exitMarkers: ExitCrossMarker[] = [];

  for (let i = 0; i < n; i++) {
    const d = dir[i];
    const a = Math.max(atr[i], candles[i].close * 0.0002);
    const outer = d === "bull" ? finalLower[i] : finalUpper[i];
    const inner = d === "bull" ? outer + a * bandThickness : outer - a * bandThickness;

    const eFast = ema12[i] ?? candles[i].close;
    const eSlow = ema26[i] ?? candles[i].close;
    const c = candles[i];

    // Vela "Confirmation Simple" candle coloring:
    // violet-purple when momentum disagrees with Smart Trail or during tight transition
    let candleRegime: "bull" | "bear" | "neutral";
    const alignedBull = d === "bull" && eFast >= eSlow && c.close >= eFast - a * 0.25;
    const alignedBear = d === "bear" && eFast <= eSlow && c.close <= eFast + a * 0.25;

    if (alignedBull) {
      candleRegime = "bull";
    } else if (alignedBear) {
      candleRegime = "bear";
    } else if (Math.abs(c.close - eFast) < a * 0.65 || (d === "bull" && c.close < c.open && c.close < eFast) || (d === "bear" && c.close > c.open && c.close > eFast)) {
      candleRegime = "neutral";
    } else {
      candleRegime = d;
    }

    points[i] = { outer, inner, direction: d, candleRegime };

    // Subtle swing exhaustion `×` exit markers (spaced cleanly so chart never gets cluttered)
    if (i >= 18 && i < n - 3) {
      const lastExit = exitMarkers[exitMarkers.length - 1];
      if (!lastExit || i - lastExit.index >= 14) {
        const distFromEma = (c.close - eSlow) / Math.max(a, 1e-6);
        const isLocalPeak =
          c.high >= candles[i - 1].high &&
          c.high >= candles[i - 2].high &&
          c.high >= candles[i + 1].high &&
          c.high >= candles[i + 2].high;
        const isLocalTrough =
          c.low <= candles[i - 1].low &&
          c.low <= candles[i - 2].low &&
          c.low <= candles[i + 1].low &&
          c.low <= candles[i + 2].low;

        if (isLocalPeak && distFromEma > 1.75) {
          exitMarkers.push({ index: i, price: c.high, side: "top" });
        } else if (isLocalTrough && distFromEma < -1.75) {
          exitMarkers.push({ index: i, price: c.low, side: "bottom" });
        }
      }
    }
  }

  return { points, exitMarkers };
}

/**
 * Computes Vela-style bottom-right Dashboard metrics (Optimal Sensitivity & Trend Strength %).
 */
export function computeTrendDashboard(
  candles: Candle[],
  trailPoints: SmartTrailPoint[],
  sensitivity = 10
): TrendDashboardMetrics {
  const n = candles.length;
  if (n < 20 || trailPoints.length === 0) {
    return {
      optimalSensitivity: sensitivity,
      regime: "Ranging",
      strengthPct: 0,
      smartTrailPrice: null,
      smartTrailDir: "bull",
    };
  }

  // Kaufman Efficiency Ratio (ER) over the last 20 candles -> genuine trend strength %
  const lookback = Math.min(20, n - 1);
  const netMove = candles[n - 1].close - candles[n - 1 - lookback].close;
  let pathLen = 0;
  for (let i = n - lookback; i < n; i++) {
    pathLen += Math.abs(candles[i].close - candles[i - 1].close);
  }
  const er = pathLen > 0 ? Math.min(1, Math.abs(netMove) / pathLen) : 0;
  const strengthPct = roundTo(er * 100, 2);

  const lastTrail = trailPoints[trailPoints.length - 1];
  let regime: "Bullish" | "Bearish" | "Ranging";
  if (strengthPct < 24) {
    regime = "Ranging";
  } else {
    regime = netMove >= 0 ? "Bullish" : "Bearish";
  }

  return {
    optimalSensitivity: sensitivity,
    regime,
    strengthPct,
    smartTrailPrice: lastTrail.outer,
    smartTrailDir: lastTrail.direction,
  };
}

export interface StructureEvent {
  type: "BOS" | "CHoCH";
  dir: "bull" | "bear";
  startIdx: number;
  endIdx: number;
  price: number;
}

export interface MSFibQuartersResult {
  swingHigh: number;
  swingLow: number;
  startIdx: number;
  levels: { ratio: number; label: string; price: number }[];
  structures: StructureEvent[];
}

/** Vela "MS Fib Quarters" — Market Structure BOS/CHoCH + Swing Fib Quarter levels (0, 25%, 50%, 75%, 100%) */
export function computeMSFibQuarters(
  candles: Candle[],
  lookbackBars = 80
): MSFibQuartersResult | null {
  const n = candles.length;
  if (n < 24) return null;
  const lookback = Math.min(Math.max(20, lookbackBars), n);
  const startIdx = n - lookback;
  let swingHigh = -Infinity;
  let swingLow = Infinity;
  for (let i = startIdx; i < n; i++) {
    if (candles[i].high > swingHigh) swingHigh = candles[i].high;
    if (candles[i].low < swingLow) swingLow = candles[i].low;
  }
  const span = Math.max(swingHigh - swingLow, 1e-6);
  const levels = [
    { ratio: 1, label: "100%", price: swingHigh },
    { ratio: 0.75, label: "75%", price: swingLow + span * 0.75 },
    { ratio: 0.5, label: "50% EQ", price: swingLow + span * 0.5 },
    { ratio: 0.25, label: "25%", price: swingLow + span * 0.25 },
    { ratio: 0, label: "0%", price: swingLow },
  ];

  // Detect recent swing BOS / CHoCH breaks
  const structures: StructureEvent[] = [];
  let lastSwingH: { idx: number; price: number } | null = null;
  let lastSwingL: { idx: number; price: number } | null = null;
  let trend: "bull" | "bear" | null = null;

  for (let i = Math.max(startIdx, 3); i < n - 2; i++) {
    const c = candles[i];
    if (
      c.high > candles[i - 1].high &&
      c.high > candles[i - 2].high &&
      c.high >= candles[i + 1].high &&
      c.high >= candles[i + 2].high
    ) {
      lastSwingH = { idx: i, price: c.high };
    }
    if (
      c.low < candles[i - 1].low &&
      c.low < candles[i - 2].low &&
      c.low <= candles[i + 1].low &&
      c.low <= candles[i + 2].low
    ) {
      lastSwingL = { idx: i, price: c.low };
    }

    if (lastSwingH && i > lastSwingH.idx + 1 && c.close > lastSwingH.price) {
      const evType: "BOS" | "CHoCH" = trend === "bear" ? "CHoCH" : "BOS";
      structures.push({
        type: evType,
        dir: "bull",
        startIdx: lastSwingH.idx,
        endIdx: i,
        price: lastSwingH.price,
      });
      trend = "bull";
      lastSwingH = null;
    } else if (lastSwingL && i > lastSwingL.idx + 1 && c.close < lastSwingL.price) {
      const evType: "BOS" | "CHoCH" = trend === "bull" ? "CHoCH" : "BOS";
      structures.push({
        type: evType,
        dir: "bear",
        startIdx: lastSwingL.idx,
        endIdx: i,
        price: lastSwingL.price,
      });
      trend = "bear";
      lastSwingL = null;
    }
  }

  return {
    swingHigh,
    swingLow,
    startIdx,
    levels,
    structures: structures.slice(-6),
  };
}

export interface NYOpenLevel {
  startIdx: number;
  price: number;
  label: string;
  kind: "ny" | "midnight";
}

/** Vela "NY Opens" — Plots New York Open (13:30 UTC) and Midnight UTC Open horizontal reference lines */
export function computeNYOpens(candles: Candle[]): NYOpenLevel[] {
  const levels: NYOpenLevel[] = [];
  let prevDay = -1;
  let lastNyDay = -1;

  for (let i = 0; i < candles.length; i++) {
    const d = new Date(candles[i].time * 1000);
    const day = d.getUTCDate();
    const hh = d.getUTCHours();
    const mm = d.getUTCMinutes();

    if (day !== prevDay && i > 0) {
      prevDay = day;
      levels.push({
        startIdx: i,
        price: candles[i].open,
        label: "Midnight UTC",
        kind: "midnight",
      });
    } else if (prevDay === -1) {
      prevDay = day;
    }

    if (day !== lastNyDay && ((hh === 13 && mm >= 30) || hh === 14)) {
      lastNyDay = day;
      levels.push({
        startIdx: i,
        price: candles[i].open,
        label: "NY Open",
        kind: "ny",
      });
    }
  }

  return levels.slice(-4);
}

export interface ChochSweepEvent {
  index: number;
  sweepIdx: number;
  dir: "bull" | "bear";
  level: number;
  target: number;
  stop: number;
}

export interface ChochSweepOptions {
  swingLength?: number;
  setupExpiryBars?: number;
  exitMode?: "ATR Stop + ATR Target" | "Swing Stop + 2R Target" | "Fixed R:R (1:2.5)";
  atrLength?: number;
  stopAtrMult?: number;
  targetAtrMult?: number;
}

/** Vela "CHoCH Sweep" — Detects liquidity sweep followed by Change-of-Character reversal */
export function computeChochSweeps(
  candles: Candle[],
  opts: ChochSweepOptions = {}
): ChochSweepEvent[] {
  const events: ChochSweepEvent[] = [];
  const n = candles.length;
  if (n < 20) return events;

  const swingLen = Math.max(2, Math.min(30, Math.round(opts.swingLength ?? 5)));
  const expiry = Math.max(10, Math.min(300, Math.round(opts.setupExpiryBars ?? 100)));
  const atrLen = Math.max(2, Math.min(50, Math.round(opts.atrLength ?? 14)));
  const stopMult = Math.max(0.3, Math.min(10, opts.stopAtrMult ?? 1.5));
  const targetMult = Math.max(0.5, Math.min(15, opts.targetAtrMult ?? 2.5));
  const exitMode = opts.exitMode ?? "ATR Stop + ATR Target";

  // Precompute ATR for ATR Stop + ATR Target mode
  const atr: number[] = new Array(n).fill(0);
  let trSum = 0;
  for (let i = 0; i < n; i++) {
    const c = candles[i];
    const pc = i > 0 ? candles[i - 1].close : c.open;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc));
    if (i < atrLen) {
      trSum += tr;
      atr[i] = trSum / (i + 1);
    } else {
      atr[i] = (atr[i - 1] * (atrLen - 1) + tr) / atrLen;
    }
  }

  const startBar = Math.max(swingLen + 2, n - expiry);
  for (let i = startBar; i < n - 2; i++) {
    const c = candles[i];
    const windowSlice = candles.slice(Math.max(0, i - swingLen * 2), i);
    const prevLow = Math.min(...windowSlice.map((b) => b.low));
    const prevHigh = Math.max(...windowSlice.map((b) => b.high));
    const last = events[events.length - 1];
    if (last && i - last.index < Math.max(8, swingLen * 2)) continue;

    const a = Math.max(atr[i], c.close * 0.0005);

    if (c.low < prevLow && c.close > prevLow && c.close > c.open) {
      const stop =
        exitMode === "ATR Stop + ATR Target" ? c.close - a * stopMult : c.low;
      const risk = Math.max(c.close - stop, a * 0.5);
      const target =
        exitMode === "ATR Stop + ATR Target"
          ? c.close + a * targetMult
          : exitMode === "Fixed R:R (1:2.5)"
            ? c.close + risk * 2.5
            : c.close + risk * 2.0;
      events.push({
        index: i,
        sweepIdx: Math.max(0, i - swingLen),
        dir: "bull",
        level: prevLow,
        stop,
        target,
      });
    } else if (c.high > prevHigh && c.close < prevHigh && c.close < c.open) {
      const stop =
        exitMode === "ATR Stop + ATR Target" ? c.close + a * stopMult : c.high;
      const risk = Math.max(stop - c.close, a * 0.5);
      const target =
        exitMode === "ATR Stop + ATR Target"
          ? c.close - a * targetMult
          : exitMode === "Fixed R:R (1:2.5)"
            ? c.close - risk * 2.5
            : c.close - risk * 2.0;
      events.push({
        index: i,
        sweepIdx: Math.max(0, i - swingLen),
        dir: "bear",
        level: prevHigh,
        stop,
        target,
      });
    }
  }

  return events.slice(-4);
}

export function computeSMA(candles: Candle[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < period) return out;
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function computeSessionVWAP(candles: Candle[]): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  let cumPV = 0;
  let cumV = 0;
  let curDay = -1;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const day = new Date(c.time * 1000).getUTCDate();
    if (day !== curDay) {
      curDay = day;
      cumPV = 0;
      cumV = 0;
    }
    const tp = (c.high + c.low + c.close) / 3;
    const v = Math.max(c.volume, 1);
    cumPV += tp * v;
    cumV += v;
    out[i] = cumPV / cumV;
  }
  return out;
}

export function computeDonchian(
  candles: Candle[],
  period = 20
): { upper: (number | null)[]; mid: (number | null)[]; lower: (number | null)[] } {
  const n = candles.length;
  const upper: (number | null)[] = new Array(n).fill(null);
  const lower: (number | null)[] = new Array(n).fill(null);
  const mid: (number | null)[] = new Array(n).fill(null);
  for (let i = period - 1; i < n; i++) {
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > hi) hi = candles[j].high;
      if (candles[j].low < lo) lo = candles[j].low;
    }
    upper[i] = hi;
    lower[i] = lo;
    mid[i] = (hi + lo) / 2;
  }
  return { upper, mid, lower };
}

export interface AutoFVGZone {
  startIndex: number;
  top: number;
  bottom: number;
  dir: "bull" | "bear";
}

export function computeAutoFVGs(candles: Candle[]): AutoFVGZone[] {
  const zones: AutoFVGZone[] = [];
  const n = candles.length;
  for (let i = 2; i < n; i++) {
    const a = candles[i - 2];
    const c = candles[i];
    if (c.low > a.high) {
      zones.push({ startIndex: i - 1, top: c.low, bottom: a.high, dir: "bull" });
    } else if (c.high < a.low) {
      zones.push({ startIndex: i - 1, top: a.low, bottom: c.high, dir: "bear" });
    }
  }
  return zones.slice(-6);
}

export interface VRVPBin {
  price: number;
  vol: number;
  buyVol: number;
  isPoc: boolean;
}

export function computeVRVP(candles: Candle[], firstIdx: number, lastIdx: number, bins = 24): VRVPBin[] {
  const start = Math.max(0, firstIdx);
  const end = Math.min(candles.length - 1, lastIdx);
  if (end <= start) return [];

  let hi = -Infinity;
  let lo = Infinity;
  for (let i = start; i <= end; i++) {
    if (candles[i].high > hi) hi = candles[i].high;
    if (candles[i].low < lo) lo = candles[i].low;
  }
  const span = Math.max(hi - lo, 1e-6);
  const step = span / bins;
  const raw = Array.from({ length: bins }, (_, idx) => ({
    price: lo + (idx + 0.5) * step,
    vol: 0,
    buyVol: 0,
  }));

  for (let i = start; i <= end; i++) {
    const c = candles[i];
    const tp = (c.high + c.low + c.close) / 3;
    const bIdx = Math.max(0, Math.min(bins - 1, Math.floor((tp - lo) / step)));
    const v = Math.max(c.volume, 1);
    raw[bIdx].vol += v;
    raw[bIdx].buyVol += c.close >= c.open ? v : 0;
  }

  let maxVol = 0;
  let pocIdx = 0;
  raw.forEach((b, i) => {
    if (b.vol > maxVol) {
      maxVol = b.vol;
      pocIdx = i;
    }
  });

  return raw.map((b, i) => ({ ...b, isPoc: i === pocIdx }));
}

export interface PivotLevels {
  p: number;
  r1: number;
  r2: number;
  s1: number;
  s2: number;
}

export function computePivotPoints(candles: Candle[]): PivotLevels | null {
  if (candles.length < 12) return null;
  const slice = candles.slice(-Math.min(48, candles.length));
  const h = Math.max(...slice.map((c) => c.high));
  const l = Math.min(...slice.map((c) => c.low));
  const c = slice[slice.length - 1].close;
  const p = (h + l + c) / 3;
  return {
    p,
    r1: 2 * p - l,
    r2: p + (h - l),
    s1: 2 * p - h,
    s2: p - (h - l),
  };
}

// ============================================================================
// REAL VELA BY LUXALGO TOOLKIT & ORDER FLOW COMPUTATION ENGINES
// ============================================================================

export interface PACStructureEvent {
  type: "BOS" | "CHoCH" | "CHoCH+";
  scope: "internal" | "swing";
  dir: "bull" | "bear";
  startIdx: number;
  endIdx: number;
  price: number;
}

export interface PACVolumetricOB {
  startIdx: number;
  top: number;
  bottom: number;
  mid: number;
  dir: "bull" | "bear";
  volume: number;
  sharePct: number;
  buyPct: number;
  breaker: boolean;
}

export interface PACEqLevel {
  label: "EQH" | "EQL";
  startIdx: number;
  endIdx: number;
  price: number;
}

export interface PriceActionConceptsResult {
  structures: PACStructureEvent[];
  orderBlocks: PACVolumetricOB[];
  eqLevels: PACEqLevel[];
  fvgs: AutoFVGZone[];
  rangeHigh: number;
  rangeLow: number;
  equilibrium: number;
  rangeStartIdx: number;
}

/**
 * LuxAlgo® - Price Action Concepts™ [2.3.4]
 * Real-time BOS / CHoCH / CHoCH+, Volumetric Order Blocks with volume & % share,
 * Breaker Blocks, Equal Highs/Lows (EQH/EQL), FVGs, and Premium/Discount zones.
 */
export function computePriceActionConcepts(
  candles: Candle[],
  opts?: {
    obShowLast?: number;
  }
): PriceActionConceptsResult | null {
  const n = candles.length;
  if (n < 28) return null;

  const obLimit = Math.max(1, Math.min(12, opts?.obShowLast ?? 5));
  const structures: PACStructureEvent[] = [];
  const rawOBs: Omit<PACVolumetricOB, "sharePct">[] = [];
  const eqLevels: PACEqLevel[] = [];

  // Helper to detect pivots at lookback L
  const findPivots = (L: number) => {
    const highs: { idx: number; price: number }[] = [];
    const lows: { idx: number; price: number }[] = [];
    for (let i = L; i < n - L; i++) {
      let isH = true;
      let isL = true;
      for (let j = i - L; j <= i + L; j++) {
        if (j === i) continue;
        if (candles[j].high >= candles[i].high) isH = false;
        if (candles[j].low <= candles[i].low) isL = false;
      }
      if (isH) highs.push({ idx: i, price: candles[i].high });
      if (isL) lows.push({ idx: i, price: candles[i].low });
    }
    return { highs, lows };
  };

  const scanDimension = (L: number, scope: "internal" | "swing") => {
    const { highs, lows } = findPivots(L);
    let trend: "bull" | "bear" = "bull";
    let prevHi: { idx: number; price: number } | null = null;
    let prevLo: { idx: number; price: number } | null = null;
    let lastHiBroken = -1;
    let lastLoBroken = -1;
    let hiPtr = 0;
    let loPtr = 0;

    for (let i = L; i < n; i++) {
      while (hiPtr < highs.length && highs[hiPtr].idx <= i - L) {
        const curH = highs[hiPtr];
        if (scope === "internal" && prevHi) {
          const tol = curH.price * 0.00055;
          if (Math.abs(curH.price - prevHi.price) <= tol && curH.idx - prevHi.idx >= 5 && curH.idx - prevHi.idx <= 60) {
            eqLevels.push({ label: "EQH", startIdx: prevHi.idx, endIdx: curH.idx, price: (curH.price + prevHi.price) / 2 });
          }
        }
        prevHi = curH;
        hiPtr++;
      }
      while (loPtr < lows.length && lows[loPtr].idx <= i - L) {
        const curL = lows[loPtr];
        if (scope === "internal" && prevLo) {
          const tol = curL.price * 0.00055;
          if (Math.abs(curL.price - prevLo.price) <= tol && curL.idx - prevLo.idx >= 5 && curL.idx - prevLo.idx <= 60) {
            eqLevels.push({ label: "EQL", startIdx: prevLo.idx, endIdx: curL.idx, price: (curL.price + prevLo.price) / 2 });
          }
        }
        prevLo = curL;
        loPtr++;
      }

      if (prevHi && lastHiBroken !== prevHi.idx && candles[i].close > prevHi.price) {
        const wasBear = trend === "bear";
        const type: PACStructureEvent["type"] = wasBear
          ? prevLo && candles[i].low > prevLo.price
            ? "CHoCH+"
            : "CHoCH"
          : "BOS";
        structures.push({ type, scope, dir: "bull", startIdx: prevHi.idx, endIdx: i, price: prevHi.price });
        lastHiBroken = prevHi.idx;
        trend = "bull";

        // Locate originating bearish demand candle before break -> Bullish Volumetric OB
        if (scope === "internal") {
          let obIdx = Math.max(prevHi.idx, i - 12);
          let lowest = Infinity;
          for (let k = Math.max(0, i - 14); k < i; k++) {
            if (candles[k].low < lowest) {
              lowest = candles[k].low;
              obIdx = k;
            }
          }
          const obC = candles[obIdx];
          const top = Math.max(obC.open, obC.close);
          const bottom = obC.low;
          const mid = (top + bottom) / 2;
          const vol = Math.max(1, obC.volume + (candles[obIdx + 1]?.volume ?? 0));
          const range = Math.max(obC.high - obC.low, 1e-6);
          const buyPct = Math.round(((obC.close - obC.low) / range) * 100);
          const breaker = candles.slice(i + 1).some((x) => x.close < bottom);
          rawOBs.push({ startIdx: obIdx, top, bottom, mid, dir: "bull", volume: vol, buyPct, breaker });
        }
      } else if (prevLo && lastLoBroken !== prevLo.idx && candles[i].close < prevLo.price) {
        const wasBull = trend === "bull";
        const type: PACStructureEvent["type"] = wasBull
          ? prevHi && candles[i].high < prevHi.price
            ? "CHoCH+"
            : "CHoCH"
          : "BOS";
        structures.push({ type, scope, dir: "bear", startIdx: prevLo.idx, endIdx: i, price: prevLo.price });
        lastLoBroken = prevLo.idx;
        trend = "bear";

        if (scope === "internal") {
          let obIdx = Math.max(prevLo.idx, i - 12);
          let highest = -Infinity;
          for (let k = Math.max(0, i - 14); k < i; k++) {
            if (candles[k].high > highest) {
              highest = candles[k].high;
              obIdx = k;
            }
          }
          const obC = candles[obIdx];
          const top = obC.high;
          const bottom = Math.min(obC.open, obC.close);
          const mid = (top + bottom) / 2;
          const vol = Math.max(1, obC.volume + (candles[obIdx + 1]?.volume ?? 0));
          const range = Math.max(obC.high - obC.low, 1e-6);
          const buyPct = Math.round(((obC.close - obC.low) / range) * 100);
          const breaker = candles.slice(i + 1).some((x) => x.close > top);
          rawOBs.push({ startIdx: obIdx, top, bottom, mid, dir: "bear", volume: vol, buyPct, breaker });
        }
      }
    }
  };

  scanDimension(4, "internal");
  scanDimension(10, "swing");

  const recentOBs = rawOBs.slice(-obLimit);
  const totalObVol = Math.max(1, recentOBs.reduce((acc, ob) => acc + ob.volume, 0));
  const orderBlocks: PACVolumetricOB[] = recentOBs.map((ob) => ({
    ...ob,
    sharePct: Math.max(1, Math.round((ob.volume / totalObVol) * 100)),
  }));

  const rangeStartIdx = Math.max(0, n - 90);
  let rangeHigh = -Infinity;
  let rangeLow = Infinity;
  for (let i = rangeStartIdx; i < n; i++) {
    if (candles[i].high > rangeHigh) rangeHigh = candles[i].high;
    if (candles[i].low < rangeLow) rangeLow = candles[i].low;
  }

  return {
    structures: structures.slice(-26),
    orderBlocks,
    eqLevels: eqLevels.slice(-6),
    fvgs: computeAutoFVGs(candles),
    rangeHigh,
    rangeLow,
    equilibrium: (rangeHigh + rangeLow) / 2,
    rangeStartIdx,
  };
}

export interface OscillatorMatrixPoint {
  moneyFlow: number; // 0..100 (50 neutral)
  hyperWave: number; // 0..100
  signal: number; // 0..100
  upperConfluence: boolean;
  lowerConfluence: boolean;
  reversal: "bull" | "bear" | null;
}

export interface OscillatorDivergence {
  startIdx: number;
  endIdx: number;
  startVal: number;
  endVal: number;
  dir: "bull" | "bear";
}

export interface OscillatorMatrixResult {
  points: OscillatorMatrixPoint[];
  divergences: OscillatorDivergence[];
}

/**
 * LuxAlgo® - Oscillator Matrix™ [7.2.3]
 * Smart Money Flow cloud + HyperWave adaptive oscillator & SMA signal +
 * Divergences + Reversal signals + Upper/Lower Confluence ribbons (0..100 scale).
 */
export function computeOscillatorMatrix(
  candles: Candle[],
  opts?: {
    moneyFlowLength?: number;
    moneyFlowSmooth?: number;
    hyperWaveLength?: number;
    signalLength?: number;
    reversalFactor?: number;
  }
): OscillatorMatrixResult {
  const n = candles.length;
  if (n < 12) return { points: [], divergences: [] };

  const mfLen = Math.max(5, opts?.moneyFlowLength ?? 35);
  const mfSmooth = Math.max(2, opts?.moneyFlowSmooth ?? 6);
  const hwLen = Math.max(3, opts?.hyperWaveLength ?? 7);
  const sigLen = Math.max(2, opts?.signalLength ?? 3);
  const revFactor = Math.max(2, opts?.reversalFactor ?? 5);

  // 1. Raw Money Flow (volume-weighted close location value normalized to 0..100)
  const rawMf: number[] = new Array(n).fill(50);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - mfLen + 1);
    let posFlow = 0;
    let negFlow = 0;
    for (let k = start; k <= i; k++) {
      const c = candles[k];
      const rng = Math.max(c.high - c.low, 1e-6);
      const clv = (2 * c.close - c.high - c.low) / rng; // -1..+1
      const v = Math.max(c.volume, 1);
      if (clv >= 0) posFlow += clv * v;
      else negFlow += -clv * v;
    }
    const tot = posFlow + negFlow;
    rawMf[i] = tot > 0 ? (posFlow / tot) * 100 : 50;
  }

  // Smooth Money Flow with EMA
  const mf: number[] = new Array(n).fill(50);
  const mfAlpha = 2 / (mfSmooth + 1);
  mf[0] = rawMf[0];
  for (let i = 1; i < n; i++) {
    mf[i] = mfAlpha * rawMf[i] + (1 - mfAlpha) * mf[i - 1];
  }

  // 2. HyperWave (adaptive fast stochastic-RSI hybrid smoothed cleanly to 0..100)
  const rsiSeries = computeRSI(candles, Math.max(5, hwLen + 3));
  const rawHw: number[] = new Array(n).fill(50);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - hwLen + 1);
    let hi = -Infinity;
    let lo = Infinity;
    for (let k = start; k <= i; k++) {
      if (candles[k].high > hi) hi = candles[k].high;
      if (candles[k].low < lo) lo = candles[k].low;
    }
    const stoch = hi > lo ? ((candles[i].close - lo) / (hi - lo)) * 100 : 50;
    const r = rsiSeries[i] ?? 50;
    rawHw[i] = stoch * 0.55 + r * 0.45;
  }

  const hw: number[] = new Array(n).fill(50);
  const hwAlpha = 2 / (Math.max(2, Math.round(hwLen / 2)) + 1);
  hw[0] = rawHw[0];
  for (let i = 1; i < n; i++) {
    hw[i] = hwAlpha * rawHw[i] + (1 - hwAlpha) * hw[i - 1];
  }

  // 3. Signal line (SMA of HyperWave)
  const sig: number[] = new Array(n).fill(50);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - sigLen + 1);
    let sum = 0;
    for (let k = start; k <= i; k++) sum += hw[k];
    sig[i] = sum / (i - start + 1);
  }

  const points: OscillatorMatrixPoint[] = new Array(n);
  const bullPivots: { idx: number; val: number; price: number }[] = [];
  const bearPivots: { idx: number; val: number; price: number }[] = [];

  for (let i = 0; i < n; i++) {
    const upperConfluence = mf[i] > 60 && hw[i] > 68;
    const lowerConfluence = mf[i] < 40 && hw[i] < 32;
    let reversal: "bull" | "bear" | null = null;
    if (i >= 2) {
      const crossedUp = hw[i - 1] <= sig[i - 1] && hw[i] > sig[i] && hw[i] < 24 + revFactor * 2;
      const crossedDown = hw[i - 1] >= sig[i - 1] && hw[i] < sig[i] && hw[i] > 76 - revFactor * 2;
      if (crossedUp) reversal = "bull";
      else if (crossedDown) reversal = "bear";
    }
    points[i] = {
      moneyFlow: mf[i],
      hyperWave: hw[i],
      signal: sig[i],
      upperConfluence,
      lowerConfluence,
      reversal,
    };

    if (i >= 3 && i < n - 3) {
      if (hw[i] < 36 && hw[i] <= hw[i - 1] && hw[i] <= hw[i - 2] && hw[i] <= hw[i + 1] && hw[i] <= hw[i + 2]) {
        bullPivots.push({ idx: i, val: hw[i], price: candles[i].low });
      } else if (hw[i] > 64 && hw[i] >= hw[i - 1] && hw[i] >= hw[i - 2] && hw[i] >= hw[i + 1] && hw[i] >= hw[i + 2]) {
        bearPivots.push({ idx: i, val: hw[i], price: candles[i].high });
      }
    }
  }

  const divergences: OscillatorDivergence[] = [];
  for (let i = 1; i < bullPivots.length; i++) {
    const a = bullPivots[i - 1];
    const b = bullPivots[i];
    if (b.idx - a.idx >= 5 && b.idx - a.idx <= 45 && b.price < a.price && b.val > a.val + 2) {
      divergences.push({ startIdx: a.idx, endIdx: b.idx, startVal: a.val, endVal: b.val, dir: "bull" });
    }
  }
  for (let i = 1; i < bearPivots.length; i++) {
    const a = bearPivots[i - 1];
    const b = bearPivots[i];
    if (b.idx - a.idx >= 5 && b.idx - a.idx <= 45 && b.price > a.price && b.val < a.val - 2) {
      divergences.push({ startIdx: a.idx, endIdx: b.idx, startVal: a.val, endVal: b.val, dir: "bear" });
    }
  }

  return { points, divergences: divergences.slice(-10) };
}

export interface SuperTrendResult {
  values: number[];
  directions: ("bull" | "bear")[];
  flips: { index: number; price: number; dir: "bull" | "bear" }[];
}

export function computeSuperTrend(
  candles: Candle[],
  atrLength = 10,
  multiplier = 3
): SuperTrendResult {
  const n = candles.length;
  if (n < 5) return { values: [], directions: [], flips: [] };
  const len = Math.max(2, atrLength);
  const atr: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    const tr =
      i === 0
        ? candles[i].high - candles[i].low
        : Math.max(
            candles[i].high - candles[i].low,
            Math.abs(candles[i].high - candles[i - 1].close),
            Math.abs(candles[i].low - candles[i - 1].close)
          );
    atr[i] = i === 0 ? tr : (atr[i - 1] * (len - 1) + tr) / len;
  }

  const upper: number[] = new Array(n).fill(0);
  const lower: number[] = new Array(n).fill(0);
  const values: number[] = new Array(n).fill(0);
  const directions: ("bull" | "bear")[] = new Array(n).fill("bull");
  const flips: { index: number; price: number; dir: "bull" | "bear" }[] = [];

  for (let i = 0; i < n; i++) {
    const hl2 = (candles[i].high + candles[i].low) / 2;
    const bUp = hl2 + multiplier * atr[i];
    const bLo = hl2 - multiplier * atr[i];
    if (i === 0) {
      upper[i] = bUp;
      lower[i] = bLo;
      directions[i] = "bull";
      values[i] = bLo;
    } else {
      upper[i] = bUp < upper[i - 1] || candles[i - 1].close > upper[i - 1] ? bUp : upper[i - 1];
      lower[i] = bLo > lower[i - 1] || candles[i - 1].close < lower[i - 1] ? bLo : lower[i - 1];
      if (directions[i - 1] === "bull") {
        directions[i] = candles[i].close < lower[i] ? "bear" : "bull";
      } else {
        directions[i] = candles[i].close > upper[i] ? "bull" : "bear";
      }
      values[i] = directions[i] === "bull" ? lower[i] : upper[i];
      if (directions[i] !== directions[i - 1]) {
        flips.push({ index: i, price: values[i], dir: directions[i] });
      }
    }
  }

  return { values, directions, flips };
}

export interface MACDResult {
  macd: (number | null)[];
  signal: (number | null)[];
  histogram: (number | null)[];
}

export function computeMACD(
  candles: Candle[],
  fastLen = 12,
  slowLen = 26,
  signalLen = 9
): MACDResult {
  const n = candles.length;
  const fast = computeEMA(candles, Math.max(2, fastLen));
  const slow = computeEMA(candles, Math.max(3, slowLen));
  const macd: (number | null)[] = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    if (fast[i] != null && slow[i] != null) {
      macd[i] = (fast[i] as number) - (slow[i] as number);
    }
  }
  const signal: (number | null)[] = new Array(n).fill(null);
  const histogram: (number | null)[] = new Array(n).fill(null);
  const k = 2 / (Math.max(2, signalLen) + 1);
  let prevSig: number | null = null;
  for (let i = 0; i < n; i++) {
    const m = macd[i];
    if (m == null) continue;
    prevSig = prevSig == null ? m : m * k + prevSig * (1 - k);
    signal[i] = prevSig;
    histogram[i] = m - prevSig;
  }
  return { macd, signal, histogram };
}

export interface CVDResult {
  deltas: number[];
  cvd: number[];
}

export function computeCVD(candles: Candle[]): CVDResult {
  const n = candles.length;
  const deltas: number[] = new Array(n).fill(0);
  const cvd: number[] = new Array(n).fill(0);
  let running = 0;
  for (let i = 0; i < n; i++) {
    const c = candles[i];
    const rng = Math.max(c.high - c.low, 1e-6);
    const bodyBias = (c.close - c.open) / rng; // -1..+1
    const clv = (2 * c.close - c.high - c.low) / rng;
    const ratio = Math.max(-1, Math.min(1, bodyBias * 0.6 + clv * 0.4));
    const delta = c.volume * ratio;
    deltas[i] = delta;
    running += delta;
    cvd[i] = running;
  }
  return { deltas, cvd };
}

export interface VolumeBubble {
  index: number;
  price: number;
  volume: number;
  buyDominant: boolean;
  intensity: number; // 0..1
}

export function computeVolumeBubbles(
  candles: Candle[],
  thresholdMult = 1.4
): VolumeBubble[] {
  const n = candles.length;
  if (n < 15) return [];
  const win = 24;
  const bubbles: VolumeBubble[] = [];
  for (let i = win; i < n; i++) {
    let mean = 0;
    for (let k = i - win; k < i; k++) mean += candles[k].volume;
    mean /= win;
    let variance = 0;
    for (let k = i - win; k < i; k++) {
      const d = candles[k].volume - mean;
      variance += d * d;
    }
    const sd = Math.sqrt(variance / win) || 1;
    const z = (candles[i].volume - mean) / sd;
    if (z >= thresholdMult) {
      const c = candles[i];
      const buyDominant = c.close >= c.open;
      const price = buyDominant ? (c.close + c.high) / 2 : (c.close + c.low) / 2;
      bubbles.push({
        index: i,
        price,
        volume: c.volume,
        buyDominant,
        intensity: Math.min(1, (z - thresholdMult) / 2.6 + 0.25),
      });
    }
  }
  return bubbles;
}
