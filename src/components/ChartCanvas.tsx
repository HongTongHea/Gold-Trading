"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Candle,
  CandleSettings,
  ChartCellState,
  CustomPineScript,
  DEFAULT_CANDLE_SETTINGS,
  DEFAULT_INDICATOR_SETTINGS,
  DrawingLineStyle,
  DrawingObject,
  DrawingPoint,
  DrawingTool,
  IndicatorSettings,
  PriceScaleMode,
  ThemeMode,
} from "@/types/trading";
import {
  computeADX,
  computeATR,
  computeAutoFVGs,
  computeBollinger,
  computeChochSweeps,
  computeCVD,
  computeDonchian,
  computeEMA,
  computeHeikinAshi,
  computeIchimoku,
  computeKeltnerChannels,
  computeLiveSignalSetup,
  computeMACD,
  computeMSFibQuarters,
  computeNYOpens,
  computeOrderBlocks,
  computeOscillatorMatrix,
  computeParabolicSAR,
  computePivotPoints,
  computePriceActionConcepts,
  computeRSI,
  computeSessionVWAP,
  computeSMA,
  computeSmartSignals,
  computeSmartTrail,
  computeStochastic,
  computeSuperTrend,
  computeTrendDashboard,
  computeVolumeBubbles,
  computeVRVP,
  formatCurrency,
  formatPrice as formatBasePrice,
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
import { evaluatePineScript } from "@/lib/pineScriptEngine";
import { DrawingToolbar } from "./DrawingToolbar";
import { ReplayPosition } from "./ReplayToolbar";
import {
  RotateCcw,
  EyeOff,
  Eye,
  Maximize2,
  ChevronsLeft,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsRight,
  BellPlus,
  Copy,
  Settings,
  X,
  Search,
  Sparkles,
} from "lucide-react";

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
  isRefreshing?: boolean;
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
  customScripts?: CustomPineScript[];
  indicatorSettings?: IndicatorSettings;
  candleSettings?: CandleSettings;
  onToggleCustomScript?: (id: string) => void;
  onOpenIndicatorSettings?: (key: keyof ChartCellState["indicators"]) => void;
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
  onExitDrawingTool?: () => void;
  onToggleIndicator: (key: keyof ChartCellState["indicators"]) => void;
  onToggleIndicatorVisibility?: (key: keyof ChartCellState["indicators"]) => void;
  onQuickAddAlert?: (price: number) => void;
}

const PRICE_AXIS_WIDTH = 88;
const TIME_AXIS_HEIGHT = 28;

function computeNicePriceTicks(
  yMin: number,
  yMax: number,
  mainH: number
): { price: number; isMajor: boolean }[] {
  const span = yMax - yMin;
  if (!Number.isFinite(span) || span <= 0 || mainH <= 0) return [];
  const targetCount = Math.max(4, Math.floor(mainH / 46));
  const rawStep = span / targetCount;
  const pow = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / pow;
  const niceNorm = norm <= 1.2 ? 1 : norm <= 2.2 ? 2 : norm <= 3.5 ? 2.5 : norm <= 7 ? 5 : 10;
  const step = niceNorm * pow;
  const majorInterval = niceNorm === 1 ? 3 : niceNorm === 2 ? 5 : 2;
  const firstK = Math.ceil(yMin / step);
  const lastK = Math.floor(yMax / step);
  const ticks: { price: number; isMajor: boolean }[] = [];
  for (let k = firstK; k <= lastK && ticks.length < 40; k++) {
    ticks.push({
      price: k * step,
      isMajor: Math.abs(k) % majorInterval === 0,
    });
  }
  return ticks;
}

function resolveChartTimeZone(timezone?: string): string | undefined {
  if (!timezone || timezone === "UTC") return "UTC";
  if (timezone === "Local") return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    return "UTC";
  }
}

function getChartDateParts(unixSec: number, timezone?: string) {
  const timeZone = resolveChartTimeZone(timezone);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(unixSec * 1000));
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour"),
    minute: value("minute"),
  };
}

function formatChartDateLabel(unixSec: number, timezone?: string): string {
  const timeZone = resolveChartTimeZone(timezone);
  return new Date(unixSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  });
}

function formatTimeAxisTick(
  unixSec: number,
  prevUnixSec: number | null,
  timeframe: string,
  timezone = "UTC"
): { label: string; isDayBoundary: boolean } {
  const cur = getChartDateParts(unixSec, timezone);
  if (timeframe === "1D" || timeframe === "1W") {
    return {
      label: formatChartDateLabel(unixSec, timezone),
      isDayBoundary: cur.day <= 3,
    };
  }
  const prev = prevUnixSec != null ? getChartDateParts(prevUnixSec, timezone) : null;
  const isDayBoundary =
    (prev != null &&
      (prev.year !== cur.year || prev.month !== cur.month || prev.day !== cur.day)) ||
    (cur.hour === 0 && cur.minute === 0);
  if (isDayBoundary) {
    return { label: formatChartDateLabel(unixSec, timezone), isDayBoundary: true };
  }
  return {
    label: `${String(cur.hour).padStart(2, "0")}:${String(cur.minute).padStart(2, "0")}`,
    isDayBoundary: false,
  };
}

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

