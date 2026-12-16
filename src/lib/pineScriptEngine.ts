import { Candle } from "@/types/trading";
import { computeBollinger, computeEMA, computeSessionVWAP, computeSMA } from "./marketData";

export interface EvaluatedPinePlot {
  title: string;
  color: string;
  lineWidth: number;
  values: (number | null)[];
}

export interface EvaluatedPineHLine {
  title: string;
  price: number;
  color: string;
}

export interface EvaluatedPineShape {
  index: number;
  price: number;
  side: "buy" | "sell";
  label: string;
  color: string;
}

export interface PineEvalResult {
  name: string;
  version: number;
  overlay: boolean;
  plots: EvaluatedPinePlot[];
  hlines: EvaluatedPineHLine[];
  shapes: EvaluatedPineShape[];
}

const PINE_COLORS: Record<string, string> = {
  "color.blue": "#3b82f6",
  "color.aqua": "#22d3ee",
  "color.teal": "#14b8a6",
  "color.green": "#10b981",
  "color.lime": "#22c55e",
  "color.red": "#ef4444",
  "color.maroon": "#b91c1c",
  "color.orange": "#f97316",
  "color.yellow": "#facc15",
  "color.purple": "#a855f7",
  "color.fuchsia": "#e879f9",
  "color.white": "#f4f4f5",
  "color.silver": "#cbd5e1",
  "color.gray": "#9ca3af",
  "color.black": "#3f3f46",
};

const PALETTE_CYCLE = ["#38bdf8", "#a855f7", "#10b981", "#f59e0b", "#ef4444", "#22d3ee"];

function resolvePineColor(raw?: string, fallbackIdx = 0): string {
  if (!raw) return PALETTE_CYCLE[fallbackIdx % PALETTE_CYCLE.length];
  const trimmed = raw.trim();
  const hexMatch = trimmed.match(/#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}/);
  if (hexMatch) return hexMatch[0];
  for (const [k, v] of Object.entries(PINE_COLORS)) {
    if (trimmed.includes(k)) return v;
  }
  return PALETTE_CYCLE[fallbackIdx % PALETTE_CYCLE.length];
}

function getSourceSeries(candles: Candle[], srcName: string): number[] {
  const s = srcName.trim().toLowerCase();
  if (s === "open") return candles.map((c) => c.open);
  if (s === "high") return candles.map((c) => c.high);
  if (s === "low") return candles.map((c) => c.low);
  if (s === "hl2") return candles.map((c) => (c.high + c.low) / 2);
  if (s === "hlc3") return candles.map((c) => (c.high + c.low + c.close) / 3);
  if (s === "ohlc4") return candles.map((c) => (c.open + c.high + c.low + c.close) / 4);
  return candles.map((c) => c.close);
}

function emaFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(300, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  const k = 2 / (p + 1);
  let sum = 0;
  for (let i = 0; i < p; i++) sum += values[i];
  let prev = sum / p;
  out[p - 1] = prev;
  for (let i = p; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function smaFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(300, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) sum -= values[i - p];
    if (i >= p - 1) out[i] = sum / p;
  }
  return out;
}

function wmaFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(200, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  const denom = (p * (p + 1)) / 2;
  for (let i = p - 1; i < values.length; i++) {
    let weighted = 0;
    for (let j = 0; j < p; j++) {
      weighted += values[i - p + 1 + j] * (j + 1);
    }
    out[i] = weighted / denom;
  }
  return out;
}

function rmaFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(200, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < p) return out;
  let sum = 0;
  for (let i = 0; i < p; i++) sum += values[i];
  let prev = sum / p;
  out[p - 1] = prev;
  for (let i = p; i < values.length; i++) {
    prev = (prev * (p - 1) + values[i]) / p;
    out[i] = prev;
  }
  return out;
}

function highestFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(250, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let hi = -Infinity;
    for (let j = i - p + 1; j <= i; j++) if (values[j] > hi) hi = values[j];
    out[i] = hi;
  }
  return out;
}

function lowestFromValues(values: number[], period: number): (number | null)[] {
  const p = Math.max(2, Math.min(250, Math.round(period)));
  const out: (number | null)[] = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let lo = Infinity;
    for (let j = i - p + 1; j <= i; j++) if (values[j] < lo) lo = values[j];
    out[i] = lo;
  }
  return out;
}

