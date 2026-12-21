import { Candle, OrderBookLevel, TickerState, Timeframe } from "@/types/trading";
import { GOLD_MARKETS, MARKET_MAP, roundTo } from "./marketData";
import {
  fetchTradingViewCandles,
  fetchTradingViewScannerBatch,
  formatTvFeedLabel,
  resolveTradingViewSymbol,
  TvLiveQuote,
  tvQuoteHub,
} from "./tvRealtimeFeed";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return hit.data as T;
}

function setCached<T>(key: string, data: T, ttlMs: number): T {
  memoryCache.set(key, { data, expiresAt: Date.now() + ttlMs });
  return data;
}

async function fetchJson<T>(url: string, timeoutMs = 6500): Promise<T | null> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

export function inferSymbolDecimals(symbol: string, samplePrice?: number): number {
  const known = MARKET_MAP[symbol];
  if (known) return known.decimals;
  const upper = symbol.toUpperCase();
  if (/^(OANDA|FOREXCOM|SWISSQUOTE|SAXO|PYTH):XAUUSD$/i.test(upper)) return 3;
  if (/XAUJPY/i.test(upper)) return 0;
  if (/XAGUSD/i.test(upper)) return 3;
  if (/XAU|GOLD|PAXG|GC1/i.test(upper)) return 2;
  if (/EURUSD|GBPUSD|AUDUSD|NZDUSD|USDCAD|USDCHF/i.test(upper)) return 5;
  if (/JPY/i.test(upper)) return 3;
  if (/=X$/i.test(upper)) return /JPY/i.test(upper) ? 3 : 4;
  if (/^\^TNX|\^TYX|\^FVX|\^IRX|US10Y|US30Y|US05Y/i.test(upper)) return 3;
  if (samplePrice != null && samplePrice > 0) {
    if (samplePrice < 1) return 4;
    if (samplePrice < 10) return 4;
    if (samplePrice < 100) return 2;
    if (samplePrice > 100000) return 0;
  }
  return 2;
}

// ============================================================================
// 1. SWISSQUOTE REAL-TIME INSTITUTIONAL MULTI-TIER BBO (Spot Gold & Metals)
// ============================================================================
interface SwissquotePlatformQuote {
  topo?: { platform?: string; server?: string };
  spreadProfilePrices?: {
    spreadProfile: string;
    bid: number;
    ask: number;
  }[];
  ts?: number;
}

export interface InstitutionalBboTier {
  venue: string;
  bid: number;
  ask: number;
  mid: number;
  spread: number;
}

export async function fetchSwissquoteBBO(
  base: string,
  quote: string
): Promise<{
  bid: number;
  ask: number;
  mid: number;
  spread: number;
  ts: number;
  tiers: InstitutionalBboTier[];
} | null> {
  const cacheKey = `sq:${base}/${quote}`;
  const cached = getCached<{
    bid: number;
    ask: number;
    mid: number;
    spread: number;
    ts: number;
    tiers: InstitutionalBboTier[];
  }>(cacheKey);
  if (cached) return cached;

  const url = `https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/${base}/${quote}`;
  const raw = await fetchJson<SwissquotePlatformQuote[]>(url, 5000);
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const tiers: InstitutionalBboTier[] = [];
  let best: { bid: number; ask: number; mid: number; spread: number; ts: number } | null = null;

  for (const entry of raw) {
    const serverLabel = entry.topo?.server || entry.topo?.platform || "Swissquote";
    for (const p of entry.spreadProfilePrices ?? []) {
      if (p.bid > 0 && p.ask > 0) {
        const mid = (p.bid + p.ask) / 2;
        const spread = Math.max(0, p.ask - p.bid);
        tiers.push({
          venue: `${serverLabel} · ${p.spreadProfile}`,
          bid: p.bid,
          ask: p.ask,
          mid,
          spread,
        });
        if (!best || spread < best.spread) {
          best = { bid: p.bid, ask: p.ask, mid, spread, ts: entry.ts ?? Date.now() };
        }
      }
    }
  }

  if (!best) return null;
  tiers.sort((a, b) => a.spread - b.spread);
  return setCached(cacheKey, { ...best, tiers: tiers.slice(0, 6) }, 2000);
}

// ============================================================================
// 2. COINBASE EXCHANGE REAL L2 ORDER BOOK (BTC-USD, ETH-USD, SOL-USD, XRP-USD)
// ============================================================================
interface CoinbaseBookResponse {
  bids?: [string, string, number][];
  asks?: [string, string, number][];
}

