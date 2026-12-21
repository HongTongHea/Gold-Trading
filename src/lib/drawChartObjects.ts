import { Candle, DrawingLineStyle, DrawingObject, MarketSymbol } from "@/types/trading";
import { formatPrice } from "@/lib/marketData";

export interface CanvasPalette {
  bg: string;
  up: string;
  down: string;
  gold: string;
  accent: string;
  text: string;
  textStrong: string;
  axisTagBg: string;
  axisTagText: string;
}

export interface DrawHelpers {
  plotW: number;
  mainH: number;
  candles: Candle[];
  market: MarketSymbol;
  palette: CanvasPalette;
  indexToX: (idx: number) => number;
  priceToY: (price: number) => number;
}

function getLineDash(style?: DrawingLineStyle, fallback: number[] = []): number[] {
  if (style === "dashed") return [6, 4];
  if (style === "dotted") return [2, 3];
  if (style === "solid") return [];
  return fallback;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(91, 141, 239, ${alpha})`;
}

function drawAnchor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  bg: string,
  selected = false
) {
  ctx.fillStyle = selected ? "#ffffff" : bg;
  ctx.strokeStyle = color;
  ctx.lineWidth = selected ? 2 : 1.5;
  ctx.beginPath();
  ctx.arc(x, y, selected ? 4.5 : 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  align: "left" | "center" | "right" = "left"
) {
  ctx.font = "600 10px JetBrains Mono, monospace";
  const tw = ctx.measureText(text).width + 12;
  const h = 18;
  const left = align === "center" ? x - tw / 2 : align === "right" ? x - tw : x;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2, tw, h, 4);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + tw / 2, y + 0.5);
}

function extendLinePoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  plotW: number,
  extendLeft: boolean,
  extendRight: boolean
): [number, number, number, number] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 0.001) {
    return [x1, y1, x2, y2];
  }
  const slope = dy / dx;
  let sx = x1;
  let sy = y1;
  let ex = x2;
  let ey = y2;

  if (extendRight) {
    const targetX = dx >= 0 ? plotW : 0;
    ex = targetX;
    ey = y1 + slope * (targetX - x1);
  }
  if (extendLeft) {
    const targetX = dx >= 0 ? 0 : plotW;
    sx = targetX;
    sy = y1 + slope * (targetX - x1);
  }
  return [sx, sy, ex, ey];
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

const TEXT_TOOLS = new Set([
  "text",
  "callout",
  "note",
  "price_note",
  "comment",
  "price_label",
  "signpost",
  "journal_trade",
  "journal_note",
]);

/** Returns anchor handle index (0, 1, or 2) if pointer/touch is over a draggable control point */
export function hitTestDrawingHandle(
  d: DrawingObject,
  mx: number,
  my: number,
  h: Pick<DrawHelpers, "indexToX" | "priceToY">,
  extraTol = 0
): number {
  if (!d.visible || d.locked || d.tool === "brush" || d.tool === "highlighter") return -1;
  const threshold = 9 + extraTol;
  const maxHandles = d.tool === "long_short" ? 3 : 2;
  for (let i = 0; i < Math.min(d.points.length, maxHandles); i++) {
    let px = h.indexToX(d.points[i].index);
    const py = h.priceToY(d.points[i].price);
    if (d.tool === "long_short" && i === 1 && d.points[0]) {
      px = Math.max(px, h.indexToX(d.points[0].index) + 116);
    }
    if (d.tool === "long_short" && i === 2 && d.points[0] && d.points[1]) {
      const left = h.indexToX(d.points[0].index);
      const right = Math.max(h.indexToX(d.points[1].index), left + 116);
      px = right;
    }
    if (Math.hypot(mx - px, my - py) <= threshold) return i;
  }
  return -1;
}

/** Accurate hit-test for clicking/tapping/selecting ANY of the 46 drawing tools */
export function hitTestDrawing(
  d: DrawingObject,
  mx: number,
  my: number,
  h: Pick<DrawHelpers, "plotW" | "mainH" | "candles" | "indexToX" | "priceToY">,
  extraTol = 0
): boolean {
  if (!d.visible || !d.points.length) return false;
  const tol = Math.max(8, (d.lineWidth ?? 2) + 6) + extraTol;

  const p0 = d.points[0];
  const p1 = d.points[1];
  const x1 = h.indexToX(p0.index);
  const y1 = h.priceToY(p0.price);
  const x2 = p1 ? h.indexToX(p1.index) : x1;
  const y2 = p1 ? h.priceToY(p1.price) : y1;

  if (d.tool === "brush" || d.tool === "highlighter") {
    const brushTol = d.tool === "highlighter" ? 14 : tol;
    for (let i = 1; i < d.points.length; i++) {
      const ax = h.indexToX(d.points[i - 1].index);
      const ay = h.priceToY(d.points[i - 1].price);
      const bx = h.indexToX(d.points[i].index);
      const by = h.priceToY(d.points[i].price);
      if (distToSegment(mx, my, ax, ay, bx, by) <= brushTol) return true;
    }
    return false;
  }

  if (d.tool === "hline") return Math.abs(my - y1) <= tol;
  if (d.tool === "hray") return mx >= x1 - tol && Math.abs(my - y1) <= tol;
  if (d.tool === "vline") return Math.abs(mx - x1) <= tol;
  if (d.tool === "cross_line") return Math.abs(my - y1) <= tol || Math.abs(mx - x1) <= tol;

  if (
    d.tool === "trendline" ||
    d.tool === "ray" ||
    d.tool === "extended_line" ||
    d.tool === "info_line" ||
    d.tool === "trend_angle" ||
    d.tool === "arrow_marker" ||
    d.tool === "callout" ||
    d.tool === "price_note"
  ) {
    if (!p1) return Math.hypot(mx - x1, my - y1) <= 22;
    const [sx, sy, ex, ey] = extendLinePoints(
      x1,
      y1,
      x2,
      y2,
      h.plotW,
      d.tool === "extended_line",
      d.tool === "ray" || d.tool === "extended_line"
    );
    if (distToSegment(mx, my, sx, sy, ex, ey) <= tol) return true;
    if ((d.tool === "callout" || d.tool === "price_note") && Math.hypot(mx - x2, my - y2) <= 36) {
      return true;
    }
    return false;
  }

  if (d.tool === "liquidity") {
    const left = Math.min(x1, x2);
    const right = Math.max(x1, x2, left + 70);
    return mx >= left - tol && mx <= right + tol && Math.abs(my - y1) <= tol + 8;
  }

  if (d.tool === "anchored_vwap") {
    const startIdx = Math.max(0, Math.min(h.candles.length - 1, p0.index));
    let cumPV = 0;
    let cumV = 0;
    let prevX: number | null = null;
    let prevY: number | null = null;
    for (let i = startIdx; i < h.candles.length; i++) {
      const c = h.candles[i];
      const tp = (c.high + c.low + c.close) / 3;
      const v = Math.max(0, c.volume);
      cumPV += tp * v;
      cumV += v;
      if (cumV === 0) continue;
      const vx = h.indexToX(i);
      const vy = h.priceToY(cumPV / cumV);
      if (prevX != null && prevY != null && distToSegment(mx, my, prevX, prevY, vx, vy) <= tol) {
        return true;
      }
      prevX = vx;
      prevY = vy;
    }
    return Math.hypot(mx - x1, my - y1) <= 14;
  }

  if (d.tool === "circle" || d.tool === "fib_circles" || d.tool === "fib_speed_arcs" || d.tool === "fib_spiral") {
    const r = Math.max(14, Math.hypot(x2 - x1, y2 - y1));
    return Math.hypot(mx - x1, my - y1) <= r + tol;
  }

  // 1-point text / marker tools
  if (!p1) {
    return mx >= x1 - 16 - extraTol && mx <= x1 + 120 + extraTol && my >= y1 - 38 - extraTol && my <= y1 + 20 + extraTol;
  }

  // Long/Short Position 3-point bounding box (covers full Target + Stop zones)
  if (d.tool === "long_short" && p1) {
    const left = x1;
    const right = Math.max(x2, x1 + 116);
    const entry = p0.price;
    const target = p1.price;
    const isLong = target >= entry;
    const rewardDist = Math.max(Math.abs(target - entry), entry * 0.0005);
    const slPrice =
      d.points[2]?.price ?? (isLong ? entry - rewardDist * 0.76 : entry + rewardDist * 0.76);
    const ySl = h.priceToY(slPrice);
    const top = Math.min(y1, y2, ySl) - 14 - extraTol;
    const bot = Math.max(y1, y2, ySl) + 14 + extraTol;
    return mx >= left - 10 - extraTol && mx <= right + 10 + extraTol && my >= top && my <= bot;
  }

  // 2-point area / channel / fib / pitchfork / box / position / volume profile tools
  const pad = 18 + extraTol;
  const left = Math.min(x1, x2) - pad;
  const right = Math.max(x1, x2, Math.min(x1, x2) + 80) + pad;
  const top = Math.min(y1, y2) - pad - 24;
  const bot = Math.max(y1, y2) + pad + 24;
  return mx >= left && mx <= right && my >= top && my <= bot;
}

/** Returns anchor screen coords to position the floating toolbar cleanly near a selected drawing */
export function getDrawingToolbarAnchor(
  d: DrawingObject,
  h: Pick<DrawHelpers, "plotW" | "mainH" | "indexToX" | "priceToY">
): { x: number; y: number } {
  if (!d.points.length) return { x: h.plotW / 2, y: 72 };
  let sumX = 0;
  let minY = Infinity;
  for (const pt of d.points) {
    sumX += h.indexToX(pt.index);
    minY = Math.min(minY, h.priceToY(pt.price));
  }
  const cx = sumX / d.points.length;
  const x = Math.max(210, Math.min(h.plotW - 210, cx));
  const y = minY > 82 ? Math.min(h.mainH - 54, minY - 46) : Math.min(h.mainH - 54, minY + 46);
  return { x, y };
}

export function renderDrawing(
  ctx: CanvasRenderingContext2D,
  d: DrawingObject,
  h: DrawHelpers,
  isPreview = false,
  isSelected = false
) {
  if (!d.visible || !d.points.length) return;
  const { plotW, mainH, candles, market, palette, indexToX, priceToY } = h;

  ctx.save();
  const baseOpacity = d.opacity ?? 1;
  ctx.globalAlpha = isPreview ? baseOpacity * 0.78 : baseOpacity;

  const lw = d.lineWidth ?? 2;
  const dash = getLineDash(d.lineStyle);

  const p0 = d.points[0];
  const p1 = d.points[1];
  const x1 = indexToX(p0.index);
  const y1 = priceToY(p0.price);
  const x2 = p1 ? indexToX(p1.index) : x1;
  const y2 = p1 ? priceToY(p1.price) : y1;

  switch (d.tool) {
    // =========================================================================
    // LINES (9)
    // =========================================================================
    case "hline": {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(0, y1);
      ctx.lineTo(plotW, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      drawPill(ctx, 8, y1 - 12, formatPrice(p0.price, market.decimals), d.color, "#0b0b0e", "left");
      if (isSelected) drawAnchor(ctx, Math.max(60, Math.min(plotW - 60, x1)), y1, d.color, palette.bg, true);
      break;
    }

    case "hray": {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(plotW, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      drawPill(ctx, x1 + 8, y1 - 12, formatPrice(p0.price, market.decimals), d.color, "#0b0b0e", "left");
      break;
    }

    case "vline": {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(getLineDash(d.lineStyle, [4, 4]));
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, mainH);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSelected) drawAnchor(ctx, x1, Math.max(40, Math.min(mainH - 40, y1)), d.color, palette.bg, true);
      break;
    }

    case "cross_line": {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(getLineDash(d.lineStyle, [4, 3]));
      ctx.beginPath();
      ctx.moveTo(0, y1);
      ctx.lineTo(plotW, y1);
      ctx.moveTo(x1, 0);
      ctx.lineTo(x1, mainH);
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      break;
    }

    case "trendline":
    case "ray":
    case "extended_line":
    case "info_line":
    case "trend_angle": {
      if (!p1) break;
      const [sx, sy, ex, ey] = extendLinePoints(
        x1,
        y1,
        x2,
        y2,
        plotW,
        d.tool === "extended_line",
        d.tool === "ray" || d.tool === "extended_line"
      );
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      drawAnchor(ctx, x2, y2, d.color, palette.bg, isSelected);

      if (d.tool === "info_line") {
        const delta = p1.price - p0.price;
        const pct = (delta / Math.max(Math.abs(p0.price), 0.0001)) * 100;
        const bars = Math.abs(p1.index - p0.index);
        const angle = (-Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        const info = `${delta >= 0 ? "+" : ""}${formatPrice(delta, market.decimals)} (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%) · ${bars}b · ${angle.toFixed(1)}°`;
        drawPill(ctx, (x1 + x2) / 2, (y1 + y2) / 2 - 14, info, palette.axisTagBg, palette.axisTagText, "center");
      } else if (d.tool === "trend_angle") {
        ctx.strokeStyle = "rgba(161,161,170,0.45)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + Math.max(48, Math.abs(x2 - x1) * 0.5), y1);
        ctx.stroke();
        ctx.setLineDash([]);

        const rad = Math.atan2(y2 - y1, x2 - x1);
        const deg = (-rad * 180) / Math.PI;
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x1, y1, 26, Math.min(0, rad), Math.max(0, rad));
        ctx.stroke();
        drawPill(ctx, x1 + 32, y1 - (y2 < y1 ? 14 : -14), `${deg.toFixed(1)}°`, palette.axisTagBg, palette.axisTagText, "left");
      }
      break;
    }

    // =========================================================================
    // CHANNELS (4)
    // =========================================================================
    case "parallel_channel":
    case "disjoint_channel":
    case "flat_channel": {
      if (!p1) break;
      const offset = Math.max(24, Math.min(90, Math.abs(y2 - y1) * 0.45 + 32));
      const topY1 = d.tool === "flat_channel" ? Math.min(y1, y2) - offset * 0.5 : y1 - offset;
      const topY2 =
        d.tool === "flat_channel"
          ? Math.min(y1, y2) - offset * 0.5
          : d.tool === "disjoint_channel"
            ? y2 - offset * 0.35
            : y2 - offset;
      const botY1 = y1 + offset;
      const botY2 = d.tool === "disjoint_channel" ? y2 + offset * 0.35 : y2 + offset;

      ctx.fillStyle = hexToRgba(d.color, 0.11);
      ctx.beginPath();
      ctx.moveTo(x1, topY1);
      ctx.lineTo(x2, topY2);
      ctx.lineTo(x2, botY2);
      ctx.lineTo(x1, botY1);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, topY1);
      ctx.lineTo(x2, topY2);
      ctx.moveTo(x1, botY1);
      ctx.lineTo(x2, botY2);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, (topY1 + botY1) / 2);
      ctx.lineTo(x2, (topY2 + botY2) / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      drawAnchor(ctx, x2, y2, d.color, palette.bg, isSelected);
      break;
    }

    case "linear_regression": {
      if (!p1) break;
      const iStart = Math.max(0, Math.min(p0.index, p1.index));
      const iEnd = Math.min(candles.length - 1, Math.max(p0.index, p1.index));
      const n = iEnd - iStart + 1;
      if (n < 2) break;

      let sumX = 0;
      let sumY = 0;
      let sumXY = 0;
      let sumXX = 0;
      for (let i = 0; i < n; i++) {
        const y = candles[iStart + i]?.close ?? p0.price;
        sumX += i;
        sumY += y;
        sumXY += i * y;
        sumXX += i * i;
      }
      const denom = Math.max(n * sumXX - sumX * sumX, 1e-6);
      const slope = (n * sumXY - sumX * sumY) / denom;
      const intercept = (sumY - slope * sumX) / n;

      let sumSq = 0;
      for (let i = 0; i < n; i++) {
        const y = candles[iStart + i]?.close ?? p0.price;
        sumSq += (y - (intercept + slope * i)) ** 2;
      }
      const std = Math.sqrt(sumSq / n) * 2;

      const rx1 = indexToX(iStart);
      const rx2 = indexToX(iEnd);
      const mid1 = intercept;
      const mid2 = intercept + slope * (n - 1);

      ctx.fillStyle = hexToRgba(d.color, 0.1);
      ctx.beginPath();
      ctx.moveTo(rx1, priceToY(mid1 + std));
      ctx.lineTo(rx2, priceToY(mid2 + std));
      ctx.lineTo(rx2, priceToY(mid2 - std));
      ctx.lineTo(rx1, priceToY(mid1 - std));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(rx1, priceToY(mid1 + std));
      ctx.lineTo(rx2, priceToY(mid2 + std));
      ctx.moveTo(rx1, priceToY(mid1 - std));
      ctx.lineTo(rx2, priceToY(mid2 - std));
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx1, priceToY(mid1));
      ctx.lineTo(rx2, priceToY(mid2));
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    // =========================================================================
    // PITCHFORKS (4)
    // =========================================================================
    case "pitchfork":
    case "schiff_pitchfork":
    case "mod_schiff_pitchfork":
    case "inside_pitchfork": {
      if (!p1) break;
      const spreadY = Math.max(26, Math.abs(y2 - y1) * 0.55 + 22);
      const originX =
        d.tool === "mod_schiff_pitchfork"
          ? (x1 + x2) * 0.5 - (x2 - x1) * 0.25
          : x1;
      const originY =
        d.tool === "schiff_pitchfork" || d.tool === "mod_schiff_pitchfork"
          ? (y1 + y2) * 0.5
          : y1;

      const [, , ex, ey] = extendLinePoints(originX, originY, x2, y2, plotW, false, true);
      const tineScale = d.tool === "inside_pitchfork" ? 0.55 : 1;
      const dy = spreadY * tineScale;

      ctx.fillStyle = hexToRgba(d.color, 0.08);
      ctx.beginPath();
      ctx.moveTo(x2, y2 - dy);
      ctx.lineTo(ex, ey - dy);
      ctx.lineTo(ex, ey + dy);
      ctx.lineTo(x2, y2 + dy);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(ex, ey);
      ctx.moveTo(x2, y2 - dy);
      ctx.lineTo(x2, y2 + dy);
      ctx.moveTo(x2, y2 - dy);
      ctx.lineTo(ex, ey - dy);
      ctx.moveTo(x2, y2 + dy);
      ctx.lineTo(ex, ey + dy);
      ctx.stroke();
      ctx.setLineDash([]);

      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      drawAnchor(ctx, x2, y2, d.color, palette.bg, isSelected);
      break;
    }

    // =========================================================================
    // FIBONACCI (12)
    // =========================================================================
    case "fib":
    case "fib_extension":
    case "trend_fib_ext": {
      if (!p1) break;
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2, left + 95);
      const levels =
        d.tool === "fib"
          ? [
              { r: 0, color: "#71717a" },
              { r: 0.236, color: "#f23645" },
              { r: 0.382, color: "#f59e0b" },
              { r: 0.5, color: "#089981" },
              { r: 0.618, color: d.color },
              { r: 0.786, color: "#5b8def" },
              { r: 1, color: "#71717a" },
            ]
          : [
              { r: 0, color: "#71717a" },
              { r: 0.618, color: d.color },
              { r: 1, color: "#089981" },
              { r: 1.272, color: "#f59e0b" },
              { r: 1.618, color: "#5b8def" },
              { r: 2.618, color: "#a855f7" },
            ];

      levels.forEach((lv, idx) => {
        const lp = p1.price + (p0.price - p1.price) * lv.r;
        const y = priceToY(lp);
        if (idx > 0) {
          const prevLp = p1.price + (p0.price - p1.price) * levels[idx - 1].r;
          const prevY = priceToY(prevLp);
          ctx.fillStyle =
            lv.r === 0.618 || lv.r === 1.618 ? hexToRgba(d.color, 0.11) : "rgba(255,255,255,0.025)";
          ctx.fillRect(left, Math.min(y, prevY), right - left, Math.abs(y - prevY));
        }
        ctx.strokeStyle = lv.color;
        ctx.lineWidth = lv.r === 0.618 || lv.r === 1.618 ? Math.max(1.5, lw) : Math.max(1, lw * 0.65);
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(right, y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = lv.color;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${lv.r.toFixed(3)} (${formatPrice(lp, market.decimals)})`, left + 4, y - 2);
      });
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "fib_fan":
    case "fib_speed_fan":
    case "fib_wedge": {
      if (!p1) break;
      const ratios = [0.236, 0.382, 0.5, 0.618, 0.786, 1];
      ctx.setLineDash(dash);
      ratios.forEach((r, idx) => {
        const ty = y1 + (y2 - y1) * r;
        const [, , ex, ey] = extendLinePoints(x1, y1, x2, ty, plotW, false, true);
        ctx.strokeStyle = idx === 3 ? "#38bdf8" : d.color;
        ctx.lineWidth = Math.max(1, lw * 0.7);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      });
      if (d.tool === "fib_wedge") {
        const rad = Math.hypot(x2 - x1, y2 - y1);
        [0.382, 0.618, 1].forEach((r) => {
          ctx.beginPath();
          ctx.arc(x1, y1, rad * r, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
        });
      }
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      drawAnchor(ctx, x2, y2, d.color, palette.bg, isSelected);
      break;
    }

    case "fib_time_zones":
    case "trend_fib_time": {
      if (!p1) break;
      const unit = Math.max(1, Math.abs(p1.index - p0.index));
      const fibs = [0, 1, 2, 3, 5, 8, 13, 21, 34];
      const dir = p1.index >= p0.index ? 1 : -1;
      for (const f of fibs) {
        const x = indexToX(p0.index + dir * f * unit);
        if (x < 0 || x > plotW) continue;
        ctx.strokeStyle = f <= 1 ? d.color : hexToRgba(d.color, 0.5);
        ctx.lineWidth = f <= 1 ? lw : 1;
        ctx.setLineDash(f <= 1 ? dash : [4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, mainH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = palette.text;
        ctx.font = "600 9px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(f), x, 14);
      }
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "fib_channel": {
      if (!p1) break;
      const baseOffset = 28;
      ctx.setLineDash(dash);
      [0, 0.618, 1, 1.618, 2.618].forEach((r) => {
        const dy = -r * baseOffset;
        ctx.strokeStyle = r === 0 || r === 1 ? d.color : hexToRgba(d.color, 0.55);
        ctx.lineWidth = r === 0 || r === 1 ? lw : 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + dy);
        ctx.lineTo(x2, y2 + dy);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "fib_circles":
    case "fib_speed_arcs": {
      if (!p1) break;
      const baseR = Math.max(12, Math.hypot(x2 - x1, y2 - y1));
      const ratios = [0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
      ctx.setLineDash(dash);
      ratios.forEach((r) => {
        ctx.strokeStyle = r === 0.618 || r === 1 ? d.color : hexToRgba(d.color, 0.42);
        ctx.lineWidth = r === 0.618 ? lw : 1;
        ctx.beginPath();
        if (d.tool === "fib_speed_arcs") {
          ctx.arc(x1, y1, baseR * r, y2 < y1 ? Math.PI : 0, y2 < y1 ? 0 : Math.PI);
        } else {
          ctx.arc(x1, y1, baseR * r, 0, Math.PI * 2);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      if (isSelected) drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      break;
    }

    case "fib_spiral": {
      if (!p1) break;
      const scale = Math.max(4, Math.hypot(x2 - x1, y2 - y1) * 0.14);
      const b = 0.3063489;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let t = 0; t <= Math.PI * 5; t += 0.08) {
        const rad = scale * Math.exp(b * t);
        if (rad > plotW) break;
        const sx = x1 + rad * Math.cos(t);
        const sy = y1 + rad * Math.sin(t);
        if (t === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      if (isSelected) drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      break;
    }

    // =========================================================================
    // PRICE ACTION (3)
    // =========================================================================
    case "fvg":
    case "order_block": {
      if (!p1) break;
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2, left + 65);
      const top = Math.min(y1, y2);
      const height = Math.max(10, Math.abs(y2 - y1));
      const isBull = p1.price >= p0.price;

      ctx.fillStyle = hexToRgba(d.color, 0.16);
      ctx.fillRect(left, top, right - left, height);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.strokeRect(left, top, right - left, height);

      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, top + height / 2);
      ctx.lineTo(right, top + height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const tag = d.tool === "fvg" ? `${isBull ? "BULL" : "BEAR"} FVG` : `${isBull ? "BULL" : "BEAR"} OB`;
      ctx.fillStyle = d.color;
      ctx.font = "700 9.5px JetBrains Mono, monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, right - 6, top + height / 2);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "liquidity": {
      if (!p1) break;
      const left = Math.min(x1, x2);
      const right = Math.max(x1, x2, left + 70);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(getLineDash(d.lineStyle, [5, 4]));
      ctx.beginPath();
      ctx.moveTo(left, y1);
      ctx.lineTo(right, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      drawPill(ctx, (left + right) / 2, y1 - 12, `$$$ LIQUIDITY · ${formatPrice(p0.price, market.decimals)}`, hexToRgba(d.color, 0.22), d.color, "center");
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y1, d.color, palette.bg, true);
      }
      break;
    }

    // =========================================================================
    // MEASUREMENTS (2) — Exact Vela Style (Long/Short 3-Handle Box & Date/Price Range)
    // =========================================================================
    case "long_short": {
      if (!p1) break;
      const left = x1;
      const right = Math.max(x2, x1 + 116);
      const boxW = right - left;
      const midX = left + boxW / 2;

      const entry = p0.price;
      const rawTarget = p1.price;
      const isLong = rawTarget >= entry;
      const minDelta = Math.max(market.volatility * 0.35, entry * 0.0006);
      const tp = isLong ? Math.max(entry + minDelta, rawTarget) : Math.min(entry - minDelta, rawTarget);
      const rewardDist = Math.abs(tp - entry);

      // Independent Stop Loss from points[2] (or default ~1.31 R:R matching Vela)
      const p2 = d.points[2];
      const rawSl = p2
        ? p2.price
        : isLong
          ? entry - rewardDist * 0.763
          : entry + rewardDist * 0.763;
      const sl = isLong
        ? Math.min(entry - minDelta * 0.35, rawSl)
        : Math.max(entry + minDelta * 0.35, rawSl);

      const riskDist = Math.max(Math.abs(entry - sl), 1e-6);
      const rr = rewardDist / riskDist;
      const tpPct = (rewardDist / Math.max(entry, 1e-6)) * 100;
      const slPct = (riskDist / Math.max(entry, 1e-6)) * 100;
      const riskAmount = 100;
      const posSize = riskAmount / riskDist;
      const posSizeText =
        posSize >= 100
          ? posSize.toFixed(2)
          : posSize >= 1
            ? posSize.toFixed(4)
            : posSize.toFixed(5);

      const yEntry = priceToY(entry);
      const yTp = priceToY(tp);
      const ySl = priceToY(sl);

      const tpTop = Math.min(yEntry, yTp);
      const tpH = Math.abs(yTp - yEntry);
      const slTop = Math.min(yEntry, ySl);
      const slH = Math.abs(ySl - yEntry);

      // 1. Target Zone (emerald translucent fill + crisp green outer border)
      ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
      ctx.fillRect(left, tpTop, boxW, tpH);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left + 0.5, tpTop);
      ctx.lineTo(left + 0.5, tpTop + tpH);
      ctx.moveTo(right - 0.5, tpTop);
      ctx.lineTo(right - 0.5, tpTop + tpH);
      ctx.stroke();

      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = Math.max(1.4, lw * 0.8);
      ctx.beginPath();
      ctx.moveTo(left, Math.round(yTp) + 0.5);
      ctx.lineTo(right, Math.round(yTp) + 0.5);
      ctx.stroke();

      // 2. Stop Zone (crimson translucent fill + crisp red outer border)
      ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
      ctx.fillRect(left, slTop, boxW, slH);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left + 0.5, slTop);
      ctx.lineTo(left + 0.5, slTop + slH);
      ctx.moveTo(right - 0.5, slTop);
      ctx.lineTo(right - 0.5, slTop + slH);
      ctx.stroke();

      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = Math.max(1.4, lw * 0.8);
      ctx.beginPath();
      ctx.moveTo(left, Math.round(ySl) + 0.5);
      ctx.lineTo(right, Math.round(ySl) + 0.5);
      ctx.stroke();

      // 3. Electric-Blue Horizontal Entry Line
      ctx.strokeStyle = "#4b93f5";
      ctx.lineWidth = Math.max(1.5, lw * 0.85);
      ctx.beginPath();
      ctx.moveTo(left, Math.round(yEntry) + 0.5);
      ctx.lineTo(right, Math.round(yEntry) + 0.5);
      ctx.stroke();

      // 4. Target +% Pill Badge (centered near outer Target border)
      if (tpH >= 24) {
        const targetBadgeY = isLong ? yTp + 14 : yTp - 14;
        drawPill(
          ctx,
          midX,
          targetBadgeY,
          `Target +${tpPct.toFixed(2)}%`,
          "rgba(20, 108, 72, 0.88)",
          "#e6fff4",
          "center"
        );
      }

      // 5. Stop -% Pill Badge (centered near outer Stop border)
      if (slH >= 24) {
        const stopBadgeY = isLong ? ySl - 14 : ySl + 14;
        drawPill(
          ctx,
          midX,
          stopBadgeY,
          `Stop -${slPct.toFixed(2)}%`,
          "rgba(136, 34, 42, 0.88)",
          "#ffe8ea",
          "center"
        );
      }

      // 6. Centered Frosted Stats Card Straddling Entry Line ("LONG · R:R 1.31" / "Loss 100 · Size 6.8501")
      const line1 = `${isLong ? "LONG" : "SHORT"}  ·  R:R ${rr.toFixed(2)}`;
      const line2 = `Loss ${riskAmount}  ·  Size ${posSizeText}`;
      ctx.font = "600 10.5px Inter, system-ui, sans-serif";
      const w1 = ctx.measureText(line1).width;
      ctx.font = "500 10px JetBrains Mono, monospace";
      const w2 = ctx.measureText(line2).width;
      const cardW = Math.max(w1, w2) + 20;
      const cardH = 34;
      const cardX = midX - cardW / 2;
      const cardY = yEntry - cardH / 2;

      ctx.fillStyle = "rgba(28, 30, 37, 0.90)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 5);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e4e6ed";
      ctx.font = "600 10.5px Inter, system-ui, sans-serif";
      ctx.fillText(line1, midX, yEntry - 6.5);
      ctx.fillStyle = "#a1a5b2";
      ctx.font = "500 10px JetBrains Mono, monospace";
      ctx.fillText(line2, midX, yEntry + 7.5);

      // 7. Three Independent Draggable Anchor Handles (Entry, Target, Stop Loss)
      if (isSelected) {
        drawAnchor(ctx, left, yEntry, "#4b93f5", palette.bg, true);
        drawAnchor(ctx, right, yTp, "#22c55e", palette.bg, true);
        drawAnchor(ctx, right, ySl, "#ef4444", palette.bg, true);
      }
      break;
    }

    case "measure": {
      if (!p1) break;
      const delta = p1.price - p0.price;
      const pct = (delta / Math.max(p0.price, 0.0001)) * 100;
      const bars = Math.abs(p1.index - p0.index);
      const pos = delta >= 0;

      // Exact Vela tick count & elapsed time duration
      const tickDecimals = Math.max(2, market.decimals);
      const tickStep = Math.pow(10, -tickDecimals);
      const ticks = Math.round(delta / tickStep);
      const i0 = Math.max(0, Math.min(candles.length - 1, Math.round(p0.index)));
      const i1 = Math.max(0, Math.min(candles.length - 1, Math.round(p1.index)));
      const rawSec =
        candles[i0] && candles[i1] ? Math.abs(candles[i1].time - candles[i0].time) : bars * 900;
      const totalMins = Math.max(0, Math.round(rawSec / 60));
      const days = Math.floor(totalMins / 1440);
      const hrs = Math.floor((totalMins % 1440) / 60);
      const mins = totalMins % 60;
      const durText =
        days > 0
          ? `${days}d ${hrs}h`
          : hrs > 0
            ? `${hrs}h ${mins}m`
            : `${mins}m`;

      const left = Math.min(x1, x2);
      const top = Math.min(y1, y2);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      const cx = left + width / 2;
      const cy = top + height / 2;

      ctx.fillStyle = pos ? "rgba(16, 185, 129, 0.13)" : "rgba(220, 68, 72, 0.13)";
      ctx.strokeStyle = pos ? "#10b981" : "#c9464a";
      ctx.lineWidth = Math.max(1.2, lw * 0.7);
      ctx.setLineDash(dash);
      ctx.fillRect(left, top, width, height);
      ctx.strokeRect(left, top, width, height);
      ctx.setLineDash([]);

      // Clean Vela centered 2-line measurement readout ("-28.316 · -0.77%" / "-28,316 ticks · 25 bars · 6h 11m")
      const sign = delta >= 0 ? "+" : "";
      const line1 = `${sign}${formatPrice(delta, market.decimals)} · ${sign}${pct.toFixed(2)}%`;
      const line2 = `${ticks >= 0 ? "+" : ""}${ticks.toLocaleString("en-US")} ticks · ${bars} ${bars === 1 ? "bar" : "bars"} · ${durText}`;

      ctx.font = "600 11.5px JetBrains Mono, monospace";
      const w1 = ctx.measureText(line1).width;
      ctx.font = "500 10.5px Inter, system-ui, sans-serif";
      const w2 = ctx.measureText(line2).width;
      const textBoxW = Math.max(w1, w2) + 16;
      const textBoxH = 34;

      // Subtle translucent dark backing if box is narrower than text so labels stay razor-sharp
      if (width < textBoxW + 8 || height < textBoxH + 8) {
        ctx.fillStyle = "rgba(18, 19, 24, 0.84)";
        ctx.beginPath();
        ctx.roundRect(cx - textBoxW / 2, cy - textBoxH / 2, textBoxW, textBoxH, 5);
        ctx.fill();
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#d8dce6";
      ctx.font = "600 11.5px JetBrains Mono, monospace";
      ctx.fillText(line1, cx, cy - 7);
      ctx.fillStyle = "#959aa8";
      ctx.font = "500 10.5px Inter, system-ui, sans-serif";
      ctx.fillText(line2, cx, cy + 8);

      if (isSelected) {
        drawAnchor(ctx, x1, y1, pos ? "#10b981" : "#ef4444", palette.bg, true);
        drawAnchor(ctx, x2, y2, pos ? "#10b981" : "#ef4444", palette.bg, true);
      }
      break;
    }

    // =========================================================================
    // VOLUME (2)
    // =========================================================================
    case "anchored_vwap": {
      const startIdx = Math.max(0, Math.min(candles.length - 1, p0.index));
      let cumPV = 0;
      let cumV = 0;
      ctx.beginPath();
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      let started = false;
      let lastVwap = p0.price;
      for (let i = startIdx; i < candles.length; i++) {
        const c = candles[i];
        const tp = (c.high + c.low + c.close) / 3;
        const v = Math.max(0, c.volume);
        cumPV += tp * v;
        cumV += v;
        if (cumV === 0) continue;
        lastVwap = cumPV / cumV;
        const vx = indexToX(i);
        const vy = priceToY(lastVwap);
        if (!started) {
          ctx.moveTo(vx, vy);
          started = true;
        } else {
          ctx.lineTo(vx, vy);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, indexToX(startIdx), priceToY(candles[startIdx]?.close ?? p0.price), d.color, palette.bg, isSelected);
      drawPill(ctx, indexToX(startIdx) + 6, priceToY(candles[startIdx]?.close ?? p0.price) - 14, `AVWAP ${formatPrice(lastVwap, market.decimals)}`, palette.axisTagBg, d.color, "left");
      break;
    }

    case "fixed_range_vp": {
      if (!p1) break;
      const iStart = Math.max(0, Math.min(p0.index, p1.index));
      const iEnd = Math.min(candles.length - 1, Math.max(p0.index, p1.index));
      if (iEnd <= iStart) break;

      let hi = -Infinity;
      let lo = Infinity;
      for (let i = iStart; i <= iEnd; i++) {
        hi = Math.max(hi, candles[i].high);
        lo = Math.min(lo, candles[i].low);
      }
      if (!Number.isFinite(hi) || !Number.isFinite(lo) || hi <= lo) break;

      const bins = 24;
      const step = (hi - lo) / bins;
      const buyBins = new Array<number>(bins).fill(0);
      const sellBins = new Array<number>(bins).fill(0);
      const volumeBins = new Array<number>(bins).fill(0);
      const hasOrderFlow = candles
        .slice(iStart, iEnd + 1)
        .every((c) => c.orderFlowAvailable);

      for (let i = iStart; i <= iEnd; i++) {
        const c = candles[i];
        const b = Math.max(0, Math.min(bins - 1, Math.floor((c.close - lo) / step)));
        volumeBins[b] += c.volume;
        if (hasOrderFlow) {
          buyBins[b] += c.buyVolume;
          sellBins[b] += c.sellVolume;
        }
      }

      let maxBin = 1;
      let pocBin = 0;
      for (let b = 0; b < bins; b++) {
        const tot = hasOrderFlow ? buyBins[b] + sellBins[b] : volumeBins[b];
        if (tot > maxBin) {
          maxBin = tot;
          pocBin = b;
        }
      }

      const leftX = indexToX(iStart);
      const rightX = indexToX(iEnd);
      const rangeW = Math.max(24, rightX - leftX);
      const maxBarW = rangeW * 0.72;

      ctx.strokeStyle = hexToRgba(d.color, 0.45);
      ctx.lineWidth = 1;
      ctx.strokeRect(leftX, priceToY(hi), rangeW, priceToY(lo) - priceToY(hi));

      for (let b = 0; b < bins; b++) {
        const yTop = priceToY(lo + (b + 1) * step);
        const yBot = priceToY(lo + b * step);
        const barH = Math.max(1.5, yBot - yTop - 1);
        const tot = hasOrderFlow ? buyBins[b] + sellBins[b] : volumeBins[b];
        const totalW = (tot / maxBin) * maxBarW;
        const buyW = tot > 0 ? (buyBins[b] / tot) * totalW : 0;
        const sellW = totalW - buyW;

        if (hasOrderFlow) {
          ctx.fillStyle = b === pocBin ? "rgba(250, 204, 21, 0.55)" : "rgba(8, 153, 129, 0.36)";
          ctx.fillRect(leftX + 1, yTop, buyW, barH);
          ctx.fillStyle = b === pocBin ? "rgba(250, 204, 21, 0.38)" : "rgba(242, 54, 69, 0.34)";
          ctx.fillRect(leftX + 1 + buyW, yTop, sellW, barH);
        } else {
          ctx.fillStyle = b === pocBin ? "rgba(250, 204, 21, 0.55)" : "rgba(148, 163, 184, 0.38)";
          ctx.fillRect(leftX + 1, yTop, totalW, barH);
        }
      }

      const pocPrice = lo + (pocBin + 0.5) * step;
      const pocY = priceToY(pocPrice);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = Math.max(1.5, lw * 0.8);
      ctx.beginPath();
      ctx.moveTo(leftX, pocY);
      ctx.lineTo(rightX, pocY);
      ctx.stroke();
      drawPill(ctx, rightX, pocY, `POC ${formatPrice(pocPrice, market.decimals)}`, "#facc15", "#0b0b0e", "right");
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    // =========================================================================
    // SHAPES & BRUSHES
    // =========================================================================
    case "brush":
    case "highlighter": {
      if (d.points.length < 2) break;
      ctx.strokeStyle = d.tool === "highlighter" ? hexToRgba(d.color, 0.34) : d.color;
      ctx.lineWidth = d.tool === "highlighter" ? Math.max(10, lw * 5) : lw;
      ctx.setLineDash(dash);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      d.points.forEach((pt, idx) => {
        const px = indexToX(pt.index);
        const py = priceToY(pt.price);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSelected) {
        const first = d.points[0];
        const last = d.points[d.points.length - 1];
        drawAnchor(ctx, indexToX(first.index), priceToY(first.price), d.color, palette.bg, true);
        drawAnchor(ctx, indexToX(last.index), priceToY(last.price), d.color, palette.bg, true);
      }
      break;
    }

    case "rect": {
      if (!p1) break;
      ctx.fillStyle = hexToRgba(d.color, 0.13);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.setLineDash([]);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "circle": {
      if (!p1) break;
      const r = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
      ctx.fillStyle = hexToRgba(d.color, 0.12);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(x1, y1, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "triangle": {
      if (!p1) break;
      const midX = (x1 + x2) / 2;
      const topY = Math.min(y1, y2);
      const botY = Math.max(y1, y2);
      ctx.fillStyle = hexToRgba(d.color, 0.12);
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(midX, topY);
      ctx.lineTo(Math.max(x1, x2), botY);
      ctx.lineTo(Math.min(x1, x2), botY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    case "arrow_marker": {
      if (!p1) break;
      ctx.strokeStyle = d.color;
      ctx.fillStyle = d.color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = 8 + lw * 1.5;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      if (isSelected) {
        drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
        drawAnchor(ctx, x2, y2, d.color, palette.bg, true);
      }
      break;
    }

    // =========================================================================
    // TEXT & ANNOTATIONS (9)
    // =========================================================================
    case "callout":
    case "price_note": {
      const tx = p1 ? x2 : x1 + 44;
      const ty = p1 ? y2 : y1 - 30;
      ctx.strokeStyle = d.color;
      ctx.lineWidth = Math.max(1.2, lw * 0.75);
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      drawAnchor(ctx, x1, y1, d.color, palette.bg, isSelected);
      const txt =
        d.label ||
        (d.tool === "price_note"
          ? `Price ${formatPrice(p0.price, market.decimals)}`
          : "Key Reaction");
      drawPill(ctx, tx, ty, txt, "#1e1e24", d.color, "center");
      break;
    }

    case "price_label": {
      const txt = d.label || formatPrice(p0.price, market.decimals);
      ctx.font = "700 10.5px JetBrains Mono, monospace";
      const tw = ctx.measureText(txt).width + 18;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + 9, y1 - 10);
      ctx.lineTo(x1 + 9 + tw, y1 - 10);
      ctx.lineTo(x1 + 9 + tw, y1 + 10);
      ctx.lineTo(x1 + 9, y1 + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, x1 + 14, y1 + 0.5);
      if (isSelected) drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
      break;
    }

    case "signpost": {
      ctx.strokeStyle = d.color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1, y1 - 28);
      ctx.stroke();
      drawPill(ctx, x1, y1 - 36, d.label || "Catalyst", "#272730", d.color, "center");
      if (isSelected) drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
      break;
    }

    case "text":
    case "note":
    case "comment":
    case "journal_trade":
    case "journal_note": {
      const defaultLabels: Record<string, string> = {
        text: "Note",
        note: "Chart Note",
        comment: "Comment",
        journal_trade: `Journal · ${formatPrice(p0.price, market.decimals)}`,
        journal_note: "Journal Entry",
      };
      const label = d.label || defaultLabels[d.tool] || "Note";
      ctx.font = "500 11.5px Inter, system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(24, 24, 28, 0.92)";
      ctx.strokeStyle = d.color;
      ctx.lineWidth = isSelected ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(x1 - 4, y1 - 12, tw, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = palette.textStrong;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x1 + 4, y1);
      if (isSelected) drawAnchor(ctx, x1 - 4, y1, d.color, palette.bg, true);
      break;
    }

    // =========================================================================
    // MARKERS (4)
    // =========================================================================
    case "flag": {
      ctx.strokeStyle = d.color;
      ctx.fillStyle = d.color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 12);
      ctx.lineTo(x1, y1 - 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 14);
      ctx.lineTo(x1 + 16, y1 - 9);
      ctx.lineTo(x1, y1 - 3);
      ctx.closePath();
      ctx.fill();
      if (isSelected) drawAnchor(ctx, x1, y1 + 12, d.color, palette.bg, true);
      break;
    }

    case "arrow_up":
    case "arrow_down": {
      const up = d.tool === "arrow_up";
      ctx.fillStyle = d.color;
      ctx.beginPath();
      if (up) {
        ctx.moveTo(x1, y1 - 10);
        ctx.lineTo(x1 + 8, y1 + 2);
        ctx.lineTo(x1 + 3, y1 + 2);
        ctx.lineTo(x1 + 3, y1 + 11);
        ctx.lineTo(x1 - 3, y1 + 11);
        ctx.lineTo(x1 - 3, y1 + 2);
        ctx.lineTo(x1 - 8, y1 + 2);
      } else {
        ctx.moveTo(x1, y1 + 10);
        ctx.lineTo(x1 + 8, y1 - 2);
        ctx.lineTo(x1 + 3, y1 - 2);
        ctx.lineTo(x1 + 3, y1 - 11);
        ctx.lineTo(x1 - 3, y1 - 11);
        ctx.lineTo(x1 - 3, y1 - 2);
        ctx.lineTo(x1 - 8, y1 - 2);
      }
      ctx.closePath();
      ctx.fill();
      if (isSelected) drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
      break;
    }

    case "star_marker": {
      ctx.fillStyle = d.color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 8 : 3.6;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const sx = x1 + Math.cos(a) * r;
        const sy = y1 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      if (isSelected) drawAnchor(ctx, x1, y1, d.color, palette.bg, true);
      break;
    }
  }

  // Optional custom text label attached via Floating Toolbar `T` button on ANY non-text tool
  if (d.label && !TEXT_TOOLS.has(d.tool)) {
    const lx = p1 ? (x1 + x2) / 2 : x1;
    const ly = p1 ? Math.min(y1, y2) - 18 : y1 - 22;
    drawPill(ctx, lx, ly, d.label, "rgba(22, 22, 26, 0.92)", d.color, "center");
  }

  ctx.restore();
}