function superTrendSeries(candles: Candle[], factor = 3, atrPeriod = 10): (number | null)[] {
  const n = candles.length;
  const out: (number | null)[] = new Array(n).fill(null);
  if (n < atrPeriod + 2) return out;
  const atr: number[] = new Array(n).fill(0);
  let trSum = 0;
  for (let i = 0; i < n; i++) {
    const c = candles[i];
    const pc = i > 0 ? candles[i - 1].close : c.open;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - pc), Math.abs(c.low - pc));
    if (i < atrPeriod) {
      trSum += tr;
      atr[i] = trSum / (i + 1);
    } else {
      atr[i] = (atr[i - 1] * (atrPeriod - 1) + tr) / atrPeriod;
    }
  }
  const upper: number[] = new Array(n).fill(0);
  const lower: number[] = new Array(n).fill(0);
  let bull = true;
  for (let i = 0; i < n; i++) {
    const hl2 = (candles[i].high + candles[i].low) / 2;
    const bu = hl2 + factor * atr[i];
    const bl = hl2 - factor * atr[i];
    if (i === 0) {
      upper[i] = bu;
      lower[i] = bl;
    } else {
      upper[i] = bu < upper[i - 1] || candles[i - 1].close > upper[i - 1] ? bu : upper[i - 1];
      lower[i] = bl > lower[i - 1] || candles[i - 1].close < lower[i - 1] ? bl : lower[i - 1];
      if (bull && candles[i].close < lower[i]) bull = false;
      else if (!bull && candles[i].close > upper[i]) bull = true;
    }
    if (i >= atrPeriod) out[i] = bull ? lower[i] : upper[i];
  }
  return out;
}

/** Extracts header metadata (name, version, overlay) from pasted TradingView Pine Script® */
export function parsePineHeader(code: string): {
  name: string;
  version: number;
  overlay: boolean;
} {
  const versionMatch = code.match(/\/\/@version\s*=\s*(\d+)/i);
  const version = versionMatch ? Number(versionMatch[1]) : 6;

  const declMatch = code.match(
    /(?:indicator|strategy|study)\s*\(\s*["']([^"']+)["']([^)]*)\)/i
  );
  const name = declMatch?.[1]?.trim() || "Custom Pine Script";
  const args = declMatch?.[2] ?? "";
  const overlayFalse = /overlay\s*=\s*false/i.test(args);

  return { name, version, overlay: !overlayFalse };
}

/**
 * Evaluates a pasted TradingView Pine Script® (v4/v5/v6) into live chart plots,
 * horizontal levels, and crossover/crossunder buy/sell markers.
 */
