"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CustomPineScript, IndicatorConfig } from "@/types/trading";
import {
  ALL_VELA_CATALOG_ITEMS,
  VELA_BASIC_INDICATORS,
  VELA_CONCEPTS,
  VELA_FAMILIES,
  VELA_LIBRARY_SCRIPTS,
  VELA_ORDER_FLOW,
  VELA_TOOLKITS,
  VelaCatalogItem,
  VelaPreviewTheme,
  VelaSection,
} from "@/lib/velaIndicatorsCatalog";
import {
  Search,
  X,
  Star,
  User,
  Download,
  TrendingUp,
  BarChart2,
  Compass,
  Gem,
  LayoutGrid,
  Layers,
  Activity,
  Waves,
  Target,
  Clock,
  Shield,
  SlidersHorizontal,
  Info,
  Check,
  Shuffle,
  Code2,
  Pencil,
  Trash2,
  Settings,
  Sparkles,
  Cpu,
  Gauge,
  Compass as CompassIcon,
  Shapes,
  Binary,
  Flame,
  CheckCircle2,
} from "lucide-react";

interface IndicatorsModalProps {
  open: boolean;
  indicators: IndicatorConfig;
  customScripts?: CustomPineScript[];
  onToggleIndicator: (key: keyof IndicatorConfig) => void;
  onOpenIndicatorSettings?: (key: keyof IndicatorConfig) => void;
  onPutPineScript?: (code: string, existingId?: string) => void;
  onToggleCustomScript?: (id: string) => void;
  onDeleteCustomScript?: (id: string) => void;
  onClose: () => void;
}

const DEFAULT_PINE_STARTER = `//@version=6
indicator("My script", overlay = true)
`;

const PINE_PRESETS: { label: string; code: string }[] = [
  {
    label: "EMA 9/21 Crossover",
    code: `//@version=6
indicator("EMA 9/21 Crossover", overlay = true)
fast = ta.ema(close, 9)
slow = ta.ema(close, 21)
plot(fast, title="EMA 9", color=#22d3ee, linewidth=2)
plot(slow, title="EMA 21", color=#a855f7, linewidth=2)
plotshape(ta.crossover(fast, slow), title="BUY", style=shape.triangleup, location=location.belowbar, color=#089981)
plotshape(ta.crossunder(fast, slow), title="SELL", style=shape.triangledown, location=location.abovebar, color=#f23645)`,
  },
  {
    label: "SMA 50 + 200 Golden Cross",
    code: `//@version=6
indicator("Golden Cross SMA", overlay = true)
s50 = ta.sma(close, 50)
s200 = ta.sma(close, 200)
plot(s50, title="SMA 50", color=#f59e0b, linewidth=2)
plot(s200, title="SMA 200", color=#e4e4e7, linewidth=2)`,
  },
  {
    label: "Bollinger Basis + Bands",
    code: `//@version=6
indicator("Custom Bollinger", overlay = true)
[mid, up, lo] = ta.bb(close, 20, 2)
plot(up, title="Upper", color=#38bdf8, linewidth=1)
plot(mid, title="Basis", color=#94a3b8, linewidth=1)
plot(lo, title="Lower", color=#38bdf8, linewidth=1)`,
  },
];

const FAMILY_ICON: Record<string, React.ReactNode> = {
  Trend: <TrendingUp className="w-3.5 h-3.5" />,
  Momentum: <Activity className="w-3.5 h-3.5" />,
  Volatility: <Waves className="w-3.5 h-3.5" />,
  "Volume & Flow": <BarChart2 className="w-3.5 h-3.5" />,
  Structure: <Target className="w-3.5 h-3.5" />,
  "SMC / ICT": <SlidersHorizontal className="w-3.5 h-3.5" />,
  Wyckoff: <CompassIcon className="w-3.5 h-3.5" />,
  "Elliott & Harmonics": <Sparkles className="w-3.5 h-3.5" />,
  Patterns: <Shapes className="w-3.5 h-3.5" />,
  Levels: <Layers className="w-3.5 h-3.5" />,
  Statistics: <Binary className="w-3.5 h-3.5" />,
  "Machine Learning": <Cpu className="w-3.5 h-3.5" />,
  "Time & Sessions": <Clock className="w-3.5 h-3.5" />,
  "Sentiment & Breadth": <Gauge className="w-3.5 h-3.5" />,
  "Risk & Exits": <Shield className="w-3.5 h-3.5" />,
  Meta: <Flame className="w-3.5 h-3.5" />,
  Validation: <CheckCircle2 className="w-3.5 h-3.5" />,
};

