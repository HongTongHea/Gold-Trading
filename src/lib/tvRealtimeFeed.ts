import { Candle, Timeframe } from "@/types/trading";
import { roundTo } from "./marketData";

const TV_WS_URL = "wss://data.tradingview.com/socket.io/websocket?from=chart%2F";
const TV_ORIGIN = "https://www.tradingview.com";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const TV_TIMEFRAME_MAP: Record<Timeframe, string> = {
  "1m": "1",
  "5m": "5",
  "15m": "15",
  "1H": "60",
  "4H": "240",
  "1D": "1D",
  "1W": "1W",
};

/**
 * Canonical mapping from local app symbols -> exact real-time institutional TradingView feeds.
 * XAUUSD uses VANTAGE:XAUUSD (with real tick volume & bid/ask).
 * Crypto USD pairs use COINBASE:*.
 */
export const SYMBOL_TO_TV: Record<string, string> = {
  XAUUSD: "VANTAGE:XAUUSD",
  "PYTH:XAUUSD": "PYTH:XAUUSD",
  XAGUSD: "OANDA:XAGUSD",
  XAUEUR: "OANDA:XAUEUR",
  XAUGBP: "OANDA:XAUGBP",
  XAUJPY: "OANDA:XAUJPY",
  XPTUSD: "TVC:PLATINUM",
  "GC1!": "COMEX:GC1!",
  PAXGUSDT: "BINANCE:PAXGUSDT",
  "BTC-USD": "COINBASE:BTCUSD",
  "ETH-USD": "COINBASE:ETHUSD",
  "SOL-USD": "COINBASE:SOLUSD",
  "XRP-USD": "COINBASE:XRPUSD",
  NVDA: "NASDAQ:NVDA",
  AAPL: "NASDAQ:AAPL",
  TSLA: "NASDAQ:TSLA",
  SPY: "AMEX:SPY",
  QQQ: "NASDAQ:QQQ",
  IWM: "AMEX:IWM",
  GLD: "AMEX:GLD",
  DXY: "TVC:DXY",
  EURUSD: "OANDA:EURUSD",
  "EURUSD=X": "OANDA:EURUSD",
  GBPUSD: "OANDA:GBPUSD",
  "GBPUSD=X": "OANDA:GBPUSD",
  USDJPY: "OANDA:USDJPY",
  "USDJPY=X": "OANDA:USDJPY",
  "^GSPC": "SP:SPX",
  "^NDX": "NASDAQ:NDX",
  "^DJI": "DJ:DJI",
  "^VIX": "TVC:VIX",
  "^TNX": "TVC:US10Y",
  "^TYX": "TVC:US30Y",
  "^FVX": "TVC:US05Y",
};

export function resolveTradingViewSymbol(symbol: string): string {
  const trimmed = symbol.trim();
  if (SYMBOL_TO_TV[trimmed]) return SYMBOL_TO_TV[trimmed];
  const upper = trimmed.toUpperCase();
  if (SYMBOL_TO_TV[upper]) return SYMBOL_TO_TV[upper];

  // Already a qualified EXCHANGE:SYMBOL (e.g. OANDA:XAUUSD, TVC:GOLD, FOREXCOM:XAUUSD, NASDAQ:MSFT)
  if (/^[A-Z0-9_.-]+:[A-Z0-9_./!-]+$/i.test(trimmed)) {
    return upper;
  }

  // Dynamic Binance USDT pairs
  if (/^[A-Z0-9]{2,14}USDT$/.test(upper)) {
    return `BINANCE:${upper}`;
  }

  // Yahoo Forex format e.g. AUDUSD=X
  if (/^[A-Z]{6}=X$/.test(upper)) {
    return `OANDA:${upper.slice(0, 6)}`;
  }

  // Yahoo continuous futures e.g. CL=F, SI=F, ES=F
  if (/^[A-Z]{1,4}=F$/.test(upper)) {
    const root = upper.slice(0, -2);
    if (root === "GC") return "COMEX:GC1!";
    if (root === "SI") return "COMEX:SI1!";
    if (root === "PL") return "NYMEX:PL1!";
    if (root === "CL") return "NYMEX:CL1!";
    if (root === "NG") return "NYMEX:NG1!";
    if (root === "ES") return "CME_MINI:ES1!";
    if (root === "NQ") return "CME_MINI:NQ1!";
    return `${root}1!`;
  }

  return upper;
}