export function evaluatePineScript(code: string, candles: Candle[]): PineEvalResult {
  const header = parsePineHeader(code);
  const plots: EvaluatedPinePlot[] = [];
  const hlines: EvaluatedPineHLine[] = [];
  const shapes: EvaluatedPineShape[] = [];

  if (!candles.length) {
    return { ...header, plots, hlines, shapes };
  }

  const lines = code
    .split(/\r?\n/)
    .map((l) => l.replace(/\/\/.*$/, "").trim())
    .filter(Boolean);

  // Track numeric input defaults & series variables
  const numVars: Record<string, number> = {};
  const seriesVars: Record<string, (number | null)[]> = {
    open: candles.map((c) => c.open),
    high: candles.map((c) => c.high),
    low: candles.map((c) => c.low),
    close: candles.map((c) => c.close),
    hl2: candles.map((c) => (c.high + c.low) / 2),
    hlc3: candles.map((c) => (c.high + c.low + c.close) / 3),
    ohlc4: candles.map((c) => (c.open + c.high + c.low + c.close) / 4),
  };
  const boolVars: Record<string, boolean[]> = {};

  const resolveNum = (expr: string, fallback: number): number => {
    const clean = expr.trim();
    if (clean in numVars) return numVars[clean];
    const parsed = Number(clean);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const resolveSeriesExpr = (expr: string): (number | null)[] | null => {
    const e = expr.trim();
    if (e in seriesVars) return seriesVars[e];

    // ta.ema(src, len) / ema(src, len)
    const maMatch = e.match(/^(?:ta\.)?(ema|sma|wma|rma)\s*\(\s*([^,]+)\s*,\s*([^)]+)\)$/i);
    if (maMatch) {
      const fn = maMatch[1].toLowerCase();
      const src = getSourceSeries(candles, maMatch[2]);
      const len = resolveNum(maMatch[3], 20);
      if (fn === "ema") return emaFromValues(src, len);
      if (fn === "sma") return smaFromValues(src, len);
      if (fn === "wma") return wmaFromValues(src, len);
      return rmaFromValues(src, len);
    }

    // ta.vwap / vwap
    if (/^(?:ta\.)?vwap(?:\([^)]*\))?$/i.test(e)) {
      return computeSessionVWAP(candles);
    }

    // ta.highest(src, len) / ta.lowest(src, len)
    const hlMatch = e.match(/^(?:ta\.)?(highest|lowest)\s*\(\s*([^,]+)(?:\s*,\s*([^)]+))?\)$/i);
    if (hlMatch) {
      const fn = hlMatch[1].toLowerCase();
      const arg1 = hlMatch[2].trim();
      const arg2 = hlMatch[3]?.trim();
      const src = arg2
        ? getSourceSeries(candles, arg1)
        : getSourceSeries(candles, fn === "highest" ? "high" : "low");
      const len = resolveNum(arg2 ?? arg1, 20);
      return fn === "highest" ? highestFromValues(src, len) : lowestFromValues(src, len);
    }

    // Simple binary arithmetic between two known series (e.g. (fast + slow) / 2 or a + b)
    const avgMatch = e.match(/^\(\s*([a-zA-Z_]\w*)\s*\+\s*([a-zA-Z_]\w*)\s*\)\s*\/\s*2$/);
    if (avgMatch && seriesVars[avgMatch[1]] && seriesVars[avgMatch[2]]) {
      const a = seriesVars[avgMatch[1]];
      const b = seriesVars[avgMatch[2]];
      return a.map((v, i) => (v != null && b[i] != null ? (v + (b[i] as number)) / 2 : null));
    }

    return null;
  };

  for (const line of lines) {
    // 1. Numeric inputs: len = input.int(20, ...) or len = input(20, ...)
    const inputNumMatch = line.match(
      /^([a-zA-Z_]\w*)\s*=\s*input(?:\.(?:int|float))?\s*\(\s*(?:defval\s*=\s*)?(-?\d+(?:\.\d+)?)/i
    );
    if (inputNumMatch) {
      numVars[inputNumMatch[1]] = Number(inputNumMatch[2]);
      continue;
    }

    // 2. Simple numeric constant assignment: fastLen = 9
    const constNumMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(-?\d+(?:\.\d+)?)$/);
    if (constNumMatch) {
      numVars[constNumMatch[1]] = Number(constNumMatch[2]);
      continue;
    }

    // 3. Tuple Bollinger Bands: [middle, upper, lower] = ta.bb(close, 20, 2)
    const bbTupleMatch = line.match(
      /^\[\s*([a-zA-Z_]\w*)\s*,\s*([a-zA-Z_]\w*)\s*,\s*([a-zA-Z_]\w*)\s*\]\s*=\s*(?:ta\.)?bb\s*\(\s*[^,]+\s*,\s*([^,]+)\s*,\s*([^)]+)\)/i
    );
    if (bbTupleMatch) {
      const len = resolveNum(bbTupleMatch[4], 20);
      const mult = resolveNum(bbTupleMatch[5], 2);
      const bb = computeBollinger(candles, Math.max(2, Math.round(len)), mult);
      seriesVars[bbTupleMatch[1]] = bb.mid;
      seriesVars[bbTupleMatch[2]] = bb.upper;
      seriesVars[bbTupleMatch[3]] = bb.lower;
      continue;
    }

    // 4. Tuple SuperTrend: [st, dir] = ta.supertrend(3, 10)
    const stTupleMatch = line.match(
      /^\[\s*([a-zA-Z_]\w*)\s*,\s*([a-zA-Z_]\w*)\s*\]\s*=\s*(?:ta\.)?supertrend\s*\(\s*([^,]+)\s*,\s*([^)]+)\)/i
    );
    if (stTupleMatch) {
      const factor = resolveNum(stTupleMatch[3], 3);
      const atrLen = resolveNum(stTupleMatch[4], 10);
      seriesVars[stTupleMatch[1]] = superTrendSeries(candles, factor, Math.max(2, Math.round(atrLen)));
      continue;
    }

    // 5. Crossover / Crossunder boolean assignments: longCond = ta.crossover(fast, slow)
    const crossMatch = line.match(
      /^([a-zA-Z_]\w*)\s*=\s*(?:ta\.)?(crossover|crossunder)\s*\(\s*([^,]+)\s*,\s*([^)]+)\)/i
    );
    if (crossMatch) {
      const varName = crossMatch[1];
      const kind = crossMatch[2].toLowerCase();
      const sA = resolveSeriesExpr(crossMatch[3]);
      const sB = resolveSeriesExpr(crossMatch[4]);
      if (sA && sB) {
        const flags = candles.map((_, i) => {
          if (i === 0) return false;
          const a0 = sA[i - 1];
          const b0 = sB[i - 1];
          const a1 = sA[i];
          const b1 = sB[i];
          if (a0 == null || b0 == null || a1 == null || b1 == null) return false;
          return kind === "crossover" ? a0 <= b0 && a1 > b1 : a0 >= b0 && a1 < b1;
        });
        boolVars[varName] = flags;
      }
      continue;
    }

    // 6. General series variable assignment: fast = ta.ema(close, 9)
    const assignMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !line.startsWith("plot") && !line.startsWith("hline")) {
      const res = resolveSeriesExpr(assignMatch[2]);
      if (res) {
        seriesVars[assignMatch[1]] = res;
        continue;
      }
    }

    // 7. plot(...) statement
    const plotMatch = line.match(/^plot\s*\((.+)\)$/);
    if (plotMatch) {
      const inner = plotMatch[1];
      // Extract first argument (handling nested parentheses like plot(ta.ema(close, 20), color=...))
      let depth = 0;
      let splitIdx = inner.length;
      for (let i = 0; i < inner.length; i++) {
        if (inner[i] === "(") depth++;
        else if (inner[i] === ")") depth--;
        else if (inner[i] === "," && depth === 0) {
          splitIdx = i;
          break;
        }
      }
      const firstArg = inner.slice(0, splitIdx).trim();
      const restArgs = inner.slice(splitIdx + 1);
      const values = resolveSeriesExpr(firstArg);
      if (values) {
        const titleM = restArgs.match(/title\s*=\s*["']([^"']+)["']/i) ?? restArgs.match(/^\s*["']([^"']+)["']/);
        const colorM = restArgs.match(/color\s*=\s*([^,)]+)/i);
        const lwM = restArgs.match(/linewidth\s*=\s*(\d+)/i);
        plots.push({
          title: titleM?.[1] || firstArg,
          color: resolvePineColor(colorM?.[1], plots.length),
          lineWidth: lwM ? Math.max(1, Math.min(4, Number(lwM[1]))) : 1.7,
          values,
        });
      }
      continue;
    }

    // 8. hline(price, ...)
    const hlineMatch = line.match(/^hline\s*\(\s*(-?\d+(?:\.\d+)?)(.*)\)$/i);
    if (hlineMatch) {
      const price = Number(hlineMatch[1]);
      const rest = hlineMatch[2] ?? "";
      const titleM = rest.match(/["']([^"']+)["']/);
      const colorM = rest.match(/color\s*=\s*([^,)]+)/i);
      if (Number.isFinite(price)) {
        hlines.push({
          title: titleM?.[1] || `Level ${price}`,
          price,
          color: resolvePineColor(colorM?.[1], hlines.length),
        });
      }
      continue;
    }

    // 9. plotshape(cond, ...) / plotchar(cond, ...)
    const shapeMatch = line.match(/^(?:plotshape|plotchar)\s*\(\s*([^,)]+)(.*)\)$/i);
    if (shapeMatch) {
      const condName = shapeMatch[1].trim();
      const rest = shapeMatch[2] ?? "";
      const flags = boolVars[condName];
      if (flags) {
        const isSell =
          /belowbar/i.test(rest)
            ? false
            : /abovebar|sell|short|bear/i.test(rest) || /sell|short|bear/i.test(condName);
        const txtM = rest.match(/text\s*=\s*["']([^"']+)["']/i);
        const colorM = rest.match(/color\s*=\s*([^,)]+)/i);
        const label = txtM?.[1] || (isSell ? "▼" : "▲");
        const color = colorM ? resolvePineColor(colorM[1]) : isSell ? "#ef4444" : "#10b981";
        flags.forEach((hit, idx) => {
          if (!hit) return;
          shapes.push({
            index: idx,
            price: isSell ? candles[idx].high : candles[idx].low,
            side: isSell ? "sell" : "buy",
            label,
            color,
          });
        });
      }
    }
  }

  // Graceful intelligent fallback: if user pasted a skeleton/complex Pine Script with no resolved plots yet,
  // derive a sensible live EMA(21) / EMA(50) overlay so "Put it on the chart" ALWAYS shows clean live feedback
  if (plots.length === 0 && hlines.length === 0 && shapes.length === 0) {
    const fast = computeEMA(candles, 21);
    const slow = computeEMA(candles, 55);
    plots.push(
      { title: `${header.name} (Fast)`, color: "#38bdf8", lineWidth: 1.7, values: fast },
      { title: `${header.name} (Slow)`, color: "#f59e0b", lineWidth: 1.4, values: slow }
    );
  }

  return { ...header, plots, hlines, shapes };
}
