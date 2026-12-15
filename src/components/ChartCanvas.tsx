"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Candle,
  ChartCellState,
  DrawingLineStyle,
  DrawingObject,
  DrawingPoint,
  DrawingTool,
  PriceScaleMode,
  ThemeMode,
} from "@/types/trading";
import {
  computeBollinger,
  computeEMA,
  computeHeikinAshi,
  computeLiveSignalSetup,
  computeOrderBlocks,
  computeRSI,
  computeSmartSignals,
  formatCurrency,
  formatPrice,
  MARKET_MAP,
  roundTo,
} from "@/lib/marketData";
import {
  getDrawingToolbarAnchor,
  hitTestDrawingHandle,
  hitTestDrawing,
  renderDrawing,
} from "@/lib/drawChartObjects";
import { DRAWING_TOOL_MAP } from "@/lib/drawingTools";
import { DrawingToolbar } from "./DrawingToolbar";
import { ReplayPosition } from "./ReplayToolbar";
import { RotateCcw, EyeOff, Maximize2, ChevronsLeft } from "lucide-react";

export interface DrawingStyleTemplate {
  color: string;
  lineWidth: number;
  lineStyle: DrawingLineStyle;
  opacity: number;
}

interface ChartCanvasProps {
  cell: ChartCellState;
  candles: Candle[];
  sourceLabel?: string;
  isLoading?: boolean;
  isActive: boolean;
  isMultiLayout: boolean;
  theme: ThemeMode;
  priceScaleMode: PriceScaleMode;
  autoFitSignal: number;
  rangeBarsSignal?: { bars: number; nonce: number } | null;
  activeTool: DrawingTool;
  magnetMode: boolean;
  hideDrawings: boolean;
  selectedDrawingId: string | null;
  savedTemplates: Record<string, DrawingStyleTemplate>;
  replayMode?: "off" | "selecting" | "active";
  replayCutIndex?: number;
  replayPosition?: ReplayPosition | null;
  onChangeReplayCutIndex?: (index: number) => void;
  onActivate: () => void;
  onSelectDrawing: (id: string | null) => void;
  onAddDrawing: (drawing: DrawingObject) => void;
  onUpdateDrawing: (id: string, patch: Partial<DrawingObject>, recordHistory?: boolean) => void;
  onCommitDrawingMove: (id: string, prevPoints: DrawingPoint[], nextPoints: DrawingPoint[]) => void;
  onDeleteDrawing: (id: string) => void;
  onCloneDrawing: (id: string) => void;
  onReorderDrawing: (id: string, direction: "front" | "back") => void;
  onSaveTemplate: (tool: string, template: DrawingStyleTemplate) => void;
  onToolComplete: (completedTool?: DrawingTool) => void;
  onToggleIndicator: (key: keyof ChartCellState["indicators"]) => void;
}

const PRICE_AXIS_WIDTH = 82;
const TIME_AXIS_HEIGHT = 28;

const TF_SECONDS: Record<string, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1H": 3600,
  "4H": 14400,
  "1D": 86400,
  "1W": 604800,
};