export function formatTvFeedLabel(tvSymbol: string): string {
  const idx = tvSymbol.indexOf(":");
  if (idx === -1) return tvSymbol;
  const ex = tvSymbol.slice(0, idx);
  const sym = tvSymbol.slice(idx + 1);
  if (tvSymbol === "VANTAGE:XAUUSD") return "Spot XAU/USD · Live";
  return `${ex} · ${sym}`;
}

function encodeTvPacket(method: string, params: unknown[]): string {
  const payload = JSON.stringify({ m: method, p: params });
  return `~m~${payload.length}~m~${payload}`;
}

function parseTvFrames(raw: string): string[] {
  const frames: string[] = [];
  let pos = 0;
  while (pos < raw.length) {
    if (!raw.startsWith("~m~", pos)) {
      const next = raw.indexOf("~m~", pos);
      if (next === -1) break;
      pos = next;
    }
    const lenStart = pos + 3;
    const lenEnd = raw.indexOf("~m~", lenStart);
    if (lenEnd === -1) break;
    const len = parseInt(raw.slice(lenStart, lenEnd), 10);
    if (!Number.isFinite(len) || len <= 0) break;
    const bodyStart = lenEnd + 3;
    const body = raw.slice(bodyStart, bodyStart + len);
    frames.push(body);
    pos = bodyStart + len;
  }
  return frames;
}

function sanitizeNumber(v: unknown): number | undefined {
  if (typeof v !== "number" || !Number.isFinite(v)) return undefined;
  // TradingView uses 1e100 as an "empty/not available" sentinel for volume on some CFD feeds
  if (Math.abs(v) > 1e15) return undefined;
  return v;
}

// ============================================================================
// 1. REAL-TIME TRADINGVIEW OHLCV CANDLES (WITH CONCURRENT DEDUP & SHORT CACHE)
// ============================================================================
interface CachedSeries {
  candles: Candle[];
  expiresAt: number;
}

const candleCache = new Map<string, CachedSeries>();
const inflightCandleReqs = new Map<string, Promise<Candle[] | null>>();