export async function fetchCoinbaseOrderBook(
  pair: string,
  decimals = 2
): Promise<{ asks: OrderBookLevel[]; bids: OrderBookLevel[]; buyPressure: number } | null> {
  const cacheKey = `cb:book:${pair}`;
  let raw = getCached<CoinbaseBookResponse>(cacheKey);
  if (!raw) {
    raw = await fetchJson<CoinbaseBookResponse>(
      `https://api.exchange.coinbase.com/products/${encodeURIComponent(pair)}/book?level=2`,
      4500
    );
    if (!raw || !raw.bids?.length || !raw.asks?.length) return null;
    setCached(cacheKey, raw, 1800);
  }

  let askCum = 0;
  const asksWithCum = raw.asks!.slice(0, 8).map(([pStr, qStr]) => {
    const price = roundTo(parseFloat(pStr), decimals);
    const size = roundTo(parseFloat(qStr), 4);
    askCum = roundTo(askCum + size, 4);
    return { price, size, total: askCum };
  });

  let bidCum = 0;
  const bidsWithCum = raw.bids!.slice(0, 8).map(([pStr, qStr]) => {
    const price = roundTo(parseFloat(pStr), decimals);
    const size = roundTo(parseFloat(qStr), 4);
    bidCum = roundTo(bidCum + size, 4);
    return { price, size, total: bidCum };
  });

  const maxCum = Math.max(askCum, bidCum, 0.0001);
  return {
    asks: asksWithCum
      .map((a) => ({ ...a, depthPercent: Math.max(4, Math.round((a.total / maxCum) * 100)) }))
      .reverse(),
    bids: bidsWithCum.map((b) => ({
      ...b,
      depthPercent: Math.max(4, Math.round((b.total / maxCum) * 100)),
    })),
    buyPressure: Math.round((bidCum / Math.max(bidCum + askCum, 0.0001)) * 100),
  };
}

// ============================================================================
// 3. BINANCE SPOT REAL DATA (PAXGUSDT & Dynamic *USDT Pairs ONLY)
// ============================================================================
interface BinanceDepthResponse {
  lastUpdateId: number;
  bids: [string, string][];
  asks: [string, string][];
}

const BINANCE_INTERVAL_MAP: Record<Timeframe, string> = {
  "1m": "1m",
  "5m": "5m",
  "15m": "15m",
  "1H": "1h",
  "4H": "4h",
  "1D": "1d",
  "1W": "1w",
};

export async function fetchBinanceCandles(
  pair: string,
  timeframe: Timeframe,
  limit = 240,
  decimals = 2
): Promise<Candle[] | null> {
  const interval = BINANCE_INTERVAL_MAP[timeframe] ?? "15m";
  const cacheKey = `bn:klines:${pair}:${interval}:${limit}`;
  const cached = getCached<Candle[]>(cacheKey);
  if (cached) return cached;

  const url = `https://api.binance.com/api/v3/klines?symbol=${pair}&interval=${interval}&limit=${limit}`;
  const raw = await fetchJson<(string | number)[][]>(url, 5500);
  if (!Array.isArray(raw) || raw.length === 0) return null;

  const candles: Candle[] = raw.map((row) => {
    const open = parseFloat(String(row[1]));
    const high = parseFloat(String(row[2]));
    const low = parseFloat(String(row[3]));
    const close = parseFloat(String(row[4]));
    const volume = parseFloat(String(row[5])) || 0;
    const rawTakerBuyVol = parseFloat(String(row[9]));
    const orderFlowAvailable = Number.isFinite(rawTakerBuyVol) && rawTakerBuyVol >= 0;
    const takerBuyVol = orderFlowAvailable
      ? Math.min(volume, rawTakerBuyVol)
      : 0;
    return {
      time: Math.floor(Number(row[0]) / 1000),
      open: roundTo(open, decimals),
      high: roundTo(high, decimals),
      low: roundTo(low, decimals),
      close: roundTo(close, decimals),
      volume: Math.max(0, volume),
      buyVolume: takerBuyVol,
      sellVolume: Math.max(0, volume - takerBuyVol),
      orderFlowAvailable,
    };
  });

  return setCached(cacheKey, candles, 4000);
}

