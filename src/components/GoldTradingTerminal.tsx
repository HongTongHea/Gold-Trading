"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CandleSettings,
  Candle,
  ChartCellState,
  ChartStyle,
  DEFAULT_CANDLE_SETTINGS,
  CustomPineScript,
  DEFAULT_INDICATOR_SETTINGS,
  DrawingObject,
  DrawingPoint,
  DrawingTool,
  IndicatorConfig,
  IndicatorSettings,
  LayoutMode,
  MarketSymbol,
  OrderBookLevel,
  PriceAlert,
  PriceScaleMode,
  RightPanelTab,
  SearchSymbolResult,
  ThemeMode,
  TickerState,
  Timeframe,
  ToastNotice,
} from "@/types/trading";
import {
  GOLD_MARKETS,
  MARKET_MAP,
  registerDynamicMarket,
  roundTo,
  TIMEFRAME_SECONDS,
} from "@/lib/marketData";
import { DRAWING_TOOL_MAP } from "@/lib/drawingTools";
import { parsePineHeader } from "@/lib/pineScriptEngine";
import { TabBar } from "./TabBar";
import { Topbar } from "./Topbar";
import { LeftToolbar, DrawingToolIcon } from "./LeftToolbar";
import { DrawingStyleTemplate, ChartCanvas } from "./ChartCanvas";
import { RightPanels } from "./RightPanels";
import { BottomDrawer } from "./BottomDrawer";
import { SymbolSearchModal } from "./SymbolSearchModal";
import { IndicatorsModal } from "./IndicatorsModal";
import { IndicatorSettingsModal } from "./IndicatorSettingsModal";
import { CandleSettingsModal } from "./CandleSettingsModal";
import {
  REPLAY_SPEED_INTERVAL_MS,
  ReplayPosition,
  ReplaySpeed,
  ReplayToolbar,
} from "./ReplayToolbar";
import {
  CheckCircle2,
  AlertTriangle,
  Bell,
  CandlestickChart,
  ListFilter,
  PenTool,
  BarChart2,
} from "lucide-react";

interface CellHistory {
  past: DrawingObject[][];
  future: DrawingObject[][];
}

interface ChartWorkspaceTab {
  id: string;
  layoutMode: LayoutMode;
  cells: ChartCellState[];
  activeCellId: string;
  activeRange: string;
}

const MAX_HISTORY = 60;
const WORKSPACE_STORAGE_KEY = "thview_trader_workspace_v1";

interface PersistedWorkspace {
  version: 1 | 2 | 3;
  theme: ThemeMode;
  tabs: ChartWorkspaceTab[];
  activeTabId: string;
  priceScaleMode: PriceScaleMode;
  favorites: Exclude<DrawingTool, "cursor">[];
  showFavoritesBar: boolean;
  stayInDrawingMode: boolean;
  magnetMode: boolean;
  hideDrawings: boolean;
  savedTemplates: Record<string, DrawingStyleTemplate>;
  customMarkets: MarketSymbol[];
  alerts: PriceAlert[];
  rightTab: RightPanelTab;
  customScripts?: CustomPineScript[];
  indicatorSettings?: IndicatorSettings;
  candleSettings?: CandleSettings;
}

const NEW_TAB_SYMBOL_CYCLE: { symbol: string; timeframe: Timeframe }[] = [
  { symbol: "XAUUSD", timeframe: "15m" },
  { symbol: "BTC-USD", timeframe: "5m" },
  { symbol: "ETH-USD", timeframe: "15m" },
  { symbol: "XAGUSD", timeframe: "15m" },
  { symbol: "SOL-USD", timeframe: "5m" },
  { symbol: "NVDA", timeframe: "15m" },
  { symbol: "SPY", timeframe: "15m" },
  { symbol: "EURUSD", timeframe: "15m" },
  { symbol: "GC1!", timeframe: "15m" },
  { symbol: "PAXGUSDT", timeframe: "15m" },
];

function createWorkspaceCells(
  primarySymbol: string,
  primaryTimeframe: Timeframe
): ChartCellState[] {
  return [
    {
      id: "cell-1",
      symbol: primarySymbol,
      timeframe: primaryTimeframe,
      chartStyle: "candles",
      indicators: {
        emaRibbon: true,
        bollinger: false,
        smartSignals: true,
        tradeLevels: true,
        orderBlocks: true,
        volume: false,
        rsi: false,
      },
      drawings: [],
    },
    {
      id: "cell-2",
      symbol: primarySymbol === "PAXGUSDT" ? "XAUUSD" : "PAXGUSDT",
      timeframe: "15m",
      chartStyle: "candles",
      indicators: {
        emaRibbon: true,
        bollinger: false,
        smartSignals: true,
        tradeLevels: true,
        orderBlocks: false,
        volume: false,
        rsi: false,
      },
      drawings: [],
    },
    {
      id: "cell-3",
      symbol: "XAGUSD",
      timeframe: "15m",
      chartStyle: "candles",
      indicators: {
        emaRibbon: true,
        bollinger: true,
        smartSignals: false,
        tradeLevels: false,
        orderBlocks: false,
        volume: false,
        rsi: false,
      },
      drawings: [],
    },
    {
      id: "cell-4",
      symbol: "DXY",
      timeframe: "1H",
      chartStyle: "area",
      indicators: {
        emaRibbon: true,
        bollinger: false,
        smartSignals: false,
        tradeLevels: false,
        orderBlocks: false,
        volume: false,
        rsi: false,
      },
      drawings: [],
    },
  ];
}

const INITIAL_TABS: ChartWorkspaceTab[] = [
  {
    id: "tab-1",
    layoutMode: "1x1",
    cells: createWorkspaceCells("XAUUSD", "15m"),
    activeCellId: "cell-1",
    activeRange: "5D",
  },
  {
    id: "tab-2",
    layoutMode: "1x1",
    cells: createWorkspaceCells("BTC-USD", "5m"),
    activeCellId: "cell-1",
    activeRange: "1D",
  },
];

function applyLiveTickToSeries(
  list: Candle[],
  timeframe: Timeframe,
  livePrice: number
): Candle[] {
  if (!list.length || !Number.isFinite(livePrice) || livePrice <= 0) return list;
  const tfSec = TIMEFRAME_SECONDS[timeframe] ?? 900;
  const nowBucket = Math.floor(Date.now() / 1000 / tfSec) * tfSec;
  const copy = list.slice();
  const last = copy[copy.length - 1];

  // If the current clock moved into a new intraday candle period, open a fresh live bar
  if (
    timeframe !== "1D" &&
    timeframe !== "1W" &&
    nowBucket > last.time &&
    nowBucket - last.time <= tfSec * 4
  ) {
    copy.push({
      time: nowBucket,
      open: last.close,
      high: Math.max(last.close, livePrice),
      low: Math.min(last.close, livePrice),
      close: livePrice,
      volume: 0,
      buyVolume: 0,
      sellVolume: 0,
      orderFlowAvailable: false,
    });
    return copy.length > 260 ? copy.slice(-260) : copy;
  }

  copy[copy.length - 1] = {
    ...last,
    close: livePrice,
    high: Math.max(last.high, livePrice),
    low: Math.min(last.low, livePrice),
  };
  return copy;
}

function cloneDrawings(list: DrawingObject[]): DrawingObject[] {
  return list.map((d) => ({ ...d, points: d.points.map((p) => ({ ...p })) }));
}