function fetchTradingViewCandlesRaw(
  tvSymbol: string,
  timeframe: Timeframe,
  limit = 240,
  decimals = 2
): Promise<Candle[] | null> {
  const tvTf = TV_TIMEFRAME_MAP[timeframe] ?? "15";

  return new Promise((resolve) => {
    let settled = false;
    let ws: WebSocket | null = null;

    const finish = (result: Candle[] | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
          ws.close();
        }
      } catch {
        // ignore
      }
      resolve(result);
    };

    const timer = setTimeout(() => finish(null), 8000);

    try {
      // Node 22 built-in undici WebSocket supports custom headers via the 2nd options arg
      ws = new (WebSocket as unknown as new (
        url: string,
        opts?: { headers?: Record<string, string> }
      ) => WebSocket)(TV_WS_URL, {
        headers: {
          Origin: TV_ORIGIN,
          "User-Agent": USER_AGENT,
        },
      });
    } catch {
      finish(null);
      return;
    }

    const cs = `cs_${Math.random().toString(36).slice(2, 12)}`;

    ws.onopen = () => {
      try {
        ws?.send(encodeTvPacket("set_auth_token", ["unauthorized_user_token"]));
        ws?.send(encodeTvPacket("chart_create_session", [cs, ""]));
        ws?.send(
          encodeTvPacket("resolve_symbol", [
            cs,
            "sds_sym_1",
            `=${JSON.stringify({ symbol: tvSymbol, adjustment: "splits", session: "regular" })}`,
          ])
        );
        ws?.send(encodeTvPacket("create_series", [cs, "sds_1", "s1", "sds_sym_1", tvTf, limit, ""]));
      } catch {
        finish(null);
      }
    };

    ws.onmessage = (ev) => {
      const frames = parseTvFrames(String(ev.data));
      for (const frame of frames) {
        if (frame.startsWith("~h~")) {
          try {
            ws?.send(`~m~${frame.length}~m~${frame}`);
          } catch {
            // ignore
          }
          continue;
        }
        try {
          const msg = JSON.parse(frame) as {
            m?: string;
            p?: [string, { sds_1?: { s?: { v?: number[] }[] } }];
          };
          if (msg.m === "timescale_update" && msg.p?.[1]?.sds_1?.s?.length) {
            const rows = msg.p[1].sds_1.s;
            const parsed: Candle[] = [];
            for (const row of rows) {
              const v = row.v;
              if (!Array.isArray(v) || v.length < 5) continue;
              const time = Math.floor(Number(v[0]));
              const open = sanitizeNumber(v[1]);
              const high = sanitizeNumber(v[2]);
              const low = sanitizeNumber(v[3]);
              const close = sanitizeNumber(v[4]);
              if (
                !Number.isFinite(time) ||
                open == null ||
                high == null ||
                low == null ||
                close == null
              ) {
                continue;
              }
              const rawVol = sanitizeNumber(v[5]) ?? 0;
              const range = Math.max(high - low, 1e-6);
              const bullRatio = Math.max(0.15, Math.min(0.85, (close - low) / range));
              const volume = Math.round(rawVol * 100) / 100;
              parsed.push({
                time,
                open: roundTo(open, decimals),
                high: roundTo(high, decimals),
                low: roundTo(low, decimals),
                close: roundTo(close, decimals),
                volume,
                buyVolume: Math.round(volume * bullRatio * 100) / 100,
                sellVolume: Math.max(0, Math.round(volume * (1 - bullRatio) * 100) / 100),
              });
            }
            if (parsed.length > 0) {
              finish(parsed);
              return;
            }
          }
          if (msg.m === "symbol_error" || msg.m === "series_error") {
            finish(null);
            return;
          }
        } catch {
          // ignore non-JSON frames
        }
      }
    };

    ws.onerror = () => finish(null);
    ws.onclose = () => finish(null);
  });
}

export async function fetchTradingViewCandles(
  tvSymbol: string,
  timeframe: Timeframe,
  limit = 240,
  decimals = 2
): Promise<Candle[] | null> {
  const key = `${tvSymbol}:${timeframe}:${limit}:${decimals}`;
  const hit = candleCache.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.candles;
  }

  const existing = inflightCandleReqs.get(key);
  if (existing) return existing;

  const ttlMs = timeframe === "1m" || timeframe === "5m" ? 2000 : timeframe === "15m" ? 2800 : 6000;
  const req = fetchTradingViewCandlesRaw(tvSymbol, timeframe, limit, decimals)
    .then((candles) => {
      if (candles && candles.length > 0) {
        candleCache.set(key, { candles, expiresAt: Date.now() + ttlMs });
      }
      return candles;
    })
    .finally(() => {
      inflightCandleReqs.delete(key);
    });

  inflightCandleReqs.set(key, req);
  return req;
}

// ============================================================================
// 2. PERSISTENT SERVER-SIDE TRADINGVIEW LIVE QUOTE STREAM HUB
// ============================================================================
export interface TvLiveQuote {
  tvSymbol: string;
  lp?: number;
  bid?: number;
  ask?: number;
  open?: number;
  high?: number;
  low?: number;
  prevClose?: number;
  change?: number;
  changePercent?: number;
  volume?: number;
  updatedAt: number;
}