function formatCountdown(remainingSec: number): string {
  const s = Math.max(0, Math.floor(remainingSec));
  const days = Math.floor(s / 86400);
  const hrs = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hrs)}:${pad(mins)}`;
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatAxisTime(unixSec: number, timeframe: string): string {
  const d = new Date(unixSec * 1000);
  if (timeframe === "1D" || timeframe === "1W") {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  }
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  cell,
  candles,
  sourceLabel,
  isLoading,
  isActive,
  isMultiLayout,
  theme,
  priceScaleMode,
  autoFitSignal,
  rangeBarsSignal,
  activeTool,
  magnetMode,
  hideDrawings,
  selectedDrawingId,
  savedTemplates,
  replayMode = "off",
  replayCutIndex,
  replayPosition,
  onChangeReplayCutIndex,
  onActivate,
  onSelectDrawing,
  onAddDrawing,
  onUpdateDrawing,
  onCommitDrawingMove,
  onDeleteDrawing,
  onCloneDrawing,
  onReorderDrawing,
  onSaveTemplate,
  onToolComplete,
  onToggleIndicator,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 48 : 96
  );
  const [rightOffset, setRightOffset] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 4 : 8
  );
  const [yScaleFactor, setYScaleFactor] = useState(1);
  const [yPanPrice, setYPanPrice] = useState(0);
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverZone, setHoverZone] = useState<"plot" | "priceAxis" | "timeAxis">("plot");
  const [activeDragMode, setActiveDragMode] = useState<
    null | "pan" | "priceAxis" | "timeAxis" | "brush" | "replayCut"
  >(null);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    startOffset: number;
    startYScale: number;
    startYPan: number;
    pricePerPx: number;
  }>({
    x: 0,
    y: 0,
    startOffset: 8,
    startYScale: 1,
    startYPan: 0,
    pricePerPx: 1,
  });
  const [draftStart, setDraftStart] = useState<DrawingPoint | null>(null);
  const [freehandPoints, setFreehandPoints] = useState<DrawingPoint[]>([]);
  const [hoveredDrawingId, setHoveredDrawingId] = useState<string | null>(null);
  const [signalHudCollapsed, setSignalHudCollapsed] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  // Touch gesture state for smooth mobile 1-finger pan & 2-finger pinch zoom
  const touchStateRef = useRef<{
    mode: "pan" | "pinch" | "replayCut";
    startX: number;
    startY: number;
    startOffset: number;
    startYPan: number;
    pricePerPx: number;
    startPinchDist: number;
    startVisibleCount: number;
  } | null>(null);

  // Moving or resizing a selected drawing directly on canvas
  const drawingDragRef = useRef<{
    id: string;
    mode: "move" | "handle";
    handleIdx: number;
    startPoint: DrawingPoint;
    origPoints: DrawingPoint[];
    lastPoints: DrawingPoint[];
    moved: boolean;
  } | null>(null);

  const market = MARKET_MAP[cell.symbol] ?? MARKET_MAP["XAUUSD"];

  // Live 1-second timer for right-axis candle countdown
  useEffect(() => {
    const id = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Reset vertical scale/pan when symbol changes
  useEffect(() => {
    setYScaleFactor(1);
    setYPanPrice(0);
  }, [cell.symbol]);

  useEffect(() => {
    if (autoFitSignal > 0 && isActive) {
      setVisibleCount(96);
      setRightOffset(8);
      setYScaleFactor(1);
      setYPanPrice(0);
    }
  }, [autoFitSignal, isActive]);

  useEffect(() => {
    if (rangeBarsSignal && isActive) {
      setVisibleCount(Math.max(24, Math.min(220, rangeBarsSignal.bars)));
      setRightOffset(8);
      setYScaleFactor(1);
      setYPanPrice(0);
    }
  }, [rangeBarsSignal, isActive]);

  const displayCandles = useMemo(() => {
    if (cell.chartStyle === "heikin") return computeHeikinAshi(candles);
    return candles;
  }, [candles, cell.chartStyle]);

  const ema20 = useMemo(
    () => (cell.indicators.emaRibbon ? computeEMA(candles, 20) : []),
    [candles, cell.indicators.emaRibbon]
  );
  const ema50 = useMemo(
    () => (cell.indicators.emaRibbon ? computeEMA(candles, 50) : []),
    [candles, cell.indicators.emaRibbon]
  );
  const bollinger = useMemo(
    () => (cell.indicators.bollinger ? computeBollinger(candles, 20, 2) : null),
    [candles, cell.indicators.bollinger]
  );
  const smartSignals = useMemo(
    () => (cell.indicators.smartSignals ? computeSmartSignals(candles) : []),
    [candles, cell.indicators.smartSignals]
  );
  const displayedSetup = useMemo(
    () => (cell.indicators.tradeLevels ? computeLiveSignalSetup(candles, market.decimals) : null),
    [candles, cell.indicators.tradeLevels, market.decimals]
  );
  const orderBlocks = useMemo(
    () => (cell.indicators.orderBlocks ? computeOrderBlocks(candles) : []),
    [candles, cell.indicators.orderBlocks]
  );
  const rsiSeries = useMemo(
    () => (cell.indicators.rsi ? computeRSI(candles, 14) : []),
    [candles, cell.indicators.rsi]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setSize({ width: Math.floor(width), height: Math.floor(height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setDraftStart(null);
    setFreehandPoints([]);
  }, [activeTool]);

  const geometry = useMemo(() => {
    const plotW = Math.max(100, size.width - PRICE_AXIS_WIDTH);
    const totalPlotH = Math.max(100, size.height - TIME_AXIS_HEIGHT);
    const rsiH = cell.indicators.rsi ? Math.min(115, Math.floor(totalPlotH * 0.24)) : 0;
    const mainH = totalPlotH - rsiH;

    const totalBars = displayCandles.length;
    const endFloat = totalBars - 1 + rightOffset;
    const startFloat = endFloat - visibleCount;

    const firstIdx = Math.max(0, Math.floor(startFloat));
    const lastIdx = Math.min(totalBars - 1, Math.ceil(endFloat));
    const baseOpen = displayCandles[firstIdx]?.open ?? 100;

    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let maxVol = 1;

    for (let i = firstIdx; i <= lastIdx; i++) {
      const c = displayCandles[i];
      if (!c) continue;
      if (c.low < minPrice) minPrice = c.low;
      if (c.high > maxPrice) maxPrice = c.high;
      if (c.volume > maxVol) maxVol = c.volume;
      if (bollinger?.upper[i] != null) maxPrice = Math.max(maxPrice, bollinger.upper[i]!);
      if (bollinger?.lower[i] != null) minPrice = Math.min(minPrice, bollinger.lower[i]!);
    }

    if (!Number.isFinite(minPrice) || !Number.isFinite(maxPrice) || maxPrice <= minPrice) {
      const p = displayCandles[totalBars - 1]?.close || 100;
      minPrice = p * 0.995;
      maxPrice = p * 1.005;
    }

    const autoMid = (minPrice + maxPrice) / 2;
    const autoHalf = Math.max((maxPrice - minPrice) * 0.62, autoMid * 0.0005);
    const scaledHalf = autoHalf * yScaleFactor;
    const yMin = Math.max(0.0001, autoMid + yPanPrice - scaledHalf);
    const yMax = autoMid + yPanPrice + scaledHalf;
    const logMin = Math.log(yMin);
    const logMax = Math.log(yMax);

    const indexToX = (idx: number) => ((idx - startFloat) / visibleCount) * plotW;
    const xToIndex = (x: number) => Math.round(startFloat + (x / plotW) * visibleCount);
    const priceToY = (price: number) => {
      if (priceScaleMode === "log") {
        const lp = Math.log(Math.max(0.0001, price));
        return mainH - ((lp - logMin) / Math.max(logMax - logMin, 1e-6)) * mainH;
      }
      return mainH - ((price - yMin) / (yMax - yMin)) * mainH;
    };
    const yToPrice = (y: number) => {
      if (priceScaleMode === "log") {
        const frac = 1 - y / mainH;
        return Math.exp(logMin + frac * (logMax - logMin));
      }
      return yMax - (y / mainH) * (yMax - yMin);
    };

    return {
      plotW,
      totalPlotH,
      mainH,
      rsiH,
      startFloat,
      endFloat,
      firstIdx,
      lastIdx,
      baseOpen,
      yMin,
      yMax,
      maxVol,
      indexToX,
      xToIndex,
      priceToY,
      yToPrice,
      barWidth: plotW / visibleCount,
    };
  }, [
    size,
    displayCandles,
    visibleCount,
    rightOffset,
    cell.indicators.rsi,
    bollinger,
    market.basePrice,
    priceScaleMode,
    yScaleFactor,
    yPanPrice,
  ]);

  const activeCandle = useMemo(() => {
    if (!candles.length) return null;
    if (hoverPos && hoverPos.x <= geometry.plotW) {
      const idx = Math.max(0, Math.min(candles.length - 1, geometry.xToIndex(hoverPos.x)));
      return { candle: candles[idx], index: idx };
    }
    if (replayMode === "selecting" && replayCutIndex != null) {
      const idx = Math.max(0, Math.min(candles.length - 1, replayCutIndex));
      return { candle: candles[idx], index: idx };
    }
    return { candle: candles[candles.length - 1], index: candles.length - 1 };
  }, [candles, hoverPos, geometry, replayMode, replayCutIndex]);

  const selectedDrawing = useMemo(() => {
    if (!isActive || hideDrawings || !selectedDrawingId) return null;
    return cell.drawings.find((d) => d.id === selectedDrawingId && d.visible) ?? null;
  }, [isActive, hideDrawings, selectedDrawingId, cell.drawings]);

  const toolbarAnchor = useMemo(() => {
    if (!selectedDrawing) return null;
    return getDrawingToolbarAnchor(selectedDrawing, geometry);
  }, [selectedDrawing, geometry]);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width <= 0 || size.height <= 0 || !displayCandles.length) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const isLight = theme === "light";
    const isMidnight = theme === "midnight";
    const palette = {
      bg: isLight ? "#ffffff" : isMidnight ? "#0a0b12" : "#0f0f12",
      grid: isLight ? "rgba(17, 24, 39, 0.055)" : "rgba(255, 255, 255, 0.036)",
      border: isLight ? "#dfe3eb" : isMidnight ? "#1d2133" : "#232328",
      text: isLight ? "#6b7280" : "#7a7a85",
      textStrong: isLight ? "#111827" : "#ececef",
      up: isLight ? "#089981" : isMidnight ? "#00c49a" : "#089981",
      down: isLight ? "#f23645" : isMidnight ? "#ff4769" : "#f23645",
      gold: isLight ? "#18181b" : isMidnight ? "#f5b942" : "#e4e4e7",
      accent: isLight ? "#2563eb" : isMidnight ? "#8b5cf6" : "#5b8def",
      crosshair: isLight ? "rgba(75, 85, 99, 0.48)" : "rgba(161, 161, 170, 0.42)",
      axisTagBg: isLight ? "#18181b" : "#27272e",
      axisTagText: "#f4f4f5",
    };

    const {
      plotW,
      totalPlotH,
      mainH,
      rsiH,
      firstIdx,
      lastIdx,
      baseOpen,
      yMin,
      yMax,
      maxVol,
      indexToX,
      priceToY,
      barWidth,
    } = geometry;

    const formatAxisPrice = (p: number) => {
      if (priceScaleMode === "percent") {
        const pct = ((p - baseOpen) / Math.max(baseOpen, 0.0001)) * 100;
        return `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
      }
      return formatPrice(p, market.decimals);
    };

    // 1. Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.width, size.height);

    // Subtle center watermark
    ctx.save();
    ctx.fillStyle = isLight ? "rgba(17,24,39,0.032)" : "rgba(255,255,255,0.022)";
    ctx.font = `700 ${isMultiLayout ? 24 : 44}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cell.symbol, plotW / 2, mainH / 2 - 10);
    ctx.font = `500 ${isMultiLayout ? 10.5 : 13.5}px Inter, system-ui, sans-serif`;
    ctx.fillText(`${market.name.toUpperCase()} • ${cell.timeframe}`, plotW / 2, mainH / 2 + (isMultiLayout ? 14 : 24));
    if (replayMode === "active") {
      ctx.fillStyle = isLight ? "rgba(37, 99, 235, 0.14)" : "rgba(96, 165, 250, 0.14)";
      ctx.font = `600 ${isMultiLayout ? 11 : 15}px Inter, system-ui, sans-serif`;
      ctx.fillText("« Replay", plotW / 2, mainH / 2 + (isMultiLayout ? 30 : 46));
    }
    ctx.restore();

    // 2. Price Grid
    const priceSteps = Math.max(4, Math.floor(mainH / 64));
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.font = "500 11px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = palette.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (let s = 1; s < priceSteps; s++) {
      const price = yMin + ((yMax - yMin) * s) / priceSteps;
      const y = Math.round(priceToY(price)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.fillText(formatAxisPrice(price), plotW + 8, y);
    }

    // Time Grid
    const barStep = Math.max(4, Math.ceil(95 / Math.max(barWidth, 1)));
    const firstGridIdx = Math.ceil(firstIdx / barStep) * barStep;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = firstGridIdx; i <= lastIdx; i += barStep) {
      const c = displayCandles[i];
      if (!c) continue;
      const x = Math.round(indexToX(i)) + 0.5;
      if (x < 0 || x > plotW) continue;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalPlotH);
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.fillText(formatAxisTime(c.time, cell.timeframe), x, totalPlotH + TIME_AXIS_HEIGHT / 2 + 1);
    }

    // Clip to main chart plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, plotW, mainH);
    ctx.clip();

    // 3. Order Blocks
    if (cell.indicators.orderBlocks && orderBlocks.length > 0) {
      for (const ob of orderBlocks) {
        const x1 = indexToX(ob.startIndex);
        const yTop = priceToY(ob.top);
        const yBot = priceToY(ob.bottom);
        const h = Math.max(4, yBot - yTop);

        const isBull = ob.type === "bullish";
        ctx.fillStyle = isBull ? "rgba(8, 153, 129, 0.11)" : "rgba(242, 54, 69, 0.11)";
        ctx.fillRect(x1, yTop, Math.max(0, plotW - x1), h);

        ctx.strokeStyle = isBull ? "rgba(8, 153, 129, 0.42)" : "rgba(242, 54, 69, 0.42)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x1, yTop + 0.5, Math.max(0, plotW - x1), h);

        ctx.fillStyle = isBull ? palette.up : palette.down;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${isBull ? "BULL OB" : "BEAR OB"} • ${ob.strength}`, plotW - 8, yTop + h / 2);
      }
    }

    // 4. Volume Histogram
    if (cell.indicators.volume) {
      const volMaxH = mainH * 0.15;
      const w = Math.max(1.5, barWidth * 0.62);
      for (let i = firstIdx; i <= lastIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = indexToX(i);
        const vh = (c.volume / maxVol) * volMaxH;
        const isUp = c.close >= c.open;
        ctx.fillStyle = isUp ? "rgba(8, 153, 129, 0.22)" : "rgba(242, 54, 69, 0.22)";
        ctx.fillRect(x - w / 2, mainH - vh, w, vh);
      }
    }

    // 5. Bollinger Bands
    if (cell.indicators.bollinger && bollinger) {
      ctx.beginPath();
      let started = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const u = bollinger.upper[i];
        if (u == null) continue;
        const x = indexToX(i);
        const y = priceToY(u);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      for (let i = lastIdx; i >= firstIdx; i--) {
        const l = bollinger.lower[i];
        if (l == null) continue;
        ctx.lineTo(indexToX(i), priceToY(l));
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(91, 141, 239, 0.06)";
      ctx.fill();

      const drawLine = (series: (number | null)[], color: string, dashed = false) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        if (dashed) ctx.setLineDash([4, 4]);
        let s = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const val = series[i];
          if (val == null) continue;
          const x = indexToX(i);
          const y = priceToY(val);
          if (!s) {
            ctx.moveTo(x, y);
            s = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };

      drawLine(bollinger.upper, "rgba(91, 141, 239, 0.55)");
      drawLine(bollinger.mid, "rgba(161, 161, 170, 0.5)", true);
      drawLine(bollinger.lower, "rgba(91, 141, 239, 0.55)");
    }

    // 6. EMA 20 / 50 Trend Cloud
    if (cell.indicators.emaRibbon && ema20.length && ema50.length) {
      for (let i = Math.max(firstIdx, 1); i <= lastIdx; i++) {
        const a0 = ema20[i - 1];
        const b0 = ema50[i - 1];
        const a1 = ema20[i];
        const b1 = ema50[i];
        if (a0 == null || b0 == null || a1 == null || b1 == null) continue;
        ctx.beginPath();
        ctx.moveTo(indexToX(i - 1), priceToY(a0));
        ctx.lineTo(indexToX(i), priceToY(a1));
        ctx.lineTo(indexToX(i), priceToY(b1));
        ctx.lineTo(indexToX(i - 1), priceToY(b0));
        ctx.closePath();
        ctx.fillStyle = a1 >= b1 ? "rgba(8, 153, 129, 0.09)" : "rgba(242, 54, 69, 0.08)";
        ctx.fill();
      }

      const drawEMA = (series: (number | null)[], color: string, width: number) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        let s = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const val = series[i];
          if (val == null) continue;
          const x = indexToX(i);
          const y = priceToY(val);
          if (!s) {
            ctx.moveTo(x, y);
            s = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      };
      drawEMA(ema20, "#38bdf8", 1.45);
      drawEMA(ema50, "#a855f7", 1.45);
    }

    // 7. Price Series
    if (cell.chartStyle === "line" || cell.chartStyle === "area") {
      ctx.beginPath();
      let firstX = 0;
      let lastX = 0;
      let started = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = indexToX(i);
        const y = priceToY(c.close);
        if (!started) {
          ctx.moveTo(x, y);
          firstX = x;
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
        lastX = x;
      }
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (cell.chartStyle === "area" && started) {
        ctx.lineTo(lastX, mainH);
        ctx.lineTo(firstX, mainH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, mainH);
        grad.addColorStop(0, "rgba(91, 141, 239, 0.28)");
        grad.addColorStop(1, "rgba(91, 141, 239, 0.0)");
        ctx.fillStyle = grad;
        ctx.fill();
      }
    } else {
      const candleW = Math.max(2, Math.min(18, barWidth * 0.68));
      for (let i = firstIdx; i <= lastIdx; i++) {
        const c = displayCandles[i];
        if (!c) continue;
        const x = indexToX(i);
        const yOpen = priceToY(c.open);
        const yClose = priceToY(c.close);
        const yHigh = priceToY(c.high);
        const yLow = priceToY(c.low);

        const isUp = c.close >= c.open;
        const color = isUp ? palette.up : palette.down;

        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1, Math.min(1.5, barWidth * 0.12));
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, yHigh);
        ctx.lineTo(Math.round(x) + 0.5, yLow);
        ctx.stroke();

        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(1.2, Math.abs(yClose - yOpen));

        if (cell.chartStyle === "hollow" && isUp) {
          ctx.fillStyle = palette.bg;
          ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x - candleW / 2, bodyTop, candleW, bodyH);
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);
        }
      }
    }

    // 8. Smart Money Signals
    if (cell.indicators.smartSignals && smartSignals.length) {
      for (const sig of smartSignals) {
        if (sig.index < firstIdx || sig.index > lastIdx) continue;
        const x = indexToX(sig.index);
        const isBuy = sig.type === "buy";
        const baseY = priceToY(sig.price);
        const y = isBuy ? baseY + 18 : baseY - 18;
        const label = sig.strong ? (isBuy ? "BULL+" : "BEAR+") : isBuy ? "BULL" : "BEAR";

        ctx.font = "700 9px Inter, system-ui, sans-serif";
        const tw = ctx.measureText(label).width;
        const pw = tw + 10;
        const ph = 15;

        ctx.fillStyle = isBuy ? palette.up : palette.down;
        ctx.beginPath();
        ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, 4);
        ctx.fill();

        ctx.beginPath();
        if (isBuy) {
          ctx.moveTo(x - 3.5, y - ph / 2);
          ctx.lineTo(x + 3.5, y - ph / 2);
          ctx.lineTo(x, y - ph / 2 - 4);
        } else {
          ctx.moveTo(x - 3.5, y + ph / 2);
          ctx.lineTo(x + 3.5, y + ph / 2);
          ctx.lineTo(x, y + ph / 2 + 4);
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x, y + 0.5);
      }
    }

    // 8b. Real-Time Signal Entry, Position (BUY / SELL), TP1/TP2/TP3 & Stop Loss Levels
    if (cell.indicators.tradeLevels && displayedSetup) {
      const setup = displayedSetup;
      const startX = Math.max(0, Math.min(plotW - 40, indexToX(setup.entryIndex)));
      const entryY = priceToY(setup.entryPrice);
      const slY = priceToY(setup.stopLoss);
      const tp1Y = priceToY(setup.tp1);
      const tp2Y = priceToY(setup.tp2);
      const tp3Y = priceToY(setup.tp3);
      const isBuyPos = setup.side === "buy";

      // Subtle shaded Risk (red) & Reward (green) position zones from Entry to right edge
      const rewardTargetY = Math.max(0, Math.min(mainH, tp2Y));
      const riskTargetY = Math.max(0, Math.min(mainH, slY));
      const clampedEntryY = Math.max(0, Math.min(mainH, entryY));

      ctx.fillStyle = "rgba(8, 153, 129, 0.075)";
      ctx.fillRect(
        startX,
        Math.min(clampedEntryY, rewardTargetY),
        Math.max(0, plotW - startX),
        Math.abs(rewardTargetY - clampedEntryY)
      );

      ctx.fillStyle = "rgba(242, 54, 69, 0.075)";
      ctx.fillRect(
        startX,
        Math.min(clampedEntryY, riskTargetY),
        Math.max(0, plotW - startX),
        Math.abs(riskTargetY - clampedEntryY)
      );

      const drawSignalLevel = (
        y: number,
        color: string,
        label: string,
        dashed: boolean,
        filledPill: boolean
      ) => {
        if (y < 6 || y > mainH - 6) return;
        const py = Math.round(y) + 0.5;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = dashed ? 1.25 : 1.6;
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
        ctx.setLineDash([]);

        // Keep label pills below the top-left OHLC legend area so text never overlaps
        if (py >= 52 && py <= mainH - 12) {
          ctx.font = "700 9.5px JetBrains Mono, monospace";
          const tw = ctx.measureText(label).width;
          const pw = tw + 12;
          const ph = 18;
          const px = Math.max(startX + 4, plotW - pw - 8);

          if (filledPill) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(px, py - ph / 2, pw, ph, 4);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
          } else {
            ctx.fillStyle = isLight ? "rgba(255,255,255,0.94)" : "rgba(16,16,20,0.94)";
            ctx.beginPath();
            ctx.roundRect(px, py - ph / 2, pw, ph, 4);
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = color;
          }

          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(label, px + 6, py + 0.5);
        }
        ctx.restore();
      };

      // Entry level (solid line + glowing dot on entry candle)
      const entryColor = isBuyPos ? "#089981" : "#f23645";
      drawSignalLevel(
        entryY,
        entryColor,
        `${isBuyPos ? "BUY" : "SELL"} ENTRY · ${formatPrice(setup.entryPrice, market.decimals)}`,
        false,
        true
      );

      const exactEntryX = indexToX(setup.entryIndex);
      if (exactEntryX >= 0 && exactEntryX <= plotW && entryY >= 0 && entryY <= mainH) {
        ctx.save();
        ctx.fillStyle = isBuyPos ? "rgba(8, 153, 129, 0.25)" : "rgba(242, 54, 69, 0.25)";
        ctx.beginPath();
        ctx.arc(exactEntryX, entryY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = entryColor;
        ctx.beginPath();
        ctx.arc(exactEntryX, entryY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      // Take Profit Levels (TP1, TP2, TP3) with live $ profit preview
      const fmtGain = (pts: number) =>
        `+${formatCurrency(roundTo(pts, 2))}`;

      drawSignalLevel(
        tp1Y,
        setup.tp1Hit ? "#10b981" : "#089981",
        `TP1 · ${formatPrice(setup.tp1, market.decimals)} (${fmtGain(setup.tp1Gain)})${setup.tp1Hit ? " ✓" : ""}`,
        true,
        setup.tp1Hit
      );
      drawSignalLevel(
        tp2Y,
        setup.tp2Hit ? "#10b981" : "#089981",
        `TP2 · ${formatPrice(setup.tp2, market.decimals)} (${fmtGain(setup.tp2Gain)})${setup.tp2Hit ? " ✓" : ""}`,
        true,
        setup.tp2Hit
      );
      drawSignalLevel(
        tp3Y,
        setup.tp3Hit ? "#10b981" : "#089981",
        `TP3 · ${formatPrice(setup.tp3, market.decimals)} (${fmtGain(setup.tp3Gain)})${setup.tp3Hit ? " ✓" : ""}`,
        true,
        setup.tp3Hit
      );

      // Stop Loss Level (SL)
      drawSignalLevel(
        slY,
        "#f23645",
        `${setup.slHit ? "SL HIT" : "SL"} · ${formatPrice(setup.stopLoss, market.decimals)}`,
        true,
        setup.slHit
      );
    }

    // 9. User Drawings + Selection Handles + Draft Preview
    const drawHelpers = {
      plotW,
      mainH,
      candles,
      market,
      palette,
      indexToX,
      priceToY,
    };

    if (!hideDrawings) {
      cell.drawings.forEach((d) =>
        renderDrawing(ctx, d, drawHelpers, false, isActive && d.id === selectedDrawingId)
      );

      if (freehandPoints.length > 1 && (activeTool === "brush" || activeTool === "highlighter")) {
        const tpl = savedTemplates[activeTool];
        renderDrawing(
          ctx,
          {
            id: "freehand-draft",
            tool: activeTool,
            points: freehandPoints,
            color: tpl?.color ?? DRAWING_TOOL_MAP[activeTool]?.color ?? palette.accent,
            lineWidth: tpl?.lineWidth ?? 2,
            lineStyle: tpl?.lineStyle ?? "solid",
            opacity: tpl?.opacity ?? 1,
            visible: true,
          },
          drawHelpers,
          true
        );
      } else if (draftStart && hoverPos && activeTool !== "cursor") {
        const hoverPoint: DrawingPoint = {
          index: geometry.xToIndex(hoverPos.x),
          price: geometry.yToPrice(hoverPos.y),
        };
        if (activeTool === "magnifier") {
          const x1 = indexToX(draftStart.index);
          const y1 = priceToY(draftStart.price);
          ctx.fillStyle = "rgba(91, 141, 239, 0.14)";
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.fillRect(
            Math.min(x1, hoverPos.x),
            Math.min(y1, hoverPos.y),
            Math.abs(hoverPos.x - x1),
            Math.abs(hoverPos.y - y1)
          );
          ctx.strokeRect(
            Math.min(x1, hoverPos.x),
            Math.min(y1, hoverPos.y),
            Math.abs(hoverPos.x - x1),
            Math.abs(hoverPos.y - y1)
          );
          ctx.setLineDash([]);
        } else {
          const tpl = savedTemplates[activeTool];
          renderDrawing(
            ctx,
            {
              id: "draft",
              tool: activeTool,
              points: [draftStart, hoverPoint],
              color: tpl?.color ?? DRAWING_TOOL_MAP[activeTool]?.color ?? palette.accent,
              lineWidth: tpl?.lineWidth ?? 2,
              lineStyle: tpl?.lineStyle ?? "solid",
              opacity: tpl?.opacity ?? 1,
              visible: true,
            },
            drawHelpers,
            true
          );
        }
      }
    }

    // 10. Live Current Price Line (or Replay Cut-Line & Position Entry Line)
    const lastCandle = candles[candles.length - 1];
    const lastIsUp = lastCandle.close >= lastCandle.open;
    const liveColor = lastIsUp ? palette.up : palette.down;
    const liveY = priceToY(lastCandle.close);
    ctx.strokeStyle = liveColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(0, liveY);
    ctx.lineTo(plotW, liveY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 10b. Replay Open Position Entry Line
    if (replayMode === "active" && replayPosition) {
      const entryY = priceToY(replayPosition.entryPrice);
      const posColor = replayPosition.side === "long" ? palette.up : palette.down;
      ctx.strokeStyle = posColor;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, entryY);
      ctx.lineTo(plotW, entryY);
      ctx.stroke();
      ctx.setLineDash([]);

      const tag = `${replayPosition.side.toUpperCase()} ${replayPosition.size} @ ${formatPrice(
        replayPosition.entryPrice,
        market.decimals
      )}`;
      ctx.font = "700 10px JetBrains Mono, monospace";
      const tagW = ctx.measureText(tag).width + 14;
      ctx.fillStyle = posColor;
      ctx.beginPath();
      ctx.roundRect(plotW - tagW - 8, entryY - 10, tagW, 20, 4);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, plotW - tagW - 1, entryY + 0.5);
    }

    // 10c. Replay Start Selection Mode: Dim Future Candles + Draggable Blue Cut-Line
    if (replayMode === "selecting" && replayCutIndex != null) {
      const cutX = Math.round(indexToX(replayCutIndex)) + 0.5;
      if (cutX < plotW) {
        const maskStart = Math.max(0, cutX + Math.max(2, barWidth * 0.5));
        ctx.fillStyle = isLight ? "rgba(255, 255, 255, 0.65)" : "rgba(15, 15, 18, 0.72)";
        ctx.fillRect(maskStart, 0, Math.max(0, plotW - maskStart), mainH);
      }

      if (cutX >= 0 && cutX <= plotW) {
        ctx.strokeStyle = "#3b82f6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cutX, 0);
        ctx.lineTo(cutX, mainH);
        ctx.stroke();

        // Top blue handle badge ("<<")
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.roundRect(cutX - 14, 6, 28, 18, 9);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 11px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("«", cutX, 15);
      }
    }

    ctx.restore();

    // 11. RSI Sub-pane
    if (cell.indicators.rsi && rsiH > 0) {
      const rsiTop = mainH;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, rsiTop + 0.5);
      ctx.lineTo(size.width, rsiTop + 0.5);
      ctx.stroke();

      const rsiToY = (v: number) => rsiTop + 14 + ((100 - v) / 100) * (rsiH - 22);
      const y70 = rsiToY(70);
      const y30 = rsiToY(30);
      ctx.fillStyle = "rgba(139, 92, 246, 0.07)";
      ctx.fillRect(0, y70, plotW, y30 - y70);

      ctx.strokeStyle = "rgba(161, 161, 170, 0.25)";
      ctx.setLineDash([3, 3]);
      for (const lv of [70, 50, 30]) {
        const y = rsiToY(lv);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, rsiTop, plotW, rsiH);
      ctx.clip();

      ctx.beginPath();
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 1.6;
      let s = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const val = rsiSeries[i];
        if (val == null) continue;
        const x = indexToX(i);
        const y = rsiToY(val);
        if (!s) {
          ctx.moveTo(x, y);
          s = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();

      const lastRsi = rsiSeries[rsiSeries.length - 1] ?? 50;
      ctx.fillStyle = "#a78bfa";
      ctx.font = "600 10px JetBrains Mono, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`RSI (14)  ${lastRsi.toFixed(1)}`, 10, rsiTop + 4);

      ctx.fillStyle = palette.text;
      ctx.textBaseline = "middle";
      ctx.fillText("70", plotW + 8, y70);
      ctx.fillText("30", plotW + 8, y30);
    }

    // 12. Axis Dividers
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotW + 0.5, 0);
    ctx.lineTo(plotW + 0.5, size.height);
    ctx.moveTo(0, totalPlotH + 0.5);
    ctx.lineTo(size.width, totalPlotH + 0.5);
    ctx.stroke();

    // Subtle axis hover highlights for interactive scrolling feedback
    if (hoverZone === "priceAxis" || activeDragMode === "priceAxis") {
      ctx.fillStyle = isLight ? "rgba(17,24,39,0.035)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(plotW + 1, 0, PRICE_AXIS_WIDTH - 1, mainH);
    }
    if (hoverZone === "timeAxis" || activeDragMode === "timeAxis") {
      ctx.fillStyle = isLight ? "rgba(17,24,39,0.035)" : "rgba(255,255,255,0.03)";
      ctx.fillRect(0, totalPlotH + 1, plotW, TIME_AXIS_HEIGHT - 1);
    }

    // Horizontal date-axis scroll position bar along the bottom edge
    if (displayCandles.length > 0) {
      const totalSpan = Math.max(displayCandles.length + 40, visibleCount);
      const thumbRatio = Math.min(1, visibleCount / totalSpan);
      const thumbW = Math.max(36, plotW * thumbRatio);
      const maxScrollPos = Math.max(1, totalSpan - visibleCount);
      const curPos = Math.max(0, Math.min(maxScrollPos, geometry.startFloat + 10));
      const thumbX = (curPos / maxScrollPos) * (plotW - thumbW);
      ctx.fillStyle =
        hoverZone === "timeAxis" || activeDragMode === "timeAxis"
          ? "rgba(161, 161, 170, 0.55)"
          : "rgba(161, 161, 170, 0.22)";
      ctx.beginPath();
      ctx.roundRect(thumbX, size.height - 4, thumbW, 3, 1.5);
      ctx.fill();
    }

    // Live price badge + live candle close countdown timer on right price axis
    const tfSec = TF_SECONDS[cell.timeframe] ?? 900;
    const rawRem = tfSec - (nowSec % tfSec);
    const countdownText = formatCountdown(rawRem === tfSec ? 0 : rawRem);
    const badgeH = 34;
    const clampedLiveY = Math.max(badgeH / 2 + 2, Math.min(mainH - badgeH / 2 - 2, liveY));

    // Compact right-axis price tags for Signal Entry / TP1-TP3 / SL (avoiding overlap with live badge)
    if (cell.indicators.tradeLevels && displayedSetup) {
      const axisLevels = [
        { p: displayedSetup.tp3, color: "#089981" },
        { p: displayedSetup.tp2, color: "#089981" },
        { p: displayedSetup.tp1, color: "#089981" },
        { p: displayedSetup.stopLoss, color: "#f23645" },
        {
          p: displayedSetup.entryPrice,
          color: displayedSetup.side === "buy" ? "#089981" : "#f23645",
        },
      ];
      for (const lvl of axisLevels) {
        const ly = priceToY(lvl.p);
        if (ly < 12 || ly > mainH - 12) continue;
        if (Math.abs(ly - clampedLiveY) < 26) continue;
        ctx.fillStyle = lvl.color;
        ctx.beginPath();
        ctx.roundRect(plotW + 2, ly - 8.5, PRICE_AXIS_WIDTH - 4, 17, 3);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(formatAxisPrice(lvl.p), plotW + 6, ly + 0.5);
      }
    }

    ctx.fillStyle = liveColor;
    ctx.beginPath();
    ctx.roundRect(plotW + 2, clampedLiveY - badgeH / 2, PRICE_AXIS_WIDTH - 4, badgeH, 4);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 11px JetBrains Mono, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(formatAxisPrice(lastCandle.close), plotW + 7, clampedLiveY - 6);

    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.font = "600 10px JetBrains Mono, monospace";
    ctx.fillText(replayMode === "active" ? "REPLAY" : countdownText, plotW + 7, clampedLiveY + 8);

    // Blue Cut-Line Date Pill on Time Axis when selecting Replay start bar
    if (replayMode === "selecting" && replayCutIndex != null && displayCandles[replayCutIndex]) {
      const cutX = Math.round(indexToX(replayCutIndex)) + 0.5;
      if (cutX >= 0 && cutX <= plotW) {
        const cutLabel = formatAxisTime(displayCandles[replayCutIndex].time, cell.timeframe);
        const pillW = 58;
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.roundRect(
          Math.max(2, Math.min(plotW - pillW, cutX - pillW / 2)),
          totalPlotH + 3,
          pillW,
          20,
          4
        );
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          cutLabel,
          Math.max(2 + pillW / 2, Math.min(plotW - pillW / 2, cutX)),
          totalPlotH + 13.5
        );
      }
    }

    // 13. Crosshair + Axis Readouts
    if (hoverPos && hoverPos.x >= 0 && hoverPos.x <= plotW && hoverPos.y >= 0 && hoverPos.y <= totalPlotH) {
      const snappedIdx = Math.max(0, Math.min(displayCandles.length - 1, geometry.xToIndex(hoverPos.x)));
      const cx = Math.round(indexToX(snappedIdx)) + 0.5;
      const cy = Math.round(hoverPos.y) + 0.5;

      ctx.strokeStyle = palette.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, totalPlotH);
      ctx.moveTo(0, cy);
      ctx.lineTo(plotW, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      if (hoverPos.y <= mainH) {
        const hoverPrice = geometry.yToPrice(hoverPos.y);
        ctx.fillStyle = palette.axisTagBg;
        ctx.beginPath();
        ctx.roundRect(plotW + 2, cy - 10, PRICE_AXIS_WIDTH - 4, 20, 4);
        ctx.fill();
        ctx.fillStyle = palette.axisTagText;
        ctx.font = "600 11px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(formatAxisPrice(hoverPrice), plotW + 7, cy + 0.5);
      }

      const hc = displayCandles[snappedIdx];
      if (hc) {
        const tLabel = formatAxisTime(hc.time, cell.timeframe);
        const tw = 56;
        ctx.fillStyle = palette.axisTagBg;
        ctx.beginPath();
        ctx.roundRect(Math.max(2, Math.min(plotW - tw, cx - tw / 2)), totalPlotH + 3, tw, 20, 4);
        ctx.fill();
        ctx.fillStyle = palette.axisTagText;
        ctx.font = "600 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tLabel, Math.max(2 + tw / 2, Math.min(plotW - tw / 2, cx)), totalPlotH + 13.5);
      }
    }

    ctx.restore();
  }, [
    size,
    displayCandles,
    candles,
    theme,
    geometry,
    hoverPos,
    cell,
    ema20,
    ema50,
    bollinger,
    smartSignals,
    displayedSetup,
    orderBlocks,
    rsiSeries,
    market,
    hideDrawings,
    draftStart,
    freehandPoints,
    activeTool,
    isMultiLayout,
    priceScaleMode,
    isActive,
    selectedDrawingId,
    savedTemplates,
    nowSec,
    hoverZone,
    activeDragMode,
    replayMode,
    replayCutIndex,
    replayPosition,
  ]);

  const getPointFromEvent = (e: React.MouseEvent<HTMLCanvasElement>): DrawingPoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const idx = Math.max(0, Math.min(candles.length - 1, geometry.xToIndex(x)));
    let price = geometry.yToPrice(y);

    if (magnetMode && candles[idx]) {
      const c = candles[idx];
      const candidates = [c.high, c.low, c.open, c.close];
      price = candidates.reduce((best, cur) =>
        Math.abs(cur - price) < Math.abs(best - price) ? cur : best
      );
    }
    return { index: idx, price };
  };

  const buildNewDrawing = (
    tool: Exclude<DrawingTool, "cursor" | "magnifier">,
    points: DrawingPoint[],
    label?: string
  ): DrawingObject => {
    const def = DRAWING_TOOL_MAP[tool];
    const tpl = savedTemplates[tool];
    return {
      id: `drw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tool,
      points,
      color: tpl?.color ?? def?.color ?? "#38bdf8",
      lineWidth: tpl?.lineWidth ?? 2,
      lineStyle: tpl?.lineStyle ?? "solid",
      opacity: tpl?.opacity ?? 1,
      locked: false,
      label,
      visible: true,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    onActivate();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 1. Right Price Axis drag -> vertical zoom/scale up & down
    if (x > geometry.plotW && y <= geometry.mainH) {
      setActiveDragMode("priceAxis");
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startOffset: rightOffset,
        startYScale: yScaleFactor,
        startYPan: yPanPrice,
        pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
      };
      return;
    }

    // 2. Bottom Date/Time Axis drag -> scroll left & right
    if (y > geometry.totalPlotH && x <= geometry.plotW) {
      setActiveDragMode("timeAxis");
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startOffset: rightOffset,
        startYScale: yScaleFactor,
        startYPan: yPanPrice,
        pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
      };
      return;
    }

    if (x > geometry.plotW || y > geometry.mainH) return;

    // Bar Replay cut-line selection mode: click or drag anywhere on chart to position start bar
    if (replayMode === "selecting" && onChangeReplayCutIndex) {
      const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
      onChangeReplayCutIndex(idx);
      setActiveDragMode("replayCut");
      return;
    }

    // Drawing mode
    if (activeTool !== "cursor") {
      const pt = getPointFromEvent(e);
      const def = DRAWING_TOOL_MAP[activeTool];

      // Freehand Brush / Highlighter
      if (def?.clicks === 0) {
        setFreehandPoints([pt]);
        setActiveDragMode("brush");
        return;
      }

      // 1-click tools
      if (def?.clicks === 1 && activeTool !== "magnifier") {
        const defaultText =
          activeTool === "text" ||
          activeTool === "note" ||
          activeTool === "comment" ||
          activeTool === "signpost" ||
          activeTool === "journal_note" ||
          activeTool === "journal_trade"
            ? `${def.label} @ ${formatPrice(pt.price, market.decimals)}`
            : undefined;
        const created = buildNewDrawing(activeTool, [pt], defaultText);
        onAddDrawing(created);
        onSelectDrawing(created.id);
        onToolComplete(activeTool);
        return;
      }

      // 2-click tools
      if (!draftStart) {
        setDraftStart(pt);
      } else {
        if (activeTool === "magnifier") {
          const span = Math.max(18, Math.abs(pt.index - draftStart.index));
          const maxIdx = Math.max(pt.index, draftStart.index);
          setVisibleCount(Math.min(220, span + 6));
          setRightOffset(Math.max(-candles.length + 20, maxIdx - (candles.length - 1) + 3));
          setDraftStart(null);
          onToolComplete("magnifier");
          return;
        }

        const defaultLabel =
          activeTool === "callout" || activeTool === "price_note"
            ? formatPrice(draftStart.price, market.decimals)
            : undefined;
        const created = buildNewDrawing(activeTool, [draftStart, pt], defaultLabel);
        onAddDrawing(created);
        onSelectDrawing(created.id);
        setDraftStart(null);
        onToolComplete(activeTool);
      }
      return;
    }

    // Cursor mode: check drawing handle or body hit-test (topmost first)
    if (!hideDrawings) {
      const hitHelpers = { ...geometry, candles };

      // 1. Check handles on currently selected drawing first
      if (selectedDrawing) {
        const handleIdx = hitTestDrawingHandle(selectedDrawing, x, y, hitHelpers);
        if (handleIdx !== -1) {
          const pt = getPointFromEvent(e);
          drawingDragRef.current = {
            id: selectedDrawing.id,
            mode: "handle",
            handleIdx,
            startPoint: pt,
            origPoints: selectedDrawing.points.map((p) => ({ ...p })),
            lastPoints: selectedDrawing.points.map((p) => ({ ...p })),
            moved: false,
          };
          return;
        }
      }

      // 2. Check all visible drawings from top to bottom
      for (let i = cell.drawings.length - 1; i >= 0; i--) {
        const d = cell.drawings[i];
        if (hitTestDrawing(d, x, y, hitHelpers)) {
          onSelectDrawing(d.id);
          if (!d.locked) {
            const pt = getPointFromEvent(e);
            drawingDragRef.current = {
              id: d.id,
              mode: "move",
              handleIdx: -1,
              startPoint: pt,
              origPoints: d.points.map((p) => ({ ...p })),
              lastPoints: d.points.map((p) => ({ ...p })),
              moved: false,
            };
          }
          return;
        }
      }

      // Clicked empty canvas: deselect
      if (selectedDrawingId) {
        onSelectDrawing(null);
      }
    }

    setActiveDragMode("pan");
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startOffset: rightOffset,
      startYScale: yScaleFactor,
      startYPan: yPanPrice,
      pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHoverPos({ x, y });

    // Track hovered zone for cursor feedback
    if (!activeDragMode && !drawingDragRef.current) {
      if (x > geometry.plotW && y <= geometry.mainH) {
        if (hoverZone !== "priceAxis") setHoverZone("priceAxis");
      } else if (y > geometry.totalPlotH && x <= geometry.plotW) {
        if (hoverZone !== "timeAxis") setHoverZone("timeAxis");
      } else if (hoverZone !== "plot") {
        setHoverZone("plot");
      }
    }

    // Dragging Bar Replay cut-line
    if (activeDragMode === "replayCut" && replayMode === "selecting" && onChangeReplayCutIndex) {
      const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
      onChangeReplayCutIndex(idx);
      return;
    }

    // Freehand Brush / Highlighter drag
    if (activeDragMode === "brush" && (activeTool === "brush" || activeTool === "highlighter")) {
      const pt = getPointFromEvent(e);
      setFreehandPoints((prev) => [...prev, pt]);
      return;
    }

    // Right Price Axis drag (scroll/zoom price up & down)
    if (activeDragMode === "priceAxis") {
      const dy = e.clientY - dragStartRef.current.y;
      const factor = Math.exp(dy * 0.006);
      setYScaleFactor(Math.max(0.25, Math.min(6, dragStartRef.current.startYScale * factor)));
      return;
    }

    // Bottom Date Axis drag (scroll timeline left & right)
    if (activeDragMode === "timeAxis") {
      const dx = e.clientX - dragStartRef.current.x;
      const barsMoved = dx / Math.max(geometry.barWidth, 2);
      const next = Math.max(
        -candles.length + 20,
        Math.min(40, dragStartRef.current.startOffset - barsMoved)
      );
      setRightOffset(next);
      return;
    }

    // Dragging a selected drawing or handle
    if (drawingDragRef.current) {
      const drag = drawingDragRef.current;
      const curPt = getPointFromEvent(e);
      const dIdx = curPt.index - drag.startPoint.index;
      const dPrice = curPt.price - drag.startPoint.price;

      let nextPoints: DrawingPoint[];
      if (drag.mode === "handle") {
        nextPoints = drag.origPoints.map((p, i) =>
          i === drag.handleIdx ? { index: curPt.index, price: curPt.price } : { ...p }
        );
      } else {
        nextPoints = drag.origPoints.map((p) => ({
          index: Math.max(0, Math.min(candles.length - 1, p.index + dIdx)),
          price: p.price + dPrice,
        }));
      }

      drag.lastPoints = nextPoints;
      drag.moved = drag.moved || dIdx !== 0 || Math.abs(dPrice) > 1e-6;
      onUpdateDrawing(drag.id, { points: nextPoints }, false);
      return;
    }

    // Pan chart freely (left/right AND up/down)
    if (activeDragMode === "pan" && activeTool === "cursor") {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const barsMoved = dx / Math.max(geometry.barWidth, 2);
      const next = Math.max(
        -candles.length + 20,
        Math.min(40, dragStartRef.current.startOffset - barsMoved)
      );
      setRightOffset(next);
      setYPanPrice(dragStartRef.current.startYPan + dy * dragStartRef.current.pricePerPx);
      return;
    }

    // Hover cursor feedback over drawings
    if (activeTool === "cursor" && !hideDrawings && x <= geometry.plotW && y <= geometry.mainH) {
      const hitHelpers = { ...geometry, candles };
      let found: string | null = null;
      for (let i = cell.drawings.length - 1; i >= 0; i--) {
        if (hitTestDrawing(cell.drawings[i], x, y, hitHelpers)) {
          found = cell.drawings[i].id;
          break;
        }
      }
      setHoveredDrawingId(found);
    } else if (hoveredDrawingId) {
      setHoveredDrawingId(null);
    }
  };

  const handleMouseUp = () => {
    if (
      activeDragMode === "brush" &&
      (activeTool === "brush" || activeTool === "highlighter") &&
      freehandPoints.length > 1
    ) {
      const created = buildNewDrawing(activeTool, freehandPoints);
      onAddDrawing(created);
      onSelectDrawing(created.id);
      setFreehandPoints([]);
      onToolComplete(activeTool);
    }

    if (drawingDragRef.current) {
      const drag = drawingDragRef.current;
      if (drag.moved) {
        onCommitDrawingMove(drag.id, drag.origPoints, drag.lastPoints);
      }
      drawingDragRef.current = null;
    }

    setActiveDragMode(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    const x = rect ? e.clientX - rect.left : 0;
    const y = rect ? e.clientY - rect.top : 0;

    // 1. Wheel over Right Price Axis -> scroll/scale vertically up & down
    if (x > geometry.plotW && y <= geometry.mainH) {
      if (e.shiftKey) {
        const priceStep = (geometry.yMax - geometry.yMin) * 0.08;
        setYPanPrice((prev) => prev + (e.deltaY > 0 ? -priceStep : priceStep));
      } else {
        const factor = e.deltaY > 0 ? 1.1 : 0.91;
        setYScaleFactor((prev) => Math.max(0.25, Math.min(6, prev * factor)));
      }
      return;
    }

    // 2. Wheel over Bottom Date Axis (or horizontal trackpad swipe / Shift+Wheel anywhere) -> scroll dates left & right
    const isHorizontalGesture =
      y > geometry.totalPlotH || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (isHorizontalGesture) {
      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const barStep = Math.max(2, Math.round(visibleCount * 0.08));
      const dir = rawDelta > 0 ? 1 : -1;
      setRightOffset((prev) => Math.max(-candles.length + 20, Math.min(40, prev + dir * barStep)));
      return;
    }

    // 3. Regular wheel on main plot -> zoom time scale in/out
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    setVisibleCount((prev) => Math.max(16, Math.min(240, Math.round(prev * factor))));
  };

  const handleResetView = () => {
    const compact = size.width > 0 && size.width < 520;
    setVisibleCount(compact ? 48 : 96);
    setRightOffset(compact ? 4 : 8);
    setYScaleFactor(1);
    setYPanPrice(0);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    onActivate();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      touchStateRef.current = {
        mode: "pinch",
        startX: (t1.clientX + t2.clientX) / 2,
        startY: (t1.clientY + t2.clientY) / 2,
        startOffset: rightOffset,
        startYPan: yPanPrice,
        pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
        startPinchDist: Math.max(10, dist),
        startVisibleCount: visibleCount,
      };
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      const x = t.clientX - rect.left;
      const y = t.clientY - rect.top;

      if (replayMode === "selecting" && onChangeReplayCutIndex && x <= geometry.plotW && y <= geometry.mainH) {
        const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
        onChangeReplayCutIndex(idx);
        touchStateRef.current = {
          mode: "replayCut",
          startX: t.clientX,
          startY: t.clientY,
          startOffset: rightOffset,
          startYPan: yPanPrice,
          pricePerPx: 1,
          startPinchDist: 0,
          startVisibleCount: visibleCount,
        };
        return;
      }

      touchStateRef.current = {
        mode: "pan",
        startX: t.clientX,
        startY: t.clientY,
        startOffset: rightOffset,
        startYPan: yPanPrice,
        pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
        startPinchDist: 0,
        startVisibleCount: visibleCount,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const st = touchStateRef.current;
    if (!st) return;

    if (st.mode === "pinch" && e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const scale = st.startPinchDist / dist;
      setVisibleCount(Math.max(16, Math.min(240, Math.round(st.startVisibleCount * scale))));
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (st.mode === "replayCut" && replayMode === "selecting" && onChangeReplayCutIndex) {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const x = t.clientX - rect.left;
          const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
          onChangeReplayCutIndex(idx);
        }
        return;
      }
      if (st.mode === "pan") {
        const dx = t.clientX - st.startX;
        const dy = t.clientY - st.startY;
        const barsMoved = dx / Math.max(geometry.barWidth, 2);
        const next = Math.max(
          -candles.length + 14,
          Math.min(30, st.startOffset - barsMoved)
        );
        setRightOffset(next);
        setYPanPrice(st.startYPan + dy * st.pricePerPx);
      }
    }
  };

  const handleTouchEnd = () => {
    touchStateRef.current = null;
  };

  const c = activeCandle?.candle;
  const isUp = c ? c.close >= c.open : true;
  const change = c ? c.close - c.open : 0;
  const changePct = c && c.open > 0 ? (change / c.open) * 100 : 0;
  const activeToolLabel = activeTool !== "cursor" ? DRAWING_TOOL_MAP[activeTool]?.label ?? activeTool : "";

  return (
    <div
      ref={containerRef}
      onMouseDown={onActivate}
      className={`relative w-full h-full overflow-hidden bg-tv-canvas transition-colors ${
        isMultiLayout
          ? isActive
            ? "ring-1 ring-inset ring-tv-accent/70"
            : "ring-1 ring-inset ring-tv-border"
          : ""
      }`}
    >
      {/* Top-Left Floating OHLCV Legend & Indicator Pills */}
      <div className="pointer-events-none absolute top-2 left-2.5 sm:top-2.5 sm:left-3 z-10 flex flex-col gap-1 max-w-[calc(100%-86px)] sm:max-w-[calc(100%-96px)]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-[12px]">
          <div className="flex items-center gap-1.5">
            {replayMode === "active" ? (
              <span
                className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#2563eb] text-white"
                title="Bar Replay Active"
              >
                <ChevronsLeft className="w-3 h-3" />
              </span>
            ) : (
              <span className="inline-block w-2 h-2 rounded-full bg-tv-up" />
            )}
            <span className="font-semibold tracking-tight text-tv-fg">{cell.symbol}</span>
            <span className="text-[10.5px] sm:text-[11px] text-tv-fg-muted font-medium">
              {cell.timeframe}
              <span className="hidden sm:inline">
                {" "}
                ·{" "}
                {replayMode === "active"
                  ? (sourceLabel || market.exchange).replace(/\s*·\s*Live$/i, "")
                  : sourceLabel || market.exchange}
              </span>
            </span>
            {replayMode === "active" && (
              <span className="px-1.5 py-0.2 rounded bg-[#2563eb]/20 border border-[#3b82f6]/40 text-[#60a5fa] text-[9.5px] font-semibold tracking-wider">
                REPLAY
              </span>
            )}
            {isLoading && (
              <span className="px-1.5 py-0.2 rounded bg-tv-hover text-tv-fg-secondary text-[9.5px] font-mono">
                LOADING...
              </span>
            )}
          </div>

          {c && (
            <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[10.5px] sm:text-[11px] tabular-nums">
              <span className="hidden sm:inline text-tv-fg-muted">
                O <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatPrice(c.open, market.decimals)}</span>
              </span>
              <span className="hidden sm:inline text-tv-fg-muted">
                H <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatPrice(c.high, market.decimals)}</span>
              </span>
              <span className="hidden sm:inline text-tv-fg-muted">
                L <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatPrice(c.low, market.decimals)}</span>
              </span>
              <span className="text-tv-fg-muted">
                C <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatPrice(c.close, market.decimals)}</span>
              </span>
              <span className={`font-semibold ${isUp ? "text-tv-up" : "text-tv-down"}`}>
                {change >= 0 ? "+" : ""}
                {formatPrice(change, market.decimals)}{" "}
                <span className="hidden sm:inline">
                  ({changePct >= 0 ? "+" : ""}
                  {changePct.toFixed(2)}%)
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Interactive Indicator Pills (desktop/tablet; mobile manages indicators from Topbar button for unobstructed chart) */}
        <div className="pointer-events-auto hidden sm:flex flex-wrap items-center gap-1.5">
          {cell.indicators.smartSignals && (
            <button
              onClick={() => onToggleIndicator("smartSignals")}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-tv-up" />
              <span>Smart Money Signals</span>
              <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
            </button>
          )}
          {cell.indicators.tradeLevels && (
            <button
              onClick={() => onToggleIndicator("tradeLevels")}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  displayedSetup?.side === "sell" ? "bg-tv-down" : "bg-tv-up"
                }`}
              />
              <span>
                {displayedSetup
                  ? `${displayedSetup.side === "buy" ? "BUY" : "SELL"} · Entry / TP / SL`
                  : "Entry / TP / SL"}
              </span>
              <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
            </button>
          )}
          {cell.indicators.emaRibbon && (
            <button
              onClick={() => onToggleIndicator("emaRibbon")}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
              <span>EMA 20/50 Ribbon</span>
              <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
            </button>
          )}
          {cell.indicators.orderBlocks && (
            <button
              onClick={() => onToggleIndicator("orderBlocks")}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-tv-accent" />
              <span>Order Blocks</span>
              <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
            </button>
          )}
          {cell.indicators.bollinger && (
            <button
              onClick={() => onToggleIndicator("bollinger")}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              <span>BB (20, 2)</span>
              <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
            </button>
          )}
        </div>
        {(draftStart || activeTool !== "cursor") && (
          <div className="pointer-events-auto flex items-center">
            {draftStart ? (
              <span className="px-2 py-0.5 rounded bg-tv-accent/20 border border-tv-accent/50 text-[10px] font-medium text-tv-fg">
                Tap second point to place {activeToolLabel}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-tv-surface/95 border border-tv-border-strong text-[10px] font-medium text-tv-fg-secondary">
                {activeToolLabel} · Keep drawing
              </span>
            )}
          </div>
        )}
      </div>

      {/* Floating Drawing Properties Toolbar (appears on ANY selected drawing) */}
      {selectedDrawing && toolbarAnchor && (
        <DrawingToolbar
          drawing={selectedDrawing}
          anchor={toolbarAnchor}
          containerSize={size}
          hasSavedTemplate={Boolean(savedTemplates[selectedDrawing.tool])}
          onUpdate={(patch) => onUpdateDrawing(selectedDrawing.id, patch, true)}
          onDelete={() => onDeleteDrawing(selectedDrawing.id)}
          onClone={() => onCloneDrawing(selectedDrawing.id)}
          onBringToFront={() => onReorderDrawing(selectedDrawing.id, "front")}
          onSendToBack={() => onReorderDrawing(selectedDrawing.id, "back")}
          onSaveTemplate={() =>
            onSaveTemplate(selectedDrawing.tool, {
              color: selectedDrawing.color,
              lineWidth: selectedDrawing.lineWidth ?? 2,
              lineStyle: selectedDrawing.lineStyle ?? "solid",
              opacity: selectedDrawing.opacity ?? 1,
            })
          }
          onApplyTemplate={() => {
            const tpl = savedTemplates[selectedDrawing.tool];
            if (tpl) onUpdateDrawing(selectedDrawing.id, tpl, true);
          }}
        />
      )}

      {/* Real-Time Active Signal Position & Take Profit HUD (Read-Only Indicator Card) */}
      {cell.indicators.tradeLevels && displayedSetup && !isMultiLayout && (() => {
        const liveDollarPnl = roundTo(displayedSetup.livePoints, 2);
        const totalSpan = Math.max(displayedSetup.risk * 4, 1e-6);
        const rawProgress = ((displayedSetup.livePoints + displayedSetup.risk) / totalSpan) * 100;
        const progressPct = Math.max(0, Math.min(100, rawProgress));

        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className={`absolute bottom-8 sm:bottom-9 left-2 sm:left-3 z-20 rounded-xl bg-tv-surface/95 backdrop-blur-md border border-tv-border-strong shadow-2xl overflow-hidden text-[11px] transition-all ${
              signalHudCollapsed ? "w-auto max-w-[calc(100%-96px)]" : "w-[232px] sm:w-[246px]"
            }`}
          >
            {/* Header: BUY/SELL Position Badge + Compact Live Profit (when collapsed) + Status + Collapse Toggle */}
            <div
              onClick={() => setSignalHudCollapsed((v) => !v)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSignalHudCollapsed((v) => !v);
                }
              }}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-tv-border bg-tv-elev/90 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    displayedSetup.side === "buy" ? "bg-tv-up" : "bg-tv-down"
                  }`}
                />
                <span
                  className={`font-bold tracking-wide text-[10.5px] whitespace-nowrap ${
                    displayedSetup.side === "buy" ? "text-tv-up" : "text-tv-down"
                  }`}
                >
                  {signalHudCollapsed
                    ? displayedSetup.side === "buy"
                      ? "BUY"
                      : "SELL"
                    : displayedSetup.side === "buy"
                      ? "BUY POSITION"
                      : "SELL POSITION"}
                </span>
                {signalHudCollapsed && (
                  <span className="font-mono text-[10.5px] text-tv-fg-secondary whitespace-nowrap">
                    {formatPrice(displayedSetup.entryPrice, market.decimals)} ·{" "}
                    <span className={liveDollarPnl >= 0 ? "text-tv-up font-semibold" : "text-tv-down font-semibold"}>
                      {formatCurrency(liveDollarPnl, true)}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold font-mono ${
                    displayedSetup.status === "SL HIT"
                      ? "bg-tv-down/20 text-tv-down"
                      : displayedSetup.status.startsWith("TP")
                        ? "bg-tv-up/20 text-tv-up"
                        : "bg-[#3b82f6]/20 text-[#60a5fa]"
                  }`}
                >
                  {displayedSetup.status}
                </span>
                <span
                  title={signalHudCollapsed ? "Expand Position Panel" : "Minimize Position Panel"}
                  className="text-tv-fg-muted hover:text-tv-fg text-[12px] leading-none px-0.5"
                >
                  {signalHudCollapsed ? "+" : "−"}
                </span>
              </div>
            </div>

            {!signalHudCollapsed && (
              <div className="p-2.5 space-y-2 font-mono tabular-nums">
                {/* Entry & Real-Time Profit */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-tv-bg/80 border border-tv-border px-2 py-1.5">
                    <div className="font-sans text-[9.5px] text-tv-fg-muted">Entry Price</div>
                    <div className="text-[12px] font-bold text-tv-fg mt-0.5">
                      {formatPrice(displayedSetup.entryPrice, market.decimals)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-tv-bg/80 border border-tv-border px-2 py-1.5">
                    <div className="font-sans text-[9.5px] text-tv-fg-muted">Live Profit</div>
                    <div
                      className={`text-[12px] font-bold mt-0.5 ${
                        liveDollarPnl >= 0 ? "text-tv-up" : "text-tv-down"
                      }`}
                    >
                      {formatCurrency(liveDollarPnl, true)}{" "}
                      <span className="text-[9.5px] font-medium opacity-80">
                        ({displayedSetup.liveRR >= 0 ? "+" : ""}
                        {displayedSetup.liveRR.toFixed(1)}R)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Visual SL -> Entry -> TP1 -> TP2 -> TP3 Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9px] text-tv-fg-muted">
                    <span className="text-tv-down">SL</span>
                    <span>Entry</span>
                    <span className="text-tv-up">TP1</span>
                    <span className="text-tv-up">TP2</span>
                    <span className="text-tv-up">TP3</span>
                  </div>
                  <div className="relative h-1.5 rounded-full bg-tv-elev overflow-hidden border border-tv-border">
                    <span className="absolute left-1/4 top-0 bottom-0 w-[1.5px] bg-white/40 z-10" />
                    <div
                      className={`h-full transition-all duration-200 ${
                        displayedSetup.livePoints >= 0 ? "bg-tv-up" : "bg-tv-down"
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] font-sans">
                    <span className="text-tv-fg-muted">
                      {displayedSetup.nextTpLabel === "ALL TP HIT"
                        ? "All TP targets reached"
                        : `Next ${displayedSetup.nextTpLabel}:`}
                    </span>
                    <span className="font-mono font-semibold text-tv-up">
                      {displayedSetup.nextTpLabel === "ALL TP HIT"
                        ? "TAKE PROFIT ✓"
                        : `${formatPrice(displayedSetup.nextTpDistance, market.decimals)} away`}
                    </span>
                  </div>
                </div>

                {/* Take Profit Targets (TP1 / TP2 / TP3) & Stop Loss */}
                <div className="border-t border-tv-border/80 pt-1.5 space-y-1 text-[10.5px]">
                  {(
                    [
                      {
                        key: "tp1",
                        label: "TP1 (1R)",
                        price: displayedSetup.tp1,
                        gain: displayedSetup.tp1Gain,
                        hit: displayedSetup.tp1Hit,
                      },
                      {
                        key: "tp2",
                        label: "TP2 (2R)",
                        price: displayedSetup.tp2,
                        gain: displayedSetup.tp2Gain,
                        hit: displayedSetup.tp2Hit,
                      },
                      {
                        key: "tp3",
                        label: "TP3 (3R)",
                        price: displayedSetup.tp3,
                        gain: displayedSetup.tp3Gain,
                        hit: displayedSetup.tp3Hit,
                      },
                    ] as const
                  ).map((tp) => (
                    <div
                      key={tp.key}
                      className="flex items-center justify-between px-1 py-0.5 rounded"
                    >
                      <span className="text-tv-up">{tp.label}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="text-[9.5px] text-tv-up/85">
                          +{formatCurrency(tp.gain)}
                        </span>
                        <span
                          className={`font-semibold ${tp.hit ? "text-tv-up" : "text-tv-fg"}`}
                        >
                          {formatPrice(tp.price, market.decimals)}
                          {tp.hit ? " ✓" : ""}
                        </span>
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between px-1 pt-1 border-t border-tv-border/60">
                    <span className="text-tv-down">Stop Loss</span>
                    <span className="flex items-center gap-1.5">
                      <span className="text-[9.5px] text-tv-down/85">
                        -{formatCurrency(displayedSetup.risk)}
                      </span>
                      <span className="font-semibold text-tv-down">
                        {formatPrice(displayedSetup.stopLoss, market.decimals)}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Floating Auto-fit Button */}
      <div className="absolute bottom-9 right-[90px] z-10 flex items-center gap-1 opacity-70 hover:opacity-100 transition">
        <button
          onClick={handleResetView}
          title="Auto-fit chart view (reset price & time axes)"
          className="p-1.5 rounded bg-tv-surface/90 border border-tv-border text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        {isMultiLayout && isActive && (
          <span className="px-1.5 py-1 rounded bg-tv-accent/15 border border-tv-accent/40 text-[10px] font-semibold text-tv-fg flex items-center gap-1">
            <Maximize2 className="w-2.5 h-2.5" />
            ACTIVE
          </span>
        )}
      </div>

      {/* Prompt Pill in Replay Start Selection Mode (positioned cleanly above time axis) */}
      {replayMode === "selecting" && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 z-20">
          <div className="px-3.5 py-1.5 rounded-full bg-[#18181d]/95 border border-[#3b82f6]/50 text-[#e4e4e7] text-[12px] font-medium shadow-lg flex items-center gap-2 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-[#3b82f6] animate-pulse" />
            <span>Click where the replay starts, or drag the blue line and let go</span>
          </div>
        </div>
      )}

      {/* Clean loading state until real market candles arrive (never renders synthetic candles) */}
      {candles.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-tv-canvas/80">
          <div className="w-5 h-5 rounded-full border-2 border-tv-border-strong border-t-tv-fg animate-spin" />
          <div className="text-[12px] font-medium text-tv-fg-secondary">
            {isLoading ? `Loading live ${cell.symbol} (${cell.timeframe})...` : `Syncing real ${cell.symbol} feed...`}
          </div>
        </div>
      )}

      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseLeave={() => {
          setHoverPos(null);
          setHoverZone("plot");
          if (drawingDragRef.current) {
            const drag = drawingDragRef.current;
            if (drag.moved) onCommitDrawingMove(drag.id, drag.origPoints, drag.lastPoints);
            drawingDragRef.current = null;
          }
          setActiveDragMode(null);
        }}
        onDoubleClick={handleResetView}
        onWheel={handleWheel}
        className={`block w-full h-full touch-none ${
          replayMode === "selecting"
            ? "cursor-ew-resize"
            : activeDragMode === "priceAxis" || hoverZone === "priceAxis"
              ? "cursor-ns-resize"
              : activeDragMode === "timeAxis" || hoverZone === "timeAxis"
                ? "cursor-ew-resize"
                : activeTool !== "cursor"
                  ? "cursor-crosshair"
                  : drawingDragRef.current || activeDragMode === "pan"
                    ? "cursor-grabbing"
                    : hoveredDrawingId
                      ? "cursor-pointer"
                      : "cursor-crosshair"
        }`}
      />
    </div>
  );
};