export const GoldTradingTerminal: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>("obsidian");
  const [tabs, setTabs] = useState<ChartWorkspaceTab[]>(INITIAL_TABS);
  const [activeTabId, setActiveTabId] = useState<string>("tab-1");

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const layoutMode = activeTab.layoutMode;
  const cells = activeTab.cells;
  const activeCellId = activeTab.activeCellId;
  const activeRange = activeTab.activeRange;

  const updateActiveTab = useCallback(
    (updater: (tab: ChartWorkspaceTab) => ChartWorkspaceTab) => {
      setTabs((prev) => prev.map((t) => (t.id === activeTabId ? updater(t) : t)));
    },
    [activeTabId]
  );

  const setLayoutMode = useCallback(
    (mode: LayoutMode) => {
      updateActiveTab((t) => ({ ...t, layoutMode: mode }));
    },
    [updateActiveTab]
  );

  const setActiveCellId = useCallback(
    (cellId: string) => {
      updateActiveTab((t) => ({ ...t, activeCellId: cellId }));
    },
    [updateActiveTab]
  );

  const setActiveRange = useCallback(
    (range: string) => {
      updateActiveTab((t) => ({ ...t, activeRange: range }));
    },
    [updateActiveTab]
  );

  const setCells = useCallback(
    (updater: (prev: ChartCellState[]) => ChartCellState[]) => {
      updateActiveTab((t) => ({ ...t, cells: updater(t.cells) }));
    },
    [updateActiveTab]
  );

  const [activeTool, setActiveTool] = useState<DrawingTool>("cursor");
  const [stayInDrawingMode, setStayInDrawingMode] = useState<boolean>(false);
  const [magnetMode, setMagnetMode] = useState<boolean>(false);
  const [hideDrawings, setHideDrawings] = useState<boolean>(false);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [savedTemplates, setSavedTemplates] = useState<Record<string, DrawingStyleTemplate>>({});
  const [historyByCell, setHistoryByCell] = useState<Record<string, CellHistory>>({});

  const [favorites, setFavorites] = useState<Exclude<DrawingTool, "cursor">[]>([
    "trendline",
    "hline",
    "fib",
    "brush",
    "fvg",
    "long_short",
  ]);
  const [showFavoritesBar, setShowFavoritesBar] = useState<boolean>(false);

  const [rightTab, setRightTab] = useState<RightPanelTab>("watchlist");
  const [mobileDrawOpen, setMobileDrawOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [indicatorsOpen, setIndicatorsOpen] = useState<boolean>(false);
  const [settingsIndicatorKey, setSettingsIndicatorKey] = useState<keyof IndicatorConfig | null>(null);
  const [candleSettingsOpen, setCandleSettingsOpen] = useState<boolean>(false);
  const [candleSettings, setCandleSettings] = useState<CandleSettings>(DEFAULT_CANDLE_SETTINGS);
  const [indicatorSettings, setIndicatorSettings] = useState<IndicatorSettings>(
    DEFAULT_INDICATOR_SETTINGS
  );
  const [isLive, setIsLive] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [tickCount, setTickCount] = useState<number>(0);

  // On mobile & iPad portrait (< 1024px), start directly on the spacious chart instead of opening the watchlist drawer
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setRightTab(null);
    }
  }, []);

  // Bottom bar controls
  const [priceScaleMode, setPriceScaleMode] = useState<PriceScaleMode>("normal");
  const [autoFitSignal, setAutoFitSignal] = useState<number>(0);
  const [rangeBarsSignal, setRangeBarsSignal] = useState<{ bars: number; nonce: number } | null>(
    null
  );

  // Real data feed status
  const [feedStatus, setFeedStatus] = useState<"connecting" | "live" | "fallback">("connecting");
  const [feedSourceLabel, setFeedSourceLabel] = useState<string>("Connecting...");
  const [seriesSources, setSeriesSources] = useState<Record<string, string>>({});
  const [loadingKeys, setLoadingKeys] = useState<Record<string, boolean>>({});

  // Bar Replay state
  const [replayMode, setReplayMode] = useState<"off" | "selecting" | "active">("off");
  const [replayCandles, setReplayCandles] = useState<Candle[]>([]);
  const [replayCutIndex, setReplayCutIndex] = useState<number>(0);
  const [replayStartIndex, setReplayStartIndex] = useState<number>(0);
  const [replayCurrentIndex, setReplayCurrentIndex] = useState<number>(0);
  const [replayIsPlaying, setReplayIsPlaying] = useState<boolean>(false);
  const [replaySpeed, setReplaySpeed] = useState<ReplaySpeed>(5);
  const [replayPauseOnFill, setReplayPauseOnFill] = useState<boolean>(true);
  const [replayOrderSize, setReplayOrderSize] = useState<number>(1);
  const [replayPosition, setReplayPosition] = useState<ReplayPosition | null>(null);
  const [replayClosedPnl, setReplayClosedPnl] = useState<number>(0);
  const [liveOrderBook, setLiveOrderBook] = useState<{
    asks: OrderBookLevel[];
    bids: OrderBookLevel[];
    buyPressure: number;
    source: string;
    tiers?: { venue: string; bid: number; ask: number; mid: number; spread: number }[];
  } | null>(null);

  // Never initialize with stale/fake hardcoded prices — start empty and fill from real feeds
  const [tickers, setTickers] = useState<Record<string, TickerState>>({});
  const [customMarkets, setCustomMarkets] = useState<MarketSymbol[]>([]);
  const [seriesCache, setSeriesCache] = useState<Record<string, Candle[]>>({});
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [customScripts, setCustomScripts] = useState<CustomPineScript[]>([]);
  const seededStarterAlertsRef = useRef(false);
  const [storageHydrated, setStorageHydrated] = useState(false);

  // 1. Restore saved workspace from localStorage on client mount (SSR-safe, zero hydration mismatch)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<PersistedWorkspace>;
        if (Array.isArray(saved.customMarkets) && saved.customMarkets.length > 0) {
          saved.customMarkets.forEach((m) => registerDynamicMarket(m));
          setCustomMarkets(saved.customMarkets);
        }
        if (saved.theme === "obsidian" || saved.theme === "midnight" || saved.theme === "light") {
          setTheme(saved.theme);
        }
        if (Array.isArray(saved.tabs) && saved.tabs.length > 0) {
          const rawValidTabs = saved.tabs.filter(
            (t) => t && typeof t.id === "string" && Array.isArray(t.cells) && t.cells.length > 0
          );
          const validTabs =
            (saved.version ?? 1) < 3
              ? rawValidTabs.map((t) => ({
                  ...t,
                  cells: t.cells.map((c) => ({
                    ...c,
                    indicators: { ...c.indicators, volume: false },
                  })),
                }))
              : rawValidTabs;
          if (validTabs.length > 0) {
            setTabs(validTabs);
            if (
              typeof saved.activeTabId === "string" &&
              validTabs.some((t) => t.id === saved.activeTabId)
            ) {
              setActiveTabId(saved.activeTabId);
            } else {
              setActiveTabId(validTabs[0].id);
            }
          }
        }
        if (
          saved.priceScaleMode === "normal" ||
          saved.priceScaleMode === "percent" ||
          saved.priceScaleMode === "log"
        ) {
          setPriceScaleMode(saved.priceScaleMode);
        }
        if (Array.isArray(saved.favorites)) {
          setFavorites(saved.favorites);
        }
        if (typeof saved.showFavoritesBar === "boolean") {
          setShowFavoritesBar(saved.showFavoritesBar);
        }
        if (typeof saved.stayInDrawingMode === "boolean" && (saved.version ?? 1) >= 2) {
          setStayInDrawingMode(saved.stayInDrawingMode);
        }
        if (typeof saved.magnetMode === "boolean") {
          setMagnetMode(saved.magnetMode);
        }
        if (typeof saved.hideDrawings === "boolean") {
          setHideDrawings(saved.hideDrawings);
        }
        if (saved.savedTemplates && typeof saved.savedTemplates === "object") {
          setSavedTemplates(saved.savedTemplates);
        }
        if (Array.isArray(saved.alerts)) {
          seededStarterAlertsRef.current = true;
          setAlerts(saved.alerts);
        }
        if (Array.isArray(saved.customScripts)) {
          setCustomScripts(saved.customScripts);
        }
        if (saved.indicatorSettings && typeof saved.indicatorSettings === "object") {
          setIndicatorSettings({
            ...DEFAULT_INDICATOR_SETTINGS,
            ...saved.indicatorSettings,
            chochSweep: {
              ...DEFAULT_INDICATOR_SETTINGS.chochSweep,
              ...(saved.indicatorSettings.chochSweep ?? {}),
            },
            orderBlocks: {
              ...DEFAULT_INDICATOR_SETTINGS.orderBlocks,
              ...(saved.indicatorSettings.orderBlocks ?? {}),
            },
            smartSignals: {
              ...DEFAULT_INDICATOR_SETTINGS.smartSignals,
              ...(saved.indicatorSettings.smartSignals ?? {}),
            },
            priceActionConcepts: {
              ...DEFAULT_INDICATOR_SETTINGS.priceActionConcepts,
              ...(saved.indicatorSettings.priceActionConcepts ?? {}),
            },
            oscillatorMatrix: {
              ...DEFAULT_INDICATOR_SETTINGS.oscillatorMatrix,
              ...(saved.indicatorSettings.oscillatorMatrix ?? {}),
            },
            superTrend: {
              ...DEFAULT_INDICATOR_SETTINGS.superTrend,
              ...(saved.indicatorSettings.superTrend ?? {}),
            },
            macd: {
              ...DEFAULT_INDICATOR_SETTINGS.macd,
              ...(saved.indicatorSettings.macd ?? {}),
            },
            cvd: {
              ...DEFAULT_INDICATOR_SETTINGS.cvd,
              ...(saved.indicatorSettings.cvd ?? {}),
            },
            volumeBubbles: {
              ...DEFAULT_INDICATOR_SETTINGS.volumeBubbles,
              ...(saved.indicatorSettings.volumeBubbles ?? {}),
            },
            msFibQuarters: {
              ...DEFAULT_INDICATOR_SETTINGS.msFibQuarters,
              ...(saved.indicatorSettings.msFibQuarters ?? {}),
            },
            nyOpens: {
              ...DEFAULT_INDICATOR_SETTINGS.nyOpens,
              ...(saved.indicatorSettings.nyOpens ?? {}),
            },
            emaRibbon: {
              ...DEFAULT_INDICATOR_SETTINGS.emaRibbon,
              ...(saved.indicatorSettings.emaRibbon ?? {}),
            },
            bollinger: {
              ...DEFAULT_INDICATOR_SETTINGS.bollinger,
              ...(saved.indicatorSettings.bollinger ?? {}),
            },
            donchian: {
              ...DEFAULT_INDICATOR_SETTINGS.donchian,
              ...(saved.indicatorSettings.donchian ?? {}),
            },
            sma200: {
              ...DEFAULT_INDICATOR_SETTINGS.sma200,
              ...(saved.indicatorSettings.sma200 ?? {}),
            },
            rsi: {
              ...DEFAULT_INDICATOR_SETTINGS.rsi,
              ...(saved.indicatorSettings.rsi ?? {}),
            },
            vrvp: {
              ...DEFAULT_INDICATOR_SETTINGS.vrvp,
              ...(saved.indicatorSettings.vrvp ?? {}),
            },
            keltner: {
              ...DEFAULT_INDICATOR_SETTINGS.keltner,
              ...(saved.indicatorSettings.keltner ?? {}),
            },
            ichimoku: {
              ...DEFAULT_INDICATOR_SETTINGS.ichimoku,
              ...(saved.indicatorSettings.ichimoku ?? {}),
            },
            parabolicSar: {
              ...DEFAULT_INDICATOR_SETTINGS.parabolicSar,
              ...(saved.indicatorSettings.parabolicSar ?? {}),
            },
            stochastic: {
              ...DEFAULT_INDICATOR_SETTINGS.stochastic,
              ...(saved.indicatorSettings.stochastic ?? {}),
            },
            atrPane: {
              ...DEFAULT_INDICATOR_SETTINGS.atrPane,
              ...(saved.indicatorSettings.atrPane ?? {}),
            },
            adxPane: {
              ...DEFAULT_INDICATOR_SETTINGS.adxPane,
              ...(saved.indicatorSettings.adxPane ?? {}),
            },
            tradeLevels: {
              ...DEFAULT_INDICATOR_SETTINGS.tradeLevels,
              ...(saved.indicatorSettings.tradeLevels ?? {}),
              // The pre-model backtester had no score threshold. Migrate that
              // legacy setting to the model's safer fresh-signal defaults once;
              // after this field exists, the user's own choices are preserved.
              ...(saved.indicatorSettings.tradeLevels?.entryThreshold == null
                ? {
                    entryThreshold: DEFAULT_INDICATOR_SETTINGS.tradeLevels.entryThreshold,
                    autoReenterOnExit: DEFAULT_INDICATOR_SETTINGS.tradeLevels.autoReenterOnExit,
                  }
                : {}),
            },
            properties: {
              ...DEFAULT_INDICATOR_SETTINGS.properties,
              ...(saved.indicatorSettings.properties ?? {}),
            },
          });
        }
        if (saved.candleSettings && typeof saved.candleSettings === "object") {
          setCandleSettings({
            ...DEFAULT_CANDLE_SETTINGS,
            ...saved.candleSettings,
          });
        }
        if (window.innerWidth >= 1024 && saved.rightTab !== undefined) {
          setRightTab(saved.rightTab);
        }
      }
    } catch {
      // Ignore corrupt storage and continue with clean defaults
    } finally {
      setStorageHydrated(true);
    }
  }, []);

  // 2. Auto-save every workspace change cleanly to localStorage so refresh preserves all edits
  useEffect(() => {
    if (!storageHydrated) return;
    try {
      const payload: PersistedWorkspace = {
        version: 3,
        theme,
        tabs,
        activeTabId,
        priceScaleMode,
        favorites,
        showFavoritesBar,
        stayInDrawingMode,
        magnetMode,
        hideDrawings,
        savedTemplates,
        customMarkets,
        alerts,
        rightTab,
        customScripts,
        indicatorSettings,
        candleSettings,
      };
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in private browsing modes
    }
  }, [
    storageHydrated,
    theme,
    tabs,
    activeTabId,
    priceScaleMode,
    favorites,
    showFavoritesBar,
    stayInDrawingMode,
    magnetMode,
    hideDrawings,
    savedTemplates,
    customMarkets,
    alerts,
    rightTab,
    customScripts,
    indicatorSettings,
    candleSettings,
  ]);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const pushToast = useCallback((notice: Omit<ToastNotice, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...notice, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const handleSaveAndApplyPineScript = useCallback(
    (code: string, existingId?: string) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      const header = parsePineHeader(trimmed);
      if (existingId) {
        setCustomScripts((prev) =>
          prev.map((s) =>
            s.id === existingId
              ? { ...s, name: header.name, version: header.version, overlay: header.overlay, code: trimmed, enabled: true }
              : s
          )
        );
      } else {
        const next: CustomPineScript = {
          id: `pine-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: header.name,
          version: header.version,
          overlay: header.overlay,
          code: trimmed,
          enabled: true,
          createdAt: Date.now(),
        };
        setCustomScripts((prev) => [next, ...prev]);
      }
      setIndicatorsOpen(false);
      pushToast({
        title: `Added · ${header.name}`,
        description: `Pine Script® v${header.version} is now live on chart and saved to My scripts`,
        tone: "up",
      });
    },
    [pushToast]
  );

  const handleToggleCustomScript = useCallback((id: string) => {
    setCustomScripts((prev) => prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)));
  }, []);

  const handleDeleteCustomScript = useCallback((id: string) => {
    setCustomScripts((prev) => prev.filter((s) => s.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const activeCell = useMemo(
    () => cells.find((c) => c.id === activeCellId) ?? cells[0],
    [cells, activeCellId]
  );

  const visibleCells = useMemo(() => {
    if (layoutMode === "1x1") return [activeCell];
    if (layoutMode === "2v" || layoutMode === "2h") return cells.slice(0, 2);
    return cells.slice(0, 4);
  }, [layoutMode, cells, activeCell]);

  // Keep a ref to latest cells so history recording is atomic & never stale
  const cellsRef = useRef(cells);
  cellsRef.current = cells;

  // Apply a drawing mutation with full Undo/Redo snapshot support (isolated per tab + cell)
  const mutateCellDrawings = useCallback(
    (
      cellId: string,
      transform: (prev: DrawingObject[]) => DrawingObject[],
      recordHistory = true,
      explicitPrevSnapshot?: DrawingObject[]
    ) => {
      const currentCell = cellsRef.current.find((c) => c.id === cellId);
      if (!currentCell) return;
      const before = explicitPrevSnapshot
        ? cloneDrawings(explicitPrevSnapshot)
        : cloneDrawings(currentCell.drawings);
      const after = transform(currentCell.drawings);
      const histKey = `${activeTabId}:${cellId}`;

      setCells((prev) => prev.map((c) => (c.id === cellId ? { ...c, drawings: after } : c)));

      if (recordHistory) {
        setHistoryByCell((prev) => {
          const hist = prev[histKey] ?? { past: [], future: [] };
          return {
            ...prev,
            [histKey]: {
              past: [...hist.past.slice(-(MAX_HISTORY - 1)), before],
              future: [],
            },
          };
        });
      }
    },
    [activeTabId, setCells]
  );

  const activeHistoryKey = `${activeTabId}:${activeCell.id}`;
  const activeHistory = historyByCell[activeHistoryKey] ?? { past: [], future: [] };
  const canUndo = activeHistory.past.length > 0;
  const canRedo = activeHistory.future.length > 0;

  const handleUndo = useCallback(() => {
    const cellId = activeCellId;
    const histKey = `${activeTabId}:${cellId}`;
    const currentCell = cellsRef.current.find((c) => c.id === cellId);
    if (!currentCell) return;

    setHistoryByCell((prev) => {
      const hist = prev[histKey];
      if (!hist || hist.past.length === 0) return prev;
      const previous = hist.past[hist.past.length - 1];
      const nextPast = hist.past.slice(0, -1);
      const currentSnapshot = cloneDrawings(currentCell.drawings);

      setCells((cList) =>
        cList.map((c) => (c.id === cellId ? { ...c, drawings: cloneDrawings(previous) } : c))
      );
      setSelectedDrawingId((sel) =>
        sel && previous.some((d) => d.id === sel) ? sel : null
      );

      return {
        ...prev,
        [histKey]: {
          past: nextPast,
          future: [currentSnapshot, ...hist.future.slice(0, MAX_HISTORY - 1)],
        },
      };
    });
  }, [activeCellId, activeTabId, setCells]);

  const handleRedo = useCallback(() => {
    const cellId = activeCellId;
    const histKey = `${activeTabId}:${cellId}`;
    const currentCell = cellsRef.current.find((c) => c.id === cellId);
    if (!currentCell) return;

    setHistoryByCell((prev) => {
      const hist = prev[histKey];
      if (!hist || hist.future.length === 0) return prev;
      const nextState = hist.future[0];
      const remainingFuture = hist.future.slice(1);
      const currentSnapshot = cloneDrawings(currentCell.drawings);

      setCells((cList) =>
        cList.map((c) => (c.id === cellId ? { ...c, drawings: cloneDrawings(nextState) } : c))
      );
      setSelectedDrawingId((sel) =>
        sel && nextState.some((d) => d.id === sel) ? sel : null
      );

      return {
        ...prev,
        [histKey]: {
          past: [...hist.past.slice(-(MAX_HISTORY - 1)), currentSnapshot],
          future: remainingFuture,
        },
      };
    });
  }, [activeCellId, activeTabId, setCells]);

  const handleAddDrawing = useCallback(
    (cellId: string, drawing: DrawingObject) => {
      mutateCellDrawings(cellId, (prev) => [...prev, drawing], true);
    },
    [mutateCellDrawings]
  );

  const handleUpdateDrawing = useCallback(
    (cellId: string, id: string, patch: Partial<DrawingObject>, recordHistory = true) => {
      mutateCellDrawings(
        cellId,
        (prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        recordHistory
      );
    },
    [mutateCellDrawings]
  );

  const handleCommitDrawingMove = useCallback(
    (cellId: string, id: string, prevPoints: DrawingPoint[], nextPoints: DrawingPoint[]) => {
      const currentCell = cellsRef.current.find((c) => c.id === cellId);
      if (!currentCell) return;
      const beforeSnapshot = currentCell.drawings.map((d) =>
        d.id === id ? { ...d, points: prevPoints.map((p) => ({ ...p })) } : d
      );
      mutateCellDrawings(
        cellId,
        (prev) => prev.map((d) => (d.id === id ? { ...d, points: nextPoints } : d)),
        true,
        beforeSnapshot
      );
    },
    [mutateCellDrawings]
  );

  const handleDeleteDrawing = useCallback(
    (cellId: string, id: string) => {
      mutateCellDrawings(cellId, (prev) => prev.filter((d) => d.id !== id), true);
      setSelectedDrawingId((sel) => (sel === id ? null : sel));
    },
    [mutateCellDrawings]
  );

  const handleCloneDrawing = useCallback(
    (cellId: string, id: string) => {
      const currentCell = cellsRef.current.find((c) => c.id === cellId);
      const src = currentCell?.drawings.find((d) => d.id === id);
      if (!src) return;
      const cloned: DrawingObject = {
        ...src,
        id: `drw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        locked: false,
        points: src.points.map((p) => ({
          index: p.index + 3,
          price: p.price,
        })),
      };
      mutateCellDrawings(cellId, (prev) => [...prev, cloned], true);
      setSelectedDrawingId(cloned.id);
    },
    [mutateCellDrawings]
  );

  const handleReorderDrawing = useCallback(
    (cellId: string, id: string, direction: "front" | "back") => {
      mutateCellDrawings(
        cellId,
        (prev) => {
          const target = prev.find((d) => d.id === id);
          if (!target) return prev;
          const rest = prev.filter((d) => d.id !== id);
          return direction === "front" ? [...rest, target] : [target, ...rest];
        },
        true
      );
    },
    [mutateCellDrawings]
  );

  const handleClearDrawings = useCallback(() => {
    if (activeCell.drawings.length === 0) return;
    mutateCellDrawings(activeCell.id, () => [], true);
    setSelectedDrawingId(null);
  }, [activeCell.id, activeCell.drawings.length, mutateCellDrawings]);

  // Evaluate Price Alerts against live real market prices
  const evaluateAlerts = useCallback(
    (priceMap: Record<string, number>) => {
      setAlerts((prevAlerts) => {
        if (prevAlerts.length === 0) return prevAlerts;
        let changed = false;
        const next = prevAlerts.map((al) => {
          if (!al.active) return al;
          const np = priceMap[al.symbol];
          if (np == null) return al;
          const hit =
            (al.condition === "above" && np >= al.price) ||
            (al.condition === "below" && np <= al.price);
          if (hit) {
            changed = true;
            pushToast({
              title: `Alert Triggered · ${al.symbol}`,
              description: `${al.note} (${al.price})`,
              tone: "gold",
            });
            return { ...al, active: false, triggeredAt: Date.now() };
          }
          return al;
        });
        return changed ? next : prevAlerts;
      });
    },
    [pushToast]
  );

  // Fetch real OHLCV candles
  const fetchRealCandlesFor = useCallback(
    async (symbol: string, timeframe: Timeframe, silent = false) => {
      const key = `${symbol}:${timeframe}`;
      if (!silent) {
        setLoadingKeys((prev) => ({ ...prev, [key]: true }));
      }
      try {
        const res = await fetch(
          `/api/market/candles?symbol=${encodeURIComponent(symbol)}&timeframe=${encodeURIComponent(
            timeframe
          )}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candles?: Candle[];
            source?: string;
          };
          if (data.candles && data.candles.length > 0) {
            setSeriesCache((prev) => ({ ...prev, [key]: data.candles! }));
            if (data.source) {
              setSeriesSources((prev) => ({ ...prev, [key]: data.source! }));
            }
            return;
          }
        }
      } catch {
        // Never synthesize fake candles; keep any previously loaded real candles
      } finally {
        if (!silent) {
          setLoadingKeys((prev) => ({ ...prev, [key]: false }));
        }
      }
    },
    []
  );

  const customSymbolsList = useMemo(() => {
    const baseSet = new Set(GOLD_MARKETS.map((m) => m.symbol));
    const extras = new Set<string>();
    customMarkets.forEach((m) => {
      if (!baseSet.has(m.symbol)) extras.add(m.symbol);
    });
    visibleCells.forEach((c) => {
      if (!baseSet.has(c.symbol)) extras.add(c.symbol);
    });
    return Array.from(extras);
  }, [customMarkets, visibleCells]);

  const customSymbolsRef = useRef<string[]>([]);
  customSymbolsRef.current = customSymbolsList;

  // Fetch all real live quotes (including any dynamically searched global symbols)
  const fetchRealQuotes = useCallback(async () => {
    try {
      const extras = customSymbolsRef.current;
      const url =
        extras.length > 0
          ? `/api/market/quotes?extra=${encodeURIComponent(extras.join(","))}`
          : "/api/market/quotes";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        tickers?: Record<string, TickerState>;
        sources?: string[];
      };
      if (!data.tickers || Object.keys(data.tickers).length === 0) {
        throw new Error("Empty quotes payload");
      }

      setTickers((prev) => ({ ...prev, ...data.tickers }));
      setFeedStatus("live");
      setFeedSourceLabel((data.sources ?? ["Swissquote", "COMEX", "Binance"]).join(" · "));
      setTickCount((c) => c + 1);

      const priceMap: Record<string, number> = {};
      for (const [sym, t] of Object.entries(data.tickers)) {
        priceMap[sym] = t.price;
      }

      setSeriesCache((prev) => {
        const next: Record<string, Candle[]> = {};
        for (const [key, list] of Object.entries(prev)) {
          const lastColon = key.lastIndexOf(":");
          const sym = lastColon !== -1 ? key.slice(0, lastColon) : key;
          const tf = (lastColon !== -1 ? key.slice(lastColon + 1) : "15m") as Timeframe;
          const livePrice = priceMap[sym];
          if (!livePrice || !list.length) {
            next[key] = list;
            continue;
          }
          next[key] = applyLiveTickToSeries(list, tf, livePrice);
        }
        return next;
      });

      if (!seededStarterAlertsRef.current && data.tickers["XAUUSD"]) {
        seededStarterAlertsRef.current = true;
        const liveXau = data.tickers["XAUUSD"].price;
        setAlerts([
          {
            id: "al-real-1",
            symbol: "XAUUSD",
            condition: "above",
            price: roundTo(Math.ceil((liveXau + 12) / 5) * 5, 2),
            note: "Gold Resistance Breakout",
            active: true,
            createdAt: Date.now(),
          },
          {
            id: "al-real-2",
            symbol: "XAUUSD",
            condition: "below",
            price: roundTo(Math.floor((liveXau - 12) / 5) * 5, 2),
            note: "Institutional Demand Zone",
            active: true,
            createdAt: Date.now(),
          },
        ]);
      }

      evaluateAlerts(priceMap);
    } catch {
      setFeedStatus((prev) => (prev === "live" ? "live" : "fallback"));
    }
  }, [evaluateAlerts]);

  useEffect(() => {
    fetchRealQuotes();
    if (!isLive) return;
    const id = setInterval(fetchRealQuotes, 3000);
    return () => clearInterval(id);
  }, [isLive, fetchRealQuotes]);

  const visibleSeriesSignature = visibleCells.map((c) => `${c.symbol}:${c.timeframe}`).join("|");

  // Manual Refresh button: Chrome-style progress bar + tab spinner + live re-sync
  const [refreshProgress, setRefreshProgress] = useState<number>(0);

  useEffect(() => {
    if (!isRefreshing) return;
    setRefreshProgress(24);
    const t1 = setTimeout(() => setRefreshProgress(58), 160);
    const t2 = setTimeout(() => setRefreshProgress(84), 420);
    const t3 = setTimeout(() => setRefreshProgress(93), 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [isRefreshing]);

  const handleRefreshData = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    const minSpin = new Promise((resolve) => setTimeout(resolve, 780));
    try {
      const pairs = visibleCells.map((c) => ({ symbol: c.symbol, timeframe: c.timeframe }));
      await Promise.all([
        minSpin,
        fetchRealQuotes(),
        ...pairs.map(({ symbol, timeframe }) => fetchRealCandlesFor(symbol, timeframe, false)),
        fetch(`/api/market/orderbook?symbol=${encodeURIComponent(activeCell.symbol)}`, {
          cache: "no-store",
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data) return;
            if (data.asks?.length && data.bids?.length) {
              setLiveOrderBook({
                asks: data.asks,
                bids: data.bids,
                buyPressure: data.buyPressure ?? 50,
                source: data.source ?? "Live L2",
              });
            } else if (data.tiers?.length) {
              setLiveOrderBook({
                asks: [],
                bids: [],
                buyPressure: 50,
                source: data.source ?? "Institutional Spot BBO",
                tiers: data.tiers,
              });
            }
          })
          .catch(() => {}),
      ]);
    } finally {
      setRefreshProgress(100);
      setIsRefreshing(false);
      setTimeout(() => {
        setRefreshProgress((prev) => (prev === 100 ? 0 : prev));
      }, 260);
    }
  }, [isRefreshing, visibleCells, fetchRealQuotes, fetchRealCandlesFor, activeCell.symbol]);
  useEffect(() => {
    const pairs = visibleCells.map((c) => ({ symbol: c.symbol, timeframe: c.timeframe }));
    pairs.forEach(({ symbol, timeframe }) => {
      fetchRealCandlesFor(symbol, timeframe, false);
    });

    if (!isLive) return;
    const id = setInterval(() => {
      pairs.forEach(({ symbol, timeframe }) => {
        fetchRealCandlesFor(symbol, timeframe, true);
      });
    }, 8000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleSeriesSignature, isLive, fetchRealCandlesFor]);

  useEffect(() => {
    let cancelled = false;
    const loadOrderBook = async () => {
      try {
        const res = await fetch(
          `/api/market/orderbook?symbol=${encodeURIComponent(activeCell.symbol)}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          asks?: OrderBookLevel[];
          bids?: OrderBookLevel[];
          buyPressure?: number;
          source?: string;
          tiers?: { venue: string; bid: number; ask: number; mid: number; spread: number }[];
        };
        if (!cancelled && data.asks?.length && data.bids?.length) {
          setLiveOrderBook({
            asks: data.asks,
            bids: data.bids,
            buyPressure: data.buyPressure ?? 50,
            source: data.source ?? "Live L2",
          });
        } else if (!cancelled && data.tiers?.length) {
          setLiveOrderBook({
            asks: [],
            bids: [],
            buyPressure: 50,
            source: data.source ?? "Institutional Spot BBO",
            tiers: data.tiers,
          });
        } else if (!cancelled) {
          setLiveOrderBook(null);
        }
      } catch {
        // keep last snapshot
      }
    };

    loadOrderBook();
    if (!isLive) return;
    const id = setInterval(loadOrderBook, 2500);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [activeCell.symbol, isLive]);

  // 1. Direct Real-Time Binance Spot WebSocket ONLY for PAXGUSDT (genuine Binance Spot symbol)
  useEffect(() => {
    if (!isLive || typeof window === "undefined" || typeof WebSocket === "undefined") return;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket("wss://stream.binance.com:9443/ws/paxgusdt@bookTicker");
      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data) as { s?: string; b?: string; a?: string };
          const bid = parseFloat(payload.b ?? "");
          const ask = parseFloat(payload.a ?? "");
          if (!Number.isFinite(bid) || !Number.isFinite(ask)) return;
          const mid = roundTo((bid + ask) / 2, 2);

          setTickers((prev) => {
            const cur = prev["PAXGUSDT"];
            if (!cur) return prev;
            const prevOpen = cur.open24h ?? cur.price - cur.change;
            const chg = roundTo(mid - prevOpen, 2);
            const pct = prevOpen > 0 ? roundTo((chg / prevOpen) * 100, 2) : cur.changePercent;
            return {
              ...prev,
              PAXGUSDT: {
                ...cur,
                price: mid,
                bid: roundTo(bid, 2),
                ask: roundTo(ask, 2),
                change: chg,
                changePercent: pct,
                high24h: Math.max(cur.high24h, mid),
                low24h: Math.min(cur.low24h, mid),
              },
            };
          });

          setSeriesCache((prev) => {
            let mutated = false;
            const next: Record<string, Candle[]> = { ...prev };
            for (const key of Object.keys(next)) {
              if (!key.startsWith("PAXGUSDT:")) continue;
              const arr = next[key];
              if (!arr?.length) continue;
              const tf = key.slice("PAXGUSDT:".length) as Timeframe;
              next[key] = applyLiveTickToSeries(arr, tf, mid);
              mutated = true;
            }
            return mutated ? next : prev;
          });
        } catch {
          // ignore malformed WS frame
        }
      };
    } catch {
      // WebSocket blocked or unavailable
    }

    return () => {
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }, [isLive]);

  // 2. Direct Real-Time Coinbase Exchange WebSocket for BTC-USD, ETH-USD, SOL-USD, XRP-USD
  useEffect(() => {
    if (!isLive || typeof window === "undefined" || typeof WebSocket === "undefined") return;
    let ws: WebSocket | null = null;
    const cbDecimals: Record<string, number> = {
      "BTC-USD": 2,
      "ETH-USD": 2,
      "SOL-USD": 2,
      "XRP-USD": 4,
    };
    try {
      ws = new WebSocket("wss://ws-feed.exchange.coinbase.com");
      ws.onopen = () => {
        ws?.send(
          JSON.stringify({
            type: "subscribe",
            product_ids: Object.keys(cbDecimals),
            channels: ["ticker"],
          })
        );
      };
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as {
            type?: string;
            product_id?: string;
            price?: string;
            best_bid?: string;
            best_ask?: string;
          };
          if (msg.type !== "ticker" || !msg.product_id || !msg.price) return;
          const dec = cbDecimals[msg.product_id];
          if (dec == null) return;
          const livePrice = roundTo(parseFloat(msg.price), dec);
          if (!Number.isFinite(livePrice) || livePrice <= 0) return;
          const bid = parseFloat(msg.best_bid ?? "");
          const ask = parseFloat(msg.best_ask ?? "");

          setTickers((prev) => {
            const cur = prev[msg.product_id!];
            if (!cur) return prev;
            const prevOpen = cur.open24h ?? cur.price - cur.change;
            const chg = roundTo(livePrice - prevOpen, dec);
            const pct = prevOpen > 0 ? roundTo((chg / prevOpen) * 100, 2) : cur.changePercent;
            return {
              ...prev,
              [msg.product_id!]: {
                ...cur,
                price: livePrice,
                bid: Number.isFinite(bid) ? roundTo(bid, dec) : cur.bid,
                ask: Number.isFinite(ask) ? roundTo(ask, dec) : cur.ask,
                change: chg,
                changePercent: pct,
                high24h: Math.max(cur.high24h, livePrice),
                low24h: Math.min(cur.low24h, livePrice),
              },
            };
          });

          setSeriesCache((prev) => {
            let mutated = false;
            const next: Record<string, Candle[]> = { ...prev };
            const prefix = `${msg.product_id}:`;
            for (const key of Object.keys(next)) {
              if (!key.startsWith(prefix)) continue;
              const arr = next[key];
              if (!arr?.length) continue;
              const tf = key.slice(prefix.length) as Timeframe;
              next[key] = applyLiveTickToSeries(arr, tf, livePrice);
              mutated = true;
            }
            return mutated ? next : prev;
          });
        } catch {
          // ignore malformed frame
        }
      };
    } catch {
      // Coinbase WS unavailable
    }

    return () => {
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        ws.close();
      }
    };
  }, [isLive]);

  // 3. Real-Time Server-Sent Events Stream (/api/market/stream) for Spot XAUUSD, Metals, FX, Stocks, ETFs & Custom Symbols
  const streamSymbolsSignature = useMemo(() => {
    const syms = new Set<string>(["XAUUSD", "XAGUSD", "XAUEUR", "XAUGBP", "XAUJPY", "GC1!", "DXY", "EURUSD"]);
    visibleCells.forEach((c) => syms.add(c.symbol));
    customMarkets.forEach((m) => syms.add(m.symbol));
    return Array.from(syms).sort().join(",");
  }, [visibleCells, customMarkets]);

  useEffect(() => {
    if (!isLive || typeof window === "undefined" || typeof EventSource === "undefined") return;
    const es = new EventSource(
      `/api/market/stream?symbols=${encodeURIComponent(streamSymbolsSignature)}`
    );

    es.onmessage = (evt) => {
      try {
        const tick = JSON.parse(evt.data) as {
          symbol?: string;
          price?: number;
          bid?: number;
          ask?: number;
          open?: number;
          high?: number;
          low?: number;
          change?: number;
          changePercent?: number;
          volume?: number;
        };
        if (!tick.symbol || tick.price == null || !Number.isFinite(tick.price)) return;
        const sym = tick.symbol;
        const livePrice = tick.price;
        const marketDef = MARKET_MAP[sym];
        const dec = marketDef?.decimals ?? 2;
        const isEquityOrEtf = marketDef?.category === "Stocks" || marketDef?.category === "ETFs";

        setFeedStatus("live");
        setTickers((prev) => {
          const cur = prev[sym];
          const open24h = tick.open ?? cur?.open24h ?? livePrice;
          const chg =
            !isEquityOrEtf && open24h > 0
              ? roundTo(livePrice - open24h, dec)
              : tick.change ?? cur?.change ?? 0;
          const pct =
            !isEquityOrEtf && open24h > 0
              ? roundTo((chg / open24h) * 100, 2)
              : tick.changePercent ?? cur?.changePercent ?? 0;

          return {
            ...prev,
            [sym]: {
              symbol: sym,
              price: livePrice,
              open24h,
              bid: tick.bid ?? cur?.bid ?? livePrice,
              ask: tick.ask ?? cur?.ask ?? livePrice,
              change: chg,
              changePercent: pct,
              high24h: Math.max(tick.high ?? livePrice, cur?.high24h ?? livePrice, livePrice),
              low24h: Math.min(tick.low ?? livePrice, cur?.low24h ?? livePrice, livePrice),
              volume24h: tick.volume ?? cur?.volume24h ?? 0,
              sparkline: cur?.sparkline?.length
                ? [...cur.sparkline.slice(0, -1), livePrice]
                : [open24h, livePrice],
            },
          };
        });

        setSeriesCache((prev) => {
          let mutated = false;
          const next: Record<string, Candle[]> = { ...prev };
          const prefix = `${sym}:`;
          for (const key of Object.keys(next)) {
            if (!key.startsWith(prefix)) continue;
            const arr = next[key];
            if (!arr?.length) continue;
            const tf = key.slice(prefix.length) as Timeframe;
            next[key] = applyLiveTickToSeries(arr, tf, livePrice);
            mutated = true;
          }
          return mutated ? next : prev;
        });
      } catch {
        // ignore malformed SSE event
      }
    };

    return () => {
      es.close();
    };
  }, [isLive, streamSymbolsSignature]);

  const handleExitReplay = useCallback(() => {
    setReplayMode("off");
    setReplayIsPlaying(false);
    setReplayPosition(null);
    setReplayClosedPnl(0);
    setReplayCandles([]);
  }, []);

  const handleToggleReplay = useCallback(() => {
    if (replayMode !== "off") {
      handleExitReplay();
      return;
    }
    const key = `${activeCell.symbol}:${activeCell.timeframe}`;
    const full = seriesCache[key] ?? [];
    if (full.length < 10) {
      pushToast({
        title: "Bar Replay",
        description: "Waiting for real historical candles to finish loading...",
        tone: "gold",
      });
      return;
    }
    const defaultCut = Math.max(5, full.length - Math.min(36, Math.floor(full.length * 0.25)));
    setActiveTool("cursor");
    setReplayCandles(full.slice());
    setReplayCutIndex(defaultCut);
    setReplayStartIndex(defaultCut);
    setReplayCurrentIndex(defaultCut);
    setReplayIsPlaying(false);
    setReplayPosition(null);
    setReplayClosedPnl(0);
    setReplayMode("selecting");
  }, [replayMode, handleExitReplay, activeCell.symbol, activeCell.timeframe, seriesCache, pushToast]);

  const handleStartReplayHere = useCallback(() => {
    if (replayCandles.length < 2) return;
    const clamped = Math.max(1, Math.min(replayCandles.length - 2, replayCutIndex));
    setReplayStartIndex(clamped);
    setReplayCurrentIndex(clamped);
    setReplayIsPlaying(false);
    setReplayPosition(null);
    setReplayClosedPnl(0);
    setReplayMode("active");
  }, [replayCandles.length, replayCutIndex]);

  const handleStepReplayForward = useCallback(() => {
    setReplayCurrentIndex((prev) => {
      const maxIdx = Math.max(0, replayCandles.length - 1);
      if (prev >= maxIdx) return maxIdx;
      const next = prev + 1;
      if (next >= maxIdx) {
        setReplayIsPlaying(false);
      }
      return next;
    });
  }, [replayCandles.length]);

  const handleStepReplayBack = useCallback(() => {
    setReplayIsPlaying(false);
    setReplayCurrentIndex((prev) => Math.max(1, prev - 1));
  }, []);

  const handlePlaceReplayOrder = useCallback(
    (side: "long" | "short") => {
      const bar = replayCandles[replayCurrentIndex];
      if (!bar) return;
      const execPrice = bar.close;
      const qty = Math.max(0.01, replayOrderSize);
      const marketDef = MARKET_MAP[activeCell.symbol] ?? GOLD_MARKETS[0];

      if (replayPauseOnFill) {
        setReplayIsPlaying(false);
      }

      setReplayPosition((prev) => {
        if (!prev) {
          pushToast({
            title: `Replay ${side === "long" ? "Buy" : "Sell"} Filled`,
            description: `${qty} ${activeCell.symbol} @ ${execPrice.toFixed(marketDef.decimals)}`,
            tone: side === "long" ? "up" : "down",
          });
          return { side, size: qty, entryPrice: execPrice, entryIndex: replayCurrentIndex };
        }

        if (prev.side === side) {
          const totalSize = roundTo(prev.size + qty, 4);
          const avgEntry = (prev.entryPrice * prev.size + execPrice * qty) / totalSize;
          pushToast({
            title: `Replay Added ${side === "long" ? "Long" : "Short"}`,
            description: `Total ${totalSize} @ avg ${avgEntry.toFixed(marketDef.decimals)}`,
            tone: side === "long" ? "up" : "down",
          });
          return { ...prev, size: totalSize, entryPrice: avgEntry };
        }

        // Opposite side: close existing (or reverse if qty > prev.size)
        const dir = prev.side === "long" ? 1 : -1;
        const closeQty = Math.min(prev.size, qty);
        const realized = (execPrice - prev.entryPrice) * dir * closeQty;
        setReplayClosedPnl((c) => c + realized);

        if (qty > prev.size) {
          const rem = roundTo(qty - prev.size, 4);
          pushToast({
            title: `Replay Reversed to ${side.toUpperCase()}`,
            description: `Realized ${realized >= 0 ? "+" : "-"}$${Math.abs(realized).toFixed(2)} · New ${rem} @ ${execPrice.toFixed(marketDef.decimals)}`,
            tone: realized >= 0 ? "up" : "down",
          });
          return { side, size: rem, entryPrice: execPrice, entryIndex: replayCurrentIndex };
        }

        if (qty < prev.size) {
          const rem = roundTo(prev.size - qty, 4);
          pushToast({
            title: `Replay Partial Close`,
            description: `Realized ${realized >= 0 ? "+" : "-"}$${Math.abs(realized).toFixed(2)} · Remaining ${rem}`,
            tone: realized >= 0 ? "up" : "down",
          });
          return { ...prev, size: rem };
        }

        pushToast({
          title: `Replay Position Closed`,
          description: `Realized ${realized >= 0 ? "+" : "-"}$${Math.abs(realized).toFixed(2)} @ ${execPrice.toFixed(marketDef.decimals)}`,
          tone: realized >= 0 ? "up" : "down",
        });
        return null;
      });
    },
    [replayCandles, replayCurrentIndex, replayOrderSize, replayPauseOnFill, activeCell.symbol, pushToast]
  );

  const handleCloseReplayPosition = useCallback(() => {
    if (!replayPosition) return;
    const bar = replayCandles[replayCurrentIndex];
    if (!bar) return;
    const dir = replayPosition.side === "long" ? 1 : -1;
    const realized = (bar.close - replayPosition.entryPrice) * dir * replayPosition.size;
    setReplayClosedPnl((c) => c + realized);
    setReplayPosition(null);
    if (replayPauseOnFill) setReplayIsPlaying(false);
    pushToast({
      title: "Replay Position Flattened",
      description: `Realized ${realized >= 0 ? "+" : "-"}$${Math.abs(realized).toFixed(2)}`,
      tone: realized >= 0 ? "up" : "down",
    });
  }, [replayPosition, replayCandles, replayCurrentIndex, replayPauseOnFill, pushToast]);

  // Automatic Bar Replay Playback Loop (auto-exits cleanly when reaching live edge)
  useEffect(() => {
    if (replayMode !== "active" || !replayIsPlaying) return;
    const maxIdx = Math.max(0, replayCandles.length - 1);
    const delayMs = REPLAY_SPEED_INTERVAL_MS[replaySpeed] ?? 200;

    const id = setInterval(() => {
      setReplayCurrentIndex((prev) => {
        if (prev + 1 >= maxIdx) {
          setReplayIsPlaying(false);
          setTimeout(() => {
            handleExitReplay();
            pushToast({
              title: "Bar Replay Completed",
              description: `Reached live edge on ${activeCell.symbol} (${activeCell.timeframe})`,
              tone: "gold",
            });
          }, 350);
          return maxIdx;
        }
        return prev + 1;
      });
    }, delayMs);

    return () => clearInterval(id);
  }, [
    replayMode,
    replayIsPlaying,
    replaySpeed,
    replayCandles.length,
    handleExitReplay,
    pushToast,
    activeCell.symbol,
    activeCell.timeframe,
  ]);

  // Global Keyboard Shortcuts (Ctrl+Z Undo, Ctrl+Y / Ctrl+Shift+Z Redo, Delete/Backspace, Alt+T/H/V/F, Ctrl+K, Esc, Replay Space/Arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isEditingInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }

      if (e.key === "Escape") {
        setSearchOpen(false);
        setActiveTool("cursor");
        setSelectedDrawingId(null);
        if (replayMode === "selecting") {
          handleExitReplay();
        }
        return;
      }

      if (isEditingInput) return;

      // Bar Replay transport shortcuts
      if (replayMode === "active") {
        if (e.key === " ") {
          e.preventDefault();
          setReplayIsPlaying((p) => !p);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          handleStepReplayForward();
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          handleStepReplayBack();
          return;
        }
      }

      const k = e.key.toLowerCase();

      // Undo: Ctrl+Z / Cmd+Z
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && k === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Redo: Ctrl+Y or Ctrl+Shift+Z / Cmd+Shift+Z
      if ((e.metaKey || e.ctrlKey) && (k === "y" || (e.shiftKey && k === "z"))) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Delete selected drawing (Delete or Backspace)
      if ((e.key === "Delete" || e.key === "Backspace") && selectedDrawingId) {
        const target = cellsRef.current
          .find((c) => c.id === activeCellId)
          ?.drawings.find((d) => d.id === selectedDrawingId);
        if (target && !target.locked) {
          e.preventDefault();
          handleDeleteDrawing(activeCellId, selectedDrawingId);
        }
        return;
      }

      if (e.altKey) {
        const altMap: Record<string, DrawingTool> = {
          t: "trendline",
          h: "hline",
          v: "vline",
          f: "fib",
        };
        if (altMap[k]) {
          e.preventDefault();
          setActiveTool(altMap[k]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteDrawing,
    selectedDrawingId,
    activeCellId,
    replayMode,
    handleExitReplay,
    handleStepReplayForward,
    handleStepReplayBack,
  ]);

  const handleSelectWorkspaceTab = useCallback(
    (tabId: string) => {
      if (tabId === activeTabId) return;
      if (replayMode !== "off") handleExitReplay();
      setActiveTabId(tabId);
      setSelectedDrawingId(null);
      setActiveTool("cursor");
    },
    [activeTabId, replayMode, handleExitReplay]
  );

  const handleAddWorkspaceTab = useCallback(() => {
    if (tabs.length >= 10) {
      pushToast({
        title: "Tab Limit Reached",
        description: "Close an existing tab before opening more than 10 chart tabs.",
        tone: "gold",
      });
      return;
    }
    if (replayMode !== "off") handleExitReplay();
    const openSymbols = new Set(
      tabs.map((t) => (t.cells.find((c) => c.id === t.activeCellId) ?? t.cells[0]).symbol)
    );
    const nextPreset =
      NEW_TAB_SYMBOL_CYCLE.find((p) => !openSymbols.has(p.symbol)) ??
      NEW_TAB_SYMBOL_CYCLE[tabs.length % NEW_TAB_SYMBOL_CYCLE.length];
    const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const newTab: ChartWorkspaceTab = {
      id: newId,
      layoutMode: "1x1",
      cells: createWorkspaceCells(nextPreset.symbol, nextPreset.timeframe),
      activeCellId: "cell-1",
      activeRange: nextPreset.timeframe === "5m" ? "1D" : "5D",
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newId);
    setSelectedDrawingId(null);
    setActiveTool("cursor");
  }, [tabs, replayMode, handleExitReplay, pushToast]);

  const handleCloseWorkspaceTab = useCallback(
    (tabId: string) => {
      if (tabs.length <= 1) return;
      const idx = tabs.findIndex((t) => t.id === tabId);
      if (idx === -1) return;
      const nextTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(nextTabs);
      if (tabId === activeTabId) {
        if (replayMode !== "off") handleExitReplay();
        const fallback = nextTabs[Math.max(0, idx - 1)] ?? nextTabs[0];
        setActiveTabId(fallback.id);
        setSelectedDrawingId(null);
        setActiveTool("cursor");
      }
    },
    [tabs, activeTabId, replayMode, handleExitReplay]
  );

  const updateActiveCell = useCallback(
    (updater: (cell: ChartCellState) => ChartCellState) => {
      setCells((prev) => prev.map((c) => (c.id === activeCellId ? updater(c) : c)));
    },
    [activeCellId, setCells]
  );

  const handleSelectSymbol = (symbol: string) => {
    if (replayMode !== "off") handleExitReplay();
    updateActiveCell((c) => ({ ...c, symbol, drawings: [] }));
    setHistoryByCell((prev) => ({
      ...prev,
      [`${activeTabId}:${activeCellId}`]: { past: [], future: [] },
    }));
    setSelectedDrawingId(null);
  };

  const toMarketSymbol = (item: SearchSymbolResult): MarketSymbol => ({
    symbol: item.dataSymbol,
    name: item.name,
    exchange: item.exchange,
    category: item.marketCategory,
    basePrice: tickers[item.dataSymbol]?.price ?? 0,
    decimals: item.decimals,
    pipSize: item.decimals >= 4 ? 0.0001 : item.decimals === 3 ? 0.001 : 0.01,
    spread: item.decimals >= 4 ? 0.0002 : 0.05,
    volatility: 1,
    contractSize: 1,
    logoUrl: item.logoUrl,
    secondaryLogoUrl: item.secondaryLogoUrl,
  });

  const handleSelectSearchedSymbol = (item: SearchSymbolResult) => {
    const marketDef = registerDynamicMarket(toMarketSymbol(item));
    if (!GOLD_MARKETS.some((m) => m.symbol === marketDef.symbol)) {
      setCustomMarkets((prev) =>
        prev.some((m) => m.symbol === marketDef.symbol) ? prev : [marketDef, ...prev]
      );
    }
    handleSelectSymbol(item.dataSymbol);
    setTimeout(() => fetchRealQuotes(), 40);
  };

  const handleAddSearchedToWatchlist = (item: SearchSymbolResult) => {
    const marketDef = registerDynamicMarket(toMarketSymbol(item));
    if (!GOLD_MARKETS.some((m) => m.symbol === marketDef.symbol)) {
      setCustomMarkets((prev) =>
        prev.some((m) => m.symbol === marketDef.symbol) ? prev : [marketDef, ...prev]
      );
      setTimeout(() => fetchRealQuotes(), 40);
    }
    pushToast({
      title: `Added to Watchlist · ${item.symbol}`,
      description: `${item.name} (${item.exchange})`,
      tone: "up",
    });
  };

  const handleChangeTimeframe = (timeframe: Timeframe) => {
    if (replayMode !== "off") handleExitReplay();
    updateActiveCell((c) => ({ ...c, timeframe }));
  };

  const handleChangeChartStyle = (chartStyle: ChartStyle) => {
    updateActiveCell((c) => ({ ...c, chartStyle }));
  };

  const handleToggleIndicator = (key: keyof IndicatorConfig) => {
    updateActiveCell((c) => ({
      ...c,
      indicators: { ...c.indicators, [key]: !c.indicators[key] },
    }));
  };

  const handleToggleFavorite = (tool: Exclude<DrawingTool, "cursor">) => {
    setFavorites((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const activeCandles = useMemo(() => {
    if (replayMode === "active") {
      return replayCandles.slice(0, replayCurrentIndex + 1);
    }
    if (replayMode === "selecting") {
      return replayCandles;
    }
    return seriesCache[`${activeCell.symbol}:${activeCell.timeframe}`] ?? [];
  }, [replayMode, replayCandles, replayCurrentIndex, seriesCache, activeCell.symbol, activeCell.timeframe]);

  const replayOpenPnl = useMemo(() => {
    if (replayMode !== "active" || !replayPosition) return 0;
    const bar = replayCandles[replayCurrentIndex];
    if (!bar) return 0;
    const dir = replayPosition.side === "long" ? 1 : -1;
    return (bar.close - replayPosition.entryPrice) * dir * replayPosition.size;
  }, [replayMode, replayPosition, replayCandles, replayCurrentIndex]);

  const activeMarketDef = MARKET_MAP[activeCell.symbol] ?? GOLD_MARKETS[0];

  // Live browser tab title synced to active symbol & real-time price (e.g. "XAUUSD 3,684.290 · TH-VIEW-TRADER")
  const liveTabPrice = useMemo(() => {
    if (replayMode === "active") {
      return replayCandles[replayCurrentIndex]?.close ?? null;
    }
    const tickerPrice = tickers[activeCell.symbol]?.price;
    if (typeof tickerPrice === "number" && Number.isFinite(tickerPrice) && tickerPrice > 0) {
      return tickerPrice;
    }
    const lastBar = activeCandles[activeCandles.length - 1];
    return lastBar && Number.isFinite(lastBar.close) ? lastBar.close : null;
  }, [replayMode, replayCandles, replayCurrentIndex, tickers, activeCell.symbol, activeCandles]);

  useEffect(() => {
    if (liveTabPrice != null && liveTabPrice > 0) {
      const tabDecimals =
        activeCell.symbol === "XAUUSD"
          ? 3
          : activeMarketDef.decimals ?? (liveTabPrice < 10 ? 4 : 2);
      const formattedPrice = liveTabPrice.toLocaleString("en-US", {
        minimumFractionDigits: tabDecimals,
        maximumFractionDigits: tabDecimals,
      });
      document.title = `${activeCell.symbol} ${formattedPrice} · TH-VIEW-TRADER`;
    } else {
      document.title = `${activeCell.symbol} · TH-VIEW-TRADER`;
    }
  }, [activeCell.symbol, activeMarketDef.decimals, liveTabPrice]);

  const tabBarItems = useMemo(
    () =>
      tabs.map((t) => {
        const primary = t.cells.find((c) => c.id === t.activeCellId) ?? t.cells[0];
        return {
          id: t.id,
          symbol: primary.symbol,
          timeframe: primary.timeframe,
        };
      }),
    [tabs]
  );

  return (
    <div className="relative h-[100dvh] w-screen flex flex-col overflow-hidden bg-tv-bg text-tv-fg">
      {/* Chrome-Style Top Linear Loading Progress Bar (sweeps 0% -> 100% on Refresh) */}
      {refreshProgress > 0 && (
        <div
          role="progressbar"
          aria-label="Refreshing live chart data"
          aria-valuenow={refreshProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          className={`pointer-events-none fixed top-0 inset-x-0 h-[2.5px] z-[60] overflow-hidden bg-[#3b82f6]/15 transition-opacity duration-200 ${
            refreshProgress >= 100 ? "opacity-0" : "opacity-100"
          }`}
        >
          <div
            style={{ width: `${refreshProgress}%` }}
            className="relative h-full bg-gradient-to-r from-[#2563eb] via-[#60a5fa] to-[#93c5fd] shadow-[0_0_10px_rgba(96,165,250,0.85)] transition-[width] duration-200 ease-out overflow-hidden"
          >
            <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent chrome-bar-shimmer" />
          </div>
        </div>
      )}

      {/* 0. TH-VIEW-TRADER Chart Workspace Tab Bar (Switchable Symbol/Timeframe Tabs + Add Tab) */}
      <TabBar
        tabs={tabBarItems}
        activeTabId={activeTab.id}
        theme={theme}
        isLive={isLive}
        feedStatus={feedStatus}
        feedSourceLabel={feedSourceLabel}
        isRefreshing={isRefreshing}
        onRefreshData={handleRefreshData}
        onSelectTab={handleSelectWorkspaceTab}
        onAddTab={handleAddWorkspaceTab}
        onCloseTab={handleCloseWorkspaceTab}
        onToggleLive={() => setIsLive((v) => !v)}
        onChangeTheme={setTheme}
      />

      {/* 1. TH-VIEW-TRADER Chart Action Bar (Symbol Search, Timeframes, Style, Indicators, Replay, Undo/Redo) */}
      <Topbar
        activeCell={activeCell}
        activeTicker={tickers[activeCell.symbol]}
        layoutMode={layoutMode}
        replayMode={replayMode}
        onToggleReplay={handleToggleReplay}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenIndicators={() => setIndicatorsOpen(true)}
        onOpenCandleSettings={() => setCandleSettingsOpen(true)}
        onChangeTimeframe={handleChangeTimeframe}
        onChangeChartStyle={handleChangeChartStyle}
        onToggleIndicator={handleToggleIndicator}
        onChangeLayout={(mode) => {
          setLayoutMode(mode);
          if (mode === "2v" || mode === "2h") {
            if (activeCellId !== "cell-1" && activeCellId !== "cell-2") setActiveCellId("cell-1");
          }
        }}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {/* 2. Main Middle Workspace */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        <div
          className={
            mobileDrawOpen
              ? "absolute inset-0 z-40 flex md:static md:inset-auto md:z-auto md:block md:h-full md:shrink-0"
              : "hidden md:block md:h-full md:shrink-0"
          }
        >
          <div className="h-full shrink-0 shadow-2xl md:shadow-none">
            <LeftToolbar
              activeTool={activeTool}
              stayInDrawingMode={stayInDrawingMode}
              magnetMode={magnetMode}
              hideDrawings={hideDrawings}
              drawingCount={activeCell.drawings.length}
              favorites={favorites}
              showFavoritesBar={showFavoritesBar}
              onSelectTool={(tool) => {
                setActiveTool(tool);
                setMobileDrawOpen(false);
              }}
              onToggleStayInDrawingMode={() => setStayInDrawingMode((v) => !v)}
              onToggleFavorite={handleToggleFavorite}
              onToggleFavoritesBar={() => setShowFavoritesBar((v) => !v)}
              onToggleMagnet={() => setMagnetMode((v) => !v)}
              onToggleHideDrawings={() => setHideDrawings((v) => !v)}
              onClearDrawings={handleClearDrawings}
            />
          </div>
          {mobileDrawOpen && (
            <button
              type="button"
              aria-label="Close drawing tools"
              onClick={() => setMobileDrawOpen(false)}
              className="flex-1 bg-black/45 backdrop-blur-[1px] md:hidden"
            />
          )}
        </div>

        {/* Center Column: Multi-Chart Grid + Bottom Bar */}
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {showFavoritesBar && favorites.length > 0 && (
            <div className="tv-popover absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-0.5 px-1.5 py-1 rounded-lg">
              {favorites.map((toolId) => {
                const def = DRAWING_TOOL_MAP[toolId];
                const isActive = activeTool === toolId;
                return (
                  <button
                    key={toolId}
                    onClick={() => setActiveTool(isActive ? "cursor" : toolId)}
                    title={def?.label ?? toolId}
                    className={`w-7 h-7 rounded-md flex items-center justify-center transition ${
                      isActive
                        ? "bg-tv-hover text-tv-fg"
                        : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                    }`}
                  >
                    <DrawingToolIcon tool={toolId} className="w-[15px] h-[15px]" />
                  </button>
                );
              })}
            </div>
          )}

          <main
            className={`flex-1 min-h-0 grid gap-[1px] bg-tv-border ${
              layoutMode === "1x1"
                ? "grid-cols-1 grid-rows-1"
                : layoutMode === "2v"
                  ? "grid-cols-2 grid-rows-1"
                  : layoutMode === "2h"
                    ? "grid-cols-1 grid-rows-2"
                    : "grid-cols-2 grid-rows-2"
            }`}
          >
            {visibleCells.map((cell) => {
              const key = `${cell.symbol}:${cell.timeframe}`;
              const isActiveCell = cell.id === activeCell.id;
              const cellCandles =
                isActiveCell && replayMode === "active"
                  ? replayCandles.slice(0, replayCurrentIndex + 1)
                  : isActiveCell && replayMode === "selecting"
                    ? replayCandles
                    : seriesCache[key] ?? [];
              return (
                <ChartCanvas
                  key={`${activeTab.id}:${cell.id}`}
                  cell={cell}
                  candles={cellCandles}
                  sourceLabel={seriesSources[key]}
                  isLoading={Boolean(loadingKeys[key] && cellCandles.length === 0)}
                  isRefreshing={isRefreshing || Boolean(loadingKeys[key])}
                  isActive={isActiveCell}
                  isMultiLayout={layoutMode !== "1x1"}
                  theme={theme}
                  priceScaleMode={priceScaleMode}
                  autoFitSignal={autoFitSignal}
                  rangeBarsSignal={rangeBarsSignal}
                  activeTool={isActiveCell ? activeTool : "cursor"}
                  magnetMode={magnetMode}
                  hideDrawings={hideDrawings}
                  selectedDrawingId={isActiveCell ? selectedDrawingId : null}
                  savedTemplates={savedTemplates}
                  customScripts={customScripts}
                  indicatorSettings={indicatorSettings}
                  candleSettings={candleSettings}
                  onToggleCustomScript={handleToggleCustomScript}
                  onOpenIndicatorSettings={setSettingsIndicatorKey}
                  replayMode={isActiveCell ? replayMode : "off"}
                  replayCutIndex={isActiveCell ? replayCutIndex : undefined}
                  replayPosition={isActiveCell ? replayPosition : null}
                  onChangeReplayCutIndex={isActiveCell ? setReplayCutIndex : undefined}
                  onActivate={() => setActiveCellId(cell.id)}
                  onSelectDrawing={setSelectedDrawingId}
                  onAddDrawing={(drawing) => handleAddDrawing(cell.id, drawing)}
                  onUpdateDrawing={(id, patch, recordHistory) =>
                    handleUpdateDrawing(cell.id, id, patch, recordHistory)
                  }
                  onCommitDrawingMove={(id, prevPts, nextPts) =>
                    handleCommitDrawingMove(cell.id, id, prevPts, nextPts)
                  }
                  onDeleteDrawing={(id) => handleDeleteDrawing(cell.id, id)}
                  onCloneDrawing={(id) => handleCloneDrawing(cell.id, id)}
                  onReorderDrawing={(id, dir) => handleReorderDrawing(cell.id, id, dir)}
                  onSaveTemplate={(tool, tpl) => {
                    setSavedTemplates((prev) => ({ ...prev, [tool]: tpl }));
                    pushToast({
                      title: "Style Template Saved",
                      description: `Default style updated for ${DRAWING_TOOL_MAP[tool]?.label ?? tool}`,
                      tone: "gold",
                    });
                  }}
                  onToolComplete={(completedTool) => {
                    if (!stayInDrawingMode || completedTool === "magnifier") {
                      setActiveTool("cursor");
                    }
                  }}
                  onExitDrawingTool={() => setActiveTool("cursor")}
                  onToggleIndicator={(indKey) => {
                    setCells((prev) =>
                      prev.map((c) =>
                        c.id === cell.id
                          ? { ...c, indicators: { ...c.indicators, [indKey]: !c.indicators[indKey] } }
                          : c
                      )
                    );
                  }}
                  onToggleIndicatorVisibility={(indKey) => {
                    setCells((prev) =>
                      prev.map((c) =>
                        c.id === cell.id
                          ? {
                              ...c,
                              hiddenIndicators: {
                                ...(c.hiddenIndicators ?? {}),
                                [indKey]: !(c.hiddenIndicators?.[indKey] ?? false),
                              },
                            }
                          : c
                      )
                    );
                  }}
                  onQuickAddAlert={(price) => {
                    const lastClose =
                      cellCandles.length > 0
                        ? cellCandles[cellCandles.length - 1].close
                        : tickers[cell.symbol]?.price ?? price;
                    const condition = price >= lastClose ? "above" : "below";
                    const decimals = MARKET_MAP[cell.symbol]?.decimals ?? 2;
                    const rounded = roundTo(price, decimals);
                    setAlerts((prev) => [
                      {
                        id: `al-${Date.now()}`,
                        symbol: cell.symbol,
                        condition,
                        price: rounded,
                        note: `Added from chart price scale`,
                        active: true,
                        createdAt: Date.now(),
                      },
                      ...prev,
                    ]);
                    pushToast({
                      title: `Alert Set · ${cell.symbol}`,
                      description: `Trigger when price crosses ${condition} ${rounded.toFixed(decimals)}`,
                      tone: "gold",
                    });
                  }}
                />
              );
            })}
          </main>

          {/* 3. Bar Replay Toolbar OR Slim Bottom Bar */}
          {replayMode !== "off" ? (
            <ReplayToolbar
              mode={replayMode}
              symbol={activeCell.symbol}
              market={activeMarketDef}
              candles={replayCandles}
              cutIndex={replayCutIndex}
              startIndex={replayStartIndex}
              currentIndex={replayCurrentIndex}
              isPlaying={replayIsPlaying}
              speed={replaySpeed}
              pauseOnFill={replayPauseOnFill}
              orderSize={replayOrderSize}
              position={replayPosition}
              closedPnl={replayClosedPnl}
              openPnl={replayOpenPnl}
              onStartHere={handleStartReplayHere}
              onCancelSelect={handleExitReplay}
              onJumpToStart={() => {
                setReplayIsPlaying(false);
                setReplayCurrentIndex(replayStartIndex);
              }}
              onStepBack={handleStepReplayBack}
              onTogglePlay={() => setReplayIsPlaying((p) => !p)}
              onStepForward={handleStepReplayForward}
              onChangeSpeed={setReplaySpeed}
              onTogglePauseOnFill={() => setReplayPauseOnFill((v) => !v)}
              onScrubToIndex={(idx) => {
                setReplayIsPlaying(false);
                setReplayCurrentIndex(Math.max(1, Math.min(replayCandles.length - 1, idx)));
              }}
              onChangeOrderSize={setReplayOrderSize}
              onPlaceReplayOrder={handlePlaceReplayOrder}
              onCloseReplayPosition={handleCloseReplayPosition}
              onExitReplay={handleExitReplay}
            />
          ) : (
            <BottomDrawer
              activeRange={activeRange}
              priceScaleMode={priceScaleMode}
              feedSourceLabel={feedSourceLabel}
              isRefreshing={isRefreshing}
              onRefreshData={handleRefreshData}
              onSelectRange={(preset) => {
                setActiveRange(preset.id);
                handleChangeTimeframe(preset.timeframe);
                setRangeBarsSignal({ bars: preset.bars, nonce: Date.now() });
              }}
              onChangePriceScale={setPriceScaleMode}
              onAutoFit={() => setAutoFitSignal((n) => n + 1)}
            />
          )}
        </div>

        {/* 4. Right Sliding Utility Drawer & Icon Rail */}
        <RightPanels
          activeTab={rightTab}
          onSelectTab={setRightTab}
          activeCell={activeCell}
          activeCandles={activeCandles}
          tickers={tickers}
          extraMarkets={customMarkets}
          liveOrderBook={liveOrderBook}
          tickCount={tickCount}
          alerts={alerts}
          onSelectSymbol={handleSelectSymbol}
          onOpenSearch={() => setSearchOpen(true)}
          onAddAlert={(symbol, condition, price, note) => {
            setAlerts((prev) => [
              {
                id: `al-${Date.now()}`,
                symbol,
                condition,
                price,
                note,
                active: true,
                createdAt: Date.now(),
              },
              ...prev,
            ]);
            pushToast({
              title: `Alert Set · ${symbol}`,
              description: `Trigger when price crosses ${condition} ${price}`,
              tone: "gold",
            });
          }}
          onDeleteAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
          onToggleDrawingVisibility={(id) => {
            const target = activeCell.drawings.find((d) => d.id === id);
            if (target) handleUpdateDrawing(activeCell.id, id, { visible: !target.visible }, true);
          }}
          onDeleteDrawing={(id) => handleDeleteDrawing(activeCell.id, id)}
          onToggleIndicator={handleToggleIndicator}
        />
      </div>

      {/* 4b. Mobile Bottom Navigation Bar (< md only) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden h-[54px] shrink-0 bg-tv-surface border-t border-tv-border grid grid-cols-5 items-center z-30 select-none"
      >
        <button
          type="button"
          onClick={() => {
            setRightTab(null);
            setMobileDrawOpen(false);
          }}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition ${
            !rightTab && !mobileDrawOpen
              ? "text-tv-fg"
              : "text-tv-fg-muted hover:text-tv-fg-secondary"
          }`}
        >
          <CandlestickChart className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Chart</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileDrawOpen(false);
            setRightTab((prev) => (prev === "watchlist" ? null : "watchlist"));
          }}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition ${
            rightTab === "watchlist"
              ? "text-tv-fg"
              : "text-tv-fg-muted hover:text-tv-fg-secondary"
          }`}
        >
          <ListFilter className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Markets</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRightTab(null);
            setMobileDrawOpen((v) => !v);
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition ${
            mobileDrawOpen || activeTool !== "cursor"
              ? "text-tv-fg"
              : "text-tv-fg-muted hover:text-tv-fg-secondary"
          }`}
        >
          <PenTool className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Draw</span>
          {activeTool !== "cursor" && (
            <span className="absolute top-1.5 right-[28%] w-1.5 h-1.5 rounded-full bg-tv-up" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileDrawOpen(false);
            setRightTab((prev) => (prev === "orderflow" ? null : "orderflow"));
          }}
          className={`flex flex-col items-center justify-center gap-0.5 h-full transition ${
            rightTab === "orderflow"
              ? "text-tv-fg"
              : "text-tv-fg-muted hover:text-tv-fg-secondary"
          }`}
        >
          <BarChart2 className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Depth</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileDrawOpen(false);
            setRightTab((prev) => (prev === "alerts" ? null : "alerts"));
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition ${
            rightTab === "alerts"
              ? "text-tv-fg"
              : "text-tv-fg-muted hover:text-tv-fg-secondary"
          }`}
        >
          <Bell className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-medium leading-none">Alerts</span>
          {alerts.filter((a) => a.active).length > 0 && (
            <span className="absolute top-1.5 right-[24%] min-w-[14px] h-[14px] px-1 rounded-full bg-tv-fg text-tv-bg text-[9px] font-bold flex items-center justify-center">
              {alerts.filter((a) => a.active).length}
            </span>
          )}
        </button>
      </nav>

      {/* 5. Real-Time Global Symbol Search Modal (Ctrl/Cmd+K) */}
      <SymbolSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        tickers={tickers}
        activeSymbol={activeCell.symbol}
        watchlistSymbols={[
          ...GOLD_MARKETS.map((m) => m.symbol),
          ...customMarkets.map((m) => m.symbol),
        ]}
        onSelectSymbol={handleSelectSearchedSymbol}
        onAddToWatchlist={handleAddSearchedToWatchlist}
      />

      {/* 5b. Vela-Style Indicators Library Modal */}
      <IndicatorsModal
        open={indicatorsOpen}
        indicators={activeCell.indicators}
        customScripts={customScripts}
        onToggleIndicator={handleToggleIndicator}
        onOpenIndicatorSettings={(key) => setSettingsIndicatorKey(key)}
        onPutPineScript={handleSaveAndApplyPineScript}
        onToggleCustomScript={handleToggleCustomScript}
        onDeleteCustomScript={handleDeleteCustomScript}
        onClose={() => setIndicatorsOpen(false)}
      />

      {/* 5c. Vela-Style Indicator Settings Modal (Inputs, Reset defaults, Cancel, OK) */}
      <IndicatorSettingsModal
        indicatorKey={settingsIndicatorKey}
        settings={indicatorSettings}
        onSave={(next) => {
          setIndicatorSettings(next);
          pushToast({
            title: "Indicator Settings Saved",
            description: "Updated parameters applied to live chart",
            tone: "up",
          });
        }}
        onClose={() => setSettingsIndicatorKey(null)}
      />

      <CandleSettingsModal
        open={candleSettingsOpen}
        settings={candleSettings}
        onSave={(next) => {
          setCandleSettings(next);
          setCandleSettingsOpen(false);
          pushToast({
            title: "Candle Settings Saved",
            description: "Colors, precision and timezone applied to the chart",
            tone: "up",
          });
        }}
        onClose={() => setCandleSettingsOpen(false)}
      />

      {/* 6. Floating Toast Notifications */}
      <div className="fixed bottom-[64px] right-3 md:bottom-10 md:right-14 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="tv-popover pointer-events-auto min-w-[250px] max-w-[320px] rounded-lg px-3 py-2.5 flex items-start gap-2.5"
          >
            {t.tone === "up" && <CheckCircle2 className="w-4 h-4 text-tv-up shrink-0 mt-0.5" />}
            {t.tone === "down" && (
              <AlertTriangle className="w-4 h-4 text-tv-down shrink-0 mt-0.5" />
            )}
            {(t.tone === "gold" || t.tone === "accent") && (
              <Bell className="w-4 h-4 text-tv-fg shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="text-[12px] font-semibold text-tv-fg">{t.title}</div>
              {t.description && (
                <div className="text-[11px] text-tv-fg-secondary mt-0.5">{t.description}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