type QuoteListener = (quote: TvLiveQuote) => void;

class TvLiveQuoteHub {
  private ws: WebSocket | null = null;
  private quoteSession = "";
  private subscribed = new Set<string>();
  private quotes = new Map<string, TvLiveQuote>();
  private listeners = new Set<QuoteListener>();
  private connecting = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private readyPromise: Promise<void> | null = null;
  private readyResolve: (() => void) | null = null;

  subscribe(tvSymbols: string[]) {
    let added = false;
    for (const s of tvSymbols) {
      if (!s) continue;
      if (!this.subscribed.has(s)) {
        this.subscribed.add(s);
        added = true;
        if (this.ws && this.ws.readyState === WebSocket.OPEN && this.quoteSession) {
          try {
            this.ws.send(encodeTvPacket("quote_add_symbols", [this.quoteSession, s]));
          } catch {
            // reconnect handles it
          }
        }
      }
    }
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
      this.connect();
    } else if (added && this.ws.readyState === WebSocket.CONNECTING) {
      // onopen will add all subscribed symbols
    }
  }

  getQuote(tvSymbol: string): TvLiveQuote | null {
    return this.quotes.get(tvSymbol) ?? null;
  }

  getQuotes(tvSymbols: string[]): Record<string, TvLiveQuote> {
    const out: Record<string, TvLiveQuote> = {};
    for (const s of tvSymbols) {
      const q = this.quotes.get(s);
      if (q && q.lp != null) out[s] = q;
    }
    return out;
  }

  onTick(listener: QuoteListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async ensureQuotes(tvSymbols: string[], timeoutMs = 2800): Promise<Record<string, TvLiveQuote>> {
    this.subscribe(tvSymbols);

    const hasAll = () => tvSymbols.every((s) => this.quotes.get(s)?.lp != null);
    if (hasAll()) return this.getQuotes(tvSymbols);

    await new Promise<void>((resolve) => {
      const start = Date.now();
      const check = () => {
        if (hasAll() || Date.now() - start >= timeoutMs) {
          resolve();
          return;
        }
        setTimeout(check, 80);
      };
      setTimeout(check, 80);
    });

    return this.getQuotes(tvSymbols);
  }

  private connect() {
    if (this.connecting) return;
    this.connecting = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.readyPromise = new Promise((res) => {
      this.readyResolve = res;
    });

    try {
      const ws = new (WebSocket as unknown as new (
        url: string,
        opts?: { headers?: Record<string, string> }
      ) => WebSocket)(TV_WS_URL, {
        headers: {
          Origin: TV_ORIGIN,
          "User-Agent": USER_AGENT,
        },
      });
      this.ws = ws;
      this.quoteSession = `qs_${Math.random().toString(36).slice(2, 12)}`;

      ws.onopen = () => {
        this.connecting = false;
        try {
          ws.send(encodeTvPacket("set_auth_token", ["unauthorized_user_token"]));
          ws.send(encodeTvPacket("quote_create_session", [this.quoteSession]));
          ws.send(
            encodeTvPacket("quote_set_fields", [
              this.quoteSession,
              "lp",
              "bid",
              "ask",
              "ch",
              "chp",
              "open_price",
              "high_price",
              "low_price",
              "prev_close_price",
              "volume",
            ])
          );
          for (const sym of this.subscribed) {
            ws.send(encodeTvPacket("quote_add_symbols", [this.quoteSession, sym]));
          }
          this.readyResolve?.();
        } catch {
          this.scheduleReconnect();
        }
      };

      ws.onmessage = (ev) => {
        const frames = parseTvFrames(String(ev.data));
        for (const frame of frames) {
          if (frame.startsWith("~h~")) {
            try {
              ws.send(`~m~${frame.length}~m~${frame}`);
            } catch {
              // ignore
            }
            continue;
          }
          try {
            const msg = JSON.parse(frame) as {
              m?: string;
              p?: [string, { n?: string; s?: string; v?: Record<string, unknown> }];
            };
            if (msg.m === "qsd" && msg.p?.[1]?.n && msg.p?.[1]?.v) {
              const tvSym = msg.p[1].n;
              const v = msg.p[1].v;
              const prev = this.quotes.get(tvSym) ?? { tvSymbol: tvSym, updatedAt: Date.now() };
              const next: TvLiveQuote = {
                ...prev,
                lp: sanitizeNumber(v.lp) ?? prev.lp,
                bid: sanitizeNumber(v.bid) ?? prev.bid,
                ask: sanitizeNumber(v.ask) ?? prev.ask,
                open: sanitizeNumber(v.open_price) ?? prev.open,
                high: sanitizeNumber(v.high_price) ?? prev.high,
                low: sanitizeNumber(v.low_price) ?? prev.low,
                prevClose: sanitizeNumber(v.prev_close_price) ?? prev.prevClose,
                change: sanitizeNumber(v.ch) ?? prev.change,
                changePercent: sanitizeNumber(v.chp) ?? prev.changePercent,
                volume: sanitizeNumber(v.volume) ?? prev.volume,
                updatedAt: Date.now(),
              };

              // Keep high/low updated with latest live tick
              if (next.lp != null) {
                if (next.high != null) next.high = Math.max(next.high, next.lp);
                if (next.low != null) next.low = Math.min(next.low, next.lp);
              }

              this.quotes.set(tvSym, next);
              if (next.lp != null) {
                for (const fn of this.listeners) {
                  try {
                    fn(next);
                  } catch {
                    // ignore listener error
                  }
                }
              }
            }
          } catch {
            // ignore non-JSON
          }
        }
      };

      ws.onerror = () => {
        this.connecting = false;
      };

      ws.onclose = () => {
        this.connecting = false;
        this.ws = null;
        this.scheduleReconnect();
      };
    } catch {
      this.connecting = false;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || this.subscribed.size === 0) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2000);
  }
}