function formatAxisTime(unixSec: number, timeframe: string, timezone = "UTC"): string {
  if (timeframe === "1D" || timeframe === "1W") {
    return formatChartDateLabel(unixSec, timezone);
  }
  const { hour, minute } = getChartDateParts(unixSec, timezone);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export const ChartCanvas: React.FC<ChartCanvasProps> = ({
  cell,
  candles,
  sourceLabel,
  isLoading,
  isRefreshing = false,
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
  customScripts = [],
  indicatorSettings = DEFAULT_INDICATOR_SETTINGS,
  candleSettings = DEFAULT_CANDLE_SETTINGS,
  onToggleCustomScript,
  onOpenIndicatorSettings,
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
  onExitDrawingTool,
  onToggleIndicator,
  onToggleIndicatorVisibility,
  onQuickAddAlert,
}) => {
  const chartPrecision =
    candleSettings.precision === "Default" ? null : Number(candleSettings.precision);
  const formatChartPrice = (value: number, fallbackDecimals: number) =>
    formatBasePrice(value, chartPrecision ?? fallbackDecimals);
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
    startVisibleCount: number;
    startYScale: number;
    startYPan: number;
    pricePerPx: number;
  }>({
    x: 0,
    y: 0,
    startOffset: 8,
    startVisibleCount: 96,
    startYScale: 1,
    startYPan: 0,
    pricePerPx: 1,
  });
  const [draftStart, setDraftStart] = useState<DrawingPoint | null>(null);
  const [freehandPoints, setFreehandPoints] = useState<DrawingPoint[]>([]);
  const [hoveredDrawingId, setHoveredDrawingId] = useState<string | null>(null);
  const [axisQuickMenu, setAxisQuickMenu] = useState<{ y: number; price: number } | null>(null);
  const [pinnedAxisCrosshair, setPinnedAxisCrosshair] = useState<{ y: number; price: number } | null>(null);
  const [signalSensitivity, setSignalSensitivity] = useState<number>(10);
  const [sensitivityHydrated, setSensitivityHydrated] = useState<boolean>(false);
  const [signalSettingsOpen, setSignalSettingsOpen] = useState<boolean>(false);
  const [mobileIndicatorsOpen, setMobileIndicatorsOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("thview_trader_sensitivity_v1");
      if (raw) {
        const n = Number(raw);
        if (Number.isFinite(n) && n >= 6 && n <= 18) setSignalSensitivity(n);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setSensitivityHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!sensitivityHydrated) return;
    try {
      window.localStorage.setItem("thview_trader_sensitivity_v1", String(signalSensitivity));
    } catch {
      // Ignore storage errors
    }
  }, [sensitivityHydrated, signalSensitivity]);
  const [signalHudCollapsed, setSignalHudCollapsed] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [obHudCollapsed, setObHudCollapsed] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  // Touch gesture state for smooth mobile & iPad drawing, handle resizing, pan (with inertia), pinch-zoom & axis scaling
  const touchStateRef = useRef<{
    mode:
      | "pan"
      | "pinch"
      | "priceAxis"
      | "timeAxis"
      | "replayCut"
      | "brush"
      | "tapPlace"
      | "draw2pt"
      | "draw2ptSecond"
      | "drawingDrag";
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    startTime: number;
    vxBarsPerMs: number;
    moved: boolean;
    startOffset: number;
    startYScale: number;
    startYPan: number;
    pricePerPx: number;
    startPinchDist: number;
    startVisibleCount: number;
    startPoint?: DrawingPoint;
  } | null>(null);
  const freehandPointsRef = useRef<DrawingPoint[]>([]);
  const lastTapRef = useRef<{ time: number; zone: "plot" | "priceAxis" | "timeAxis" } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (inertiaRafRef.current != null) cancelAnimationFrame(inertiaRafRef.current);
    };
  }, []);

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

  // Close right-axis quick action menu when symbol/timeframe changes or user presses Escape
  useEffect(() => {
    setAxisQuickMenu(null);
    setPinnedAxisCrosshair(null);
  }, [cell.symbol, cell.timeframe]);

  // Global window-level drag tracking for smooth right-price-axis & bottom-time-axis scaling
  useEffect(() => {
    if (activeDragMode !== "priceAxis" && activeDragMode !== "timeAxis") return;

    const onWinMove = (e: MouseEvent) => {
      if (activeDragMode === "priceAxis") {
        const dy = e.clientY - dragStartRef.current.y;
        const factor = Math.exp(dy * 0.0055);
        setYScaleFactor(Math.max(0.18, Math.min(7, dragStartRef.current.startYScale * factor)));
      } else if (activeDragMode === "timeAxis") {
        // TradingView / Vela style: drag right expands candles (zoom in), drag left compresses (zoom out)
        const dx = e.clientX - dragStartRef.current.x;
        const zoomFactor = Math.exp(-dx * 0.0045);
        const nextCount = Math.max(
          16,
          Math.min(260, Math.round(dragStartRef.current.startVisibleCount * zoomFactor))
        );
        setVisibleCount(nextCount);
      }
    };

    const onWinUp = () => {
      setActiveDragMode(null);
    };

    window.addEventListener("mousemove", onWinMove);
    window.addEventListener("mouseup", onWinUp);
    return () => {
      window.removeEventListener("mousemove", onWinMove);
      window.removeEventListener("mouseup", onWinUp);
    };
  }, [activeDragMode]);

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
    () => (cell.indicators.emaRibbon ? computeEMA(candles, indicatorSettings.emaRibbon.fastLength) : []),
    [candles, cell.indicators.emaRibbon, indicatorSettings.emaRibbon.fastLength]
  );
  const ema50 = useMemo(
    () => (cell.indicators.emaRibbon ? computeEMA(candles, indicatorSettings.emaRibbon.slowLength) : []),
    [candles, cell.indicators.emaRibbon, indicatorSettings.emaRibbon.slowLength]
  );
  const bollinger = useMemo(
    () =>
      cell.indicators.bollinger
        ? computeBollinger(candles, indicatorSettings.bollinger.length, indicatorSettings.bollinger.mult)
        : null,
    [candles, cell.indicators.bollinger, indicatorSettings.bollinger.length, indicatorSettings.bollinger.mult]
  );
  const effectiveSensitivity = indicatorSettings.smartSignals.sensitivity ?? signalSensitivity;
  const smartSignals = useMemo(
    () =>
      cell.indicators.smartSignals
        ? computeSmartSignals(candles, {
            sensitivity: effectiveSensitivity,
            signalMode: indicatorSettings.smartSignals.signalMode,
            presetFilter: indicatorSettings.smartSignals.presetFilter,
          })
        : [],
    [
      candles,
      cell.indicators.smartSignals,
      effectiveSensitivity,
      indicatorSettings.smartSignals.signalMode,
      indicatorSettings.smartSignals.presetFilter,
    ]
  );
  const smartTrail = useMemo(
    () =>
      cell.indicators.smartSignals
        ? computeSmartTrail(candles, effectiveSensitivity)
        : { points: [], exitMarkers: [] },
    [candles, cell.indicators.smartSignals, effectiveSensitivity]
  );
  const trendDashboard = useMemo(
    () =>
      cell.indicators.smartSignals
        ? computeTrendDashboard(candles, smartTrail.points, effectiveSensitivity)
        : null,
    [candles, cell.indicators.smartSignals, smartTrail.points, effectiveSensitivity]
  );
  const displayedSetup = useMemo(
    () =>
      cell.indicators.tradeLevels
        ? computeLiveSignalSetup(candles, market.decimals, {
            atrLength: indicatorSettings.tradeLevels.atrLength,
            stopAtrMult: indicatorSettings.tradeLevels.stopAtrMult,
            tp1RR: indicatorSettings.tradeLevels.tp1RR,
            tp2RR: indicatorSettings.tradeLevels.tp2RR,
            tp3RR: indicatorSettings.tradeLevels.tp3RR,
            entryThreshold: indicatorSettings.tradeLevels.entryThreshold,
            costR: indicatorSettings.tradeLevels.costR,
            autoReenterOnExit: indicatorSettings.tradeLevels.autoReenterOnExit,
          })
        : null,
    [candles, cell.indicators.tradeLevels, market.decimals, indicatorSettings.tradeLevels]
  );
  const orderBlocks = useMemo(
    () =>
      cell.indicators.orderBlocks
        ? computeOrderBlocks(candles, {
            structureLookback: indicatorSettings.orderBlocks.structureLookback,
            confirmationWindowBars: indicatorSettings.orderBlocks.confirmationWindowBars,
            rejectionWickPct: indicatorSettings.orderBlocks.rejectionWickPct,
            impulseAtrMult: indicatorSettings.orderBlocks.impulseAtrMult,
            invalidationBufferAtr: indicatorSettings.orderBlocks.invalidationBufferAtr,
          })
        : [],
    [candles, cell.indicators.orderBlocks, indicatorSettings.orderBlocks]
  );
  const rsiSeries = useMemo(
    () => (cell.indicators.rsi ? computeRSI(candles, indicatorSettings.rsi.length) : []),
    [candles, cell.indicators.rsi, indicatorSettings.rsi.length]
  );
  const msFibQuarters = useMemo(
    () =>
      cell.indicators.msFibQuarters
        ? computeMSFibQuarters(candles, indicatorSettings.msFibQuarters.lookbackBars)
        : null,
    [candles, cell.indicators.msFibQuarters, indicatorSettings.msFibQuarters.lookbackBars]
  );
  const nyOpens = useMemo(
    () => (cell.indicators.nyOpens ? computeNYOpens(candles) : []),
    [candles, cell.indicators.nyOpens]
  );
  const chochSweeps = useMemo(
    () =>
      cell.indicators.chochSweep
        ? computeChochSweeps(candles, {
            swingLength: indicatorSettings.chochSweep.swingLength,
            setupExpiryBars: indicatorSettings.chochSweep.setupExpiryBars,
            exitMode: indicatorSettings.chochSweep.exitMode,
            atrLength: indicatorSettings.chochSweep.atrLength,
            stopAtrMult: indicatorSettings.chochSweep.stopAtrMult,
            targetAtrMult: indicatorSettings.chochSweep.targetAtrMult,
          })
        : [],
    [candles, cell.indicators.chochSweep, indicatorSettings.chochSweep]
  );
  const vwapSeries = useMemo(
    () => (cell.indicators.vwap ? computeSessionVWAP(candles) : []),
    [candles, cell.indicators.vwap]
  );
  const sma200Series = useMemo(
    () =>
      cell.indicators.sma200
        ? computeSMA(candles, indicatorSettings.sma200.length)
        : [],
    [candles, cell.indicators.sma200, indicatorSettings.sma200.length]
  );
  const donchian = useMemo(
    () => (cell.indicators.donchian ? computeDonchian(candles, indicatorSettings.donchian.length) : null),
    [candles, cell.indicators.donchian, indicatorSettings.donchian.length]
  );
  const autoFvgs = useMemo(
    () => (cell.indicators.autoFvg ? computeAutoFVGs(candles) : []),
    [candles, cell.indicators.autoFvg]
  );
  const pivotLevels = useMemo(
    () => (cell.indicators.pivots ? computePivotPoints(candles) : null),
    [candles, cell.indicators.pivots]
  );
  const isIndVisible = (k: keyof ChartCellState["indicators"]) =>
    Boolean(cell.indicators[k]) && !cell.hiddenIndicators?.[k];
  const confirmedObZones = orderBlocks.filter(
    (z) => z.status === "CONFIRMED" && z.setup != null
  );
  const obActiveZone =
    confirmedObZones.length > 0
      ? confirmedObZones[confirmedObZones.length - 1]
      : null;
  const obWatchZone =
    obActiveZone ??
    [...orderBlocks].reverse().find((z) => z.status === "WAITING") ??
    null;

  const pacData = useMemo(
    () =>
      cell.indicators.priceActionConcepts
        ? computePriceActionConcepts(candles, {
            obShowLast: indicatorSettings.priceActionConcepts.obShowLast,
          })
        : null,
    [candles, cell.indicators.priceActionConcepts, indicatorSettings.priceActionConcepts.obShowLast]
  );
  const oscMatrix = useMemo(
    () =>
      cell.indicators.oscillatorMatrix
        ? computeOscillatorMatrix(candles, {
            moneyFlowLength: indicatorSettings.oscillatorMatrix.moneyFlowLength,
            moneyFlowSmooth: indicatorSettings.oscillatorMatrix.moneyFlowSmooth,
            hyperWaveLength: indicatorSettings.oscillatorMatrix.hyperWaveLength,
            signalLength: indicatorSettings.oscillatorMatrix.signalLength,
            reversalFactor: indicatorSettings.oscillatorMatrix.reversalFactor,
          })
        : null,
    [candles, cell.indicators.oscillatorMatrix, indicatorSettings.oscillatorMatrix]
  );
  const superTrend = useMemo(
    () =>
      cell.indicators.superTrend
        ? computeSuperTrend(
            candles,
            indicatorSettings.superTrend.atrLength,
            indicatorSettings.superTrend.multiplier
          )
        : null,
    [candles, cell.indicators.superTrend, indicatorSettings.superTrend]
  );
  const macdData = useMemo(
    () =>
      cell.indicators.macd
        ? computeMACD(
            candles,
            indicatorSettings.macd.fastLength,
            indicatorSettings.macd.slowLength,
            indicatorSettings.macd.signalLength
          )
        : null,
    [candles, cell.indicators.macd, indicatorSettings.macd]
  );
  const cvdData = useMemo(
    () => (cell.indicators.cvd ? computeCVD(candles, indicatorSettings.cvd.anchor) : null),
    [candles, cell.indicators.cvd, indicatorSettings.cvd.anchor]
  );
  const volumeBubbles = useMemo(
    () =>
      cell.indicators.volumeBubbles
        ? computeVolumeBubbles(candles, indicatorSettings.volumeBubbles.thresholdMult)
        : [],
    [candles, cell.indicators.volumeBubbles, indicatorSettings.volumeBubbles.thresholdMult]
  );
  const keltner = useMemo(
    () =>
      cell.indicators.keltner
        ? computeKeltnerChannels(
            candles,
            indicatorSettings.keltner.emaLength,
            indicatorSettings.keltner.atrLength,
            indicatorSettings.keltner.mult
          )
        : null,
    [candles, cell.indicators.keltner, indicatorSettings.keltner]
  );
  const ichimoku = useMemo(
    () =>
      cell.indicators.ichimoku
        ? computeIchimoku(
            candles,
            indicatorSettings.ichimoku.conversionLength,
            indicatorSettings.ichimoku.baseLength,
            indicatorSettings.ichimoku.spanBLength
          )
        : null,
    [candles, cell.indicators.ichimoku, indicatorSettings.ichimoku]
  );
  const parabolicSar = useMemo(
    () =>
      cell.indicators.parabolicSar
        ? computeParabolicSAR(
            candles,
            indicatorSettings.parabolicSar.step,
            indicatorSettings.parabolicSar.maxStep
          )
        : [],
    [candles, cell.indicators.parabolicSar, indicatorSettings.parabolicSar]
  );
  const stochastic = useMemo(
    () =>
      cell.indicators.stochastic
        ? computeStochastic(
            candles,
            indicatorSettings.stochastic.kLength,
            indicatorSettings.stochastic.smoothK,
            indicatorSettings.stochastic.dLength
          )
        : null,
    [candles, cell.indicators.stochastic, indicatorSettings.stochastic]
  );
  const atrPaneSeries = useMemo(
    () => (cell.indicators.atrPane ? computeATR(candles, indicatorSettings.atrPane.length) : []),
    [candles, cell.indicators.atrPane, indicatorSettings.atrPane.length]
  );
  const adxData = useMemo(
    () => (cell.indicators.adxPane ? computeADX(candles, indicatorSettings.adxPane.length) : null),
    [candles, cell.indicators.adxPane, indicatorSettings.adxPane.length]
  );

  const evaluatedPineScripts = useMemo(
    () =>
      customScripts
        .filter((s) => s.enabled)
        .map((s) => ({ script: s, result: evaluatePineScript(s.code, displayCandles) })),
    [customScripts, displayCandles]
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
    const activeLowerPanes: (
      | "oscillatorMatrix"
      | "rsi"
      | "macd"
      | "cvd"
      | "stochastic"
      | "atrPane"
      | "adxPane"
    )[] = [];
    if (cell.indicators.oscillatorMatrix && !cell.hiddenIndicators?.oscillatorMatrix) {
      activeLowerPanes.push("oscillatorMatrix");
    }
    if (cell.indicators.rsi && !cell.hiddenIndicators?.rsi) {
      activeLowerPanes.push("rsi");
    }
    if (cell.indicators.macd && !cell.hiddenIndicators?.macd) {
      activeLowerPanes.push("macd");
    }
    if (cell.indicators.cvd && !cell.hiddenIndicators?.cvd) {
      activeLowerPanes.push("cvd");
    }
    if (cell.indicators.stochastic && !cell.hiddenIndicators?.stochastic) {
      activeLowerPanes.push("stochastic");
    }
    if (cell.indicators.atrPane && !cell.hiddenIndicators?.atrPane) {
      activeLowerPanes.push("atrPane");
    }
    if (cell.indicators.adxPane && !cell.hiddenIndicators?.adxPane) {
      activeLowerPanes.push("adxPane");
    }
    const perPaneH =
      activeLowerPanes.length > 0
        ? Math.min(
            120,
            Math.max(76, Math.floor((totalPlotH * Math.min(0.42, 0.24 * activeLowerPanes.length)) / activeLowerPanes.length))
          )
        : 0;
    const totalLowerH = perPaneH * activeLowerPanes.length;
    const rsiH = cell.indicators.rsi && !cell.hiddenIndicators?.rsi ? perPaneH : 0;
    const mainH = Math.max(120, totalPlotH - totalLowerH);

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
      activeLowerPanes,
      perPaneH,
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
    cell.indicators.oscillatorMatrix,
    cell.indicators.macd,
    cell.indicators.cvd,
    cell.indicators.stochastic,
    cell.indicators.atrPane,
    cell.indicators.adxPane,
    cell.hiddenIndicators,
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
      activeLowerPanes,
      perPaneH,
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
      return formatChartPrice(p, market.decimals);
    };

    // 1. Background
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size.width, size.height);

    // 2. Price Grid (Vela / TradingView clean nice-number intervals with major & minor ticks)
    const niceTicks = computeNicePriceTicks(yMin, yMax, mainH);
    ctx.lineWidth = 1;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (const tick of niceTicks) {
      const y = Math.round(priceToY(tick.price)) + 0.5;
      if (y < 8 || y > mainH - 8) continue;

      // Subtle horizontal plot grid line
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();

      // Vela-style right-axis tick dash (longer bright dash for major ticks, short subtle dash for minor)
      ctx.strokeStyle = tick.isMajor
        ? isLight
          ? "rgba(75, 85, 99, 0.5)"
          : "rgba(180, 184, 196, 0.45)"
        : isLight
          ? "rgba(156, 163, 175, 0.35)"
          : "rgba(120, 124, 136, 0.32)";
      ctx.beginPath();
      ctx.moveTo(plotW + 1, y);
      ctx.lineTo(plotW + (tick.isMajor ? 8 : 4), y);
      ctx.stroke();

      ctx.font = tick.isMajor
        ? "600 11px JetBrains Mono, ui-monospace, monospace"
        : "500 10.5px JetBrains Mono, ui-monospace, monospace";
      ctx.fillStyle = tick.isMajor
        ? isLight
          ? "#374151"
          : "#c4c7d0"
        : isLight
          ? "#9ca3af"
          : "#6c707d";
      ctx.fillText(formatAxisPrice(tick.price), plotW + 12, y);
    }

    // Time Grid (clean evenly spaced labels with bold day boundaries like Vela: "16:00  18:00  20:00  Dec 16  02:00")
    const barStep = Math.max(4, Math.ceil(96 / Math.max(barWidth, 1)));
    const firstGridIdx = Math.ceil(firstIdx / barStep) * barStep;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let prevTickTime: number | null = null;

    for (let i = firstGridIdx; i <= lastIdx; i += barStep) {
      const c = displayCandles[i];
      if (!c) continue;
      const x = Math.round(indexToX(i)) + 0.5;
      if (x < 18 || x > plotW - 18) continue;

      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalPlotH);
      ctx.stroke();

      // Subtle axis notch on bottom time border
      ctx.strokeStyle = isLight ? "rgba(107, 114, 128, 0.3)" : "rgba(148, 152, 166, 0.25)";
      ctx.beginPath();
      ctx.moveTo(x, totalPlotH + 1);
      ctx.lineTo(x, totalPlotH + 4);
      ctx.stroke();

      const { label, isDayBoundary } = formatTimeAxisTick(
        c.time,
        prevTickTime,
        cell.timeframe,
        candleSettings.timezone
      );
      prevTickTime = c.time;
      ctx.font = isDayBoundary
        ? "700 11px Inter, system-ui, sans-serif"
        : "500 11px Inter, system-ui, sans-serif";
      ctx.fillStyle = isDayBoundary
        ? isLight
          ? "#111827"
          : "#e4e6ed"
        : isLight
          ? "#6b7280"
          : "#8e929f";
      ctx.fillText(label, x, totalPlotH + TIME_AXIS_HEIGHT / 2 + 1);
    }

    // Clip to main chart plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, plotW, mainH);
    ctx.clip();

    // 3. Order Blocks
    if (isIndVisible("orderBlocks") && orderBlocks.length > 0) {
      for (const ob of orderBlocks) {
        const x1 = indexToX(ob.startIndex);
        const yTop = priceToY(ob.top);
        const yBot = priceToY(ob.bottom);
        const h = Math.max(4, yBot - yTop);
        const isBull = ob.type === "bullish";
        const endX = ob.endIndex >= lastIdx ? plotW : Math.max(x1, indexToX(ob.endIndex));
        const boxW = Math.max(0, endX - x1);
        const resolved = ob.status === "TP_HIT" || ob.status === "SL_HIT";
        const waiting = ob.status === "WAITING";
        const confirmed = ob.status === "CONFIRMED";
        const baseColor = isBull ? "8, 153, 129" : "242, 54, 69";

        ctx.fillStyle = `rgba(${baseColor}, ${resolved ? 0.055 : confirmed ? 0.17 : 0.11})`;
        ctx.fillRect(x1, yTop, boxW, h);
        ctx.save();
        ctx.strokeStyle = `rgba(${baseColor}, ${resolved ? 0.28 : confirmed ? 0.8 : waiting ? 0.62 : 0.42})`;
        ctx.lineWidth = confirmed ? 1.4 : 1;
        if (waiting) ctx.setLineDash([4, 3]);
        ctx.strokeRect(x1, yTop + 0.5, boxW, h);
        ctx.restore();

        const progress =
          (ob.touchIndex != null ? 1 : 0) +
          (ob.rejectionConfirmed ? 1 : 0) +
          (ob.engulfingConfirmed ? 1 : 0) +
          (ob.chochConfirmed ? 1 : 0);
        const totalProgress = progress + (ob.status === "CONFIRMED" ? 1 : 0);
        const baseLabel = isBull ? "BULL OB" : "BEAR OB";
        const label =
          ob.status === "CONFIRMED"
            ? `${baseLabel} · ${isBull ? "BUY" : "SELL"} ${totalProgress}/5`
            : ob.status === "WAITING"
              ? `${baseLabel} · WAIT ${totalProgress}/5`
              : ob.status === "TP_HIT"
                ? `${baseLabel} · TP HIT`
                : ob.status === "SL_HIT"
                  ? `${baseLabel} · SL HIT`
                  : `${baseLabel} · WATCH TOUCH`;
        ctx.fillStyle = resolved ? palette.text : isBull ? palette.up : palette.down;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(label, Math.max(x1 + 6, endX - 7), yTop + h / 2);
      }
    }

    // 3b. Vela "Auto FVG" (Fair Value Gaps)
    if (isIndVisible("autoFvg") && autoFvgs.length > 0) {
      for (const fvg of autoFvgs) {
        const x1 = indexToX(fvg.startIndex);
        if (x1 > plotW) continue;
        const yTop = priceToY(fvg.top);
        const yBot = priceToY(fvg.bottom);
        const h = Math.max(3, yBot - yTop);
        ctx.fillStyle = fvg.dir === "bull" ? "rgba(16, 185, 129, 0.14)" : "rgba(239, 68, 68, 0.14)";
        ctx.strokeStyle = fvg.dir === "bull" ? "rgba(16, 185, 129, 0.45)" : "rgba(239, 68, 68, 0.45)";
        ctx.lineWidth = 1;
        ctx.fillRect(x1, yTop, Math.max(0, plotW - x1), h);
        ctx.strokeRect(x1, yTop + 0.5, Math.max(0, plotW - x1), h);
        ctx.fillStyle = fvg.dir === "bull" ? "#10b981" : "#ef4444";
        ctx.font = "600 9px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(fvg.dir === "bull" ? "FVG +" : "FVG -", plotW - 8, yTop + h / 2);
      }
    }

    // 3c. Vela "VRVP" (Visible Range Volume Profile along right edge of plot)
    if (isIndVisible("vrvp") && displayCandles.length > 0) {
      const bins = computeVRVP(displayCandles, firstIdx, lastIdx, indicatorSettings.vrvp.bins);
      const maxBinVol = Math.max(...bins.map((b) => b.vol), 1e-9);
      const maxProfileW = Math.min(115, plotW * 0.22);
      const binH = Math.max(4, (mainH / Math.max(bins.length, 1)) * 0.72);
      for (const b of bins) {
        const y = priceToY(b.price);
        if (y < 4 || y > mainH - 4) continue;
        const totalW = (b.vol / maxBinVol) * maxProfileW;
        const buyRatio = Math.max(0, Math.min(1, b.buyVol / Math.max(b.vol, 1e-9)));
        const buyW = buyRatio * totalW;
        const sellW = Math.max(0, totalW - buyW);
        const highlightPoc = b.isPoc && indicatorSettings.vrvp.showPoc;
        ctx.fillStyle = highlightPoc
          ? "rgba(245, 158, 11, 0.55)"
          : b.orderFlowAvailable
            ? "rgba(8, 153, 129, 0.28)"
            : "rgba(8, 153, 129, 0.22)";
        ctx.fillRect(plotW - totalW, y - binH / 2, buyW, binH);
        ctx.fillStyle = highlightPoc
          ? "rgba(245, 158, 11, 0.72)"
          : b.orderFlowAvailable
            ? "rgba(242, 54, 69, 0.28)"
            : "rgba(242, 54, 69, 0.22)";
        ctx.fillRect(plotW - sellW, y - binH / 2, sellW, binH);
        if (highlightPoc) {
          ctx.strokeStyle = "rgba(245, 158, 11, 0.80)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(plotW, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "#f59e0b";
          ctx.font = "600 9.5px JetBrains Mono, monospace";
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(`POC ${formatChartPrice(b.price, market.decimals)}`, plotW - 6, y - 3);
        }
      }
    }

    // 3d. Vela "MS Fib Quarters" (BOS/CHoCH + 0% / 25% / 50% / 75% / 100% Swing Fib Levels)
    if (isIndVisible("msFibQuarters") && msFibQuarters) {
      const xStart = Math.max(0, indexToX(msFibQuarters.startIdx));
      if (indicatorSettings.msFibQuarters.showQuarterLevels) {
        for (const lv of msFibQuarters.levels) {
          const y = Math.round(priceToY(lv.price)) + 0.5;
          if (y < 10 || y > mainH - 10) continue;
          const isEq = lv.ratio === 0.5;
          const isEdge = lv.ratio === 0 || lv.ratio === 1;
          ctx.strokeStyle = isEq
            ? "rgba(245, 158, 11, 0.55)"
            : isEdge
              ? "rgba(96, 165, 250, 0.55)"
              : "rgba(148, 163, 184, 0.30)";
          ctx.lineWidth = isEq ? 1.2 : 1;
          ctx.setLineDash(isEdge ? [] : [4, 4]);
          ctx.beginPath();
          ctx.moveTo(xStart, y);
          ctx.lineTo(plotW, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = isEq ? "#f59e0b" : "#94a3b8";
          ctx.font = "600 9.5px JetBrains Mono, monospace";
          ctx.textAlign = "right";
          ctx.textBaseline = "bottom";
          ctx.fillText(`${lv.label} · ${formatChartPrice(lv.price, market.decimals)}`, plotW - 6, y - 2);
        }
      }

      for (const ev of msFibQuarters.structures) {
        if (ev.type === "BOS" && !indicatorSettings.msFibQuarters.showBos) continue;
        if (ev.type === "CHoCH" && !indicatorSettings.msFibQuarters.showChoch) continue;
        const ex1 = indexToX(ev.startIdx);
        const ex2 = indexToX(ev.endIdx);
        if (ex2 < 0 || ex1 > plotW) continue;
        const ey = Math.round(priceToY(ev.price)) + 0.5;
        const color = ev.dir === "bull" ? "#10b981" : "#ef4444";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.1;
        ctx.setLineDash(ev.type === "CHoCH" ? [3, 2] : []);
        ctx.beginPath();
        ctx.moveTo(ex1, ey);
        ctx.lineTo(ex2, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.font = "700 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = ev.dir === "bull" ? "bottom" : "top";
        ctx.fillText(ev.type, (ex1 + ex2) / 2, ev.dir === "bull" ? ey - 3 : ey + 3);
      }
    }

    // 3e. Vela "NY Opens" (New York Open 13:30 UTC & Midnight UTC Open Reference Lines)
    if (isIndVisible("nyOpens") && nyOpens.length > 0) {
      for (const lv of nyOpens) {
        if (lv.kind === "ny" && !indicatorSettings.nyOpens.showNyOpen) continue;
        if (lv.kind === "midnight" && !indicatorSettings.nyOpens.showMidnightUtc) continue;
        const sx = Math.max(0, indexToX(lv.startIdx));
        const y = Math.round(priceToY(lv.price)) + 0.5;
        if (sx > plotW || y < 8 || y > mainH - 8) continue;
        const color = lv.kind === "ny" ? "#60a5fa" : "#a78bfa";
        if (lv.kind === "ny" && indicatorSettings.nyOpens.showSessionTint) {
          ctx.fillStyle = "rgba(96, 165, 250, 0.045)";
          ctx.fillRect(sx, 0, Math.min(plotW - sx, barWidth * 16), mainH);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${lv.label} · ${formatChartPrice(lv.price, market.decimals)}`, plotW - 6, y - 2);
      }
    }

    // 3f. Vela "CHoCH Sweep" (Liquidity Sweep + Reversal Setup Overlay)
    if (isIndVisible("chochSweep") && chochSweeps.length > 0 && indicatorSettings.chochSweep.showChoch) {
      for (const sw of chochSweeps) {
        const sx = indexToX(sw.sweepIdx);
        const ex = indexToX(sw.index);
        if (ex < 0 || sx > plotW) continue;
        const ly = Math.round(priceToY(sw.level)) + 0.5;
        const color = sw.dir === "bull" ? "#10b981" : "#ef4444";

        if (indicatorSettings.chochSweep.showPendingLevels) {
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(sx, ly);
          ctx.lineTo(ex + barWidth * 2, ly);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = color;
        ctx.font = "700 9px JetBrains Mono, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = sw.dir === "bull" ? "bottom" : "top";
        ctx.fillText("CHoCH", (sx + ex) / 2, sw.dir === "bull" ? ly - 3 : ly + 3);

        if (indicatorSettings.chochSweep.showPendingLevels) {
          const boxW = Math.max(24, barWidth * 6);
          const entryY = priceToY(displayCandles[sw.index]?.close ?? sw.level);
          const tpY = priceToY(sw.target);
          const slY = priceToY(sw.stop);
          ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
          ctx.fillRect(ex, Math.min(entryY, tpY), boxW, Math.abs(tpY - entryY));
          ctx.fillStyle = "rgba(239, 68, 68, 0.12)";
          ctx.fillRect(ex, Math.min(entryY, slY), boxW, Math.abs(slY - entryY));
        }
      }
    }

    // 3g. Standard Pivot Points (P, R1, R2, S1, S2)
    if (isIndVisible("pivots") && pivotLevels) {
      const pList = [
        { k: "R2", v: pivotLevels.r2, c: "#ef4444" },
        { k: "R1", v: pivotLevels.r1, c: "#f87171" },
        { k: "P", v: pivotLevels.p, c: "#f59e0b" },
        { k: "S1", v: pivotLevels.s1, c: "#34d399" },
        { k: "S2", v: pivotLevels.s2, c: "#10b981" },
      ];
      for (const pl of pList) {
        const y = Math.round(priceToY(pl.v)) + 0.5;
        if (y < 10 || y > mainH - 10) continue;
        ctx.strokeStyle = pl.c;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = pl.c;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText(`${pl.k} ${formatChartPrice(pl.v, market.decimals)}`, 8, y - 2);
        ctx.globalAlpha = 1;
      }
    }

    // 3h. Donchian Channels (20)
    if (isIndVisible("donchian") && donchian) {
      const drawDc = (arr: (number | null)[], color: string, dashed = false) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.15;
        if (dashed) ctx.setLineDash([4, 3]);
        let started = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const val = arr[i];
          if (val == null) continue;
          const x = indexToX(i);
          const y = priceToY(val);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      drawDc(donchian.upper, "rgba(34, 211, 238, 0.7)");
      drawDc(donchian.mid, "rgba(148, 163, 184, 0.45)", true);
      drawDc(donchian.lower, "rgba(34, 211, 238, 0.7)");
    }

    // 3i. Session VWAP & SMA 200
    if (isIndVisible("vwap") && vwapSeries.length) {
      ctx.beginPath();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      let started = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const val = vwapSeries[i];
        if (val == null) continue;
        const x = indexToX(i);
        const y = priceToY(val);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    if (isIndVisible("sma200") && sma200Series.length) {
      ctx.beginPath();
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 1.6;
      let started = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const val = sma200Series[i];
        if (val == null) continue;
        const x = indexToX(i);
        const y = priceToY(val);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // 3k. LuxAlgo® - Price Action Concepts™ [2.3.4]
    if (isIndVisible("priceActionConcepts") && pacData) {
      const pacCfg = indicatorSettings.priceActionConcepts;

      // Premium / Equilibrium / Discount zones
      if (pacCfg.showPremiumDiscount) {
        const x0 = Math.max(0, indexToX(pacData.rangeStartIdx));
        const yHi = priceToY(pacData.rangeHigh);
        const yEq = priceToY(pacData.equilibrium);
        const yLo = priceToY(pacData.rangeLow);
        const premH = Math.max(6, (yEq - yHi) * 0.25);
        const discH = Math.max(6, (yLo - yEq) * 0.25);

        ctx.fillStyle = "rgba(242, 54, 69, 0.08)";
        ctx.fillRect(x0, yHi, plotW - x0, premH);
        ctx.fillStyle = "rgba(8, 153, 129, 0.08)";
        ctx.fillRect(x0, yLo - discH, plotW - x0, discH);

        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x0, yEq);
        ctx.lineTo(plotW, yEq);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = "600 9px Inter, system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillStyle = "rgba(251, 113, 133, 0.85)";
        ctx.textBaseline = "top";
        ctx.fillText("Premium", plotW - 6, yHi + 3);
        ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
        ctx.textBaseline = "bottom";
        ctx.fillText("Equilibrium", plotW - 6, yEq - 2);
        ctx.fillStyle = "rgba(52, 211, 153, 0.85)";
        ctx.textBaseline = "bottom";
        ctx.fillText("Discount", plotW - 6, yLo - 3);
      }

      // Volumetric Order Blocks with volume & % metrics (matching Vela PAC)
      for (const ob of pacData.orderBlocks) {
        if (ob.breaker && !pacCfg.showBreakers) continue;
        const xStart = Math.max(0, indexToX(ob.startIdx));
        if (xStart > plotW) continue;
        const yTop = priceToY(ob.top);
        const yBot = priceToY(ob.bottom);
        const h = Math.max(8, yBot - yTop);
        const isBull = ob.dir === "bull";
        const baseColor = ob.breaker
          ? "168, 85, 247"
          : isBull
          ? "8, 153, 129"
          : "242, 54, 69";

        ctx.fillStyle = `rgba(${baseColor}, ${ob.breaker ? 0.14 : 0.19})`;
        ctx.fillRect(xStart, yTop, plotW - xStart, h);
        ctx.strokeStyle = `rgba(${baseColor}, 0.62)`;
        ctx.lineWidth = 1;
        if (ob.breaker) ctx.setLineDash([4, 3]);
        ctx.strokeRect(xStart, yTop, plotW - xStart, h);
        ctx.setLineDash([]);

        // Midline
        const yMid = (yTop + yBot) / 2;
        ctx.strokeStyle = `rgba(${baseColor}, 0.35)`;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(xStart, yMid);
        ctx.lineTo(plotW, yMid);
        ctx.stroke();
        ctx.setLineDash([]);

        if (pacCfg.showObMetrics) {
          const volStr =
            ob.volume >= 1000 ? `${(ob.volume / 1000).toFixed(2)}K` : ob.volume.toFixed(0);
          const label = `${ob.breaker ? "Breaker · " : ""}${volStr} (${ob.sharePct}%)`;
          ctx.fillStyle = ob.breaker ? "#d8b4fe" : isBull ? "#34d399" : "#fb7185";
          ctx.font = "600 9.5px JetBrains Mono, monospace";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(label, plotW - 6, yMid);
        }
      }

      // PAC FVG Imbalances
      if (pacCfg.showFvg) {
        for (const z of pacData.fvgs) {
          const xStart = Math.max(0, indexToX(z.startIndex));
          if (xStart > plotW) continue;
          const yTop = priceToY(z.top);
          const yBot = priceToY(z.bottom);
          ctx.fillStyle =
            z.dir === "bull" ? "rgba(16, 185, 129, 0.10)" : "rgba(244, 63, 94, 0.10)";
          ctx.fillRect(xStart, yTop, plotW - xStart, Math.max(3, yBot - yTop));
        }
      }

      // Equal Highs / Equal Lows (EQH / EQL)
      if (pacCfg.showEqhl) {
        for (const eq of pacData.eqLevels) {
          if (eq.endIdx < firstIdx || eq.startIdx > lastIdx) continue;
          const x1 = indexToX(eq.startIdx);
          const x2 = indexToX(eq.endIdx);
          const y = Math.round(priceToY(eq.price)) + 0.5;
          const col = eq.label === "EQH" ? "#f59e0b" : "#38bdf8";
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = col;
          ctx.font = "700 9px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = eq.label === "EQH" ? "bottom" : "top";
          ctx.fillText(eq.label, (x1 + x2) / 2, eq.label === "EQH" ? y - 2 : y + 2);
        }
      }

      // Internal & Swing BOS / CHoCH / CHoCH+
      for (const st of pacData.structures) {
        if (st.scope === "internal") {
          if (pacCfg.internalStructure === "None") continue;
          if (pacCfg.internalStructure === "BOS Only" && st.type !== "BOS") continue;
          if (pacCfg.internalStructure === "CHoCH Only" && st.type === "BOS") continue;
        }
        if (st.scope === "swing" && pacCfg.swingStructure === "None") continue;
        if (st.endIdx < firstIdx || st.startIdx > lastIdx) continue;

        const x1 = Math.max(0, indexToX(st.startIdx));
        const x2 = Math.min(plotW, indexToX(st.endIdx));
        const y = Math.round(priceToY(st.price)) + 0.5;
        if (y < 8 || y > mainH - 8) continue;

        const col = st.dir === "bull" ? "#089981" : "#f23645";
        ctx.strokeStyle = col;
        ctx.lineWidth = st.scope === "swing" ? 1.45 : 1.05;
        if (st.scope === "internal") ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = col;
        ctx.font = `${st.scope === "swing" ? "700 10px" : "600 9px"} Inter, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = st.dir === "bull" ? "bottom" : "top";
        ctx.fillText(st.type, (x1 + x2) / 2, st.dir === "bull" ? y - 2 : y + 2);
      }
    }

    // 3l. SuperTrend (ATR Trailing Trend Line + Flip Dots)
    if (isIndVisible("superTrend") && superTrend && superTrend.values.length) {
      let i = firstIdx;
      while (i <= lastIdx) {
        const dir = superTrend.directions[i];
        let j = i;
        while (j + 1 <= lastIdx && superTrend.directions[j + 1] === dir) j++;
        ctx.beginPath();
        ctx.strokeStyle = dir === "bull" ? "#10b981" : "#f23645";
        ctx.lineWidth = 1.8;
        for (let k = i; k <= j; k++) {
          const x = indexToX(k);
          const y = priceToY(superTrend.values[k]);
          if (k === i) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        i = j + 1;
      }
      for (const fl of superTrend.flips) {
        if (fl.index < firstIdx || fl.index > lastIdx) continue;
        const x = indexToX(fl.index);
        const y = priceToY(fl.price);
        ctx.fillStyle = fl.dir === "bull" ? "#10b981" : "#f23645";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3m. Volume Bubbles (Vela Order Flow — Large Trades)
    if (isIndVisible("volumeBubbles") && volumeBubbles.length) {
      const maxR = Math.max(8, Math.min(34, indicatorSettings.volumeBubbles.maxRadius));
      for (const b of volumeBubbles) {
        if (b.index < firstIdx || b.index > lastIdx) continue;
        const x = indexToX(b.index);
        const y = priceToY(b.price);
        if (y < 6 || y > mainH - 6) continue;
        const r = Math.max(5, 5 + b.intensity * (maxR - 5));
        ctx.fillStyle = b.buyDominant
          ? "rgba(8, 153, 129, 0.30)"
          : "rgba(242, 54, 69, 0.30)";
        ctx.strokeStyle = b.buyDominant
          ? "rgba(16, 185, 129, 0.85)"
          : "rgba(242, 54, 69, 0.85)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3j. Custom Imported TradingView Pine Script® Overlays (plots, hlines, and crossover shapes)
    // 3n. Keltner Channels (EMA ± mult * ATR)
    if (isIndVisible("keltner") && keltner) {
      ctx.beginPath();
      let started = false;
      for (let i = firstIdx; i <= lastIdx; i++) {
        const u = keltner.upper[i];
        if (u == null) continue;
        const x = indexToX(i);
        const y = priceToY(u);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else ctx.lineTo(x, y);
      }
      for (let i = lastIdx; i >= firstIdx; i--) {
        const l = keltner.lower[i];
        if (l == null) continue;
        ctx.lineTo(indexToX(i), priceToY(l));
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(45, 212, 191, 0.06)";
      ctx.fill();

      const drawKc = (arr: (number | null)[], col: string, dashed = false) => {
        ctx.beginPath();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.15;
        if (dashed) ctx.setLineDash([4, 3]);
        let s = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const v = arr[i];
          if (v == null) continue;
          const x = indexToX(i);
          const y = priceToY(v);
          if (!s) {
            ctx.moveTo(x, y);
            s = true;
          } else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      };
      drawKc(keltner.upper, "rgba(45, 212, 191, 0.65)");
      drawKc(keltner.mid, "rgba(45, 212, 191, 0.45)", true);
      drawKc(keltner.lower, "rgba(45, 212, 191, 0.65)");
    }

    // 3o. Ichimoku Cloud (Tenkan-sen, Kijun-sen, Senkou Span A/B Kumo Cloud)
    if (isIndVisible("ichimoku") && ichimoku) {
      for (let i = Math.max(firstIdx, 1); i <= lastIdx; i++) {
        const a0 = ichimoku.spanA[i - 1];
        const b0 = ichimoku.spanB[i - 1];
        const a1 = ichimoku.spanA[i];
        const b1 = ichimoku.spanB[i];
        if (a0 == null || b0 == null || a1 == null || b1 == null) continue;
        ctx.beginPath();
        ctx.moveTo(indexToX(i - 1), priceToY(a0));
        ctx.lineTo(indexToX(i), priceToY(a1));
        ctx.lineTo(indexToX(i), priceToY(b1));
        ctx.lineTo(indexToX(i - 1), priceToY(b0));
        ctx.closePath();
        ctx.fillStyle = a1 >= b1 ? "rgba(16, 185, 129, 0.14)" : "rgba(244, 63, 94, 0.14)";
        ctx.fill();
      }
      const drawIchi = (arr: (number | null)[], col: string, w = 1.2) => {
        ctx.beginPath();
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        let s = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const v = arr[i];
          if (v == null) continue;
          const x = indexToX(i);
          const y = priceToY(v);
          if (!s) {
            ctx.moveTo(x, y);
            s = true;
          } else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      drawIchi(ichimoku.tenkan, "#38bdf8", 1.25);
      drawIchi(ichimoku.kijun, "#f97316", 1.35);
      drawIchi(ichimoku.spanA, "rgba(16, 185, 129, 0.55)", 1);
      drawIchi(ichimoku.spanB, "rgba(244, 63, 94, 0.55)", 1);
    }

    // 3p. Parabolic SAR (Wilder trailing dots)
    if (isIndVisible("parabolicSar") && parabolicSar.length) {
      for (let i = firstIdx; i <= lastIdx; i++) {
        const pt = parabolicSar[i];
        if (!pt) continue;
        const x = indexToX(i);
        const y = priceToY(pt.value);
        if (y < 4 || y > mainH - 4) continue;
        ctx.fillStyle = pt.dir === "bull" ? "#22d3ee" : "#fb7185";
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.8, Math.min(3, barWidth * 0.22)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const { result } of evaluatedPineScripts) {
      for (const hl of result.hlines) {
        const y = Math.round(priceToY(hl.price)) + 0.5;
        if (y < 6 || y > mainH - 6) continue;
        ctx.strokeStyle = hl.color;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = hl.color;
        ctx.font = "600 9.5px JetBrains Mono, monospace";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(hl.title, plotW - 6, y - 2);
      }

      for (const pl of result.plots) {
        ctx.beginPath();
        ctx.strokeStyle = pl.color;
        ctx.lineWidth = pl.lineWidth;
        let started = false;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const val = pl.values[i];
          if (val == null || !Number.isFinite(val)) continue;
          const x = indexToX(i);
          const y = priceToY(val);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      for (const sh of result.shapes) {
        if (sh.index < firstIdx || sh.index > lastIdx) continue;
        const x = indexToX(sh.index);
        const y = sh.side === "buy" ? priceToY(sh.price) + 16 : priceToY(sh.price) - 16;
        if (y < 12 || y > mainH - 12) continue;
        ctx.fillStyle = sh.color;
        ctx.font = "700 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sh.label, x, y);
      }
    }

    // 4. Volume Histogram
    if (isIndVisible("volume")) {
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
    if (isIndVisible("bollinger") && bollinger) {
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

    // 6. Vela Smart Trail Cloud (Dynamic Blue Bullish / Crimson Bearish Trailing Ribbon)
    if (isIndVisible("smartSignals") && indicatorSettings.smartSignals.showSmartTrail && smartTrail.points.length > 1) {
      const trailPts = smartTrail.points;
      let segStart = Math.max(firstIdx, 0);

      while (segStart <= lastIdx && segStart < trailPts.length) {
        const segDir = trailPts[segStart].direction;
        let segEnd = segStart;
        while (
          segEnd + 1 <= lastIdx &&
          segEnd + 1 < trailPts.length &&
          trailPts[segEnd + 1].direction === segDir
        ) {
          segEnd++;
        }

        if (segEnd > segStart) {
          ctx.beginPath();
          for (let i = segStart; i <= segEnd; i++) {
            const x = indexToX(i);
            const y = priceToY(trailPts[i].outer);
            if (i === segStart) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          for (let i = segEnd; i >= segStart; i--) {
            ctx.lineTo(indexToX(i), priceToY(trailPts[i].inner));
          }
          ctx.closePath();
          ctx.fillStyle =
            segDir === "bull" ? "rgba(37, 99, 235, 0.20)" : "rgba(220, 38, 38, 0.20)";
          ctx.fill();

          // Crisp outer trailing edge line
          ctx.beginPath();
          for (let i = segStart; i <= segEnd; i++) {
            const x = indexToX(i);
            const y = priceToY(trailPts[i].outer);
            if (i === segStart) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = segDir === "bull" ? "#3b82f6" : "#ef4444";
          ctx.lineWidth = 1.45;
          ctx.stroke();

          // Subtle inner trailing edge line
          ctx.beginPath();
          for (let i = segStart; i <= segEnd; i++) {
            const x = indexToX(i);
            const y = priceToY(trailPts[i].inner);
            if (i === segStart) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle =
            segDir === "bull" ? "rgba(59, 130, 246, 0.32)" : "rgba(239, 68, 68, 0.32)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        segStart = segEnd + 1;
      }
    }

    // 6b. EMA 20 / 50 Trend Cloud
    if (isIndVisible("emaRibbon") && ema20.length && ema50.length) {
      if (indicatorSettings.emaRibbon.showCloudFill) {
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

        const prevCandle = i > 0 ? displayCandles[i - 1] : undefined;
        const isUp =
          candleSettings.colorBasedOnPrevClose && prevCandle
            ? c.close >= prevCandle.close
            : c.close >= c.open;
        const bodyColor = isUp ? candleSettings.upBodyColor : candleSettings.downBodyColor;
        const borderColor = isUp
          ? candleSettings.upBorderColor
          : candleSettings.downBorderColor;
        const wickColor = isUp ? candleSettings.upWickColor : candleSettings.downWickColor;

        if (candleSettings.showWick) {
          ctx.strokeStyle = wickColor;
          ctx.lineWidth = Math.max(1, Math.min(1.5, barWidth * 0.12));
          ctx.beginPath();
          ctx.moveTo(Math.round(x) + 0.5, yHigh);
          ctx.lineTo(Math.round(x) + 0.5, yLow);
          ctx.stroke();
        }

        if (!candleSettings.showBody && !candleSettings.showBorders) continue;

        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(1.2, Math.abs(yClose - yOpen));
        const bodyX = x - candleW / 2;
        const hollowUp = cell.chartStyle === "hollow" && isUp && candleSettings.showBorders;

        if (candleSettings.showBody) {
          ctx.fillStyle = palette.bg;
          if (!hollowUp) ctx.fillStyle = bodyColor;
          ctx.fillRect(bodyX, bodyTop, candleW, bodyH);
        }
        if (candleSettings.showBorders) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(bodyX, bodyTop, candleW, bodyH);
        }
      }
    }

    // 8. Vela-Style Signals & Overlays (House-Shaped ▲+ / ▲ / ▼+ / ▼ Badges + Subtle × Exit Markers)
    if (isIndVisible("smartSignals")) {
      // 8a. Subtle contrarian/exhaustion × exit micro-markers
      if (indicatorSettings.smartSignals.showExitMarkers) for (const mk of smartTrail.exitMarkers) {
        if (mk.index < firstIdx || mk.index > lastIdx) continue;
        const x = indexToX(mk.index);
        const y = mk.side === "top" ? priceToY(mk.price) - 10 : priceToY(mk.price) + 10;
        if (y < 14 || y > mainH - 14) continue;
        ctx.save();
        ctx.strokeStyle = mk.side === "top" ? "#3b82f6" : "#f59e0b";
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(x - 3, y - 3);
        ctx.lineTo(x + 3, y + 3);
        ctx.moveTo(x + 3, y - 3);
        ctx.lineTo(x - 3, y + 3);
        ctx.stroke();
        ctx.restore();
      }

      // 8b. House-shaped Buy (▲ / ▲+) and Sell (▼ / ▼+) badges matching Vela
      if (indicatorSettings.smartSignals.showBadges) for (const sig of smartSignals) {
        if (sig.index < firstIdx || sig.index > lastIdx) continue;
        const x = indexToX(sig.index);
        const isBuy = sig.type === "buy";
        const baseY = priceToY(sig.price);
        const y = isBuy ? baseY + 20 : baseY - 20;
        if (y < 18 || y > mainH - 18) continue;

        const label = sig.strong ? (isBuy ? "▲+" : "▼+") : isBuy ? "▲" : "▼";
        const pw = sig.strong ? 26 : 20;
        const ph = 18;
        const tip = 5;
        const r = 3;

        ctx.save();
        ctx.fillStyle = isBuy ? "#229e5a" : "#d93025";
        ctx.strokeStyle = isBuy ? "rgba(134, 239, 172, 0.35)" : "rgba(252, 165, 165, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (isBuy) {
          // Upward-pointing house/pentagon badge
          ctx.moveTo(x, y - ph / 2 - tip);
          ctx.lineTo(x + pw / 2, y - ph / 2 + 1);
          ctx.lineTo(x + pw / 2, y + ph / 2 - r);
          ctx.quadraticCurveTo(x + pw / 2, y + ph / 2, x + pw / 2 - r, y + ph / 2);
          ctx.lineTo(x - pw / 2 + r, y + ph / 2);
          ctx.quadraticCurveTo(x - pw / 2, y + ph / 2, x - pw / 2, y + ph / 2 - r);
          ctx.lineTo(x - pw / 2, y - ph / 2 + 1);
        } else {
          // Downward-pointing house/pentagon badge
          ctx.moveTo(x, y + ph / 2 + tip);
          ctx.lineTo(x + pw / 2, y + ph / 2 - 1);
          ctx.lineTo(x + pw / 2, y - ph / 2 + r);
          ctx.quadraticCurveTo(x + pw / 2, y - ph / 2, x + pw / 2 - r, y - ph / 2);
          ctx.lineTo(x - pw / 2 + r, y - ph / 2);
          ctx.quadraticCurveTo(x - pw / 2, y - ph / 2, x - pw / 2, y - ph / 2 + r);
          ctx.lineTo(x - pw / 2, y + ph / 2 - 1);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "700 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x, y + (isBuy ? 1 : -0.5));
        ctx.restore();
      }
    }

    // 8b. Causal Real-Data Model & Active Entry / TP1-TP3 / Stop Loss Levels
    if (
      isIndVisible("tradeLevels") &&
      displayedSetup &&
      displayedSetup.status !== "WAITING"
    ) {
      const setup = displayedSetup;
      const tlCfg = indicatorSettings.tradeLevels;

      // Historical closed model trade markers (scale-out exits, costs included)
      if (tlCfg.showHistoryMarks && setup.backtest.closedTrades.length > 0) {
        for (const tr of setup.backtest.closedTrades) {
          if (tr.exitIndex < firstIdx || tr.exitIndex > lastIdx) continue;
          const ex = indexToX(tr.exitIndex);
          const ey = priceToY(tr.exitPrice);
          if (ey < 14 || ey > mainH - 14) continue;
          const isWin = tr.outcome === "win";
          const tag = isWin
            ? `${tr.exitReason} +${tr.rMultiple.toFixed(1)}R`
            : `SL ${tr.rMultiple.toFixed(1)}R`;
          ctx.save();
          ctx.font = "700 8.5px JetBrains Mono, monospace";
          const tw = ctx.measureText(tag).width + 8;
          const yOff = tr.side === "buy" ? (isWin ? -12 : 12) : isWin ? 12 : -12;
          const cy = Math.max(12, Math.min(mainH - 12, ey + yOff));
          ctx.fillStyle = isWin ? "rgba(8, 153, 129, 0.90)" : "rgba(242, 54, 69, 0.88)";
          ctx.beginPath();
          ctx.roundRect(ex - tw / 2, cy - 7.5, tw, 15, 3);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tag, ex, cy + 0.5);
          ctx.restore();
        }
      }

      const startX = Math.max(0, Math.min(plotW - 40, indexToX(setup.entryIndex)));
      const entryY = priceToY(setup.entryPrice);
      const slY = priceToY(setup.stopLoss);
      const tp1Y = priceToY(setup.tp1);
      const tp2Y = priceToY(setup.tp2);
      const tp3Y = priceToY(setup.tp3);
      const isBuyPos = setup.side === "buy";

      // Subtle shaded Risk (red) & Reward (green) position zones from Entry to right edge
      const rewardTargetY = Math.max(0, Math.min(mainH, tp3Y));
      const riskTargetY = Math.max(0, Math.min(mainH, slY));
      const clampedEntryY = Math.max(0, Math.min(mainH, entryY));

      ctx.fillStyle = "rgba(8, 153, 129, 0.07)";
      ctx.fillRect(
        startX,
        Math.min(clampedEntryY, rewardTargetY),
        Math.max(0, plotW - startX),
        Math.abs(rewardTargetY - clampedEntryY)
      );

      ctx.fillStyle = "rgba(242, 54, 69, 0.07)";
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
        ctx.lineWidth = dashed ? 1.2 : 1.55;
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(startX, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
        ctx.setLineDash([]);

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

      const showP = tlCfg.showPriceOnLines;
      const entryColor = isBuyPos ? "#089981" : "#f23645";
      drawSignalLevel(
        entryY,
        entryColor,
        showP
          ? `${isBuyPos ? "BUY" : "SELL"} ENTRY · ${formatChartPrice(setup.entryPrice, market.decimals)}`
          : `${isBuyPos ? "BUY" : "SELL"} ENTRY`,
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

      drawSignalLevel(
        tp1Y,
        setup.tp1Hit ? "#10b981" : "#089981",
        showP
          ? `TP1 (${tlCfg.tp1RR}R) · ${formatChartPrice(setup.tp1, market.decimals)}${setup.tp1Hit ? " ✓" : ""}`
          : `TP1 (${tlCfg.tp1RR}R)${setup.tp1Hit ? " ✓" : ""}`,
        true,
        setup.tp1Hit
      );
      drawSignalLevel(
        tp2Y,
        setup.tp2Hit ? "#10b981" : "#089981",
        showP
          ? `TP2 (${tlCfg.tp2RR}R) · ${formatChartPrice(setup.tp2, market.decimals)}${setup.tp2Hit ? " ✓" : ""}`
          : `TP2 (${tlCfg.tp2RR}R)${setup.tp2Hit ? " ✓" : ""}`,
        true,
        setup.tp2Hit
      );
      drawSignalLevel(
        tp3Y,
        setup.tp3Hit ? "#10b981" : "#089981",
        showP
          ? `TP3 (${tlCfg.tp3RR}R) · ${formatChartPrice(setup.tp3, market.decimals)}${setup.tp3Hit ? " ✓" : ""}`
          : `TP3 (${tlCfg.tp3RR}R)${setup.tp3Hit ? " ✓" : ""}`,
        true,
        setup.tp3Hit
      );

      drawSignalLevel(
        slY,
        "#f23645",
        showP
          ? `${setup.slHit ? "SL HIT" : "SL"} · ${formatChartPrice(setup.stopLoss, market.decimals)}`
          : setup.slHit
            ? "SL HIT"
            : "SL",
        true,
        setup.slHit
      );
    }

    // 8c. Confirmed Order Block setup: Entry, SL beyond OB and structural TP
    if (
      isIndVisible("orderBlocks") &&
      indicatorSettings.orderBlocks.showSetupLevels &&
      obActiveZone?.setup
    ) {
      const obSetup = obActiveZone.setup;
      const obStartX = Math.max(
        0,
        Math.min(plotW - 18, indexToX(obSetup.confirmationIndex))
      );
      const drawObLevel = (
        price: number,
        color: string,
        label: string,
        dashed: boolean
      ) => {
        const y = priceToY(price);
        if (y < 8 || y > mainH - 8) return;
        const py = Math.round(y) + 0.5;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.15;
        if (dashed) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(obStartX, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "700 8.5px JetBrains Mono, monospace";
        const tagW = ctx.measureText(label).width + 10;
        const tagX = Math.max(4, Math.min(plotW - tagW - 6, obStartX + 5));
        ctx.fillStyle = isLight ? "rgba(255,255,255,0.94)" : "rgba(15,15,19,0.94)";
        ctx.beginPath();
        ctx.roundRect(tagX, py - 7.5, tagW, 15, 3);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, tagX + 5, py + 0.5);
        ctx.restore();
      };
      const isObBuy = obSetup.direction === "buy";
      drawObLevel(
        obSetup.entryPrice,
        isObBuy ? "#089981" : "#f23645",
        `${isObBuy ? "BUY" : "SELL"} · OB ENTRY`,
        false
      );
      drawObLevel(obSetup.stopLoss, "#f23645", "OB SL", true);
      drawObLevel(
        obSetup.takeProfit,
        "#089981",
        `OB TP · ${obSetup.rr.toFixed(2)}R`,
        true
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
    const prevLastCandle = candles[candles.length - 2];
    const lastIsUp =
      candleSettings.colorBasedOnPrevClose && prevLastCandle
        ? lastCandle.close >= prevLastCandle.close
        : lastCandle.close >= lastCandle.open;
    const liveColor = lastIsUp
      ? candleSettings.upBodyColor
      : candleSettings.downBodyColor;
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

      const tag = `${replayPosition.side.toUpperCase()} ${replayPosition.size} @ ${formatChartPrice(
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

    // 11. Stacked Lower Oscillator Sub-panes (Oscillator Matrix™ [7.2.3], RSI, MACD, CVD)
    activeLowerPanes.forEach((paneKind, paneIdx) => {
      const paneTop = mainH + paneIdx * perPaneH;
      const paneH = perPaneH;

      // Top pane divider
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, paneTop + 0.5);
      ctx.lineTo(size.width, paneTop + 0.5);
      ctx.stroke();

      // 11a. LuxAlgo® - Oscillator Matrix™ [7.2.3] (0..100 scale)
      if (paneKind === "oscillatorMatrix" && oscMatrix && oscMatrix.points.length) {
        const omCfg = indicatorSettings.oscillatorMatrix;
        const valToY = (v: number) => paneTop + 16 + ((100 - v) / 100) * (paneH - 24);
        const y50 = valToY(50);

        ctx.strokeStyle = "rgba(161, 161, 170, 0.22)";
        ctx.setLineDash([3, 3]);
        for (const lv of [80, 50, 20]) {
          const y = valToY(lv);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(plotW, y);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, paneTop, plotW, paneH);
        ctx.clip();

        // Upper / Lower Confluence ribbons
        if (omCfg.showConfluence) {
          for (let i = firstIdx; i <= lastIdx; i++) {
            const pt = oscMatrix.points[i];
            if (!pt) continue;
            const x = indexToX(i);
            const w = Math.max(2, barWidth);
            if (pt.upperConfluence) {
              ctx.fillStyle = "rgba(242, 54, 69, 0.24)";
              ctx.fillRect(x - w / 2, paneTop + 14, w, 6);
            }
            if (pt.lowerConfluence) {
              ctx.fillStyle = "rgba(16, 185, 129, 0.24)";
              ctx.fillRect(x - w / 2, paneTop + paneH - 12, w, 6);
            }
          }
        }

        // Smart Money Flow cloud centered on 50
        if (omCfg.showMoneyFlow) {
          for (let i = Math.max(firstIdx, 1); i <= lastIdx; i++) {
            const p0 = oscMatrix.points[i - 1];
            const p1 = oscMatrix.points[i];
            if (!p0 || !p1) continue;
            const x0 = indexToX(i - 1);
            const x1 = indexToX(i);
            ctx.beginPath();
            ctx.moveTo(x0, y50);
            ctx.lineTo(x0, valToY(p0.moneyFlow));
            ctx.lineTo(x1, valToY(p1.moneyFlow));
            ctx.lineTo(x1, y50);
            ctx.closePath();
            ctx.fillStyle =
              p1.moneyFlow >= 50 ? "rgba(8, 153, 129, 0.24)" : "rgba(242, 54, 69, 0.24)";
            ctx.fill();
          }
        }

        // HyperWave + Signal line
        if (omCfg.showHyperWave) {
          ctx.beginPath();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1.65;
          for (let i = firstIdx; i <= lastIdx; i++) {
            const pt = oscMatrix.points[i];
            if (!pt) continue;
            const x = indexToX(i);
            const y = valToY(pt.hyperWave);
            if (i === firstIdx) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          ctx.beginPath();
          ctx.strokeStyle = "#f472b6";
          ctx.lineWidth = 1.15;
          ctx.setLineDash([3, 2]);
          for (let i = firstIdx; i <= lastIdx; i++) {
            const pt = oscMatrix.points[i];
            if (!pt) continue;
            const x = indexToX(i);
            const y = valToY(pt.signal);
            if (i === firstIdx) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // HyperWave Divergences
        if (omCfg.showDivergences) {
          for (const dv of oscMatrix.divergences) {
            if (dv.endIdx < firstIdx || dv.startIdx > lastIdx) continue;
            ctx.strokeStyle = dv.dir === "bull" ? "#10b981" : "#f23645";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(indexToX(dv.startIdx), valToY(dv.startVal));
            ctx.lineTo(indexToX(dv.endIdx), valToY(dv.endVal));
            ctx.stroke();
          }
        }

        // Reversal dots
        if (omCfg.showReversals) {
          for (let i = firstIdx; i <= lastIdx; i++) {
            const pt = oscMatrix.points[i];
            if (!pt || !pt.reversal) continue;
            ctx.fillStyle = pt.reversal === "bull" ? "#10b981" : "#f23645";
            ctx.beginPath();
            ctx.arc(indexToX(i), valToY(pt.hyperWave), 3.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();

        const lastOm = oscMatrix.points[oscMatrix.points.length - 1];
        ctx.fillStyle = "#38bdf8";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
          `Oscillator Matrix™ [7.2.3]  HW ${lastOm.hyperWave.toFixed(1)} · SMF ${lastOm.moneyFlow.toFixed(1)}`,
          10,
          paneTop + 3
        );
        ctx.fillStyle = palette.text;
        ctx.textBaseline = "middle";
        ctx.fillText("80", plotW + 8, valToY(80));
        ctx.fillText("50", plotW + 8, y50);
        ctx.fillText("20", plotW + 8, valToY(20));
      }

      // 11b. RSI Sub-pane
      if (paneKind === "rsi") {
        const rsiToY = (v: number) => paneTop + 14 + ((100 - v) / 100) * (paneH - 22);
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
        ctx.rect(0, paneTop, plotW, paneH);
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
        ctx.fillText(`RSI (${indicatorSettings.rsi.length})  ${lastRsi.toFixed(1)}`, 10, paneTop + 4);

        ctx.fillStyle = palette.text;
        ctx.textBaseline = "middle";
        ctx.fillText("70", plotW + 8, y70);
        ctx.fillText("30", plotW + 8, y30);
      }

      // 11c. MACD Sub-pane
      if (paneKind === "macd" && macdData) {
        let maxAbs = 1e-6;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const m = macdData.macd[i];
          const sg = macdData.signal[i];
          const h = macdData.histogram[i];
          if (m != null) maxAbs = Math.max(maxAbs, Math.abs(m));
          if (sg != null) maxAbs = Math.max(maxAbs, Math.abs(sg));
          if (h != null) maxAbs = Math.max(maxAbs, Math.abs(h));
        }
        const yMid = paneTop + 16 + (paneH - 24) / 2;
        const valToY = (v: number) => yMid - (v / (maxAbs * 1.15)) * ((paneH - 24) / 2);

        ctx.strokeStyle = "rgba(161, 161, 170, 0.25)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, yMid);
        ctx.lineTo(plotW, yMid);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, paneTop, plotW, paneH);
        ctx.clip();

        const bw = Math.max(1.5, barWidth * 0.6);
        for (let i = firstIdx; i <= lastIdx; i++) {
          const h = macdData.histogram[i];
          if (h == null) continue;
          const x = indexToX(i);
          const y = valToY(h);
          ctx.fillStyle = h >= 0 ? "rgba(8, 153, 129, 0.52)" : "rgba(242, 54, 69, 0.52)";
          ctx.fillRect(x - bw / 2, Math.min(y, yMid), bw, Math.max(1, Math.abs(y - yMid)));
        }

        const drawM = (arr: (number | null)[], col: string) => {
          ctx.beginPath();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          let started = false;
          for (let i = firstIdx; i <= lastIdx; i++) {
            const v = arr[i];
            if (v == null) continue;
            const x = indexToX(i);
            const y = valToY(v);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.stroke();
        };
        drawM(macdData.macd, "#38bdf8");
        drawM(macdData.signal, "#f59e0b");
        ctx.restore();

        const lastM = macdData.macd[macdData.macd.length - 1] ?? 0;
        const lastS = macdData.signal[macdData.signal.length - 1] ?? 0;
        ctx.fillStyle = "#38bdf8";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
          `MACD (${indicatorSettings.macd.fastLength}, ${indicatorSettings.macd.slowLength}, ${indicatorSettings.macd.signalLength})  ${lastM.toFixed(2)} / ${lastS.toFixed(2)}`,
          10,
          paneTop + 4
        );
        ctx.fillStyle = palette.text;
        ctx.textBaseline = "middle";
        ctx.fillText("0.00", plotW + 8, yMid);
      }

      // 11d. Cumulative Volume Delta (CVD) Sub-pane
      if (paneKind === "cvd" && cvdData) {
        if (!cvdData.available) {
          ctx.fillStyle = palette.text;
          ctx.font = "500 10px JetBrains Mono, monospace";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText("CVD unavailable: this feed has no trade-side volume data", 10, paneTop + 6);
          return;
        }
        let minC = Infinity;
        let maxC = -Infinity;
        let maxAbsD = 1;
        for (let i = firstIdx; i <= lastIdx; i++) {
          if (cvdData.cvd[i] < minC) minC = cvdData.cvd[i];
          if (cvdData.cvd[i] > maxC) maxC = cvdData.cvd[i];
          maxAbsD = Math.max(maxAbsD, Math.abs(cvdData.deltas[i]));
        }
        const spanC = Math.max(maxC - minC, 1);
        const cvdToY = (v: number) => paneTop + 18 + ((maxC - v) / spanC) * (paneH - 26);
        const yZero = paneTop + 18 + (paneH - 26) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, paneTop, plotW, paneH);
        ctx.clip();

        // Bar delta histogram
        const bw = Math.max(1.5, barWidth * 0.58);
        for (let i = firstIdx; i <= lastIdx; i++) {
          const d = cvdData.deltas[i];
          const h = (Math.abs(d) / maxAbsD) * ((paneH - 26) * 0.42);
          const x = indexToX(i);
          ctx.fillStyle = d >= 0 ? "rgba(8, 153, 129, 0.35)" : "rgba(242, 54, 69, 0.35)";
          ctx.fillRect(x - bw / 2, d >= 0 ? yZero - h : yZero, bw, Math.max(1, h));
        }

        // Running CVD line
        ctx.beginPath();
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 1.6;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const x = indexToX(i);
          const y = cvdToY(cvdData.cvd[i]);
          if (i === firstIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        const lastCvd = cvdData.cvd[cvdData.cvd.length - 1] ?? 0;
        const lastDelta = cvdData.deltas[cvdData.deltas.length - 1] ?? 0;
        ctx.fillStyle = "#22d3ee";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
          `CVD (${indicatorSettings.cvd.anchor} · ${cvdData.mode === "exchange" ? "Live" : "OHLC"})  ${lastCvd >= 0 ? "+" : ""}${lastCvd.toFixed(0)} · Δ ${lastDelta >= 0 ? "+" : ""}${lastDelta.toFixed(0)}`,
          10,
          paneTop + 4
        );
      }

      // 11e. Stochastic Oscillator (%K, %D, 0..100)
      if (paneKind === "stochastic" && stochastic) {
        const sToY = (v: number) => paneTop + 14 + ((100 - v) / 100) * (paneH - 22);
        const y80 = sToY(80);
        const y20 = sToY(20);
        ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
        ctx.fillRect(0, y80, plotW, y20 - y80);

        ctx.strokeStyle = "rgba(161, 161, 170, 0.25)";
        ctx.setLineDash([3, 3]);
        for (const lv of [80, 50, 20]) {
          const y = sToY(lv);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(plotW, y);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, paneTop, plotW, paneH);
        ctx.clip();
        const drawSt = (arr: (number | null)[], col: string) => {
          ctx.beginPath();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.45;
          let started = false;
          for (let i = firstIdx; i <= lastIdx; i++) {
            const v = arr[i];
            if (v == null) continue;
            const x = indexToX(i);
            const y = sToY(v);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };
        drawSt(stochastic.k, "#38bdf8");
        drawSt(stochastic.d, "#f59e0b");
        ctx.restore();

        const lastK = stochastic.k[stochastic.k.length - 1] ?? 50;
        const lastD = stochastic.d[stochastic.d.length - 1] ?? 50;
        ctx.fillStyle = "#38bdf8";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
          `Stoch (${indicatorSettings.stochastic.kLength}, ${indicatorSettings.stochastic.smoothK}, ${indicatorSettings.stochastic.dLength})  %K ${lastK.toFixed(1)} · %D ${lastD.toFixed(1)}`,
          10,
          paneTop + 4
        );
        ctx.fillStyle = palette.text;
        ctx.textBaseline = "middle";
        ctx.fillText("80", plotW + 8, y80);
        ctx.fillText("20", plotW + 8, y20);
      }

      // 11f. Average True Range (ATR) Volatility Sub-pane
      if (paneKind === "atrPane" && atrPaneSeries.length) {
        let minA = Infinity;
        let maxA = -Infinity;
        for (let i = firstIdx; i <= lastIdx; i++) {
          const v = atrPaneSeries[i];
          if (v == null) continue;
          if (v < minA) minA = v;
          if (v > maxA) maxA = v;
        }
        if (Number.isFinite(minA) && Number.isFinite(maxA)) {
          const spanA = Math.max(maxA - minA, 1e-6);
          const aToY = (v: number) => paneTop + 18 + ((maxA - v) / spanA) * (paneH - 26);

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, paneTop, plotW, paneH);
          ctx.clip();
          ctx.beginPath();
          ctx.strokeStyle = "#f59e0b";
          ctx.lineWidth = 1.55;
          let started = false;
          for (let i = firstIdx; i <= lastIdx; i++) {
            const v = atrPaneSeries[i];
            if (v == null) continue;
            const x = indexToX(i);
            const y = aToY(v);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();

          const lastAtr = atrPaneSeries[atrPaneSeries.length - 1] ?? 0;
          ctx.fillStyle = "#f59e0b";
          ctx.font = "600 10px JetBrains Mono, monospace";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(
            `ATR (${indicatorSettings.atrPane.length})  ${formatChartPrice(lastAtr, market.decimals)}`,
            10,
            paneTop + 4
          );
          ctx.fillStyle = palette.text;
          ctx.textBaseline = "middle";
          ctx.fillText(formatChartPrice(maxA, market.decimals), plotW + 6, paneTop + 20);
          ctx.fillText(formatChartPrice(minA, market.decimals), plotW + 6, paneTop + paneH - 10);
        }
      }

      // 11g. Average Directional Index (ADX, +DI, -DI) Sub-pane
      if (paneKind === "adxPane" && adxData) {
        const adxToY = (v: number) => paneTop + 16 + ((100 - Math.min(100, Math.max(0, v))) / 100) * (paneH - 24);
        const y25 = adxToY(25);

        ctx.strokeStyle = "rgba(161, 161, 170, 0.25)";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y25);
        ctx.lineTo(plotW, y25);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, paneTop, plotW, paneH);
        ctx.clip();
        const drawAdxLine = (arr: (number | null)[], col: string, w = 1.25) => {
          ctx.beginPath();
          ctx.strokeStyle = col;
          ctx.lineWidth = w;
          let started = false;
          for (let i = firstIdx; i <= lastIdx; i++) {
            const v = arr[i];
            if (v == null) continue;
            const x = indexToX(i);
            const y = adxToY(v);
            if (!started) {
              ctx.moveTo(x, y);
              started = true;
            } else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };
        drawAdxLine(adxData.plusDI, "#10b981", 1.15);
        drawAdxLine(adxData.minusDI, "#f23645", 1.15);
        drawAdxLine(adxData.adx, "#e4e4e7", 1.65);
        ctx.restore();

        const lastAdx = adxData.adx[adxData.adx.length - 1] ?? 0;
        const lastPdi = adxData.plusDI[adxData.plusDI.length - 1] ?? 0;
        const lastMdi = adxData.minusDI[adxData.minusDI.length - 1] ?? 0;
        ctx.fillStyle = "#e4e4e7";
        ctx.font = "600 10px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(
          `ADX (${indicatorSettings.adxPane.length}) ${lastAdx.toFixed(1)} · +DI ${lastPdi.toFixed(1)} · -DI ${lastMdi.toFixed(1)}`,
          10,
          paneTop + 4
        );
        ctx.fillStyle = palette.text;
        ctx.textBaseline = "middle";
        ctx.fillText("25", plotW + 8, y25);
      }
    });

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

    // Live Smart Trail Y-axis tag (like Vela's 3710.568 red/blue tag on right price axis)
    if (
      isIndVisible("smartSignals") &&
      indicatorSettings.smartSignals.showSmartTrail &&
      trendDashboard?.smartTrailPrice != null
    ) {
      const stY = priceToY(trendDashboard.smartTrailPrice);
      if (stY >= 12 && stY <= mainH - 12 && Math.abs(stY - clampedLiveY) >= 26) {
        const stColor = trendDashboard.smartTrailDir === "bull" ? "#2563eb" : "#dc2626";
        ctx.fillStyle = stColor;
        ctx.beginPath();
        ctx.roundRect(plotW + 1, stY - 9, PRICE_AXIS_WIDTH - 2, 18, [0, 3, 3, 0]);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(formatAxisPrice(trendDashboard.smartTrailPrice), plotW + 10, stY + 0.5);
      }
    }

    // Right-axis price tags for Signal Entry / TP1-TP3 / SL (only when Show Prices on Chart Lines is enabled)
    if (
      isIndVisible("tradeLevels") &&
      indicatorSettings.tradeLevels.showPriceOnLines &&
      displayedSetup &&
      displayedSetup.status !== "WAITING"
    ) {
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
        ctx.roundRect(plotW + 1, ly - 9, PRICE_AXIS_WIDTH - 2, 18, [0, 3, 3, 0]);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 10.5px JetBrains Mono, monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(formatAxisPrice(lvl.p), plotW + 10, ly + 0.5);
      }
    }

    ctx.fillStyle = liveColor;
    ctx.beginPath();
    ctx.roundRect(plotW + 1, clampedLiveY - badgeH / 2, PRICE_AXIS_WIDTH - 2, badgeH, [0, 3, 3, 0]);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 11px JetBrains Mono, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(formatAxisPrice(lastCandle.close), plotW + 10, clampedLiveY - 6);

    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.font = "600 10px JetBrains Mono, monospace";
    ctx.fillText(replayMode === "active" ? "REPLAY" : countdownText, plotW + 10, clampedLiveY + 8);

    // Blue Cut-Line Date Pill on Time Axis when selecting Replay start bar
    if (replayMode === "selecting" && replayCutIndex != null && displayCandles[replayCutIndex]) {
      const cutX = Math.round(indexToX(replayCutIndex)) + 0.5;
      if (cutX >= 0 && cutX <= plotW) {
        const cutLabel = formatAxisTime(
          displayCandles[replayCutIndex].time,
          cell.timeframe,
          candleSettings.timezone
        );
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

    // 13. Crosshair + Axis Readouts (Vela charcoal crosshair pill + pinned horizontal guide when "+" menu open)
    const activeCrosshairY =
      axisQuickMenu?.y ??
      pinnedAxisCrosshair?.y ??
      (hoverPos && hoverPos.x >= 0 && hoverPos.x <= plotW && hoverPos.y >= 0 && hoverPos.y <= mainH
        ? hoverPos.y
        : null);

    if (activeCrosshairY != null && activeCrosshairY >= 0 && activeCrosshairY <= mainH) {
      const cy = Math.round(activeCrosshairY) + 0.5;
      const showVertical =
        hoverPos && hoverPos.x >= 0 && hoverPos.x <= plotW && hoverPos.y >= 0 && hoverPos.y <= totalPlotH;

      ctx.strokeStyle = palette.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (showVertical && hoverPos) {
        const snappedIdx = Math.max(0, Math.min(displayCandles.length - 1, geometry.xToIndex(hoverPos.x)));
        const cx = Math.round(indexToX(snappedIdx)) + 0.5;
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, totalPlotH);
      }
      ctx.moveTo(0, cy);
      ctx.lineTo(plotW, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      const hoverPrice =
        axisQuickMenu?.price ?? pinnedAxisCrosshair?.price ?? geometry.yToPrice(activeCrosshairY);
      ctx.fillStyle = isLight ? "#27272e" : "#444750";
      ctx.beginPath();
      ctx.roundRect(plotW + 1, cy - 10, PRICE_AXIS_WIDTH - 2, 20, [0, 3, 3, 0]);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 11px JetBrains Mono, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(formatAxisPrice(hoverPrice), plotW + 10, cy + 0.5);

      if (showVertical && hoverPos) {
        const snappedIdx = Math.max(0, Math.min(displayCandles.length - 1, geometry.xToIndex(hoverPos.x)));
        const cx = Math.round(indexToX(snappedIdx)) + 0.5;
        const hc = displayCandles[snappedIdx];
        if (hc) {
          const tLabel = formatAxisTime(hc.time, cell.timeframe, candleSettings.timezone);
          const tw = 58;
          ctx.fillStyle = isLight ? "#27272e" : "#444750";
          ctx.beginPath();
          ctx.roundRect(Math.max(2, Math.min(plotW - tw, cx - tw / 2)), totalPlotH + 3, tw, 20, 3);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "600 10.5px JetBrains Mono, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(tLabel, Math.max(2 + tw / 2, Math.min(plotW - tw / 2, cx)), totalPlotH + 13.5);
        }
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
    smartTrail,
    trendDashboard,
    displayedSetup,
    orderBlocks,
    rsiSeries,
    msFibQuarters,
    nyOpens,
    chochSweeps,
    vwapSeries,
    sma200Series,
    donchian,
    autoFvgs,
    pivotLevels,
    pacData,
    oscMatrix,
    superTrend,
    macdData,
    cvdData,
    volumeBubbles,
    keltner,
    ichimoku,
    parabolicSar,
    stochastic,
    atrPaneSeries,
    adxData,
    evaluatedPineScripts,
    indicatorSettings,
    candleSettings,
    cell.hiddenIndicators,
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
    axisQuickMenu,
    pinnedAxisCrosshair,
  ]);

  const getPointFromClient = (clientX: number, clientY: number): DrawingPoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.max(0, Math.min(geometry.plotW, clientX - rect.left));
    const y = Math.max(0, Math.min(geometry.mainH, clientY - rect.top));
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

  const getPointFromEvent = (e: React.MouseEvent<HTMLCanvasElement>): DrawingPoint =>
    getPointFromClient(e.clientX, e.clientY);

  const commitOneClickTool = (
    tool: Exclude<DrawingTool, "cursor" | "magnifier">,
    pt: DrawingPoint
  ) => {
    const def = DRAWING_TOOL_MAP[tool];
    const defaultText =
      tool === "text" ||
      tool === "note" ||
      tool === "comment" ||
      tool === "signpost" ||
      tool === "journal_note" ||
      tool === "journal_trade"
        ? `${def?.label ?? tool} @ ${formatChartPrice(pt.price, market.decimals)}`
        : undefined;
    const created = buildNewDrawing(tool, [pt], defaultText);
    onAddDrawing(created);
    onSelectDrawing(created.id);
    onToolComplete(tool);
  };

  const commitTwoClickTool = (
    tool: Exclude<DrawingTool, "cursor">,
    p1: DrawingPoint,
    p2: DrawingPoint
  ) => {
    if (tool === "magnifier") {
      const span = Math.max(18, Math.abs(p2.index - p1.index));
      const maxIdx = Math.max(p2.index, p1.index);
      setVisibleCount(Math.min(220, span + 6));
      setRightOffset(Math.max(-candles.length + 20, maxIdx - (candles.length - 1) + 3));
      setDraftStart(null);
      onToolComplete("magnifier");
      return;
    }

    const defaultLabel =
      tool === "callout" || tool === "price_note"
        ? formatChartPrice(p1.price, market.decimals)
        : undefined;

    // For Long/Short Position, initialize 3rd independent Stop Loss handle (default ~1.31 R:R like Vela)
    let pts: DrawingPoint[] = [p1, p2];
    if (tool === "long_short") {
      const entry = p1.price;
      const isLong = p2.price >= entry;
      const minDelta = Math.max(market.volatility * 0.35, entry * 0.0006);
      const tp = isLong ? Math.max(entry + minDelta, p2.price) : Math.min(entry - minDelta, p2.price);
      const rewardDist = Math.abs(tp - entry);
      const sl = isLong ? entry - rewardDist * 0.763 : entry + rewardDist * 0.763;
      pts = [p1, { index: p2.index, price: tp }, { index: p2.index, price: sl }];
    }

    const created = buildNewDrawing(tool, pts, defaultLabel);
    onAddDrawing(created);
    onSelectDrawing(created.id);
    setDraftStart(null);
    onToolComplete(tool);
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
    if (axisQuickMenu) setAxisQuickMenu(null);
    if (e.button !== 0) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 1. Right Price Axis drag -> smooth vertical scale up & down (tracked globally on window)
    if (x > geometry.plotW && y <= geometry.mainH) {
      setActiveDragMode("priceAxis");
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startOffset: rightOffset,
        startVisibleCount: visibleCount,
        startYScale: yScaleFactor,
        startYPan: yPanPrice,
        pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
      };
      return;
    }

    // 2. Bottom Date/Time Axis drag -> smooth horizontal zoom (tracked globally on window, like Vela/TV)
    if (y > geometry.totalPlotH && x <= geometry.plotW) {
      setActiveDragMode("timeAxis");
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        startOffset: rightOffset,
        startVisibleCount: visibleCount,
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

    // 3. Direct grab & move on existing drawings or handles (works WITHOUT clicking back to Crosshair!)
    if (!hideDrawings && !draftStart) {
      const hitHelpers = { ...geometry, candles };

      // 3a. Check handles on currently selected drawing first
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

      // 3b. Check all visible drawings from top to bottom (click to select & drag immediately)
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
    }

    // 4. Drawing mode (clicking empty chart space places the active tool)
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
        commitOneClickTool(activeTool, pt);
        return;
      }

      // 2-click tools (supports BOTH click-click AND smooth press-drag-release!)
      if (!draftStart) {
        setDraftStart(pt);
        dragStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          startOffset: rightOffset,
          startVisibleCount: visibleCount,
          startYScale: yScaleFactor,
          startYPan: yPanPrice,
          pricePerPx: 1,
        };
      } else {
        commitTwoClickTool(activeTool, draftStart, pt);
      }
      return;
    }

    // Clicked empty canvas in pointer/move mode: deselect & pan chart smoothly
    if (selectedDrawingId) {
      onSelectDrawing(null);
    }

    setActiveDragMode("pan");
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startOffset: rightOffset,
      startVisibleCount: visibleCount,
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

    // Right Price Axis & Bottom Date Axis drags are handled via window listeners for smooth out-of-bounds drag
    if (activeDragMode === "priceAxis" || activeDragMode === "timeAxis") {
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

    // Hover cursor feedback over drawings (works even when a drawing tool is active so you can grab & move directly)
    if (!draftStart && !hideDrawings && x <= geometry.plotW && y <= geometry.mainH) {
      const hitHelpers = { ...geometry, candles };
      let found: string | null = null;
      if (selectedDrawing && hitTestDrawingHandle(selectedDrawing, x, y, hitHelpers) !== -1) {
        found = selectedDrawing.id;
      }
      if (!found) {
        for (let i = cell.drawings.length - 1; i >= 0; i--) {
          if (hitTestDrawing(cell.drawings[i], x, y, hitHelpers)) {
            found = cell.drawings[i].id;
            break;
          }
        }
      }
      setHoveredDrawingId(found);
    } else if (hoveredDrawingId) {
      setHoveredDrawingId(null);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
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

    // Smooth press-drag-release for 2-point tools (Trend Line, Fib, FVG, Rectangle, Long/Short, etc.)
    if (draftStart && activeTool !== "cursor" && !activeDragMode) {
      const dragDist = Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y);
      if (dragDist >= 14) {
        const endPt = getPointFromClient(e.clientX, e.clientY);
        commitTwoClickTool(activeTool, draftStart, endPt);
      }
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

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) {
      handleResetView();
      return;
    }
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x > geometry.plotW && y <= geometry.mainH) {
      // Double-click right price axis -> auto-fit vertical price scale only
      setYScaleFactor(1);
      setYPanPrice(0);
      return;
    }
    if (y > geometry.totalPlotH && x <= geometry.plotW) {
      // Double-click bottom time axis -> reset horizontal zoom & snap to latest bar
      const compact = size.width > 0 && size.width < 520;
      setVisibleCount(compact ? 48 : 96);
      setRightOffset(compact ? 4 : 8);
      return;
    }
    handleResetView();
  };

  const handleZoomStep = (direction: "in" | "out") => {
    const factor = direction === "in" ? 0.8 : 1.25;
    setVisibleCount((prev) => Math.max(16, Math.min(260, Math.round(prev * factor))));
  };

  const handleScrollBars = (direction: "left" | "right") => {
    const step = Math.max(4, Math.round(visibleCount * 0.16));
    setRightOffset((prev) =>
      Math.max(
        -candles.length + 20,
        Math.min(40, prev + (direction === "left" ? -step : step))
      )
    );
  };

  const handleJumpToLatest = () => {
    const compact = size.width > 0 && size.width < 520;
    setRightOffset(compact ? 4 : 8);
    setYScaleFactor(1);
    setYPanPrice(0);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    onActivate();
    if (inertiaRafRef.current != null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const now = performance.now();

    if (e.touches.length === 2) {
      // 2-finger pinch/pan ALWAYS works even when a drawing tool is active (iPad/iPhone native UX)
      if (axisQuickMenu) setAxisQuickMenu(null);
      if (touchStateRef.current?.mode === "brush") {
        setFreehandPoints([]);
        freehandPointsRef.current = [];
      }
      if (touchStateRef.current?.mode === "draw2pt") {
        setDraftStart(null);
      }
      drawingDragRef.current = null;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const midX = (t1.clientX + t2.clientX) / 2;
      const midY = (t1.clientY + t2.clientY) / 2;
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      touchStateRef.current = {
        mode: "pinch",
        startX: midX,
        startY: midY,
        lastX: midX,
        lastY: midY,
        lastTime: now,
        startTime: now,
        vxBarsPerMs: 0,
        moved: true,
        startOffset: rightOffset,
        startYScale: yScaleFactor,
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

      if (axisQuickMenu) {
        setAxisQuickMenu(null);
        setPinnedAxisCrosshair(null);
      }

      // 1. Touch on Right Price Axis -> smooth vertical drag-to-scale (forgiving 10px left hit padding)
      if (x >= geometry.plotW - 10 && y <= geometry.mainH) {
        setHoverZone("priceAxis");
        setActiveDragMode("priceAxis");
        touchStateRef.current = {
          mode: "priceAxis",
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          lastY: t.clientY,
          lastTime: now,
          startTime: now,
          vxBarsPerMs: 0,
          moved: false,
          startOffset: rightOffset,
          startYScale: yScaleFactor,
          startYPan: yPanPrice,
          pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
          startPinchDist: 0,
          startVisibleCount: visibleCount,
        };
        return;
      }

      // 2. Touch on Bottom Time Axis -> smooth horizontal drag-to-zoom
      if (y >= geometry.totalPlotH - 6 && x <= geometry.plotW) {
        setHoverZone("timeAxis");
        setActiveDragMode("timeAxis");
        touchStateRef.current = {
          mode: "timeAxis",
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          lastY: t.clientY,
          lastTime: now,
          startTime: now,
          vxBarsPerMs: 0,
          moved: false,
          startOffset: rightOffset,
          startYScale: yScaleFactor,
          startYPan: yPanPrice,
          pricePerPx: (geometry.yMax - geometry.yMin) / Math.max(geometry.mainH, 1),
          startPinchDist: 0,
          startVisibleCount: visibleCount,
        };
        return;
      }

      // 3. Replay cut-line selection mode
      if (replayMode === "selecting" && onChangeReplayCutIndex && x <= geometry.plotW && y <= geometry.mainH) {
        const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
        onChangeReplayCutIndex(idx);
        touchStateRef.current = {
          mode: "replayCut",
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          lastY: t.clientY,
          lastTime: now,
          startTime: now,
          vxBarsPerMs: 0,
          moved: true,
          startOffset: rightOffset,
          startYScale: yScaleFactor,
          startYPan: yPanPrice,
          pricePerPx: 1,
          startPinchDist: 0,
          startVisibleCount: visibleCount,
        };
        return;
      }

      // 4. Direct touch grab/resize on existing drawings or handles (works WITHOUT switching back to Crosshair!)
      if (!draftStart && !hideDrawings && x <= geometry.plotW && y <= geometry.mainH) {
        const hitHelpers = { ...geometry, candles };

        // 4a. Grab handle of currently selected drawing (forgiving touch radius)
        if (selectedDrawing) {
          const handleIdx = hitTestDrawingHandle(selectedDrawing, x, y, hitHelpers, 14);
          if (handleIdx !== -1) {
            const pt = getPointFromClient(t.clientX, t.clientY);
            drawingDragRef.current = {
              id: selectedDrawing.id,
              mode: "handle",
              handleIdx,
              startPoint: pt,
              origPoints: selectedDrawing.points.map((p) => ({ ...p })),
              lastPoints: selectedDrawing.points.map((p) => ({ ...p })),
              moved: false,
            };
            touchStateRef.current = {
              mode: "drawingDrag",
              startX: t.clientX,
              startY: t.clientY,
              lastX: t.clientX,
              lastY: t.clientY,
              lastTime: now,
              startTime: now,
              vxBarsPerMs: 0,
              moved: false,
              startOffset: rightOffset,
              startYScale: yScaleFactor,
              startYPan: yPanPrice,
              pricePerPx: 1,
              startPinchDist: 0,
              startVisibleCount: visibleCount,
            };
            return;
          }
        }

        // 4b. Touch an existing drawing body (topmost first, forgiving touch radius)
        for (let i = cell.drawings.length - 1; i >= 0; i--) {
          const d = cell.drawings[i];
          if (hitTestDrawing(d, x, y, hitHelpers, 12)) {
            onSelectDrawing(d.id);
            setPinnedAxisCrosshair(null);
            if (!d.locked) {
              const pt = getPointFromClient(t.clientX, t.clientY);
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
            touchStateRef.current = {
              mode: "drawingDrag",
              startX: t.clientX,
              startY: t.clientY,
              lastX: t.clientX,
              lastY: t.clientY,
              lastTime: now,
              startTime: now,
              vxBarsPerMs: 0,
              moved: false,
              startOffset: rightOffset,
              startYScale: yScaleFactor,
              startYPan: yPanPrice,
              pricePerPx: 1,
              startPinchDist: 0,
              startVisibleCount: visibleCount,
            };
            return;
          }
        }
      }

      // 5. Active Drawing Tool on Main Chart Plot (ALL 46 tools: freehand, 1-tap, and 2-point drag OR 2-tap)
      if (activeTool !== "cursor" && x <= geometry.plotW && y <= geometry.mainH) {
        const pt = getPointFromClient(t.clientX, t.clientY);
        const def = DRAWING_TOOL_MAP[activeTool];
        setPinnedAxisCrosshair(null);

        // 4a. Freehand Brush / Highlighter
        if (def?.clicks === 0) {
          freehandPointsRef.current = [pt];
          setFreehandPoints([pt]);
          setHoverPos({ x, y });
          setActiveDragMode("brush");
          touchStateRef.current = {
            mode: "brush",
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            lastTime: now,
            startTime: now,
            vxBarsPerMs: 0,
            moved: true,
            startOffset: rightOffset,
            startYScale: yScaleFactor,
            startYPan: yPanPrice,
            pricePerPx: 1,
            startPinchDist: 0,
            startVisibleCount: visibleCount,
            startPoint: pt,
          };
          return;
        }

        // 4b. 1-click tools (Horizontal Line, Vertical Line, Text, Note, Price Label, Flag, Arrows, Anchored VWAP, etc.)
        if (def?.clicks === 1 && activeTool !== "magnifier") {
          setHoverPos({ x, y });
          touchStateRef.current = {
            mode: "tapPlace",
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            lastTime: now,
            startTime: now,
            vxBarsPerMs: 0,
            moved: false,
            startOffset: rightOffset,
            startYScale: yScaleFactor,
            startYPan: yPanPrice,
            pricePerPx: 1,
            startPinchDist: 0,
            startVisibleCount: visibleCount,
            startPoint: pt,
          };
          return;
        }

        // 4c. 2-click tools (Trend Line, Fib, FVG, Order Block, Long/Short, Rectangle, Channel, Pitchfork, Measure, etc.)
        if (!draftStart) {
          // Point 1: user can either drag smoothly to Point 2 and release, OR tap Point 1 then tap Point 2
          setDraftStart(pt);
          setHoverPos({ x, y });
          touchStateRef.current = {
            mode: "draw2pt",
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            lastTime: now,
            startTime: now,
            vxBarsPerMs: 0,
            moved: false,
            startOffset: rightOffset,
            startYScale: yScaleFactor,
            startYPan: yPanPrice,
            pricePerPx: 1,
            startPinchDist: 0,
            startVisibleCount: visibleCount,
            startPoint: pt,
          };
          return;
        } else {
          // Point 2 (after Point 1 tap): drag to fine-tune preview and lift to commit!
          setHoverPos({ x, y });
          touchStateRef.current = {
            mode: "draw2ptSecond",
            startX: t.clientX,
            startY: t.clientY,
            lastX: t.clientX,
            lastY: t.clientY,
            lastTime: now,
            startTime: now,
            vxBarsPerMs: 0,
            moved: false,
            startOffset: rightOffset,
            startYScale: yScaleFactor,
            startYPan: yPanPrice,
            pricePerPx: 1,
            startPinchDist: 0,
            startVisibleCount: visibleCount,
            startPoint: pt,
          };
          return;
        }
      }

      // 6. Tapped empty chart when a drawing is selected -> deselect cleanly & pan
      if (activeTool === "cursor" && !hideDrawings && selectedDrawingId && x <= geometry.plotW && y <= geometry.mainH) {
        onSelectDrawing(null);
      }

      // 6. Main Chart Plot -> 1-finger pan (with momentum) or tap-to-inspect crosshair + [+] button
      touchStateRef.current = {
        mode: "pan",
        startX: t.clientX,
        startY: t.clientY,
        lastX: t.clientX,
        lastY: t.clientY,
        lastTime: now,
        startTime: now,
        vxBarsPerMs: 0,
        moved: false,
        startOffset: rightOffset,
        startYScale: yScaleFactor,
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
    const now = performance.now();

    if (st.mode === "pinch" && e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const midX = (t1.clientX + t2.clientX) / 2;
      const dist = Math.max(10, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
      const scale = st.startPinchDist / dist;
      const nextVis = Math.max(16, Math.min(260, Math.round(st.startVisibleCount * scale)));
      setVisibleCount(nextVis);
      const dxMid = midX - st.startX;
      const barsShift = dxMid / Math.max(geometry.barWidth, 2);
      setRightOffset(Math.max(-candles.length + 14, Math.min(35, st.startOffset - barsShift)));
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      const dxTotal = t.clientX - st.startX;
      const dyTotal = t.clientY - st.startY;
      if (Math.hypot(dxTotal, dyTotal) > 6) {
        st.moved = true;
      }

      if (st.mode === "priceAxis") {
        // Dragging vertically on right price axis smoothly scales candle height
        const factor = Math.exp(dyTotal * 0.0065);
        setYScaleFactor(Math.max(0.18, Math.min(7, st.startYScale * factor)));
        return;
      }

      if (st.mode === "timeAxis") {
        // Dragging horizontally on bottom time axis smoothly zooms candle spacing
        const zoomFactor = Math.exp(-dxTotal * 0.0055);
        setVisibleCount(Math.max(16, Math.min(260, Math.round(st.startVisibleCount * zoomFactor))));
        return;
      }

      if (st.mode === "brush" && (activeTool === "brush" || activeTool === "highlighter")) {
        // Filter micro-jitter (< 2.5px) for silky smooth freehand curves on touch
        if (Math.hypot(t.clientX - st.lastX, t.clientY - st.lastY) >= 2.5) {
          const pt = getPointFromClient(t.clientX, t.clientY);
          st.lastX = t.clientX;
          st.lastY = t.clientY;
          freehandPointsRef.current = [...freehandPointsRef.current, pt];
          setFreehandPoints(freehandPointsRef.current);
          const rect = canvasRef.current?.getBoundingClientRect();
          if (rect) {
            setHoverPos({
              x: Math.max(0, Math.min(geometry.plotW, t.clientX - rect.left)),
              y: Math.max(0, Math.min(geometry.mainH, t.clientY - rect.top)),
            });
          }
        }
        return;
      }

      if (st.mode === "tapPlace") {
        // Allow slight finger micro-shift before lifting to position accurately
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          setHoverPos({
            x: Math.max(0, Math.min(geometry.plotW, t.clientX - rect.left)),
            y: Math.max(0, Math.min(geometry.mainH, t.clientY - rect.top)),
          });
        }
        st.lastX = t.clientX;
        st.lastY = t.clientY;
        return;
      }

      if (st.mode === "draw2pt" || st.mode === "draw2ptSecond") {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          setHoverPos({
            x: Math.max(0, Math.min(geometry.plotW, t.clientX - rect.left)),
            y: Math.max(0, Math.min(geometry.mainH, t.clientY - rect.top)),
          });
        }
        st.lastX = t.clientX;
        st.lastY = t.clientY;
        return;
      }

      if (st.mode === "drawingDrag" && drawingDragRef.current) {
        const drag = drawingDragRef.current;
        const curPt = getPointFromClient(t.clientX, t.clientY);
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
        st.lastX = t.clientX;
        st.lastY = t.clientY;
        return;
      }

      if (st.mode === "replayCut" && replayMode === "selecting" && onChangeReplayCutIndex) {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const x = t.clientX - rect.left;
          const idx = Math.max(1, Math.min(candles.length - 2, geometry.xToIndex(x)));
          onChangeReplayCutIndex(idx);
        }
        return;
      }

      if (st.mode === "pan" && st.moved) {
        if (pinnedAxisCrosshair) setPinnedAxisCrosshair(null);
        const dt = Math.max(8, now - st.lastTime);
        const stepBars = -(t.clientX - st.lastX) / Math.max(geometry.barWidth, 2);
        st.vxBarsPerMs = st.vxBarsPerMs * 0.4 + (stepBars / dt) * 0.6;
        st.lastX = t.clientX;
        st.lastY = t.clientY;
        st.lastTime = now;

        const barsMoved = dxTotal / Math.max(geometry.barWidth, 2);
        const next = Math.max(
          -candles.length + 14,
          Math.min(35, st.startOffset - barsMoved)
        );
        setRightOffset(next);
        setYPanPrice(st.startYPan + dyTotal * st.pricePerPx);
      }
    }
  };

  const handleTouchEnd = () => {
    const st = touchStateRef.current;
    touchStateRef.current = null;
    setActiveDragMode(null);
    setHoverZone("plot");
    if (!st) return;

    // 1. Freehand Brush / Highlighter commit
    if (st.mode === "brush" && (activeTool === "brush" || activeTool === "highlighter")) {
      const pts = freehandPointsRef.current;
      if (pts.length > 1) {
        const created = buildNewDrawing(activeTool, pts);
        onAddDrawing(created);
        onSelectDrawing(created.id);
        onToolComplete(activeTool);
      }
      freehandPointsRef.current = [];
      setFreehandPoints([]);
      setHoverPos(null);
      return;
    }

    // 2. 1-tap drawing tool commit
    if (st.mode === "tapPlace" && activeTool !== "cursor" && activeTool !== "magnifier") {
      const pt = getPointFromClient(st.lastX, st.lastY);
      commitOneClickTool(activeTool, pt);
      setHoverPos(null);
      return;
    }

    // 3. 2-point drawing tool (1st touch: drag-and-release commits immediately; short tap locks Point 1 for 2nd tap)
    if (st.mode === "draw2pt" && activeTool !== "cursor") {
      const dragDist = Math.hypot(st.lastX - st.startX, st.lastY - st.startY);
      if (dragDist >= 14 && st.startPoint) {
        const endPt = getPointFromClient(st.lastX, st.lastY);
        commitTwoClickTool(activeTool, st.startPoint, endPt);
        setHoverPos(null);
      }
      return;
    }

    // 4. 2-point drawing tool (2nd touch: lifts to commit Point 2 cleanly)
    if (st.mode === "draw2ptSecond" && activeTool !== "cursor" && draftStart) {
      const endPt = getPointFromClient(st.lastX, st.lastY);
      commitTwoClickTool(activeTool, draftStart, endPt);
      setHoverPos(null);
      return;
    }

    // 5. Commit moving/resizing an existing drawing via touch
    if (st.mode === "drawingDrag") {
      if (drawingDragRef.current) {
        const drag = drawingDragRef.current;
        if (drag.moved) {
          onCommitDrawingMove(drag.id, drag.origPoints, drag.lastPoints);
        }
        drawingDragRef.current = null;
      }
      return;
    }

    const now = performance.now();
    const isShortTap = !st.moved && now - st.startTime < 300;

    if (isShortTap) {
      const tapZone: "plot" | "priceAxis" | "timeAxis" =
        st.mode === "priceAxis" ? "priceAxis" : st.mode === "timeAxis" ? "timeAxis" : "plot";
      const prevTap = lastTapRef.current;
      const isDoubleTap = prevTap != null && prevTap.zone === tapZone && now - prevTap.time < 320;
      lastTapRef.current = isDoubleTap ? null : { time: now, zone: tapZone };

      if (isDoubleTap) {
        if (tapZone === "priceAxis") {
          setYScaleFactor(1);
          setYPanPrice(0);
        } else if (tapZone === "timeAxis") {
          const compact = size.width > 0 && size.width < 520;
          setVisibleCount(compact ? 48 : 96);
          setRightOffset(compact ? 4 : 8);
        } else {
          handleResetView();
        }
        setPinnedAxisCrosshair(null);
        setHoverPos(null);
        return;
      }

      // Single clean tap on chart plot -> toggle/place Vela crosshair + [ + | price ] quick button
      if (tapZone === "plot") {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          const x = st.startX - rect.left;
          const y = st.startY - rect.top;
          if (x >= 0 && x <= geometry.plotW && y >= 14 && y <= geometry.mainH - 14) {
            if (pinnedAxisCrosshair && Math.abs(pinnedAxisCrosshair.y - y) < 22) {
              setPinnedAxisCrosshair(null);
              setHoverPos(null);
            } else {
              const price = geometry.yToPrice(y);
              setHoverPos({ x, y });
              setPinnedAxisCrosshair({ y, price });
            }
          }
        }
      }
      return;
    }

    // Silky smooth horizontal momentum glide after a quick 1-finger swipe on the chart
    if (st.mode === "pan" && Math.abs(st.vxBarsPerMs) > 0.008) {
      let velocity = Math.max(-0.45, Math.min(0.45, st.vxBarsPerMs));
      let prevFrame = performance.now();
      const minOffset = -candles.length + 14;
      const stepInertia = (ts: number) => {
        const dt = Math.min(32, Math.max(4, ts - prevFrame));
        prevFrame = ts;
        const deltaBars = velocity * dt;
        velocity *= Math.pow(0.92, dt / 16);
        setRightOffset((prev) => Math.max(minOffset, Math.min(35, prev + deltaBars)));
        if (Math.abs(velocity) > 0.0018) {
          inertiaRafRef.current = requestAnimationFrame(stepInertia);
        } else {
          inertiaRafRef.current = null;
        }
      };
      inertiaRafRef.current = requestAnimationFrame(stepInertia);
    }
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
                O <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatChartPrice(c.open, market.decimals)}</span>
              </span>
              <span className="hidden sm:inline text-tv-fg-muted">
                H <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatChartPrice(c.high, market.decimals)}</span>
              </span>
              <span className="hidden sm:inline text-tv-fg-muted">
                L <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatChartPrice(c.low, market.decimals)}</span>
              </span>
              <span className="text-tv-fg-muted">
                C <span className={isUp ? "text-tv-up" : "text-tv-down"}>{formatChartPrice(c.close, market.decimals)}</span>
              </span>
              <span className={`font-semibold ${isUp ? "text-tv-up" : "text-tv-down"}`}>
                {change >= 0 ? "+" : ""}
                {formatChartPrice(change, market.decimals)}{" "}
                <span className="hidden sm:inline">
                  ({changePct >= 0 ? "+" : ""}
                  {changePct.toFixed(2)}%)
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Mobile Active Indicators Compact Collapsible Chip (< sm only) */}
        {(() => {
          const mobileIndRows: {
            key: keyof ChartCellState["indicators"];
            label: string;
            dot: string;
          }[] = [];
          if (cell.indicators.smartSignals) {
            mobileIndRows.push({ key: "smartSignals", label: "Signals & Overlays [7.3]", dot: "bg-blue-400" });
          }
          if (cell.indicators.priceActionConcepts) {
            mobileIndRows.push({ key: "priceActionConcepts", label: "Price Action Concepts™", dot: "bg-emerald-400" });
          }
          if (cell.indicators.oscillatorMatrix) {
            mobileIndRows.push({ key: "oscillatorMatrix", label: "Oscillator Matrix™", dot: "bg-sky-400" });
          }
          if (cell.indicators.tradeLevels) {
            mobileIndRows.push({
              key: "tradeLevels",
              label: displayedSetup
                ? `${
                    displayedSetup.status === "WAITING"
                      ? "MODEL · FLAT"
                      : `${displayedSetup.side === "buy" ? "BUY" : "SELL"} · MODEL`
                  }${
                    displayedSetup.backtest.totalTrades > 0
                      ? ` (${displayedSetup.backtest.winRatePct.toFixed(0)}% WR)`
                      : ""
                  }`
                : "Model · Collecting real candles",
              dot: !displayedSetup || displayedSetup.status === "WAITING"
                ? "bg-tv-fg-muted"
                : displayedSetup.side === "sell"
                  ? "bg-tv-down"
                  : "bg-tv-up",
            });
          }
          if (cell.indicators.chochSweep) mobileIndRows.push({ key: "chochSweep", label: "CHoCH Sweep", dot: "bg-emerald-400" });
          if (cell.indicators.msFibQuarters) mobileIndRows.push({ key: "msFibQuarters", label: "MS Fib Quarters", dot: "bg-amber-400" });
          if (cell.indicators.nyOpens) mobileIndRows.push({ key: "nyOpens", label: "NY Opens", dot: "bg-sky-400" });
          if (cell.indicators.superTrend) mobileIndRows.push({ key: "superTrend", label: "SuperTrend", dot: "bg-emerald-400" });
          if (cell.indicators.emaRibbon) mobileIndRows.push({ key: "emaRibbon", label: `EMA ${indicatorSettings.emaRibbon.fastLength}/${indicatorSettings.emaRibbon.slowLength}`, dot: "bg-sky-400" });
          if (cell.indicators.bollinger) mobileIndRows.push({ key: "bollinger", label: `BB (${indicatorSettings.bollinger.length})`, dot: "bg-indigo-400" });
          if (cell.indicators.orderBlocks) {
            mobileIndRows.push({
              key: "orderBlocks",
              label: obActiveZone
                ? `Order Blocks · ${obActiveZone.type === "bullish" ? "BUY" : "SELL"} CONFIRMED`
                : obWatchZone
                  ? "Order Blocks · WAIT"
                  : "Order Blocks",
              dot: obActiveZone
                ? obActiveZone.type === "bullish"
                  ? "bg-tv-up"
                  : "bg-tv-down"
                : obWatchZone
                  ? "bg-amber-400"
                  : "bg-tv-accent",
            });
          }
          if (cell.indicators.macd) mobileIndRows.push({ key: "macd", label: "MACD", dot: "bg-sky-400" });
          if (cell.indicators.cvd) mobileIndRows.push({ key: "cvd", label: "CVD", dot: "bg-cyan-400" });
          if (cell.indicators.rsi) mobileIndRows.push({ key: "rsi", label: `RSI (${indicatorSettings.rsi.length})`, dot: "bg-violet-400" });
          if (cell.indicators.volumeBubbles) mobileIndRows.push({ key: "volumeBubbles", label: "Volume Bubbles", dot: "bg-teal-400" });
          if (cell.indicators.vwap) mobileIndRows.push({ key: "vwap", label: "VWAP", dot: "bg-amber-500" });
          if (cell.indicators.sma200) mobileIndRows.push({ key: "sma200", label: `SMA ${indicatorSettings.sma200.length}`, dot: "bg-zinc-200" });
          if (cell.indicators.donchian) mobileIndRows.push({ key: "donchian", label: "Donchian", dot: "bg-cyan-400" });
          if (cell.indicators.autoFvg) mobileIndRows.push({ key: "autoFvg", label: "Auto FVG", dot: "bg-emerald-400" });
          if (cell.indicators.vrvp) mobileIndRows.push({ key: "vrvp", label: "VRVP", dot: "bg-amber-400" });
          if (cell.indicators.pivots) mobileIndRows.push({ key: "pivots", label: "Pivots", dot: "bg-rose-400" });
          if (cell.indicators.keltner) mobileIndRows.push({ key: "keltner", label: `Keltner (${indicatorSettings.keltner.emaLength})`, dot: "bg-teal-400" });
          if (cell.indicators.ichimoku) mobileIndRows.push({ key: "ichimoku", label: "Ichimoku Cloud", dot: "bg-emerald-400" });
          if (cell.indicators.parabolicSar) mobileIndRows.push({ key: "parabolicSar", label: "Parabolic SAR", dot: "bg-cyan-400" });
          if (cell.indicators.stochastic) mobileIndRows.push({ key: "stochastic", label: `Stoch (${indicatorSettings.stochastic.kLength})`, dot: "bg-sky-400" });
          if (cell.indicators.atrPane) mobileIndRows.push({ key: "atrPane", label: `ATR (${indicatorSettings.atrPane.length})`, dot: "bg-amber-400" });
          if (cell.indicators.adxPane) mobileIndRows.push({ key: "adxPane", label: `ADX (${indicatorSettings.adxPane.length})`, dot: "bg-zinc-200" });
          if (cell.indicators.volume) mobileIndRows.push({ key: "volume", label: "Volume", dot: "bg-emerald-400" });

          const enabledCustom = customScripts.filter((s) => s.enabled);
          const totalActive = mobileIndRows.length + enabledCustom.length;
          if (totalActive === 0) return null;

          return (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className="pointer-events-auto sm:hidden relative flex flex-col items-start gap-1 z-40"
            >
              <button
                type="button"
                onClick={() => setMobileIndicatorsOpen((v) => !v)}
                className="flex items-center gap-1.5 h-[26px] px-2.5 rounded-full bg-tv-surface/92 backdrop-blur-md border border-tv-border-strong text-[11px] font-medium text-tv-fg shadow-sm active:scale-[0.98] transition"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>
                  {totalActive} {totalActive === 1 ? "Indicator" : "Indicators"}
                </span>
                <ChevronDown
                  className={`w-3 h-3 text-tv-fg-muted transition-transform ${
                    mobileIndicatorsOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {mobileIndicatorsOpen && (
                <div className="tv-popover w-[264px] max-w-[calc(100vw-108px)] rounded-xl p-1.5 z-40 shadow-2xl space-y-1">
                  {mobileIndRows.map((row) => {
                    const isHidden = Boolean(cell.hiddenIndicators?.[row.key]);
                    return (
                      <div
                        key={row.key}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-tv-elev/70 border border-tv-border/60"
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${row.dot}`} />
                          <span
                            className={`text-[11.5px] font-medium truncate ${
                              isHidden ? "text-tv-fg-muted line-through" : "text-tv-fg"
                            }`}
                          >
                            {row.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onToggleIndicatorVisibility && (
                            <button
                              type="button"
                              onClick={() => onToggleIndicatorVisibility(row.key)}
                              aria-label={isHidden ? `Show ${row.label}` : `Hide ${row.label}`}
                              className="w-7 h-7 rounded-md bg-tv-surface border border-tv-border flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover"
                            >
                              {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          )}
                          {onOpenIndicatorSettings && (
                            <button
                              type="button"
                              onClick={() => {
                                setMobileIndicatorsOpen(false);
                                onOpenIndicatorSettings(row.key);
                              }}
                              aria-label={`${row.label} Settings`}
                              className="w-7 h-7 rounded-md bg-tv-surface border border-tv-border flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover"
                            >
                              <Settings className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleIndicator(row.key)}
                            aria-label={`Remove ${row.label}`}
                            className="w-7 h-7 rounded-md bg-tv-surface border border-tv-border flex items-center justify-center text-tv-fg-muted active:text-tv-down"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {enabledCustom.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-tv-elev/70 border border-[#38bdf8]/35"
                    >
                      <div className="min-w-0 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#38bdf8] shrink-0" />
                        <span className="text-[11.5px] font-medium text-tv-fg truncate">{s.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleCustomScript?.(s.id)}
                        aria-label={`Remove ${s.name}`}
                        className="w-7 h-7 rounded-md bg-tv-surface border border-tv-border flex items-center justify-center text-tv-fg-muted active:text-tv-down shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Vela-Style Active Indicator Legend Rows (desktop/tablet) */}
        <div className="pointer-events-auto flex flex-col items-start gap-1">
          {cell.indicators.smartSignals && (() => {
            const isHidden = Boolean(cell.hiddenIndicators?.smartSignals);
            return (
            <div className={`relative hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-tv-surface/90 border border-tv-border text-[11px] ${isHidden ? "text-tv-fg-muted line-through opacity-70" : "text-tv-fg-secondary"}`}>
              <span className="font-medium text-tv-fg/95">
                TH-VIEW · Signals &amp; Overlays [7.3]
              </span>
              {!isHidden && trendDashboard?.smartTrailPrice != null && (
                <span
                  className={`font-mono text-[10.5px] font-semibold ${
                    trendDashboard.smartTrailDir === "bull" ? "text-[#60a5fa]" : "text-[#f87171]"
                  }`}
                >
                  {formatChartPrice(trendDashboard.smartTrailPrice, market.decimals)}
                </span>
              )}
              <div className="flex items-center gap-0.5 ml-1 pl-1 border-l border-tv-border/80">
                <button
                  type="button"
                  onClick={() =>
                    onToggleIndicatorVisibility
                      ? onToggleIndicatorVisibility("smartSignals")
                      : onToggleIndicator("smartSignals")
                  }
                  title={isHidden ? "Show Signals & Overlays" : "Hide Signals & Overlays"}
                  className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                >
                  {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenIndicatorSettings
                      ? onOpenIndicatorSettings("smartSignals")
                      : setSignalSettingsOpen((v) => !v)
                  }
                  title="Signals & Overlays Settings"
                  className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                >
                  <Settings className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleIndicator("smartSignals")}
                  title="Remove Indicator"
                  className="p-0.5 rounded text-tv-fg-muted hover:text-tv-down hover:bg-tv-hover transition"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              {signalSettingsOpen && (
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  className="tv-popover absolute top-7 left-0 w-56 rounded-xl p-3 z-40 space-y-2.5 text-[11.5px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-tv-fg">Signals &amp; Overlays</span>
                    <button
                      type="button"
                      onClick={() => setSignalSettingsOpen(false)}
                      className="text-tv-fg-muted hover:text-tv-fg"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-tv-fg-secondary">
                      <span>Signal Sensitivity</span>
                      <span className="font-mono font-semibold text-tv-up">{signalSensitivity}</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={18}
                      value={signalSensitivity}
                      onChange={(e) => setSignalSensitivity(Number(e.target.value))}
                      className="w-full accent-[#10b981] cursor-pointer"
                    />
                    <div className="flex justify-between text-[9.5px] text-tv-fg-muted">
                      <span>Fast (6)</span>
                      <span>Balanced (10)</span>
                      <span>Smooth (18)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            );
          })()}

          <div className="hidden sm:flex flex-wrap items-center gap-1.5">
            {cell.indicators.tradeLevels && (() => {
              const isHidden = Boolean(cell.hiddenIndicators?.tradeLevels);
              return (
                <div
                  className={`group flex items-center gap-1 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] hover:border-tv-border-strong transition ${
                    isHidden ? "text-tv-fg-muted line-through opacity-70" : "text-tv-fg-secondary hover:text-tv-fg"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      !displayedSetup || displayedSetup.status === "WAITING"
                        ? "bg-tv-fg-muted"
                        : displayedSetup.side === "sell"
                          ? "bg-tv-down"
                          : "bg-tv-up"
                    }`}
                  />
                  <span>
                    {displayedSetup
                      ? `${
                          displayedSetup.status === "WAITING"
                            ? "MODEL · FLAT"
                            : `${displayedSetup.side === "buy" ? "BUY" : "SELL"} · MODEL`
                        }${
                          indicatorSettings.tradeLevels.showWinRate && displayedSetup.backtest.totalTrades > 0
                            ? ` (${displayedSetup.backtest.winRatePct.toFixed(1)}% WR)`
                            : ""
                        }`
                      : "Model · Collecting real candles"}
                  </span>
                  {onToggleIndicatorVisibility && (
                    <button
                      type="button"
                      onClick={() => onToggleIndicatorVisibility("tradeLevels")}
                      title={isHidden ? "Show Model" : "Hide Model"}
                      className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                    >
                      {isHidden ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                    </button>
                  )}
                  {onOpenIndicatorSettings && (
                    <button
                      type="button"
                      onClick={() => onOpenIndicatorSettings("tradeLevels")}
                      title="Model Settings"
                      className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                    >
                      <Settings className="w-2.5 h-2.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleIndicator("tradeLevels")}
                    title="Remove Model"
                    className="p-0.5 rounded text-tv-fg-muted hover:text-tv-down transition"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })()}
            {cell.indicators.emaRibbon && (
              <div className="group flex items-center gap-1 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>
                  EMA {indicatorSettings.emaRibbon.fastLength}/{indicatorSettings.emaRibbon.slowLength}
                </span>
                {onOpenIndicatorSettings && (
                  <button
                    type="button"
                    onClick={() => onOpenIndicatorSettings("emaRibbon")}
                    title="EMA Settings"
                    className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                  >
                    <Settings className="w-2.5 h-2.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleIndicator("emaRibbon")}
                  title="Hide EMA Ribbon"
                  className="p-0.5 rounded text-tv-fg-muted hover:text-tv-down transition"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
            {cell.indicators.orderBlocks && (
              <button
                onClick={() => onToggleIndicator("orderBlocks")}
                className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    obActiveZone
                      ? obActiveZone.type === "bullish"
                        ? "bg-tv-up"
                        : "bg-tv-down"
                      : obWatchZone
                        ? "bg-amber-400"
                        : "bg-tv-accent"
                  }`}
                />
                <span>
                  {obActiveZone
                    ? `Order Blocks · ${obActiveZone.type === "bullish" ? "BUY" : "SELL"} CONFIRMED`
                    : obWatchZone
                      ? "Order Blocks · WAIT for confirmation"
                      : "Order Blocks"}
                </span>
                <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
              </button>
            )}
            {cell.indicators.bollinger && (
              <div className="group flex items-center gap-1 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg transition">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                <span>
                  BB ({indicatorSettings.bollinger.length}, {indicatorSettings.bollinger.mult})
                </span>
                {onOpenIndicatorSettings && (
                  <button
                    type="button"
                    onClick={() => onOpenIndicatorSettings("bollinger")}
                    title="Bollinger Bands Settings"
                    className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                  >
                    <Settings className="w-2.5 h-2.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleIndicator("bollinger")}
                  title="Hide Bollinger Bands"
                  className="p-0.5 rounded text-tv-fg-muted hover:text-tv-down transition"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            )}
            {(
              [
                { key: "priceActionConcepts", label: "Price Action Concepts™ [2.3.4]", dot: "bg-emerald-400" },
                { key: "oscillatorMatrix", label: "Oscillator Matrix™ [7.2.3]", dot: "bg-sky-400" },
                { key: "msFibQuarters", label: "MS Fib Quarters", dot: "bg-amber-400" },
                { key: "nyOpens", label: "NY Opens", dot: "bg-sky-400" },
                { key: "chochSweep", label: "CHoCH Sweep", dot: "bg-emerald-400" },
                { key: "superTrend", label: `SuperTrend (${indicatorSettings.superTrend.atrLength}, ${indicatorSettings.superTrend.multiplier})`, dot: "bg-emerald-400" },
                { key: "macd", label: `MACD (${indicatorSettings.macd.fastLength}, ${indicatorSettings.macd.slowLength}, ${indicatorSettings.macd.signalLength})`, dot: "bg-sky-400" },
                { key: "cvd", label: `CVD (${indicatorSettings.cvd.anchor})`, dot: "bg-cyan-400" },
                { key: "volumeBubbles", label: "Volume Bubbles", dot: "bg-teal-400" },
                { key: "vwap", label: "VWAP", dot: "bg-amber-500" },
                { key: "sma200", label: `SMA ${indicatorSettings.sma200.length}`, dot: "bg-zinc-200" },
                { key: "donchian", label: `Donchian (${indicatorSettings.donchian.length})`, dot: "bg-cyan-400" },
                { key: "autoFvg", label: "Auto FVG", dot: "bg-emerald-400" },
                { key: "vrvp", label: "VRVP", dot: "bg-amber-400" },
                { key: "pivots", label: "Pivots", dot: "bg-rose-400" },
                { key: "keltner", label: `Keltner (${indicatorSettings.keltner.emaLength}, ${indicatorSettings.keltner.mult})`, dot: "bg-teal-400" },
                { key: "ichimoku", label: `Ichimoku (${indicatorSettings.ichimoku.conversionLength}/${indicatorSettings.ichimoku.baseLength}/${indicatorSettings.ichimoku.spanBLength})`, dot: "bg-emerald-400" },
                { key: "parabolicSar", label: `SAR (${indicatorSettings.parabolicSar.step})`, dot: "bg-cyan-400" },
                { key: "stochastic", label: `Stoch (${indicatorSettings.stochastic.kLength}, ${indicatorSettings.stochastic.smoothK}, ${indicatorSettings.stochastic.dLength})`, dot: "bg-sky-400" },
                { key: "atrPane", label: `ATR (${indicatorSettings.atrPane.length})`, dot: "bg-amber-400" },
                { key: "adxPane", label: `ADX (${indicatorSettings.adxPane.length})`, dot: "bg-zinc-200" },
                { key: "volume", label: "Volume", dot: "bg-emerald-400" },
              ] as const
            ).map(
              (extra) => {
                if (!cell.indicators[extra.key]) return null;
                const isHidden = Boolean(cell.hiddenIndicators?.[extra.key]);
                return (
                  <div
                    key={extra.key}
                    className={`group flex items-center gap-1 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-tv-border text-[10px] hover:border-tv-border-strong transition ${
                      isHidden ? "text-tv-fg-muted line-through opacity-70" : "text-tv-fg-secondary hover:text-tv-fg"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${extra.dot}`} />
                    <span>{extra.label}</span>
                    {onToggleIndicatorVisibility && (
                      <button
                        type="button"
                        onClick={() => onToggleIndicatorVisibility(extra.key)}
                        title={isHidden ? `Show ${extra.label}` : `Hide ${extra.label}`}
                        className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                      >
                        {isHidden ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                      </button>
                    )}
                    {onOpenIndicatorSettings && (
                      <button
                        type="button"
                        onClick={() => onOpenIndicatorSettings(extra.key)}
                        title={`${extra.label} Settings`}
                        className="p-0.5 rounded text-tv-fg-muted hover:text-tv-fg hover:bg-tv-hover transition"
                      >
                        <Settings className="w-2.5 h-2.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleIndicator(extra.key)}
                      title={`Remove ${extra.label}`}
                      className="p-0.5 rounded text-tv-fg-muted hover:text-tv-down transition"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                );
              }
            )}
            {customScripts
              .filter((s) => s.enabled)
              .map((s) => (
                <button
                  key={s.id}
                  onClick={() => onToggleCustomScript?.(s.id)}
                  title={`Pine Script® v${s.version} — Click to hide`}
                  className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-tv-surface/90 border border-[#38bdf8]/40 text-[10px] text-tv-fg hover:border-[#38bdf8] transition"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
                  <span>{s.name}</span>
                  <span className="text-[9px] font-mono text-tv-fg-muted">v{s.version}</span>
                  <EyeOff className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-tv-fg-muted" />
                </button>
              ))}
          </div>
          {isIndVisible("orderBlocks") &&
            indicatorSettings.orderBlocks.showChecklist &&
            obWatchZone &&
            (() => {
              const zone = obWatchZone;
              const isBull = zone.type === "bullish";
              const confirmed = zone.status === "CONFIRMED" && zone.setup != null;
              const checks = [
                { label: "1. Touch OB", ok: zone.touchIndex != null },
                {
                  label: `2. Rejection · ${isBull ? "long lower wick" : "long upper wick"}`,
                  ok: zone.rejectionConfirmed,
                },
                {
                  label: `3. ${isBull ? "Bullish" : "Bearish"} engulfing`,
                  ok: zone.engulfingConfirmed,
                },
                {
                  label: `4. ${isBull ? "Bullish" : "Bearish"} CHoCH`,
                  ok: zone.chochConfirmed,
                },
                { label: `5. ${isBull ? "BUY" : "SELL"} after confirmation`, ok: confirmed },
              ];
              const progress = checks.filter((c) => c.ok).length;

              return (
                <div
                  className={`${obHudCollapsed ? "w-auto" : "w-[304px] sm:w-[268px]"} max-w-full rounded-xl bg-tv-surface/95 backdrop-blur-md border shadow-xl overflow-hidden text-[11px] sm:text-[10px] ${
                    confirmed
                      ? isBull
                        ? "border-tv-up/60"
                        : "border-tv-down/60"
                      : "border-amber-400/45"
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={!obHudCollapsed}
                    title={obHudCollapsed ? "Expand OB Panel" : "Minimize OB Panel"}
                    onClick={() => setObHudCollapsed((v) => !v)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setObHudCollapsed((v) => !v);
                      }
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    className="pointer-events-auto flex items-center justify-between gap-1.5 px-3 py-2.5 min-h-[44px] sm:min-h-0 sm:px-2.5 sm:py-1.5 border-b border-tv-border bg-tv-elev/90 cursor-pointer select-none"
                  >
                    <span className="flex items-center gap-1.5 font-bold tracking-wide text-[11.5px] sm:text-[10px] text-tv-fg whitespace-nowrap min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isBull ? "bg-tv-up" : "bg-tv-down"
                        }`}
                      />
                      {obHudCollapsed
                        ? `${isBull ? "BUY" : "SELL"} OB`
                        : confirmed
                          ? `${isBull ? "BUY" : "SELL"} SETUP`
                          : "OB CONFIRMATION"}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] sm:text-[9px] ${
                          confirmed
                            ? isBull
                              ? "bg-tv-up/20 text-tv-up"
                              : "bg-tv-down/20 text-tv-down"
                            : "bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {confirmed ? "CONFIRMED 5/5" : `WAIT ${progress}/5`}
                      </span>
                      <span
                        title={obHudCollapsed ? "Expand OB Panel" : "Minimize OB Panel"}
                        className="text-tv-fg-muted hover:text-tv-fg text-[18px] sm:text-[12px] leading-none px-1 sm:px-0.5"
                      >
                        {obHudCollapsed ? "+" : "−"}
                      </span>
                    </span>
                  </div>
                  {!obHudCollapsed && (
                    <div className="px-3 py-2.5 space-y-2 sm:px-2.5 sm:py-2 sm:space-y-1.5 font-mono tabular-nums">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] sm:text-[9.5px] text-tv-fg-secondary">
                      <span>{isBull ? "BULLISH OB · demand" : "BEARISH OB · supply"}</span>
                      <span>
                        {formatChartPrice(zone.bottom, market.decimals)} –{" "}
                        {formatChartPrice(zone.top, market.decimals)}
                      </span>
                    </div>
                    <div className="space-y-1 sm:space-y-0.5 text-[12px] sm:text-[10px]">
                      {checks.map((check) => (
                        <div
                          key={check.label}
                          className={`flex items-center justify-between gap-2 py-0.5 sm:py-0 ${
                            check.ok ? "text-tv-fg" : "text-tv-fg-muted"
                          }`}
                        >
                          <span className="font-sans">{check.label}</span>
                          <span
                            className={`font-mono font-bold ${
                              check.ok
                                ? isBull
                                  ? "text-tv-up"
                                  : "text-tv-down"
                                : "text-tv-fg-muted"
                            }`}
                          >
                            {check.ok ? "✓" : "○"}
                          </span>
                        </div>
                      ))}
                    </div>
                    {confirmed && zone.setup ? (
                      <div className="grid grid-cols-3 gap-1.5 pt-1.5 sm:pt-1 border-t border-tv-border/70">
                        <div className="rounded-md bg-tv-bg/80 border border-tv-border px-2 py-1.5 sm:px-1.5 sm:py-1">
                          <div className="font-sans text-[10px] sm:text-[8.5px] text-tv-fg-muted">ENTRY</div>
                          <div className="font-semibold text-[12px] sm:text-[10px] text-tv-fg">
                            {formatChartPrice(zone.setup.entryPrice, market.decimals)}
                          </div>
                        </div>
                        <div className="rounded-md bg-tv-bg/80 border border-tv-border px-2 py-1.5 sm:px-1.5 sm:py-1">
                          <div className="font-sans text-[10px] sm:text-[8.5px] text-tv-fg-muted">
                            SL · {isBull ? "below OB" : "above OB"}
                          </div>
                          <div className="font-semibold text-[12px] sm:text-[10px] text-tv-down">
                            {formatChartPrice(zone.setup.stopLoss, market.decimals)}
                          </div>
                        </div>
                        <div className="rounded-md bg-tv-bg/80 border border-tv-border px-2 py-1.5 sm:px-1.5 sm:py-1">
                          <div className="font-sans text-[10px] sm:text-[8.5px] text-tv-fg-muted">
                            TP · {zone.setup.rr.toFixed(2)}R
                          </div>
                          <div className="font-semibold text-[12px] sm:text-[10px] text-tv-up">
                            {formatChartPrice(zone.setup.takeProfit, market.decimals)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-1.5 sm:pt-1 border-t border-tv-border/70 font-sans text-[11px] sm:text-[9.5px] leading-relaxed text-amber-300/90">
                        Touched, but not confirmed. WAIT for all checks — no trade yet.
                      </div>
                    )}
                    <div className="font-sans text-[10.5px] sm:text-[8.5px] leading-relaxed text-tv-fg-muted">
                      {confirmed
                        ? zone.setup?.targetSource === "STRUCTURE"
                          ? "TP = nearest prior swing high/low. Close beyond OB invalidates the idea."
                          : "No structural target nearby: 2R measured move fallback. Not financial advice."
                        : "A candle close through the OB far side invalidates the zone. Never chase against a strong break."}
                    </div>
                    {cell.symbol === "XAUUSD" && (
                      <div className="font-sans text-[10.5px] sm:text-[8.5px] leading-relaxed text-sky-300/80">
                        XAUUSD playbook: H1 direction bias → M15 order block → M5 entry confirmation.
                      </div>
                    )}
                    </div>
                  )}
                </div>
              );
            })()}
        </div>
        {(draftStart || activeTool !== "cursor") && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="pointer-events-auto flex items-center gap-1.5 mt-0.5"
          >
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-tv-surface/95 backdrop-blur-md border border-tv-border-strong shadow-lg text-[11px] font-medium text-tv-fg">
              <span className="w-1.5 h-1.5 rounded-full bg-tv-accent shrink-0" />
              <span className="truncate max-w-[190px] sm:max-w-none">
                {draftStart
                  ? `Tap 2nd point · ${activeToolLabel}`
                  : DRAWING_TOOL_MAP[activeTool]?.clicks === 0
                    ? `${activeToolLabel} · Draw with 1 finger`
                    : DRAWING_TOOL_MAP[activeTool]?.clicks === 1
                      ? `${activeToolLabel} · Tap chart to place`
                      : `${activeToolLabel} · Drag or tap 2 pts`}
              </span>
              {draftStart && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftStart(null);
                    setHoverPos(null);
                  }}
                  className="px-1.5 py-0.5 rounded bg-tv-elev border border-tv-border text-[10px] text-tv-fg-secondary hover:text-tv-fg transition"
                >
                  Cancel
                </button>
              )}
              {onExitDrawingTool && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftStart(null);
                    setHoverPos(null);
                    onExitDrawingTool();
                  }}
                  className="px-2 py-0.5 rounded bg-tv-accent text-white text-[10px] font-semibold hover:opacity-90 transition"
                >
                  Done
                </button>
              )}
            </div>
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

      {/* Real-Time Model HUD: closed-candle Net R, next-open execution and scale-out targets */}
      {isIndVisible("tradeLevels") && displayedSetup && !isMultiLayout && (() => {
        const tlCfg = indicatorSettings.tradeLevels;
        const bt = displayedSetup.backtest;
        const isWaiting = displayedSetup.status === "WAITING";
        const totalSpan = Math.max(displayedSetup.risk * (tlCfg.tp3RR + 1), 1e-6);
        const rawProgress = ((displayedSetup.livePoints + displayedSetup.risk) / totalSpan) * 100;
        const progressPct = Math.max(0, Math.min(100, rawProgress));
        const entryMarkPct = Math.round((1 / (tlCfg.tp3RR + 1)) * 100);

        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className={`absolute left-2 sm:left-3 sm:bottom-9 z-30 bg-tv-surface/95 backdrop-blur-md border border-tv-border-strong shadow-2xl overflow-hidden text-[11px] transition-all ${
              signalHudCollapsed
                ? "bottom-8 h-[32px] sm:h-auto w-auto max-w-[calc(100%-214px)] sm:max-w-[calc(100%-96px)] rounded-[10px] sm:rounded-xl"
                : "bottom-[70px] w-[238px] sm:w-[254px] rounded-xl"
            }`}
          >
            {/* Header: BUY/SELL Position Badge + Live Win Rate + Status + Collapse Toggle */}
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
              className={`flex items-center justify-between gap-1.5 sm:gap-2 bg-tv-elev/90 cursor-pointer ${
                signalHudCollapsed
                  ? "h-full px-2 sm:px-2.5 sm:py-1.5"
                  : "px-2.5 py-1.5 border-b border-tv-border"
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isWaiting
                      ? "bg-tv-fg-muted"
                      : displayedSetup.side === "buy"
                        ? "bg-tv-up"
                        : "bg-tv-down"
                  }`}
                />
                <span
                  className={`font-bold tracking-wide text-[10.5px] whitespace-nowrap ${
                    isWaiting
                      ? "text-tv-fg-secondary"
                      : displayedSetup.side === "buy"
                        ? "text-tv-up"
                        : "text-tv-down"
                  }`}
                >
                  {isWaiting
                    ? signalHudCollapsed
                      ? "MODEL"
                      : "MODEL · FLAT"
                    : signalHudCollapsed
                      ? displayedSetup.side === "buy"
                        ? "BUY"
                        : "SELL"
                      : displayedSetup.side === "buy"
                        ? "BUY ENTRY"
                        : "SELL ENTRY"}
                </span>
                {signalHudCollapsed && tlCfg.showWinRate && bt.totalTrades > 0 && (
                  <span className="font-mono text-[10px] font-semibold text-emerald-400 whitespace-nowrap">
                    <span className="hidden sm:inline">WR </span>
                    {bt.winRatePct.toFixed(0)}%
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`${signalHudCollapsed ? "hidden sm:inline-block" : ""} px-1.5 py-0.5 rounded text-[9px] font-bold font-mono ${
                    isWaiting
                      ? "bg-tv-fg-muted/20 text-tv-fg-secondary"
                      : displayedSetup.status === "SL HIT"
                      ? "bg-tv-down/20 text-tv-down"
                      : displayedSetup.status.startsWith("TP")
                        ? "bg-tv-up/20 text-tv-up"
                        : "bg-[#3b82f6]/20 text-[#60a5fa]"
                  }`}
                >
                  {displayedSetup.status}
                </span>
                <span
                  title={signalHudCollapsed ? "Expand Model Panel" : "Minimize Model Panel"}
                  className="text-tv-fg-muted hover:text-tv-fg text-[12px] leading-none px-0.5"
                >
                  {signalHudCollapsed ? "+" : "−"}
                </span>
              </div>
            </div>

            {!signalHudCollapsed && (
              <div className="p-2.5 space-y-2 font-mono tabular-nums">
                {/* Model Win Rate Stats Banner (net of modeled costs) */}
                {tlCfg.showWinRate && (
                  <div className="rounded-lg bg-tv-bg/85 border border-tv-border px-2 py-1.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[9.5px] uppercase tracking-wider text-tv-fg-muted font-semibold">
                        Model Win Rate · Net R
                      </span>
                      <span
                        className={`text-[12px] font-bold ${
                          bt.winRatePct >= 50 ? "text-tv-up" : "text-amber-400"
                        }`}
                      >
                        {bt.totalTrades > 0 ? `${bt.winRatePct.toFixed(1)}%` : "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[9.5px] text-tv-fg-secondary">
                      <span>
                        <span className="text-tv-up font-semibold">{bt.wins}W</span>
                        {" · "}
                        <span className="text-tv-down font-semibold">{bt.losses}L</span>
                        <span className="text-tv-fg-muted"> ({bt.totalTrades})</span>
                      </span>
                      <span className={bt.netR >= 0 ? "text-tv-up font-semibold" : "text-tv-down font-semibold"}>
                        {bt.netR >= 0 ? "+" : ""}
                        {bt.netR.toFixed(1)}R · PF {bt.profitFactor.toFixed(2)}
                      </span>
                    </div>
                    {bt.lastClosed && (
                      <div className="flex items-center justify-between pt-1 border-t border-tv-border/60 text-[9px] font-sans">
                        <span className="text-tv-fg-muted">Last closed:</span>
                        <span
                          className={`font-mono font-semibold ${
                            bt.lastClosed.outcome === "win" ? "text-tv-up" : "text-tv-down"
                          }`}
                        >
                          {bt.lastClosed.exitReason} ({bt.lastClosed.rMultiple >= 0 ? "+" : ""}
                          {bt.lastClosed.rMultiple.toFixed(1)}R)
                        </span>
                      </div>
                    )}
                    <div className="pt-1 border-t border-tv-border/60 text-[8.5px] font-sans text-tv-fg-muted">
                      {bt.barsAnalyzed} real candles · next-open fills · {bt.costModeledR.toFixed(2)}R cost
                    </div>
                  </div>
                )}

                {!isWaiting && (
                  <>
                {/* Active Entry R-Multiple & Percentage */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-tv-bg/80 border border-tv-border px-2 py-1.5">
                    <div className="font-sans text-[9.5px] text-tv-fg-muted">Live R:R</div>
                    <div
                      className={`text-[12px] font-bold mt-0.5 ${
                        displayedSetup.liveRR >= 0 ? "text-tv-up" : "text-tv-down"
                      }`}
                    >
                      {displayedSetup.liveRR >= 0 ? "+" : ""}
                      {displayedSetup.liveRR.toFixed(2)}R
                    </div>
                  </div>
                  <div className="rounded-lg bg-tv-bg/80 border border-tv-border px-2 py-1.5">
                    <div className="font-sans text-[9.5px] text-tv-fg-muted">Move %</div>
                    <div
                      className={`text-[12px] font-bold mt-0.5 ${
                        displayedSetup.livePct >= 0 ? "text-tv-up" : "text-tv-down"
                      }`}
                    >
                      {displayedSetup.livePct >= 0 ? "+" : ""}
                      {displayedSetup.livePct.toFixed(2)}%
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
                    <span
                      style={{ left: `${entryMarkPct}%` }}
                      className="absolute top-0 bottom-0 w-[1.5px] bg-white/40 z-10"
                    />
                    <div
                      className={`h-full transition-all duration-200 ${
                        displayedSetup.livePoints >= 0 ? "bg-tv-up" : "bg-tv-down"
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Clean R-Multiple Target Status (TP1 / TP2 / TP3 & SL — no price clutter) */}
                <div className="border-t border-tv-border/80 pt-1.5 space-y-1 text-[10.5px]">
                  {(
                    [
                      { key: "tp1", label: `TP1 (${tlCfg.tp1RR}R · 1/3)`, hit: displayedSetup.tp1Hit },
                      { key: "tp2", label: `TP2 (${tlCfg.tp2RR}R · 1/3)`, hit: displayedSetup.tp2Hit },
                      { key: "tp3", label: `TP3 (${tlCfg.tp3RR}R · 1/3)`, hit: displayedSetup.tp3Hit },
                    ] as const
                  ).map((tp) => (
                    <div
                      key={tp.key}
                      className="flex items-center justify-between px-1 py-0.5 rounded"
                    >
                      <span className="text-tv-up">{tp.label}</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          tp.hit ? "text-tv-up" : "text-tv-fg-muted"
                        }`}
                      >
                        {tp.hit ? "HIT ✓" : tp.key === "tp3" ? "Closes runner" : "Pending"}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between px-1 pt-1 border-t border-tv-border/60">
                    <span className="text-tv-down">
                      Stop {displayedSetup.tp2Hit ? "@ TP1" : displayedSetup.tp1Hit ? "@ BE" : "(-1R)"}
                    </span>
                    <span className="text-[10px] font-semibold text-tv-down/90">
                      {tlCfg.autoReenterOnExit ? "Auto re-entry on signal" : "Wait for fresh signal"}
                    </span>
                  </div>
                </div>
                  </>
                )}

                {isWaiting && (
                  <div className="rounded-lg bg-tv-bg/80 border border-tv-border px-2.5 py-2 font-sans text-[10px] leading-relaxed text-tv-fg-secondary">
                    <span className="font-semibold text-tv-fg">No open position.</span>{" "}
                    The model is flat and waits for a fresh closed-candle score
                    {tlCfg.autoReenterOnExit ? " above threshold." : ` ≥ ${tlCfg.entryThreshold.toFixed(2)}.`}{" "}
                    A new entry executes at the next candle open.
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Vela-Style Interactive [ + | price ] Crosshair Button on Right Price Axis */}
      {(() => {
        const isValidHover =
          !activeDragMode &&
          hoverPos &&
          hoverPos.x >= 0 &&
          hoverPos.x <= geometry.plotW &&
          hoverPos.y >= 12 &&
          hoverPos.y <= geometry.mainH - 12;
        const targetY =
          axisQuickMenu?.y ??
          pinnedAxisCrosshair?.y ??
          (isValidHover && hoverPos ? hoverPos.y : null);
        const targetPrice =
          axisQuickMenu?.price ??
          pinnedAxisCrosshair?.price ??
          (isValidHover && hoverPos ? geometry.yToPrice(hoverPos.y) : null);

        if (targetY == null || targetPrice == null || !candles.length) return null;
        const formattedPrice = formatChartPrice(targetPrice, market.decimals);
        const menuTop = Math.max(12, Math.min(geometry.mainH - 118, targetY - 12));

        return (
          <>
            <button
              type="button"
              onMouseEnter={() => setPinnedAxisCrosshair({ y: targetY, price: targetPrice })}
              onMouseLeave={() => {
                if (!axisQuickMenu) setPinnedAxisCrosshair(null);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setAxisQuickMenu((prev) =>
                  prev ? null : { y: targetY, price: targetPrice }
                );
              }}
              title={`Add alert or line at ${formattedPrice}`}
              style={{
                top: `${Math.round(targetY) - 11}px`,
                right: `${PRICE_AXIS_WIDTH - 1}px`,
              }}
              className="absolute z-20 h-[22px] w-[26px] sm:h-[20px] sm:w-[22px] rounded-l-[3px] bg-[#444750] hover:bg-[#555964] active:bg-[#5f6470] border-r border-white/20 text-white flex items-center justify-center shadow-sm transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3 stroke-[2.5]" />
            </button>

            {axisQuickMenu && (
              <div
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                style={{
                  top: `${menuTop}px`,
                  right: `${PRICE_AXIS_WIDTH + 28}px`,
                }}
                className="tv-popover absolute z-40 w-[224px] sm:w-[238px] max-w-[calc(100%-120px)] rounded-lg py-1 text-[12px] shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    onQuickAddAlert?.(axisQuickMenu.price);
                    setAxisQuickMenu(null);
                    setPinnedAxisCrosshair(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
                >
                  <BellPlus className="w-3.5 h-3.5 text-tv-fg-muted shrink-0" />
                  <span className="truncate">
                    <span className="hidden sm:inline">
                      Add alert on <span className="font-semibold text-tv-fg">{cell.symbol}</span> at{" "}
                    </span>
                    <span className="sm:hidden">Alert at </span>
                    <span className="font-mono text-tv-fg">{formattedPrice}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const lastIdx = Math.max(0, candles.length - 1);
                    const created = buildNewDrawing("hline", [
                      { index: lastIdx, price: axisQuickMenu.price },
                    ]);
                    onAddDrawing(created);
                    onSelectDrawing(created.id);
                    setAxisQuickMenu(null);
                    setPinnedAxisCrosshair(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
                >
                  <Minus className="w-3.5 h-3.5 text-tv-fg-muted shrink-0" />
                  <span className="truncate">
                    <span className="hidden sm:inline">Draw horizontal line at </span>
                    <span className="sm:hidden">Horizontal line at </span>
                    <span className="font-mono text-tv-fg">{formattedPrice}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== "undefined" && navigator.clipboard) {
                      navigator.clipboard.writeText(formattedPrice).catch(() => {});
                    }
                    setAxisQuickMenu(null);
                    setPinnedAxisCrosshair(null);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
                >
                  <Copy className="w-3.5 h-3.5 text-tv-fg-muted shrink-0" />
                  <span>
                    Copy price <span className="font-mono text-tv-fg">{formattedPrice}</span>
                  </span>
                </button>
              </div>
            )}
          </>
        );
      })()}

      {/* Vela / TradingView Floating Bottom Chart Controls (Zoom −/+ · Scroll ‹/› · Reset ↺) */}
      {replayMode !== "selecting" && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{ left: `calc((100% - ${PRICE_AXIS_WIDTH}px) / 2)` }}
          className="hidden sm:flex absolute bottom-9 -translate-x-1/2 z-10 items-center gap-0.5 px-1 py-0.5 rounded-lg bg-tv-surface/85 backdrop-blur-sm border border-tv-border/90 shadow-lg opacity-65 hover:opacity-100 transition-opacity"
        >
        <button
          type="button"
          onClick={() => handleZoomStep("out")}
          title="Zoom Out"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomStep("in")}
          title="Zoom In"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <div className="h-3.5 w-[1px] bg-tv-border mx-0.5" />
        <button
          type="button"
          onClick={() => handleScrollBars("left")}
          title="Scroll Left"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleScrollBars("right")}
          title="Scroll Right"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <div className="h-3.5 w-[1px] bg-tv-border mx-0.5" />
        <button
          type="button"
          onClick={handleResetView}
          title="Reset chart view (auto-fit price & time axes)"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
      )}

      {/* Mobile Floating Compact Chart Controls (Fixed at bottom-8 right-[92px] — never shifts when MODEL opens/closes) */}
      {replayMode !== "selecting" && (() => {
        const showJump =
          rightOffset < -2 || Math.abs(yScaleFactor - 1) > 0.08 || Math.abs(yPanPrice) > 0.01;

        return (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="sm:hidden absolute bottom-8 right-[92px] z-20"
          >
            <div className="h-[32px] flex items-center gap-0 px-1 rounded-[10px] bg-tv-surface/95 backdrop-blur-md border border-tv-border-strong shadow-2xl">
              {showJump && (
                <>
                  <button
                    type="button"
                    onClick={handleJumpToLatest}
                    title="Jump to latest candle & auto-fit scale"
                    aria-label="Jump to latest candle"
                    className="w-[23px] h-[24px] rounded-[6px] flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover active:text-tv-fg transition"
                  >
                    <ChevronsRight className="w-3.5 h-3.5" />
                  </button>
                  <div className="h-3.5 w-[1px] bg-tv-border/90 mx-[2px]" />
                </>
              )}
              <button
                type="button"
                onClick={() => handleZoomStep("out")}
                title="Zoom Out"
                aria-label="Zoom Out"
                className="w-[23px] h-[24px] rounded-[6px] flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover active:text-tv-fg transition"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomStep("in")}
                title="Zoom In"
                aria-label="Zoom In"
                className="w-[23px] h-[24px] rounded-[6px] flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover active:text-tv-fg transition"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <div className="h-3.5 w-[1px] bg-tv-border/90 mx-[2px]" />
              <button
                type="button"
                onClick={handleResetView}
                title="Reset chart view"
                aria-label="Reset chart view"
                className="w-[23px] h-[24px] rounded-[6px] flex items-center justify-center text-tv-fg-secondary active:bg-tv-hover active:text-tv-fg transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* Vela-Style Bottom-Right Compact Signal Dashboard Table (Optimal Sensitivity & Trend Strength) */}
      {isIndVisible("smartSignals") &&
        indicatorSettings.smartSignals.showDashboard &&
        trendDashboard &&
        !isMultiLayout &&
        replayMode !== "selecting" && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() =>
            onOpenIndicatorSettings
              ? onOpenIndicatorSettings("smartSignals")
              : setSignalSettingsOpen((v) => !v)
          }
          title="Click to configure Signals & Overlays"
          className="hidden md:block absolute bottom-9 right-[96px] z-10 rounded-[5px] overflow-hidden border border-white/10 shadow-xl text-[11px] font-sans cursor-pointer select-none backdrop-blur-sm"
        >
          <div className="grid grid-cols-[auto_auto] divide-y divide-white/10">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#222634]/90 text-[#c9cdd8] border-r border-white/10">
              <Search className="w-3 h-3 text-[#60a5fa] shrink-0" />
              <span className="whitespace-nowrap">Optimal Sensitivity</span>
            </div>
            <div className="px-2.5 py-1 bg-[#1e3d42]/90 font-mono font-semibold text-[#5eead4] text-left">
              {trendDashboard.optimalSensitivity}
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#222634]/90 text-[#c9cdd8] border-r border-white/10">
              <Sparkles className="w-3 h-3 text-[#60a5fa] shrink-0" />
              <span className="whitespace-nowrap">Trend Strength</span>
            </div>
            <div
              className={`px-2.5 py-1 font-medium whitespace-nowrap ${
                trendDashboard.regime === "Bullish"
                  ? "bg-[#164237]/90 text-[#4ade80]"
                  : trendDashboard.regime === "Bearish"
                    ? "bg-[#461e26]/90 text-[#f87171]"
                    : "bg-[#1e3d42]/90 text-[#5eead4]"
              }`}
            >
              {trendDashboard.regime} ({trendDashboard.strengthPct.toFixed(2)}%)
            </div>
          </div>
        </div>
      )}

      {/* Desktop Bottom-Right Jump-to-Latest & Multi-Layout Active Tag */}
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className={`hidden sm:flex absolute ${
          cell.indicators.smartSignals && trendDashboard && !isMultiLayout ? "bottom-[96px]" : "bottom-9"
        } right-[96px] z-10 items-center gap-1`}
      >
        {(rightOffset < -2 || Math.abs(yScaleFactor - 1) > 0.08 || Math.abs(yPanPrice) > 0.01) && (
          <button
            type="button"
            onClick={handleJumpToLatest}
            title="Jump to latest candle & auto-fit scale"
            className="h-7 px-2 rounded-md bg-tv-surface/95 border border-tv-border-strong text-tv-fg-secondary hover:text-tv-fg hover:bg-tv-hover shadow-md flex items-center gap-1 text-[11px] font-medium transition"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        )}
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

      {/* Chrome-style blue top loading bar when syncing/refreshing live candles */}
      {(isLoading || isRefreshing) && (
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] z-30 overflow-hidden bg-[#3b82f6]/15">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#60a5fa] to-transparent tv-progress-sweep shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
        </div>
      )}

      {/* Clean ghost-candlestick chart skeleton & centered TH-VIEW-TRADER loading card (on initial load AND Refresh click) */}
      {(candles.length === 0 || isRefreshing) && (
        <div className="pointer-events-none absolute inset-0 z-40 flex flex-col bg-tv-canvas overflow-hidden">
          {/* Subtle ghost candlestick silhouette & right-axis shimmer ticks */}
          <div className="flex-1 flex min-h-0">
            <div className="flex-1 relative flex items-end justify-around px-6 pb-10 pt-16 gap-2 opacity-65">
              {[
                { h: 28, b: 14, up: true, d: 0 },
                { h: 38, b: 22, up: false, d: 80 },
                { h: 32, b: 18, up: true, d: 160 },
                { h: 48, b: 28, up: true, d: 240 },
                { h: 42, b: 20, up: false, d: 320 },
                { h: 56, b: 34, up: true, d: 400 },
                { h: 50, b: 24, up: true, d: 480 },
                { h: 44, b: 26, up: false, d: 560 },
                { h: 62, b: 36, up: true, d: 640 },
                { h: 58, b: 30, up: true, d: 720 },
                { h: 52, b: 22, up: false, d: 800 },
                { h: 66, b: 38, up: true, d: 880 },
                { h: 60, b: 28, up: false, d: 960 },
                { h: 72, b: 42, up: true, d: 1040 },
              ].map((bar, idx) => (
                <div
                  key={idx}
                  style={{ height: `${bar.h}%`, animationDelay: `${bar.d}ms` }}
                  className="flex-1 max-w-[14px] flex flex-col items-center justify-end tv-ghost-breath"
                >
                  <div className="w-[1.5px] h-4 bg-tv-border-strong/70 rounded-full" />
                  <div
                    style={{ height: `${bar.b * 2.2}px` }}
                    className={`w-full rounded-[2px] ${
                      bar.up ? "bg-tv-up/20 border border-tv-up/25" : "bg-tv-down/20 border border-tv-down/25"
                    }`}
                  />
                  <div className="w-[1.5px] h-3 bg-tv-border-strong/70 rounded-full" />
                </div>
              ))}
            </div>

            {/* Right price-axis skeleton ticks */}
            <div className="w-[88px] border-l border-tv-border px-3 py-10 flex flex-col justify-between">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  style={{ animationDelay: `${i * 110}ms` }}
                  className="h-2.5 w-14 rounded bg-tv-elev tv-ghost-breath"
                />
              ))}
            </div>
          </div>

          {/* Bottom time-axis skeleton bar */}
          <div className="h-[28px] border-t border-tv-border px-8 flex items-center justify-between">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{ animationDelay: `${i * 120}ms` }}
                className="h-2 w-10 rounded bg-tv-elev tv-ghost-breath"
              />
            ))}
          </div>

          {/* Centered sleek frosted TH-VIEW-TRADER sync status card */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2.5 px-5 py-4 rounded-2xl bg-tv-surface/92 backdrop-blur-md border border-tv-border-strong/90 shadow-2xl min-w-[216px]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.svg"
                  alt="TH-VIEW-TRADER"
                  className="w-6 h-6 shrink-0"
                />
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-bold tracking-tight text-tv-fg">
                    {cell.symbol}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-tv-elev border border-tv-border text-[10px] font-mono text-tv-fg-secondary">
                    {cell.timeframe}
                  </span>
                </div>
              </div>

              <div className="w-full h-[3px] rounded-full bg-tv-elev overflow-hidden">
                <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-tv-up to-transparent tv-progress-sweep" />
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-medium text-tv-fg-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-tv-up tv-live-dot" />
                <span>
                  {isLoading || isRefreshing ? "Loading real-time candles" : "Syncing live market feed"}
                </span>
              </div>
            </div>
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
          if (activeDragMode !== "priceAxis" && activeDragMode !== "timeAxis") {
            setActiveDragMode(null);
          }
        }}
        onContextMenu={(e) => {
          if (activeTool !== "cursor" || draftStart) {
            e.preventDefault();
            setDraftStart(null);
            setFreehandPoints([]);
            onExitDrawingTool?.();
          }
        }}
        onDoubleClick={handleCanvasDoubleClick}
        onWheel={handleWheel}
        className={`block w-full h-full touch-none ${
          replayMode === "selecting"
            ? "cursor-ew-resize"
            : activeDragMode === "priceAxis" || hoverZone === "priceAxis"
              ? "cursor-ns-resize"
              : activeDragMode === "timeAxis" || hoverZone === "timeAxis"
                ? "cursor-ew-resize"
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