export async function fetchBinanceOrderBook(
  pair = "PAXGUSDT",
  limit = 10,
  decimals = 2
): Promise<{ asks: OrderBookLevel[]; bids: OrderBookLevel[]; buyPressure: number } | null> {
  const cacheKey = `bn:depth:${pair}:${limit}`;
  let raw = getCached<BinanceDepthResponse>(cacheKey);
  if (!raw) {
    raw = await fetchJson<BinanceDepthResponse>(
      `https://api.binance.com/api/v3/depth?symbol=${pair}&limit=${limit}`,
      4500
    );
    if (!raw || !raw.bids?.length || !raw.asks?.length) return null;
    setCached(cacheKey, raw, 1800);
  }

  let askCum = 0;
  const asksWithCum = raw.asks.slice(0, 8).map(([pStr, qStr]) => {
    const price = roundTo(parseFloat(pStr), decimals);
    const size = roundTo(parseFloat(qStr), 3);
    askCum = roundTo(askCum + size, 3);
    return { price, size, total: askCum };
  });

  let bidCum = 0;
  const bidsWithCum = raw.bids.slice(0, 8).map(([pStr, qStr]) => {
    const price = roundTo(parseFloat(pStr), decimals);
    const size = roundTo(parseFloat(qStr), 3);
    bidCum = roundTo(bidCum + size, 3);
    return { price, size, total: bidCum };
  });

  const maxCum = Math.max(askCum, bidCum, 0.001);
  return {
    asks: asksWithCum
      .map((a) => ({ ...a, depthPercent: Math.max(4, Math.round((a.total / maxCum) * 100)) }))
      .reverse(),
    bids: bidsWithCum.map((b) => ({
      ...b,
      depthPercent: Math.max(4, Math.round((b.total / maxCum) * 100)),
    })),
    buyPressure: Math.round((bidCum / Math.max(bidCum + askCum, 0.0001)) * 100),
  };
}

// ============================================================================
// 4. YAHOO FINANCE SECONDARY FALLBACK (for exotic Yahoo-only tickers)
// ============================================================================
interface YahooChartResponse {
  chart?: {
    result?: {
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketVolume?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: {
          open?: (number | null)[];
          high?: (number | null)[];
          low?: (number | null)[];
          close?: (number | null)[];
          volume?: (number | null)[];
        }[];
      };
    }[];
  };
}

const YAHOO_TF_PARAMS: Record<Timeframe, { interval: string; range: string; aggregate4h?: boolean }> = {
  "1m": { interval: "1m", range: "1d" },
  "5m": { interval: "5m", range: "5d" },
  "15m": { interval: "15m", range: "5d" },
  "1H": { interval: "60m", range: "1mo" },
  "4H": { interval: "60m", range: "3mo", aggregate4h: true },
  "1D": { interval: "1d", range: "1y" },
  "1W": { interval: "1wk", range: "5y" },
};

function aggregateCandles(candles: Candle[], groupSize: number, decimals: number): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += groupSize) {
    const chunk = candles.slice(i, i + groupSize);
    if (!chunk.length) continue;
    out.push({
      time: chunk[0].time,
      open: roundTo(chunk[0].open, decimals),
      high: roundTo(Math.max(...chunk.map((c) => c.high)), decimals),
      low: roundTo(Math.min(...chunk.map((c) => c.low)), decimals),
      close: roundTo(chunk[chunk.length - 1].close, decimals),
      volume: Math.round(chunk.reduce((s, c) => s + c.volume, 0)),
      buyVolume: chunk.every((c) => c.orderFlowAvailable)
        ? Math.round(chunk.reduce((s, c) => s + c.buyVolume, 0))
        : 0,
      sellVolume: chunk.every((c) => c.orderFlowAvailable)
        ? Math.round(chunk.reduce((s, c) => s + c.sellVolume, 0))
        : 0,
      orderFlowAvailable: chunk.every((c) => c.orderFlowAvailable),
    });
  }
  return out;
}