const globalForTv = globalThis as unknown as { __tvLiveQuoteHub?: TvLiveQuoteHub };
export const tvQuoteHub: TvLiveQuoteHub =
  globalForTv.__tvLiveQuoteHub ?? (globalForTv.__tvLiveQuoteHub = new TvLiveQuoteHub());

// ============================================================================
// 3. FAST BATCH TRADINGVIEW SCANNER FALLBACK (1 HTTP CALL FOR ALL QUOTES)
// ============================================================================
interface TvScannerResponse {
  data?: {
    s: string;
    d: (number | null)[];
  }[];
}

export async function fetchTradingViewScannerBatch(
  tvSymbols: string[]
): Promise<Record<string, TvLiveQuote>> {
  if (!tvSymbols.length) return {};
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://scanner.tradingview.com/global/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({
        symbols: { tickers: tvSymbols },
        columns: ["close", "open", "high", "low", "change", "change_abs", "volume", "bid", "ask"],
      }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return {};
    const json = (await res.json()) as TvScannerResponse;
    const out: Record<string, TvLiveQuote> = {};
    const now = Date.now();
    for (const row of json.data ?? []) {
      const [close, open, high, low, chp, ch, vol, bid, ask] = row.d;
      const lp = sanitizeNumber(close);
      if (lp == null) continue;
      out[row.s] = {
        tvSymbol: row.s,
        lp,
        open: sanitizeNumber(open),
        high: sanitizeNumber(high),
        low: sanitizeNumber(low),
        changePercent: sanitizeNumber(chp),
        change: sanitizeNumber(ch),
        volume: sanitizeNumber(vol),
        bid: sanitizeNumber(bid),
        ask: sanitizeNumber(ask),
        updatedAt: now,
      };
    }
    return out;
  } catch {
    return {};
  } finally {
    clearTimeout(id);
  }
}