const IndicatorPreviewArtwork: React.FC<{ theme?: VelaPreviewTheme; tall?: boolean }> = ({
  theme = "price-action-concepts",
  tall = false,
}) => {
  const hCls = tall ? "h-[188px]" : "h-[120px]";

  if (theme === "ny-opens") {
    return (
      <div className={`relative w-full ${hCls} bg-[#f3f5f9] overflow-hidden select-none`}>
        <svg viewBox="0 0 320 180" className="w-full h-full" preserveAspectRatio="none">
          <rect x="0" y="0" width="60" height="180" fill="rgba(99, 102, 241, 0.11)" />
          <line x1="0" y1="36" x2="320" y2="36" stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3 3" />
          <line x1="0" y1="74" x2="320" y2="74" stroke="#94a3b8" strokeWidth="1" />
          <line x1="0" y1="116" x2="320" y2="116" stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3 3" />
          <line x1="0" y1="156" x2="320" y2="156" stroke="#cbd5e1" strokeWidth="0.9" />
          {[
            [18, 92, 114, 0], [28, 72, 98, 1], [38, 86, 108, 0], [48, 96, 128, 0],
            [62, 116, 138, 0], [72, 122, 148, 0], [82, 132, 152, 0], [92, 126, 142, 1],
            [102, 108, 132, 1], [112, 86, 114, 1], [122, 62, 92, 1], [132, 34, 68, 1],
            [144, 18, 46, 1], [156, 14, 34, 0], [168, 22, 42, 0], [180, 32, 56, 0],
            [192, 48, 76, 0], [204, 64, 88, 0],
          ].map(([x, hi, lo, up], i) => (
            <g key={i}>
              <line x1={x} y1={hi - 8} x2={x} y2={lo + 8} stroke={up ? "#38bdf8" : "#111827"} strokeWidth="1.4" />
              <rect x={x - 3} y={hi} width="6" height={Math.max(8, lo - hi)} fill={up ? "#60a5fa" : "#111827"} rx="1" />
            </g>
          ))}
          <text x="272" y="34" fill="#64748b" fontSize="8" fontFamily="monospace">8:30  74%</text>
          <text x="272" y="72" fill="#475569" fontSize="8" fontFamily="monospace">10:00</text>
          <text x="272" y="114" fill="#64748b" fontSize="8" fontFamily="monospace">9:30  78%</text>
          <text x="272" y="154" fill="#64748b" fontSize="8" fontFamily="monospace">Midnight</text>
        </svg>
      </div>
    );
  }

  if (theme === "oscillator-matrix" || theme === "order-flow-cvd" || theme === "macd" || theme === "rsi") {
    return (
      <div className={`relative w-full ${hCls} bg-[#101216] overflow-hidden select-none`}>
        <svg viewBox="0 0 320 180" className="w-full h-full" preserveAspectRatio="none">
          <line x1="0" y1="36" x2="320" y2="36" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          <line x1="0" y1="90" x2="320" y2="90" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
          <line x1="0" y1="144" x2="320" y2="144" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
          {/* Smart Money Flow Cloud */}
          <path
            d="M 0 90 Q 45 48, 92 64 T 175 126 T 258 46 T 320 72 L 320 90 L 0 90 Z"
            fill={theme === "order-flow-cvd" ? "rgba(8,153,129,0.28)" : "rgba(16,185,129,0.22)"}
          />
          <path
            d="M 122 90 Q 158 148, 206 136 T 236 90 Z"
            fill="rgba(242,54,69,0.25)"
          />
          {/* HyperWave + Signal */}
          <path
            d="M 0 112 C 38 72, 62 32, 96 42 C 130 52, 146 146, 184 140 C 222 134, 240 28, 276 42 C 296 50, 308 66, 320 58"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.2"
          />
          <path
            d="M 0 106 C 42 78, 68 42, 100 50 C 134 58, 152 136, 190 132 C 226 128, 246 40, 282 50 C 300 56, 310 68, 320 64"
            fill="none"
            stroke="#f472b6"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle cx="182" cy="142" r="4.5" fill="#10b981" />
          <circle cx="274" cy="40" r="4.5" fill="#f23645" />
          <text x="12" y="22" fill="#9ca3af" fontSize="9" fontFamily="monospace">
            {theme === "oscillator-matrix"
              ? "Oscillator Matrix™ · HyperWave & SMF"
              : theme === "order-flow-cvd"
              ? "CVD · Delta Flow"
              : theme === "macd"
              ? "MACD (12, 26, 9)"
              : "RSI (14)"}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${hCls} bg-[#101216] overflow-hidden select-none`}>
      <svg viewBox="0 0 320 180" className="w-full h-full" preserveAspectRatio="none">
        {/* Subtle grid */}
        <line x1="0" y1="45" x2="320" y2="45" stroke="rgba(255,255,255,0.05)" />
        <line x1="0" y1="90" x2="320" y2="90" stroke="rgba(255,255,255,0.05)" />
        <line x1="0" y1="135" x2="320" y2="135" stroke="rgba(255,255,255,0.05)" />

        {theme === "price-action-concepts" && (
          <>
            <rect x="28" y="114" width="142" height="24" fill="rgba(8,153,129,0.22)" stroke="rgba(8,153,129,0.65)" strokeWidth="1" />
            <text x="164" y="129" textAnchor="end" fill="#34d399" fontSize="8.5" fontFamily="monospace">64.84K (49%)</text>
            <rect x="184" y="24" width="122" height="22" fill="rgba(242,54,69,0.2)" stroke="rgba(242,54,69,0.65)" strokeWidth="1" />
            <text x="300" y="38" textAnchor="end" fill="#fb7185" fontSize="8.5" fontFamily="monospace">32.11K (25%)</text>
            <line x1="72" y1="74" x2="178" y2="74" stroke="#10b981" strokeWidth="1.2" strokeDasharray="3 2" />
            <text x="125" y="70" textAnchor="middle" fill="#10b981" fontSize="8.5" fontWeight="700">CHoCH+</text>
            <line x1="176" y1="54" x2="262" y2="54" stroke="#10b981" strokeWidth="1.2" />
            <text x="219" y="50" textAnchor="middle" fill="#10b981" fontSize="8.5" fontWeight="700">BOS</text>
          </>
        )}

        {theme === "ms-fib-quarters" && (
          <>
            <rect x="0" y="22" width="320" height="32" fill="rgba(242,54,69,0.08)" />
            <rect x="0" y="120" width="320" height="34" fill="rgba(8,153,129,0.08)" />
            <line x1="0" y1="22" x2="320" y2="22" stroke="rgba(242,54,69,0.55)" strokeWidth="1" />
            <line x1="0" y1="88" x2="320" y2="88" stroke="rgba(148,163,184,0.45)" strokeWidth="1" strokeDasharray="4 3" />
            <line x1="0" y1="154" x2="320" y2="154" stroke="rgba(8,153,129,0.55)" strokeWidth="1" />
            <text x="296" y="20" textAnchor="end" fill="#fb7185" fontSize="8" fontFamily="monospace">100%</text>
            <text x="296" y="85" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">50% EQ</text>
            <text x="296" y="151" textAnchor="end" fill="#34d399" fontSize="8" fontFamily="monospace">0%</text>
            <text x="72" y="102" fill="#34d399" fontSize="8.5" fontWeight="700">CHoCH</text>
            <text x="192" y="48" fill="#34d399" fontSize="8.5" fontWeight="700">BOS</text>
          </>
        )}

        {theme === "choch-sweep" && (
          <>
            <rect x="148" y="24" width="66" height="68" fill="rgba(8,153,129,0.22)" stroke="rgba(8,153,129,0.6)" />
            <rect x="148" y="92" width="66" height="36" fill="rgba(242,54,69,0.22)" stroke="rgba(242,54,69,0.6)" />
            <line x1="54" y1="118" x2="148" y2="118" stroke="#10b981" strokeWidth="1.2" strokeDasharray="3 2" />
            <text x="100" y="113" textAnchor="middle" fill="#10b981" fontSize="8.5" fontWeight="700">CHoCH</text>
            <rect x="138" y="128" width="18" height="18" rx="4" fill="#089981" />
            <path d="M147 132 L152 140 L142 140 Z" fill="#fff" />
          </>
        )}

        {(theme === "signals-overlays" || theme === "supertrend" || theme === "ema" || theme === "bollinger") && (
          <>
            <path
              d="M 16 142 Q 72 132, 118 112 T 218 82 T 308 52 L 308 72 T 218 102 T 118 130 Q 72 148, 16 158 Z"
              fill="rgba(59,130,246,0.22)"
            />
            <path
              d="M 16 142 Q 72 132, 118 112 T 218 82 T 308 52"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="1.8"
            />
            <rect x="92" y="124" width="24" height="16" rx="4" fill="#089981" />
            <text x="104" y="135" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">▲+</text>
            <rect x="228" y="24" width="24" height="16" rx="4" fill="#f23645" />
            <text x="240" y="35" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">▼+</text>
          </>
        )}

        {theme === "volume-bubbles" && (
          <>
            <circle cx="94" cy="116" r="14" fill="rgba(8,153,129,0.34)" stroke="#10b981" strokeWidth="1.4" />
            <circle cx="166" cy="74" r="18" fill="rgba(8,153,129,0.38)" stroke="#10b981" strokeWidth="1.4" />
            <circle cx="242" cy="54" r="15" fill="rgba(242,54,69,0.38)" stroke="#f23645" strokeWidth="1.4" />
          </>
        )}

        {theme === "vrvp" && (
          <>
            {[28, 42, 56, 70, 84, 98, 112, 126, 140].map((y, idx) => {
              const w = [24, 38, 62, 86, 54, 40, 72, 48, 30][idx];
              const isPoc = idx === 3;
              return (
                <rect
                  key={y}
                  x={320 - w}
                  y={y}
                  width={w}
                  height="10"
                  fill={isPoc ? "rgba(245,158,11,0.72)" : "rgba(56,189,248,0.28)"}
                />
              );
            })}
          </>
        )}

        {/* Crisp candles */}
        {[
          [26, 98, 128, 0], [42, 112, 142, 0], [58, 122, 148, 0], [74, 118, 138, 1],
          [90, 96, 126, 1], [106, 84, 110, 1], [122, 92, 112, 0], [138, 72, 102, 1],
          [154, 58, 86, 1], [170, 64, 88, 0], [186, 48, 74, 1], [202, 34, 62, 1],
          [218, 44, 72, 0], [234, 38, 66, 1], [250, 52, 82, 0], [266, 68, 98, 0],
          [282, 58, 84, 1], [298, 46, 72, 1],
        ].map(([x, hi, lo, up], i) => (
          <g key={i}>
            <line
              x1={x}
              y1={hi - 10}
              x2={x}
              y2={lo + 10}
              stroke={up ? "#089981" : "#f23645"}
              strokeWidth="1.4"
            />
            <rect
              x={x - 3.5}
              y={hi}
              width="7"
              height={Math.max(8, lo - hi)}
              fill={up ? "#089981" : "#f23645"}
              rx="1"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};

export const IndicatorsModal: React.FC<IndicatorsModalProps> = ({
  open,
  indicators,
  customScripts = [],
  onToggleIndicator,
  onOpenIndicatorSettings,
  onPutPineScript,
  onToggleCustomScript,
  onDeleteCustomScript,
  onClose,
}) => {
  const [section, setSection] = useState<VelaSection>("discover");
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState<"newest" | "az">("newest");
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [selectedId, setSelectedId] = useState<string>("lib-ms-fib-quarters");
  const [openInfoCardId, setOpenInfoCardId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([
    "pac-toolkit",
    "so-toolkit",
    "osc-toolkit",
    "lib-choch-sweep",
    "lib-ms-fib-quarters",
  ]);
  const [pineCode, setPineCode] = useState<string>(DEFAULT_PINE_STARTER);
  const [editingScriptId, setEditingScriptId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Hydrate favorites from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("thview_trader_ind_favs_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("thview_trader_ind_favs_v1", JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    if (open) {
      if (typeof window !== "undefined" && window.innerWidth >= 768) {
        setTimeout(() => searchRef.current?.focus(), 30);
      }
    } else {
      setOpenInfoCardId(null);
    }
  }, [open]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const trimmedQuery = query.trim().toLowerCase();

  // Filtered list for list-based sections or global search
  const visibleItems = useMemo<VelaCatalogItem[]>(() => {
    if (trimmedQuery) {
      return ALL_VELA_CATALOG_ITEMS.filter(
        (it) =>
          it.name.toLowerCase().includes(trimmedQuery) ||
          (it.shortAlias && it.shortAlias.toLowerCase().includes(trimmedQuery)) ||
          it.family.toLowerCase().includes(trimmedQuery) ||
          it.group.toLowerCase().includes(trimmedQuery) ||
          it.description.toLowerCase().includes(trimmedQuery)
      );
    }

    if (section === "favorites") {
      return ALL_VELA_CATALOG_ITEMS.filter((it) => favorites.includes(it.id));
    }
    if (section === "toolkits") return VELA_TOOLKITS;
    if (section === "order-flow") return VELA_ORDER_FLOW;
    if (section === "basic") return VELA_BASIC_INDICATORS;
    if (section === "all-scripts") {
      const list = [...VELA_LIBRARY_SCRIPTS, ...VELA_TOOLKITS];
      if (sortMode === "az") return list.sort((a, b) => a.name.localeCompare(b.name));
      return list;
    }
    if (section.startsWith("family:")) {
      const fam = section.slice(7);
      return ALL_VELA_CATALOG_ITEMS.filter((it) => it.family === fam);
    }
    return VELA_LIBRARY_SCRIPTS;
  }, [trimmedQuery, section, favorites, sortMode]);

  const newReleases = useMemo(
    () => VELA_LIBRARY_SCRIPTS.filter((x) => x.isNewRelease),
    []
  );

  const moreToExplore = useMemo(() => {
    const base = VELA_LIBRARY_SCRIPTS.filter((x) => x.isMoreToExplore);
    if (shuffleSeed === 0) return base;
    const pool = VELA_LIBRARY_SCRIPTS.filter((x) => !x.isNewRelease);
    const out: VelaCatalogItem[] = [];
    for (let i = 0; i < 6; i++) {
      out.push(pool[(i * 3 + shuffleSeed * 5) % pool.length]);
    }
    return out;
  }, [shuffleSeed]);

  const selectedItem = useMemo<VelaCatalogItem | null>(() => {
    return (
      visibleItems.find((x) => x.id === selectedId) ??
      ALL_VELA_CATALOG_ITEMS.find((x) => x.id === selectedId) ??
      visibleItems[0] ??
      null
    );
  }, [visibleItems, selectedId]);

  // Keyboard shortcuts (Esc, Up/Down, Enter, Shift+Enter, F)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "TEXTAREA" || (tag === "INPUT" && e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Enter")) {
        return;
      }
      if (!visibleItems.length) return;
      const idx = visibleItems.findIndex((x) => x.id === selectedItem?.id);

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = visibleItems[(idx + 1 + visibleItems.length) % visibleItems.length];
        if (next) setSelectedId(next.id);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = visibleItems[(idx - 1 + visibleItems.length) % visibleItems.length];
        if (prev) setSelectedId(prev.id);
      } else if (e.key === "Enter" && selectedItem && section !== "bring-script") {
        e.preventDefault();
        onToggleIndicator(selectedItem.indicatorKey);
        if (!e.shiftKey) onClose();
      } else if ((e.key === "f" || e.key === "F") && selectedItem && tag !== "INPUT") {
        e.preventDefault();
        toggleFavorite(selectedItem.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, visibleItems, selectedItem, section, onToggleIndicator, onClose]);

  if (!open) return null;

  const showInspectorPane =
    !trimmedQuery
      ? section === "order-flow" ||
        section === "basic" ||
        section === "all-scripts" ||
        section === "favorites" ||
        section.startsWith("family:")
      : true;

  const groupedList = (() => {
    const map = new Map<string, VelaCatalogItem[]>();
    for (const item of visibleItems) {
      const grp = trimmedQuery ? item.family : item.group;
      const arr = map.get(grp) ?? [];
      arr.push(item);
      map.set(grp, arr);
    }
    return Array.from(map.entries());
  })();

  const handleCardAdd = (item: VelaCatalogItem, keepOpen = false) => {
    onToggleIndicator(item.indicatorKey);
    if (!keepOpen) {
      // Allow immediate visual confirmation; keep modal open on Shift or toggle smoothly
    }
  };

  const activeIndicatorCount = Object.values(indicators).filter(Boolean).length + customScripts.filter((s) => s.enabled).length;
  const isFamilySection = section.startsWith("family:");

  const MOBILE_PRIMARY_TABS: { id: VelaSection; label: string; count?: number }[] = [
    { id: "discover", label: "Discover" },
    { id: "toolkits", label: "Toolkits", count: 6 },
    { id: "order-flow", label: "Order flow", count: 17 },
    { id: "basic", label: "Basic", count: 111 },
    { id: "all-scripts", label: "All scripts" },
    { id: "concepts", label: "Concepts" },
    { id: "favorites", label: "Favorites", count: favorites.length || undefined },
    { id: "my-scripts", label: "My scripts", count: customScripts.length || undefined },
    { id: "bring-script", label: "Bring script" },
    { id: "family:SMC / ICT", label: "Families" },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/75 backdrop-blur-[3px] p-0 md:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[1060px] h-[94dvh] md:h-[min(86vh,720px)] bg-[#14151a] border-t md:border border-white/[0.12] rounded-t-[16px] md:rounded-[12px] shadow-[0_28px_80px_rgba(0,0,0,0.82)] flex flex-col overflow-hidden text-[#e6e8ef]">
        {/* Mobile grab handle */}
        <div className="md:hidden flex justify-center pt-2 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/[0.18]" />
        </div>

        {/* Top Bar (Stacked cleanly on mobile, inline on desktop) */}
        <div className="shrink-0 px-3.5 md:px-5 py-2.5 md:py-0 md:h-[58px] border-b border-white/[0.08] flex flex-col md:flex-row md:items-center gap-2.5 md:gap-4">
          <div className="flex items-center justify-between md:contents">
            <div className="flex items-center gap-2 shrink-0">
              <h2 className="text-[16px] font-semibold text-white tracking-[-0.01em]">
                Indicators
              </h2>
              <span className="md:hidden px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-medium text-emerald-300">
                {activeIndicatorCount} active
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Indicators"
              className="md:order-3 w-9 h-9 md:w-8 md:h-8 rounded-[8px] flex items-center justify-center text-[#9ca0ae] hover:text-white bg-white/[0.05] md:bg-transparent hover:bg-white/[0.09] transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="w-full md:flex-1 md:max-w-[660px] md:mx-auto relative md:order-2">
            <Search className="w-4 h-4 text-[#7c808d] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search indicators, concepts or aliases"
              className="w-full h-[40px] md:h-[38px] pl-10 pr-9 rounded-[9px] bg-[#1a1b21] border border-white/[0.14] focus:border-white/[0.34] text-[14px] md:text-[13.5px] text-white placeholder:text-[#7c808d] outline-none transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-[#8b8f9c] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Horizontal Category Pill Bar (< md only) */}
        {!trimmedQuery && (
          <div className="md:hidden shrink-0 border-b border-white/[0.08] bg-[#121318]">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2">
              {MOBILE_PRIMARY_TABS.map((tab) => {
                const isActive =
                  tab.id.startsWith("family:") ? isFamilySection : section === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSection(tab.id)}
                    className={`shrink-0 h-[32px] px-3 rounded-full text-[12.5px] font-medium flex items-center gap-1.5 transition ${
                      isActive
                        ? "bg-white text-[#111216] font-semibold"
                        : "bg-[#1a1b22] text-[#a6aab8] border border-white/[0.08] active:bg-white/[0.12]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={`text-[10.5px] font-mono ${
                          isActive ? "text-[#111216]/70" : "text-[#7c808d]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {isFamilySection && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 pb-2">
                {VELA_FAMILIES.map((fam) => {
                  const famId = `family:${fam.id}` as VelaSection;
                  const active = section === famId;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => setSection(famId)}
                      className={`shrink-0 h-[27px] px-2.5 rounded-[7px] text-[11.5px] flex items-center gap-1.5 transition ${
                        active
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/45 font-medium"
                          : "bg-white/[0.04] text-[#9ca0ae] border border-white/[0.06]"
                      }`}
                    >
                      <span>{fam.label}</span>
                      <span className="text-[10px] font-mono opacity-75">{fam.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Body: Left Sidebar (md+) + Full-Width Mobile/Desktop Content + Optional Desktop Right Inspector */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Left Navigation Sidebar (Desktop & Tablet md+ only) */}
          <aside className="hidden md:block w-[202px] shrink-0 border-r border-white/[0.08] bg-[#121318] overflow-y-auto px-2.5 py-3 space-y-4">
            {/* YOURS */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6d717f]">
                Yours
              </div>
              <div className="space-y-0.5">
                {[
                  { id: "favorites" as VelaSection, label: "Favorites", icon: <Star className="w-3.5 h-3.5" />, count: favorites.length || undefined },
                  { id: "my-scripts" as VelaSection, label: "My scripts", icon: <User className="w-3.5 h-3.5" />, count: customScripts.length || undefined },
                  { id: "bring-script" as VelaSection, label: "Bring a script", icon: <Download className="w-3.5 h-3.5" /> },
                ].map((nav) => {
                  const active = !trimmedQuery && section === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSection(nav.id);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-[7px] text-[12.5px] flex items-center justify-between transition ${
                        active
                          ? "bg-white/[0.09] text-white font-medium"
                          : "text-[#a6aab8] hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {nav.icon}
                        <span className="truncate">{nav.label}</span>
                      </span>
                      {nav.count !== undefined && (
                        <span className="text-[11px] font-mono text-[#7c808d]">{nav.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* BUILT-IN */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6d717f]">
                Built-in
              </div>
              <div className="space-y-0.5">
                {[
                  { id: "basic" as VelaSection, label: "Basic", icon: <TrendingUp className="w-3.5 h-3.5" />, count: 111 },
                  { id: "order-flow" as VelaSection, label: "Order flow", icon: <BarChart2 className="w-3.5 h-3.5" />, count: 17 },
                ].map((nav) => {
                  const active = !trimmedQuery && section === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSection(nav.id);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-[7px] text-[12.5px] flex items-center justify-between transition ${
                        active
                          ? "bg-white/[0.09] text-white font-medium"
                          : "text-[#a6aab8] hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {nav.icon}
                        <span className="truncate">{nav.label}</span>
                      </span>
                      <span className="text-[11px] font-mono text-[#7c808d]">{nav.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* LIBRARY */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6d717f]">
                Library
              </div>
              <div className="space-y-0.5">
                {[
                  { id: "discover" as VelaSection, label: "Discover", icon: <Compass className="w-3.5 h-3.5" /> },
                  { id: "toolkits" as VelaSection, label: "Toolkits", icon: <Gem className="w-3.5 h-3.5" />, count: 6 },
                  { id: "all-scripts" as VelaSection, label: "All scripts", icon: <LayoutGrid className="w-3.5 h-3.5" />, count: 811 },
                  { id: "concepts" as VelaSection, label: "Concepts", icon: <Layers className="w-3.5 h-3.5" />, count: 853 },
                ].map((nav) => {
                  const active = !trimmedQuery && section === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSection(nav.id);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-[7px] text-[12.5px] flex items-center justify-between transition ${
                        active
                          ? "bg-white/[0.09] text-white font-medium"
                          : "text-[#a6aab8] hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {nav.icon}
                        <span className="truncate">{nav.label}</span>
                      </span>
                      {nav.count !== undefined && (
                        <span className="text-[11px] font-mono text-[#7c808d]">{nav.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FAMILIES (All 17 real Vela families) */}
            <div>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6d717f]">
                Families
              </div>
              <div className="space-y-0.5">
                {VELA_FAMILIES.map((fam) => {
                  const secId = `family:${fam.id}` as VelaSection;
                  const active = !trimmedQuery && section === secId;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setSection(secId);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-[7px] text-[12.5px] flex items-center justify-between transition ${
                        active
                          ? "bg-white/[0.09] text-white font-medium"
                          : "text-[#a6aab8] hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {FAMILY_ICON[fam.id] ?? <TrendingUp className="w-3.5 h-3.5" />}
                        <span className="truncate">{fam.label}</span>
                      </span>
                      <span className="text-[11px] font-mono text-[#7c808d]">{fam.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main Content Pane */}
          <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5">
            {/* BRING A SCRIPT */}
            {!trimmedQuery && section === "bring-script" && (
              <div className="max-w-[660px] space-y-4">
                <div>
                  <h3 className="text-[17px] font-semibold text-white">Bring a script</h3>
                  <p className="text-[13px] text-[#9ca0ae] mt-1">
                    In TradingView, open your script in the Pine Editor, select all and copy. Paste it here.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#7c808d] mr-1">Quick examples:</span>
                  {PINE_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setPineCode(p.code);
                        setEditingScriptId(null);
                      }}
                      className="px-2.5 py-1 rounded-[6px] bg-[#1b1c22] border border-white/[0.1] hover:border-white/[0.25] text-[11.5px] text-[#cfd3de] hover:text-white transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] text-[#a6aab8] font-medium block">Pine Script®</label>
                  <textarea
                    value={pineCode}
                    onChange={(e) => setPineCode(e.target.value)}
                    rows={12}
                    spellCheck={false}
                    className="w-full rounded-[9px] bg-[#191a20] border border-white/[0.14] focus:border-white/[0.34] p-3.5 text-[13px] font-mono text-[#e8eaf2] outline-none resize-y leading-relaxed"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!pineCode.trim() || !onPutPineScript) return;
                      onPutPineScript(pineCode, editingScriptId ?? undefined);
                      setEditingScriptId(null);
                      setSection("my-scripts");
                    }}
                    className="h-[38px] px-5 rounded-[8px] bg-white hover:bg-[#e5e7ef] text-[#111216] text-[13.5px] font-semibold transition"
                  >
                    {editingScriptId ? "Save & update on chart" : "Put it on the chart"}
                  </button>
                  {editingScriptId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingScriptId(null);
                        setPineCode(DEFAULT_PINE_STARTER);
                      }}
                      className="h-[38px] px-4 rounded-[8px] border border-white/[0.14] text-[13px] text-[#cfd3de] hover:text-white"
                    >
                      Cancel edit
                    </button>
                  )}
                </div>

                <p className="text-[12px] text-[#7c808d] leading-relaxed pt-1">
                  Open-source scripts keep their licence and their author&apos;s credit. Protected and invite-only scripts stay with their authors, since only they can see the code.
                </p>
              </div>
            )}

            {/* MY SCRIPTS */}
            {!trimmedQuery && section === "my-scripts" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-semibold text-white">My scripts</h3>
                    <p className="text-[12.5px] text-[#8b8f9c] mt-0.5">
                      Custom Pine Script® indicators saved in your workspace.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingScriptId(null);
                      setPineCode(DEFAULT_PINE_STARTER);
                      setSection("bring-script");
                    }}
                    className="h-[34px] px-3.5 rounded-[7px] bg-white text-[#111216] text-[12.5px] font-semibold hover:bg-[#e5e7ef] transition"
                  >
                    + Bring a script
                  </button>
                </div>

                {customScripts.length === 0 ? (
                  <div className="rounded-[10px] border border-white/[0.08] bg-[#18191f] p-8 text-center space-y-2">
                    <Code2 className="w-7 h-7 text-[#6d717f] mx-auto" />
                    <div className="text-[14px] font-medium text-white">No custom scripts yet</div>
                    <p className="text-[12.5px] text-[#8b8f9c]">
                      Paste any TradingView Pine Script® in <strong className="text-white">Bring a script</strong> to plot it live on the chart.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {customScripts.map((sc) => (
                      <div
                        key={sc.id}
                        className="rounded-[9px] border border-white/[0.09] bg-[#18191f] px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[13.5px] font-semibold text-white truncate">{sc.name}</span>
                            <span className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[10px] font-mono text-[#a6aab8]">
                              v{sc.version}
                            </span>
                            {sc.enabled && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-medium">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[11.5px] text-[#7c808d] font-mono truncate mt-0.5">
                            {sc.overlay ? "Overlay on chart" : "Lower pane"} · {sc.code.split("\n").length} lines
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleCustomScript?.(sc.id)}
                            className={`h-[30px] px-3 rounded-[6px] text-[12px] font-medium transition ${
                              sc.enabled
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                                : "bg-white/[0.08] text-white hover:bg-white/[0.14]"
                            }`}
                          >
                            {sc.enabled ? "On chart" : "Apply"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingScriptId(sc.id);
                              setPineCode(sc.code);
                              setSection("bring-script");
                            }}
                            title="Edit source"
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#9ca0ae] hover:text-white hover:bg-white/[0.08]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomScript?.(sc.id)}
                            title="Delete script"
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#9ca0ae] hover:text-rose-400 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DISCOVER (Exact Vela Layout: New releases + More to explore) */}
            {!trimmedQuery && section === "discover" && (
              <div className="space-y-6">
                {/* New releases */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[15px] font-semibold text-white">New releases</h3>
                    <button
                      type="button"
                      onClick={() => setSection("all-scripts")}
                      className="text-[12.5px] text-[#9ca0ae] hover:text-white transition"
                    >
                      See all
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {newReleases.map((item) => {
                      const active = !!indicators[item.indicatorKey];
                      const isFav = favorites.includes(item.id);
                      const infoOpen = openInfoCardId === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleCardAdd(item)}
                          className={`group relative rounded-[10px] border overflow-hidden cursor-pointer transition bg-[#17181e] ${
                            active
                              ? "border-emerald-500/60 ring-1 ring-emerald-500/25"
                              : "border-white/[0.1] hover:border-white/[0.24]"
                          }`}
                        >
                          {/* Top-right (i) + Star */}
                          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
                            <button
                              type="button"
                              title="Indicator description"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenInfoCardId(infoOpen ? null : item.id);
                              }}
                              className="w-7 h-7 rounded-[6px] bg-black/65 hover:bg-black/85 border border-white/[0.14] flex items-center justify-center text-white/90 transition"
                            >
                              <Info className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title={isFav ? "Remove favorite" : "Favorite"}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(item.id);
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-black/65 hover:bg-black/85 border border-white/[0.14] flex items-center justify-center transition ${
                                isFav ? "text-amber-400" : "text-white/85"
                              }`}
                            >
                              <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                            </button>
                          </div>

                          <IndicatorPreviewArtwork theme={item.preview} tall />

                          {infoOpen && (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenInfoCardId(null);
                              }}
                              className="absolute inset-0 z-10 bg-[#121318]/95 p-4 pt-11 flex flex-col justify-between"
                            >
                              <div className="space-y-1.5">
                                <div className="text-[13.5px] font-semibold text-white">{item.name}</div>
                                <p className="text-[12px] text-[#c5c9d6] leading-relaxed">{item.description}</p>
                              </div>
                              <div className="text-[11px] text-[#7c808d]">Click anywhere to close info</div>
                            </div>
                          )}

                          <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                            <div>
                              <div className="text-[11px] text-[#8b8f9c]">New</div>
                              <div className="text-[14px] font-semibold text-white mt-0.5">{item.name}</div>
                              <div className="text-[11.5px] text-[#8b8f9c] mt-0.5">
                                {item.family} · {item.date}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {active && onOpenIndicatorSettings && (
                                <button
                                  type="button"
                                  title={`${item.name} Settings`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onClose();
                                    onOpenIndicatorSettings(item.indicatorKey);
                                  }}
                                  className="w-7 h-7 rounded-[6px] bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-[#d1d5e0]"
                                >
                                  <Settings className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {active && (
                                <span className="px-2 py-0.5 rounded-[5px] bg-emerald-500/20 text-emerald-300 text-[11px] font-medium flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Active
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* More to explore (Real 6 Vela scripts + Shuffle) */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[15px] font-semibold text-white">More to explore</h3>
                    <button
                      type="button"
                      onClick={() => setShuffleSeed((s) => s + 1)}
                      className="flex items-center gap-1.5 text-[12px] text-[#9ca0ae] hover:text-white transition px-2.5 py-1 rounded-[6px] hover:bg-white/[0.06]"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Shuffle
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {moreToExplore.map((item) => {
                      const active = !!indicators[item.indicatorKey];
                      const isFav = favorites.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleCardAdd(item)}
                          className={`rounded-[9px] border p-3 cursor-pointer transition bg-[#17181e] flex flex-col justify-between gap-2 ${
                            active
                              ? "border-emerald-500/55 bg-emerald-500/[0.04]"
                              : "border-white/[0.09] hover:border-white/[0.22]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-[13px] font-semibold text-white leading-snug">{item.name}</div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(item.id);
                              }}
                              className={`shrink-0 ${isFav ? "text-amber-400" : "text-[#6d717f] hover:text-white"}`}
                            >
                              <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                            </button>
                          </div>
                          <p className="text-[11.5px] text-[#8b8f9c] line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                          <div className="flex items-center justify-between text-[11px] text-[#7c808d] pt-1">
                            <span>
                              {item.family} · {item.date}
                            </span>
                            {active && <span className="text-emerald-400 font-medium">On chart</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TOOLKITS (Exact 6 Real LuxAlgo® Toolkits: 3 Indicator + 3 Backtesting Strategy) */}
            {!trimmedQuery && section === "toolkits" && (
              <div className="space-y-6">
                {(["Indicator toolkits", "Backtesting toolkits"] as const).map((grp) => {
                  const groupItems = VELA_TOOLKITS.filter((t) => t.group === grp);
                  return (
                    <div key={grp}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[15px] font-semibold text-white">{grp}</h3>
                        <span className="text-[11.5px] text-[#7c808d]">{groupItems.length} toolkits</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {groupItems.map((item) => {
                          const active = !!indicators[item.indicatorKey];
                          const isFav = favorites.includes(item.id);
                          return (
                            <div
                              key={item.id}
                              onClick={() => handleCardAdd(item)}
                              className={`rounded-[10px] border overflow-hidden cursor-pointer transition bg-[#17181e] flex flex-col ${
                                active
                                  ? "border-emerald-500/60 ring-1 ring-emerald-500/20"
                                  : "border-white/[0.1] hover:border-white/[0.24]"
                              }`}
                            >
                              <div className="relative">
                                <IndicatorPreviewArtwork theme={item.preview} />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFavorite(item.id);
                                  }}
                                  className={`absolute top-2 right-2 w-7 h-7 rounded-[6px] bg-black/65 border border-white/[0.14] flex items-center justify-center ${
                                    isFav ? "text-amber-400" : "text-white/80 hover:text-white"
                                  }`}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                                </button>
                                {item.badge === "Strategy" && (
                                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[5px] bg-[#1e293b]/90 border border-sky-400/35 text-sky-300 text-[10px] font-semibold">
                                    Strategy
                                  </span>
                                )}
                              </div>
                              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                                <div>
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-[13.5px] font-semibold text-white">{item.name}</div>
                                  </div>
                                  <div className="text-[11px] text-[#7c808d] mt-0.5">
                                    {item.shortAlias} · {item.date}
                                  </div>
                                  <p className="text-[11.5px] text-[#9ca0ae] mt-2 line-clamp-3 leading-relaxed">
                                    {item.description}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                  <span
                                    className={`text-[11.5px] font-medium ${
                                      active ? "text-emerald-400" : "text-[#cfd3de]"
                                    }`}
                                  >
                                    {active ? "✓ Added to chart" : "+ Add to chart"}
                                  </span>
                                  {active && onOpenIndicatorSettings && (
                                    <button
                                      type="button"
                                      title={`${item.name} Settings`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onClose();
                                        onOpenIndicatorSettings(item.indicatorKey);
                                      }}
                                      className="p-1 rounded hover:bg-white/[0.1] text-[#a6aab8] hover:text-white"
                                    >
                                      <Settings className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* CONCEPTS (Real 853 Vela Concepts Catalog) */}
            {!trimmedQuery && section === "concepts" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[15px] font-semibold text-white">Concepts</h3>
                    <p className="text-[12px] text-[#8b8f9c]">
                      Core Vela price action, liquidity, order flow, and quantitative trading concepts.
                    </p>
                  </div>
                  <span className="text-[11.5px] font-mono text-[#7c808d]">853 concepts</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {VELA_CONCEPTS.map((con) => {
                    const active = !!indicators[con.indicatorKey];
                    return (
                      <div
                        key={con.id}
                        onClick={() => onToggleIndicator(con.indicatorKey)}
                        className={`rounded-[9px] border p-3.5 cursor-pointer transition bg-[#17181e] ${
                          active
                            ? "border-emerald-500/55 bg-emerald-500/[0.04]"
                            : "border-white/[0.09] hover:border-white/[0.22]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-white">{con.name}</span>
                          <span className="text-[11px] font-mono text-[#8b8f9c] shrink-0">
                            {con.scriptCount} scripts
                          </span>
                        </div>
                        <div className="text-[11px] text-sky-400/85 mt-0.5">{con.aliases}</div>
                        <p className="text-[11.5px] text-[#9ca0ae] mt-1.5 leading-relaxed">
                          {con.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* LIST VIEWS: Order flow (17), Basic (111), All scripts, Families, Favorites, Global Search */}
            {showInspectorPane && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[14px] font-semibold text-white">
                    {trimmedQuery
                      ? `Search results (${visibleItems.length})`
                      : section === "order-flow"
                      ? "Order flow (17)"
                      : section === "basic"
                      ? "Basic built-in indicators (111)"
                      : section === "all-scripts"
                      ? "All scripts"
                      : section === "favorites"
                      ? "Favorites"
                      : section.slice(7)}
                  </div>
                  {!trimmedQuery && section === "all-scripts" && (
                    <div className="flex items-center gap-1 bg-[#1a1b21] border border-white/[0.1] rounded-[7px] p-0.5 text-[11.5px]">
                      <button
                        type="button"
                        onClick={() => setSortMode("newest")}
                        className={`px-2.5 py-1 rounded-[5px] transition ${
                          sortMode === "newest" ? "bg-white/[0.12] text-white font-medium" : "text-[#8b8f9c]"
                        }`}
                      >
                        Newest
                      </button>
                      <button
                        type="button"
                        onClick={() => setSortMode("az")}
                        className={`px-2.5 py-1 rounded-[5px] transition ${
                          sortMode === "az" ? "bg-white/[0.12] text-white font-medium" : "text-[#8b8f9c]"
                        }`}
                      >
                        A–Z
                      </button>
                    </div>
                  )}
                </div>

                {groupedList.length === 0 ? (
                  <div className="rounded-[9px] border border-white/[0.08] bg-[#18191f] p-8 text-center text-[13px] text-[#8b8f9c]">
                    No indicators match your filter.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groupedList.map(([grpName, items]) => (
                      <div key={grpName}>
                        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7c808d] pb-1.5 flex items-center justify-between">
                          <span>{grpName}</span>
                          <span className="font-mono">{items.length}</span>
                        </div>
                        <div className="space-y-1.5 md:space-y-0.5">
                          {items.map((item) => {
                            const active = !!indicators[item.indicatorKey];
                            const isSelected = selectedItem?.id === item.id;
                            const isFav = favorites.includes(item.id);
                            return (
                              <div
                                key={item.id}
                                onMouseEnter={() => setSelectedId(item.id)}
                                onClick={() => handleCardAdd(item)}
                                className={`px-3 py-2.5 md:py-2 rounded-[9px] md:rounded-[7px] flex items-center justify-between gap-2.5 cursor-pointer transition border md:border-transparent ${
                                  active
                                    ? "bg-emerald-500/[0.07] border-emerald-500/35 text-white"
                                    : isSelected
                                    ? "bg-white/[0.08] border-white/[0.08] text-white"
                                    : "bg-[#181920] md:bg-transparent border-white/[0.06] hover:bg-white/[0.04] text-[#d5d8e2]"
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[13.5px] md:text-[13px] font-medium truncate">{item.name}</span>
                                    {item.shortAlias && (
                                      <span className="text-[11px] font-mono text-[#7c808d] shrink-0">
                                        ({item.shortAlias})
                                      </span>
                                    )}
                                    {item.badge && (
                                      <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] text-[#9ca0ae] shrink-0">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="lg:hidden text-[11.5px] text-[#8b8f9c] line-clamp-1 mt-0.5">
                                    {item.description}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
                                  {item.date && (
                                    <span className="text-[11px] text-[#6d717f] hidden md:inline">
                                      {item.date}
                                    </span>
                                  )}
                                  {active && onOpenIndicatorSettings && (
                                    <button
                                      type="button"
                                      title={`${item.name} Settings`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onClose();
                                        onOpenIndicatorSettings(item.indicatorKey);
                                      }}
                                      className="lg:hidden w-8 h-8 rounded-[7px] bg-white/[0.07] text-[#cfd3de] flex items-center justify-center"
                                    >
                                      <Settings className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <span
                                    className={`lg:hidden px-2.5 h-[28px] rounded-[7px] text-[11.5px] font-semibold inline-flex items-center gap-1 ${
                                      active
                                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                        : "bg-white/[0.08] text-white"
                                    }`}
                                  >
                                    {active ? (
                                      <>
                                        <Check className="w-3 h-3" /> On
                                      </>
                                    ) : (
                                      "+ Add"
                                    )}
                                  </span>
                                  {active && (
                                    <span className="hidden lg:inline-block w-2 h-2 rounded-full bg-emerald-400" title="Active on chart" />
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFavorite(item.id);
                                    }}
                                    className={`w-7 h-7 md:w-auto md:h-auto flex items-center justify-center ${
                                      isFav ? "text-amber-400" : "text-[#6d717f] hover:text-white"
                                    }`}
                                  >
                                    <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400" : ""}`} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right-hand Vela Selected Indicator Preview Pane */}
          {showInspectorPane && selectedItem && (
            <aside className="hidden lg:flex w-[276px] shrink-0 border-l border-white/[0.08] bg-[#121318] p-4 flex-col justify-between overflow-y-auto">
              <div className="space-y-3.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#6d717f]">
                  Selected indicator
                </div>
                <div className="rounded-[9px] overflow-hidden border border-white/[0.09]">
                  <IndicatorPreviewArtwork theme={selectedItem.preview} />
                </div>
                <div>
                  <div className="text-[14.5px] font-semibold text-white">{selectedItem.name}</div>
                  <div className="text-[11.5px] text-[#8b8f9c] mt-0.5">
                    {selectedItem.family}
                    {selectedItem.date ? ` · ${selectedItem.date}` : ""}
                    {selectedItem.badge ? ` · ${selectedItem.badge}` : ""}
                  </div>
                </div>
                <p className="text-[12px] text-[#b4b8c6] leading-relaxed">
                  {selectedItem.description}
                </p>
                {selectedItem.defaults && (
                  <div className="rounded-[7px] bg-[#181920] border border-white/[0.08] p-2.5 text-[11px] font-mono text-[#9ca0ae] leading-relaxed">
                    {selectedItem.defaults}
                  </div>
                )}
              </div>

              <div className="pt-4 space-y-2 border-t border-white/[0.08] mt-4">
                <button
                  type="button"
                  onClick={() => onToggleIndicator(selectedItem.indicatorKey)}
                  className={`w-full h-[36px] rounded-[8px] text-[13px] font-semibold transition ${
                    indicators[selectedItem.indicatorKey]
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
                      : "bg-white text-[#111216] hover:bg-[#e5e7ef]"
                  }`}
                >
                  {indicators[selectedItem.indicatorKey] ? "Remove from chart" : "Add to chart"}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(selectedItem.id)}
                    className="flex-1 h-[32px] rounded-[7px] bg-[#1a1b21] border border-white/[0.12] hover:border-white/[0.24] text-[12px] text-[#d5d8e2] flex items-center justify-center gap-1.5"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        favorites.includes(selectedItem.id) ? "text-amber-400 fill-amber-400" : ""
                      }`}
                    />
                    Favorite
                  </button>
                  {onOpenIndicatorSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!indicators[selectedItem.indicatorKey]) {
                          onToggleIndicator(selectedItem.indicatorKey);
                        }
                        onClose();
                        onOpenIndicatorSettings(selectedItem.indicatorKey);
                      }}
                      className="flex-1 h-[32px] rounded-[7px] bg-[#1a1b21] border border-white/[0.12] hover:border-white/[0.24] text-[12px] text-[#d5d8e2] flex items-center justify-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Inputs
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>

        {/* Footer (Mobile Done Action Bar + Desktop Vela Keyboard Bar) */}
        <div className="shrink-0 px-4 py-2.5 md:py-0 md:h-[38px] border-t border-white/[0.08] bg-[#111216] flex items-center justify-between text-[11px] text-[#7c808d] pb-[max(0.625rem,env(safe-area-inset-bottom))] md:pb-0">
          <div className="flex md:hidden items-center justify-between w-full gap-3">
            <span className="text-[12px] text-[#9ca0ae]">
              <strong className="text-white font-semibold">{activeIndicatorCount}</strong> active on chart
            </span>
            <button
              type="button"
              onClick={onClose}
              className="h-[36px] px-5 rounded-[8px] bg-white hover:bg-[#e5e7ef] text-[#111216] text-[13px] font-semibold transition"
            >
              Done
            </button>
          </div>
          <div className="hidden md:flex items-center gap-3.5">
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#cfd3de] font-mono text-[10px]">↑↓</kbd>
              Browse
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#cfd3de] font-mono text-[10px]">↵</kbd>
              Add
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#cfd3de] font-mono text-[10px]">⇧↵</kbd>
              Add, keep open
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#cfd3de] font-mono text-[10px]">F</kbd>
              Favorite
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-white/[0.07] text-[#cfd3de] font-mono text-[10px]">Esc</kbd>
              Close
            </span>
          </div>
          <div className="hidden md:block font-mono text-[#7c808d] ml-auto">
            811 scripts · newest Dec 10, 2026
          </div>
        </div>
      </div>
    </div>
  );
};