export async function fetchYahooChart(
  yahooTicker: string,
  timeframe: Timeframe,
  decimals = 2
): Promise<{
  candles: Candle[];
  meta: NonNullable<NonNullable<YahooChartResponse["chart"]>["result"]>[0]["meta"];
} | null> {
  const cfg = YAHOO_TF_PARAMS[timeframe] ?? YAHOO_TF_PARAMS["15m"];
  const cacheKey = `yf:${yahooTicker}:${cfg.interval}:${cfg.range}`;
  const cached = getCached<{
    candles: Candle[];
    meta: NonNullable<NonNullable<YahooChartResponse["chart"]>["result"]>[0]["meta"];
  }>(cacheKey);
  if (cached) return cached;

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooTicker
  )}?interval=${cfg.interval}&range=${cfg.range}&includePrePost=true`;

  const json = await fetchJson<YahooChartResponse>(url, 6500);
  const result = json?.chart?.result?.[0];
  if (!result || !result.timestamp || !result.indicators?.quote?.[0]) return null;

  const ts = result.timestamp;
  const q = result.indicators.quote[0];
  const parsed: Candle[] = [];
  for (let i = 0; i < ts.length; i++) {
    const o = q.open?.[i];
    const h = q.high?.[i];
    const l = q.low?.[i];
    const c = q.close?.[i];
    if (o == null || h == null || l == null || c == null) continue;
    const rawVol = Math.max(0, q.volume?.[i] ?? 0);
    parsed.push({
      time: ts[i],
      open: roundTo(o, decimals),
      high: roundTo(h, decimals),
      low: roundTo(l, decimals),
      close: roundTo(c, decimals),
      volume: Math.round(rawVol),
      buyVolume: 0,
      sellVolume: 0,
      orderFlowAvailable: false,
    });
  }
  if (!parsed.length) return null;

  const finalCandles = cfg.aggregate4h
    ? aggregateCandles(parsed, 4, decimals).slice(-240)
    : parsed.slice(-240);
  return setCached(cacheKey, { candles: finalCandles, meta: result.meta }, 8000);
}

// ============================================================================
// 5. UNIFIED 100% REAL CANDLES RESOLVER (INSTITUTIONAL FEEDS)
// ============================================================================
export async function getRealCandles(
  symbol: string,
  timeframe: Timeframe
): Promise<{ candles: Candle[]; source: string } | null> {
  const decimals = inferSymbolDecimals(symbol);

  // 1. Native Binance Spot klines ONLY for genuine Binance Spot pairs (PAXGUSDT, *USDT)
  if (symbol === "PAXGUSDT" || /^[A-Z0-9]{2,14}USDT$/i.test(symbol)) {
    const pair = symbol.toUpperCase();
    const bn = await fetchBinanceCandles(pair, timeframe, 500, decimals);
    if (bn && bn.length > 0) {
      return { candles: bn, source: `Binance · ${pair}` };
    }
  }

  // 2. Primary: Real-time Institutional TradingView WebSocket OHLCV
  //    - XAUUSD -> VANTAGE:XAUUSD with OANDA:XAUUSD / TVC:GOLD fallback
  //    - BTC-USD / ETH-USD / SOL-USD / XRP-USD -> COINBASE:*
  //    - Broker-specific symbols (OANDA:XAUUSD, FOREXCOM:XAUUSD, TVC:GOLD, PYTH:XAUUSD, etc.) -> exact broker feed!
  const primaryTv = resolveTradingViewSymbol(symbol);
  const tvCandidates =
    symbol === "XAUUSD" ? [primaryTv, "OANDA:XAUUSD", "TVC:GOLD", "FOREXCOM:XAUUSD"] : [primaryTv];

  for (const tvSym of tvCandidates) {
    const candles = await fetchTradingViewCandles(tvSym, timeframe, 500, decimals);
    if (candles && candles.length > 0) {
      // Ensure the live quote hub is also subscribed to this symbol so live ticks stay 100% synchronized
      tvQuoteHub.subscribe([tvSym]);
      const liveQ = tvQuoteHub.getQuote(tvSym);
      const out = candles.slice();
      if (liveQ?.lp != null) {
        const last = out[out.length - 1];
        const livePrice = roundTo(liveQ.lp, decimals);
        // Only patch the current forming candle from the EXACT SAME feed (never cross-contaminate!)
        out[out.length - 1] = {
          ...last,
          close: livePrice,
          high: roundTo(Math.max(last.high, livePrice), decimals),
          low: roundTo(Math.min(last.low, livePrice), decimals),
        };
      }
      return { candles: out, source: formatTvFeedLabel(tvSym) };
    }
  }

  // 3. Secondary fallback: Yahoo Finance (only for symbols unavailable on TradingView)
  const yfTicker =
    symbol === "GC1!" ? "GC=F" : symbol === "DXY" ? "DX-Y.NYB" : symbol === "XPTUSD" ? "PL=F" : symbol;
  const yf = await fetchYahooChart(yfTicker, timeframe, decimals);
  if (yf?.candles.length) {
    return { candles: yf.candles, source: "Yahoo Finance" };
  }

  return null;
}

// ============================================================================
// 6. REAL 1M SPARKLINE CACHE (24-30 REAL DAILY CLOSES PER WATCHLIST SYMBOL)
// ============================================================================
const sparklineCache = new Map<string, { data: number[]; expiresAt: number }>();
let sparklineWarmStarted = false;

async function getRealSparkline(symbol: string, tvSymbol: string, decimals: number): Promise<number[]> {
  const hit = sparklineCache.get(symbol);
  if (hit && Date.now() < hit.expiresAt) return hit.data;

  const candles = await fetchTradingViewCandles(tvSymbol, "1D", 30, decimals);
  if (candles && candles.length >= 2) {
    const closes = candles.map((c) => roundTo(c.close, decimals));
    sparklineCache.set(symbol, { data: closes, expiresAt: Date.now() + 10 * 60_000 });
    return closes;
  }
  return hit?.data ?? [];
}

function triggerSparklineWarmup() {
  if (sparklineWarmStarted) return;
  sparklineWarmStarted = true;
  // Warm up real 1M daily sparklines in small parallel batches without blocking the first quote response
  (async () => {
    const batchSize = 4;
    for (let i = 0; i < GOLD_MARKETS.length; i += batchSize) {
      const slice = GOLD_MARKETS.slice(i, i + batchSize);
      await Promise.all(
        slice.map((m) =>
          getRealSparkline(m.symbol, resolveTradingViewSymbol(m.symbol), m.decimals).catch(() => [])
        )
      );
    }
    // Allow periodic refresh after 10 minutes
    setTimeout(() => {
      sparklineWarmStarted = false;
    }, 10 * 60_000);
  })();
}

// ============================================================================
// 7. BUILD TICKER STATE FROM REAL TRADINGVIEW LIVE QUOTE
// ============================================================================
export function tvQuoteToTickerState(
  symbol: string,
  q: TvLiveQuote,
  sparkline: number[]
): TickerState | null {
  if (q.lp == null || !Number.isFinite(q.lp) || q.lp <= 0) return null;
  const decimals = inferSymbolDecimals(symbol, q.lp);
  const market = MARKET_MAP[symbol];
  const price = roundTo(q.lp, decimals);

  const open24h =
    q.open != null && q.open > 0
      ? roundTo(q.open, decimals)
      : q.change != null
        ? roundTo(price - q.change, decimals)
        : price;

  // For 24h Crypto/FX/Commodities use session open delta when open is present,
  // and for Equities/ETFs use TradingView's official daily change vs previous close
  const isEquityOrEtf = market?.category === "Stocks" || market?.category === "ETFs";
  let change: number;
  let changePercent: number;
  if (!isEquityOrEtf && q.open != null && q.open > 0) {
    change = roundTo(price - open24h, decimals);
    changePercent = roundTo((change / open24h) * 100, 2);
  } else if (q.change != null && q.changePercent != null) {
    change = roundTo(q.change, decimals);
    changePercent = roundTo(q.changePercent, 2);
  } else {
    change = roundTo(price - open24h, decimals);
    changePercent = open24h > 0 ? roundTo((change / open24h) * 100, 2) : 0;
  }

  const fallbackSpread = market?.spread ?? 0;
  const hasRealBbo = q.bid != null && q.ask != null && q.bid > 0 && q.ask >= q.bid;
  const bid = roundTo(hasRealBbo ? q.bid! : price - fallbackSpread / 2, decimals);
  const ask = roundTo(hasRealBbo ? q.ask! : price + fallbackSpread / 2, decimals);

  const high24h = roundTo(Math.max(price, q.high ?? price, open24h), decimals);
  const low24h = roundTo(Math.min(price, q.low ?? price, open24h), decimals);
  const volume24h = q.volume != null && q.volume > 0 ? Math.round(q.volume) : 0;

  const finalSparkline =
    sparkline.length >= 2
      ? [...sparkline.slice(0, -1), price]
      : [open24h, price];

  return {
    symbol,
    price,
    open24h,
    bid,
    ask,
    change,
    changePercent,
    high24h,
    low24h,
    volume24h,
    sparkline: finalSparkline,
  };
}

// ============================================================================
// 8. UNIFIED REAL QUOTES (ALL WATCHLIST SYMBOLS + DYNAMIC SYMBOLS)
// ============================================================================
export async function getAllRealQuotes(): Promise<{
  tickers: Record<string, TickerState>;
  sources: string[];
  updatedAt: number;
}> {
  const cacheKey = "all-real-quotes";
  const cached = getCached<{
    tickers: Record<string, TickerState>;
    sources: string[];
    updatedAt: number;
  }>(cacheKey);
  if (cached) return cached;

  triggerSparklineWarmup();

  const tvPairs = GOLD_MARKETS.map((m) => ({
    symbol: m.symbol,
    tvSymbol: resolveTradingViewSymbol(m.symbol),
    decimals: m.decimals,
  }));
  const tvSymbols = tvPairs.map((p) => p.tvSymbol);

  // 1. Live persistent WebSocket hub (instant once warm) + 1 batch scanner fallback for cold start
  const wsQuotes = await tvQuoteHub.ensureQuotes(tvSymbols, 2200);
  const missingTv = tvSymbols.filter((s) => wsQuotes[s]?.lp == null);
  const scannerQuotes =
    missingTv.length > 0 ? await fetchTradingViewScannerBatch(missingTv) : {};

  const tickers: Record<string, TickerState> = {};
  const sources = new Set<string>();

  for (const item of tvPairs) {
    const q = wsQuotes[item.tvSymbol] ?? scannerQuotes[item.tvSymbol];
    if (!q || q.lp == null) continue;
    const spark = sparklineCache.get(item.symbol)?.data ?? [];
    const state = tvQuoteToTickerState(item.symbol, q, spark);
    if (state) {
      tickers[item.symbol] = state;
      if (item.tvSymbol.startsWith("COINBASE:")) sources.add("Coinbase");
      else if (item.tvSymbol.startsWith("VANTAGE:") || item.tvSymbol.startsWith("OANDA:"))
        sources.add("Spot Metals & FX");
      else if (item.tvSymbol.startsWith("BINANCE:")) sources.add("Binance");
      else if (item.tvSymbol.startsWith("NASDAQ:") || item.tvSymbol.startsWith("AMEX:"))
        sources.add("NASDAQ/NYSE");
      else if (item.tvSymbol.startsWith("COMEX:")) sources.add("COMEX");
    }
  }

  return setCached(
    cacheKey,
    {
      tickers,
      sources: Array.from(sources),
      updatedAt: Date.now(),
    },
    1000
  );
}

export async function getDynamicRealQuote(symbol: string): Promise<TickerState | null> {
  const cacheKey = `dyn-quote:${symbol}`;
  const cached = getCached<TickerState>(cacheKey);
  if (cached) return cached;

  const tvSymbol = resolveTradingViewSymbol(symbol);
  const wsQuotes = await tvQuoteHub.ensureQuotes([tvSymbol], 2200);
  let q: TvLiveQuote | undefined = wsQuotes[tvSymbol];
  if (!q || q.lp == null) {
    const scan = await fetchTradingViewScannerBatch([tvSymbol]);
    q = scan[tvSymbol];
  }

  if (q && q.lp != null) {
    const spark = sparklineCache.get(symbol)?.data ?? [];
    const state = tvQuoteToTickerState(symbol, q, spark);
    if (state) {
      // Warm sparkline in background
      if (spark.length < 2) {
        getRealSparkline(symbol, tvSymbol, inferSymbolDecimals(symbol, state.price)).catch(() => {});
      }
      return setCached(cacheKey, state, 1200);
    }
  }

  // Fallback to Yahoo Finance only if TradingView couldn't resolve the ticker
  const yf = await fetchYahooChart(symbol, "1D", 6);
  if (!yf?.candles.length) return null;
  const candles = yf.candles;
  const lastClose = candles[candles.length - 1].close;
  const price = yf.meta?.regularMarketPrice ?? lastClose;
  const dec = inferSymbolDecimals(symbol, price);
  const prevClose =
    yf.meta?.chartPreviousClose ?? yf.meta?.previousClose ?? candles[0]?.open ?? price;
  const pct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;
  const change = roundTo(price - prevClose, dec);
  const state: TickerState = {
    symbol,
    price: roundTo(price, dec),
    open24h: roundTo(price - change, dec),
    bid: roundTo(price, dec),
    ask: roundTo(price, dec),
    change,
    changePercent: roundTo(pct, 2),
    high24h: roundTo(Math.max(price, yf.meta?.regularMarketDayHigh ?? price), dec),
    low24h: roundTo(Math.min(price, yf.meta?.regularMarketDayLow ?? price), dec),
    volume24h: yf.meta?.regularMarketVolume ?? candles[candles.length - 1].volume,
    sparkline: candles.slice(-24).map((c) => roundTo(c.close, dec)),
  };
  return setCached(cacheKey, state, 2500);
}
