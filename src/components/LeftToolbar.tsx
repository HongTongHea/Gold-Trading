"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { DrawingTool } from "@/types/trading";
import {
  ALL_DRAWING_TOOLS,
  DRAWING_TOOL_DESCRIPTIONS,
  DRAWING_TOOL_GROUPS,
  DRAWING_TOOL_MAP,
  DrawingToolDef,
  DrawingToolGroupId,
} from "@/lib/drawingTools";
import { Search, Star, Magnet, Eye, EyeOff, PenTool } from "lucide-react";

interface LeftToolbarProps {
  activeTool: DrawingTool;
  stayInDrawingMode: boolean;
  magnetMode: boolean;
  hideDrawings: boolean;
  drawingCount: number;
  favorites: Exclude<DrawingTool, "cursor">[];
  showFavoritesBar: boolean;
  onSelectTool: (tool: DrawingTool) => void;
  onToggleStayInDrawingMode: () => void;
  onToggleFavorite: (tool: Exclude<DrawingTool, "cursor">) => void;
  onToggleFavoritesBar: () => void;
  onToggleMagnet: () => void;
  onToggleHideDrawings: () => void;
  onClearDrawings: () => void;
}

/** Crisp 18x18 custom vector drawing tool icons */
export const DrawingToolIcon: React.FC<{ tool: DrawingTool; className?: string }> = ({
  tool,
  className = "w-[17px] h-[17px]",
}) => {
  const props = {
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
  };

  switch (tool) {
    case "cursor":
      return (
        <svg {...props}>
          <path d="M10 2.5v5M10 12.5v5M2.5 10h5M12.5 10h5" />
          <circle cx="10" cy="10" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case "trendline":
      return (
        <svg {...props}>
          <line x1="4" y1="16" x2="16" y2="4" />
          <circle cx="4" cy="16" r="1.6" fill="currentColor" />
          <circle cx="16" cy="4" r="1.6" fill="currentColor" />
        </svg>
      );
    case "hline":
      return (
        <svg {...props}>
          <line x1="3" y1="10" x2="17" y2="10" />
        </svg>
      );
    case "ray":
      return (
        <svg {...props}>
          <line x1="4.5" y1="15.5" x2="16.5" y2="3.5" />
          <circle cx="4.5" cy="15.5" r="1.5" fill="currentColor" />
          <circle cx="11.5" cy="8.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case "extended_line":
      return (
        <svg {...props}>
          <line x1="3.5" y1="16.5" x2="16.5" y2="3.5" />
          <path d="M3.5 13v3.5H7M13 3.5h3.5V7" />
        </svg>
      );
    case "vline":
      return (
        <svg {...props}>
          <line x1="10" y1="3" x2="10" y2="17" />
        </svg>
      );
    case "hray":
      return (
        <svg {...props}>
          <circle cx="4.5" cy="10" r="1.6" fill="currentColor" />
          <line x1="6" y1="10" x2="17" y2="10" />
        </svg>
      );
    case "cross_line":
      return (
        <svg {...props}>
          <line x1="10" y1="3" x2="10" y2="17" />
          <line x1="3" y1="10" x2="17" y2="10" />
        </svg>
      );
    case "info_line":
      return (
        <svg {...props}>
          <line x1="4" y1="15" x2="16" y2="5" />
          <circle cx="10" cy="10" r="2.8" />
        </svg>
      );
    case "trend_angle":
      return (
        <svg {...props}>
          <path d="M4 15.5h12M4 15.5L15 5" />
          <path d="M9.5 15.5a5.5 5.5 0 0 0-1.6-3.9" />
        </svg>
      );
    case "parallel_channel":
      return (
        <svg {...props}>
          <line x1="3.5" y1="12.5" x2="14.5" y2="5" />
          <line x1="5.5" y1="15.5" x2="16.5" y2="8" />
        </svg>
      );
    case "disjoint_channel":
      return (
        <svg {...props}>
          <line x1="3.5" y1="7" x2="16.5" y2="9" />
          <line x1="3.5" y1="14" x2="16.5" y2="11" />
        </svg>
      );
    case "flat_channel":
      return (
        <svg {...props}>
          <line x1="3.5" y1="7" x2="16.5" y2="7" />
          <line x1="3.5" y1="14.5" x2="16.5" y2="10" />
        </svg>
      );
    case "linear_regression":
      return (
        <svg {...props}>
          <line x1="3.5" y1="8.5" x2="16.5" y2="5.5" />
          <line x1="3.5" y1="11.5" x2="16.5" y2="8.5" strokeDasharray="2 2" />
          <line x1="3.5" y1="14.5" x2="16.5" y2="11.5" />
        </svg>
      );
    case "pitchfork":
    case "schiff_pitchfork":
    case "mod_schiff_pitchfork":
    case "inside_pitchfork":
      return (
        <svg {...props}>
          <line x1="3.5" y1="10" x2="8.5" y2="10" />
          <circle cx="4.2" cy="10" r="1.2" fill="currentColor" />
          <path d="M8.5 6.5h8M8.5 10h8M8.5 13.5h8M8.5 6.5v7" />
        </svg>
      );
    case "fib":
      return (
        <svg {...props}>
          <line x1="3.5" y1="5" x2="16.5" y2="5" />
          <line x1="3.5" y1="8.3" x2="16.5" y2="8.3" />
          <line x1="3.5" y1="11.7" x2="16.5" y2="11.7" />
          <line x1="3.5" y1="15" x2="16.5" y2="15" />
        </svg>
      );
    case "fib_extension":
      return (
        <svg {...props}>
          <line x1="3.5" y1="5" x2="16.5" y2="5" />
          <line x1="3.5" y1="8.5" x2="14" y2="8.5" />
          <line x1="3.5" y1="12" x2="11.5" y2="12" />
          <line x1="3.5" y1="15.5" x2="9" y2="15.5" />
        </svg>
      );
    case "trend_fib_ext":
      return (
        <svg {...props}>
          <path d="M3.5 14.5l4-7.5 3 4" />
          <line x1="10.5" y1="6" x2="16.5" y2="6" />
          <line x1="10.5" y1="9.5" x2="16.5" y2="9.5" />
          <line x1="10.5" y1="13" x2="16.5" y2="13" />
        </svg>
      );
    case "fib_fan":
      return (
        <svg {...props}>
          <path d="M4 15.5L15.5 4.5M4 15.5L16.5 9.5M4 15.5L16.5 13.5M4 15.5h12.5" />
        </svg>
      );
    case "fib_time_zones":
      return (
        <svg {...props}>
          <line x1="4.5" y1="4.5" x2="4.5" y2="15.5" />
          <line x1="8" y1="4.5" x2="8" y2="15.5" />
          <line x1="12" y1="4.5" x2="12" y2="15.5" />
          <line x1="16" y1="4.5" x2="16" y2="15.5" />
        </svg>
      );
    case "fib_channel":
      return (
        <svg {...props}>
          <line x1="4" y1="11" x2="14" y2="4.5" />
          <line x1="5" y1="13.5" x2="15" y2="7" />
          <line x1="6" y1="16" x2="16" y2="9.5" />
        </svg>
      );
    case "fib_speed_fan":
      return (
        <svg {...props}>
          <path d="M4.5 5v11M4.5 5h11M4.5 5l11 10.5M4.5 5l6 11M4.5 5l11 5.5" />
        </svg>
      );
    case "trend_fib_time":
      return (
        <svg {...props}>
          <line x1="4.5" y1="15.5" x2="8.5" y2="4.5" />
          <line x1="10.5" y1="15.5" x2="10.5" y2="4.5" />
          <line x1="15" y1="15.5" x2="15" y2="4.5" />
        </svg>
      );
    case "fib_circles":
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="6.5" />
          <circle cx="10" cy="10" r="4" />
          <circle cx="10" cy="10" r="1.6" />
        </svg>
      );
    case "fib_speed_arcs":
      return (
        <svg {...props}>
          <path d="M3.5 14.5a6.5 6.5 0 0 1 13 0" />
          <path d="M6 14.5a4 4 0 0 1 8 0" />
          <path d="M8.5 14.5a1.5 1.5 0 0 1 3 0" />
        </svg>
      );
    case "fib_wedge":
      return (
        <svg {...props}>
          <path d="M4.5 15.5L11.5 4.5M4.5 15.5h11M8 10.5a6 6 0 0 1 4 5" />
        </svg>
      );
    case "fib_spiral":
      return (
        <svg {...props}>
          <path d="M10.5 10.5c0-1 .8-1.8 1.8-1.8 1.4 0 2.5 1.2 2.5 2.7 0 2.2-1.9 3.8-4.2 3.8-3 0-5.1-2.5-5.1-5.5 0-3.5 2.8-5.7 6.2-5.7" />
        </svg>
      );
    case "fvg":
      return (
        <svg {...props}>
          <path d="M5.5 4v12M10 3.5v13M14.5 5v10" />
          <rect x="4" y="7.5" width="12" height="4.5" rx="1" />
        </svg>
      );
    case "order_block":
      return (
        <svg {...props}>
          <rect x="4" y="6.5" width="12" height="7" rx="1" />
          <line x1="7.5" y1="4" x2="7.5" y2="16" />
        </svg>
      );
    case "liquidity":
      return (
        <svg {...props}>
          <line x1="3.5" y1="6.5" x2="16.5" y2="6.5" strokeDasharray="2.2 2" />
          <path d="M4 15l4-5 3 2.5 4.5-6" />
        </svg>
      );
    case "long_short":
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="13" height="13" rx="1.5" />
          <line x1="3.5" y1="10" x2="16.5" y2="10" />
        </svg>
      );
    case "measure":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="13" height="11" rx="1.5" />
          <line x1="5.5" y1="13.5" x2="14.5" y2="6.5" />
        </svg>
      );
    case "magnifier":
      return (
        <svg {...props}>
          <circle cx="9" cy="9" r="5" />
          <line x1="12.8" y1="12.8" x2="16.5" y2="16.5" />
          <path d="M9 7v4M7 9h4" />
        </svg>
      );
    case "anchored_vwap":
      return (
        <svg {...props}>
          <line x1="4.5" y1="4" x2="4.5" y2="16" />
          <path d="M4.5 11.5c2.5-3.5 4.5-4 7-2s3.5-1 5-3" />
        </svg>
      );
    case "fixed_range_vp":
      return (
        <svg {...props}>
          <line x1="4.5" y1="4" x2="4.5" y2="16" />
          <line x1="4.5" y1="6" x2="11" y2="6" />
          <line x1="4.5" y1="8.7" x2="15.5" y2="8.7" />
          <line x1="4.5" y1="11.3" x2="13" y2="11.3" />
          <line x1="4.5" y1="14" x2="9" y2="14" />
        </svg>
      );
    case "brush":
      return (
        <svg {...props}>
          <path d="M14.5 3.5l2 2-7.5 7.5-3 .8.8-3 7.7-7.3z" />
          <path d="M4 16.5c1.2 0 2-.5 2.4-1.5" />
        </svg>
      );
    case "highlighter":
      return (
        <svg {...props}>
          <path d="M12.5 3.5l4 4-6.5 6.5H6v-4l6.5-6.5z" />
          <line x1="4" y1="16.5" x2="15.5" y2="16.5" />
        </svg>
      );
    case "rect":
      return (
        <svg {...props}>
          <rect x="4" y="5" width="12" height="10" rx="1.2" />
        </svg>
      );
    case "circle":
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="6" />
        </svg>
      );
    case "triangle":
      return (
        <svg {...props}>
          <path d="M10 4L16.5 15.5h-13L10 4z" />
        </svg>
      );
    case "arrow_marker":
      return (
        <svg {...props}>
          <line x1="4.5" y1="15.5" x2="15.5" y2="4.5" />
          <path d="M9.5 4.5h6v6" />
        </svg>
      );
    case "text":
      return (
        <svg {...props}>
          <path d="M4.5 5h11M10 5v10.5" />
        </svg>
      );
    case "callout":
    case "comment":
      return (
        <svg {...props}>
          <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6A1.5 1.5 0 0 1 14.5 13H9l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5v-6z" />
        </svg>
      );
    case "note":
      return (
        <svg {...props}>
          <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6A1.5 1.5 0 0 1 14.5 13H9l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5v-6z" />
          <line x1="7" y1="7.5" x2="13" y2="7.5" />
          <line x1="7" y1="10" x2="11" y2="10" />
        </svg>
      );
    case "price_note":
      return (
        <svg {...props}>
          <line x1="4.5" y1="15.5" x2="9" y2="11" />
          <rect x="9" y="5" width="7" height="5.5" rx="1" />
          <circle cx="4.5" cy="15.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case "price_label":
      return (
        <svg {...props}>
          <path d="M7.5 6.5h8.5v7H7.5L4 10l3.5-3.5z" />
          <circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "signpost":
      return (
        <svg {...props}>
          <line x1="10" y1="10" x2="10" y2="16.5" />
          <rect x="4.5" y="4.5" width="11" height="5.5" rx="1" />
        </svg>
      );
    case "journal_trade":
      return (
        <svg {...props}>
          <line x1="7" y1="4.5" x2="7" y2="15.5" />
          <rect x="5.5" y="7" width="3" height="5" rx="0.6" />
          <line x1="13" y1="4.5" x2="13" y2="15.5" />
          <rect x="11.5" y="8" width="3" height="4.5" rx="0.6" />
        </svg>
      );
    case "journal_note":
      return (
        <svg {...props}>
          <path d="M6 3.5h5.5L15 7v9.5H6V3.5z" />
          <path d="M11.5 3.5V7H15" />
          <line x1="8" y1="10.5" x2="13" y2="10.5" />
          <line x1="8" y1="13.5" x2="11.5" y2="13.5" />
        </svg>
      );
    case "flag":
      return (
        <svg {...props}>
          <line x1="5.5" y1="4" x2="5.5" y2="16.5" />
          <path d="M5.5 4.5h9l-2 3.2 2 3.3h-9" />
        </svg>
      );
    case "arrow_up":
      return (
        <svg {...props}>
          <path d="M10 15.5V4.5M5.5 9L10 4.5 14.5 9" />
        </svg>
      );
    case "arrow_down":
      return (
        <svg {...props}>
          <path d="M10 4.5v11M5.5 11L10 15.5 14.5 11" />
        </svg>
      );
    case "star_marker":
      return (
        <svg {...props}>
          <path d="M10 3.5l2 4.3 4.7.6-3.4 3.2.9 4.7L10 14l-4.2 2.3.9-4.7-3.4-3.2 4.7-.6L10 3.5z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="10" cy="10" r="5" />
        </svg>
      );
  }
};

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  activeTool,
  stayInDrawingMode,
  magnetMode,
  hideDrawings,
  drawingCount,
  favorites,
  showFavoritesBar,
  onSelectTool,
  onToggleStayInDrawingMode,
  onToggleFavorite,
  onToggleFavoritesBar,
  onToggleMagnet,
  onToggleHideDrawings,
  onClearDrawings,
}) => {
  const [openGroupId, setOpenGroupId] = useState<DrawingToolGroupId | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredTool, setHoveredTool] = useState<{ tool: DrawingToolDef; top: number } | null>(null);
  const [lastUsedByGroup, setLastUsedByGroup] = useState<
    Record<DrawingToolGroupId, Exclude<DrawingTool, "cursor">>
  >({
    lines: "trendline",
    fibonacci: "fib",
    measurements: "long_short",
    shapes: "brush",
    text: "text",
    markers: "flag",
  });

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const flyoutRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setHoveredTool(null);
  }, [openGroupId, searchQuery]);

  // Close flyout on outside click or Escape
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenGroupId(null);
        setSearchQuery("");
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroupId(null);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Sync lastUsedByGroup when activeTool changes externally (via hotkeys or favorites bar)
  useEffect(() => {
    if (activeTool === "cursor") return;
    const def = DRAWING_TOOL_MAP[activeTool];
    if (def) {
      setLastUsedByGroup((prev) =>
        prev[def.groupId] === def.id ? prev : { ...prev, [def.groupId]: def.id }
      );
    }
  }, [activeTool]);

  const activeGroup = useMemo(
    () => DRAWING_TOOL_GROUPS.find((g) => g.id === openGroupId) ?? null,
    [openGroupId]
  );

  // Filtered sections: if user searches, search across ALL tools; otherwise show active group sections
  const displayedSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeGroup?.sections ?? [];
    const matched = ALL_DRAWING_TOOLS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.section.toLowerCase().includes(q)
    );
    const grouped = new Map<string, typeof matched>();
    for (const t of matched) {
      const list = grouped.get(t.section) ?? [];
      list.push(t);
      grouped.set(t.section, list);
    }
    return Array.from(grouped.entries()).map(([title, tools]) => ({ title, tools }));
  }, [activeGroup, searchQuery]);

  const totalVisibleTools = useMemo(
    () => displayedSections.reduce((acc, sec) => acc + sec.tools.length, 0),
    [displayedSections]
  );

  const handlePickTool = (tool: Exclude<DrawingTool, "cursor">) => {
    const def = DRAWING_TOOL_MAP[tool];
    if (def) {
      setLastUsedByGroup((prev) => ({ ...prev, [def.groupId]: tool }));
    }
    onSelectTool(activeTool === tool ? "cursor" : tool);
    setOpenGroupId(null);
    setSearchQuery("");
  };

  const activeToolDef = activeTool !== "cursor" ? DRAWING_TOOL_MAP[activeTool] : null;

  return (
    <div ref={wrapperRef} className="relative h-full shrink-0 z-30 select-none">
      {/* Left Vertical Rail (46px charcoal rail, scrollable on compact mobile/iPad landscape) */}
      <aside className="w-[46px] h-full flex flex-col items-center justify-between py-2 bg-tv-surface border-r border-tv-border overflow-y-auto no-scrollbar">
        {/* Top Drawing Groups */}
        <div className="flex flex-col items-center gap-0.5 w-full px-1">
          {/* Cursor / Crosshair */}
          <button
            onClick={() => {
              onSelectTool("cursor");
              setOpenGroupId(null);
            }}
            title="Crosshair / Pan (Esc)"
            className={`relative w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
              activeTool === "cursor" && !openGroupId
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <DrawingToolIcon tool="cursor" className="w-[18px] h-[18px]" />
          </button>

          {/* Categorized Tool Groups with Flyout Arrows */}
          {DRAWING_TOOL_GROUPS.map((group) => {
            const groupTool = lastUsedByGroup[group.id] ?? group.defaultTool;
            const isSelected = activeToolDef?.groupId === group.id;
            const isOpen = openGroupId === group.id;

            return (
              <div key={group.id} className="relative w-full flex items-center justify-center">
                <button
                  onClick={() => {
                    if (isOpen) {
                      setOpenGroupId(null);
                    } else {
                      setOpenGroupId(group.id);
                      setSearchQuery("");
                      if (
                        typeof window !== "undefined" &&
                        window.innerWidth >= 1024 &&
                        window.matchMedia("(pointer: fine)").matches
                      ) {
                        setTimeout(() => searchInputRef.current?.focus(), 30);
                      }
                    }
                  }}
                  title={group.label}
                  className={`relative w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
                    isOpen || isSelected
                      ? "bg-tv-hover text-tv-fg"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  <DrawingToolIcon tool={groupTool} className="w-[18px] h-[18px]" />

                  {/* Corner flyout indicator triangle */}
                  {isOpen ? (
                    <span
                      className="absolute -right-[4px] top-1/2 -translate-y-1/2 w-0 h-0 border-y-[4px] border-y-transparent border-l-[4px] border-l-tv-fg"
                      aria-hidden
                    />
                  ) : (
                    <span
                      className="absolute right-[3px] bottom-[3px] w-0 h-0 border-l-[4px] border-l-transparent border-b-[4px] border-b-tv-fg-muted/70"
                      aria-hidden
                    />
                  )}
                </button>
              </div>
            );
          })}

          <div className="w-5 h-[1px] bg-tv-border my-1.5" />

          {/* 4-Point Sparkle / Favorites Toolbar Toggle */}
          <button
            onClick={onToggleFavoritesBar}
            title={showFavoritesBar ? "Hide Favorites Bar" : "Show Favorites Bar"}
            className={`w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
              showFavoritesBar
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[18px] h-[18px]"
            >
              <path d="M10 3c.6 3.8 2.2 5.4 6 6-3.8.6-5.4 2.2-6 6-.6-3.8-2.2-5.4-6-6 3.8-.6 5.4-2.2 6-6z" />
            </svg>
          </button>

          {/* Stay in Drawing Mode (Keep Using Tool Continuously) */}
          <button
            onClick={onToggleStayInDrawingMode}
            title={
              stayInDrawingMode
                ? "Stay in Drawing Mode: ON (draw continuously, Esc to exit)"
                : "Stay in Drawing Mode: OFF (single drawing per click)"
            }
            className={`w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
              stayInDrawingMode
                ? "bg-tv-accent/20 text-tv-accent"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <PenTool className="w-[16px] h-[16px]" />
          </button>

          {/* Magnet Snap (OHLC) */}
          <button
            onClick={onToggleMagnet}
            title={magnetMode ? "Magnet Snap: ON (OHLC)" : "Magnet Snap: OFF"}
            className={`w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
              magnetMode
                ? "bg-tv-accent/20 text-tv-accent"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <Magnet className="w-[17px] h-[17px]" />
          </button>

          {/* Hide / Show Drawings */}
          <button
            onClick={onToggleHideDrawings}
            title={hideDrawings ? "Show All Drawings" : "Hide All Drawings"}
            className={`w-[36px] h-[36px] rounded-[7px] flex items-center justify-center transition ${
              hideDrawings
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            {hideDrawings ? (
              <EyeOff className="w-[17px] h-[17px]" />
            ) : (
              <Eye className="w-[17px] h-[17px]" />
            )}
          </button>

          {/* Eraser (Clear Drawings) */}
          <button
            onClick={onClearDrawings}
            disabled={drawingCount === 0}
            title={`Clear All Drawings (${drawingCount})`}
            className="relative w-[36px] h-[36px] rounded-[7px] flex items-center justify-center text-tv-fg-secondary hover:bg-tv-down/15 hover:text-tv-down disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-tv-fg-secondary transition"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[18px] h-[18px]"
            >
              <path d="M11.8 4.2l4 4-6.8 6.8H5.5l-2-2 8.3-8.8z" />
              <line x1="9" y1="7" x2="13" y2="11" />
              <line x1="11" y1="15" x2="16.5" y2="15" />
            </svg>
            {drawingCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-tv-fg text-tv-bg text-[9px] font-bold flex items-center justify-center">
                {drawingCount}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Flyout Tool Drawer + Vela Hover Description Card */}
      {openGroupId && (
        <div
          ref={flyoutRef}
          onTouchStart={(e) => e.stopPropagation()}
          onMouseLeave={() => setHoveredTool(null)}
          className="absolute top-1 left-[50px] z-50 flex items-start"
        >
          <div
            className="tv-popover w-[min(294px,calc(100vw-58px))] rounded-xl overflow-hidden flex flex-col"
            style={{ maxHeight: "calc(100vh - 104px)" }}
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-tv-border bg-tv-surface">
              <Search className="w-[15px] h-[15px] text-tv-fg-muted shrink-0" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools..."
                className="w-full bg-transparent text-[13px] text-tv-fg placeholder:text-tv-fg-muted outline-none"
              />
            </div>

            {/* Categorized Tool List */}
            <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3 bg-tv-surface">
              {displayedSections.map((sec) => (
                <div key={sec.title}>
                  {/* Section Header + Divider + Count Badge */}
                  <div className="flex items-center px-1.5 mb-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-tv-fg-muted">
                      {sec.title}
                    </span>
                    <div className="flex-1 h-[1px] bg-tv-border mx-2.5" />
                    <span className="min-w-[26px] h-[20px] px-1.5 rounded-[5px] border border-tv-border-strong bg-tv-elev text-[10.5px] font-medium text-tv-fg-secondary flex items-center justify-center tabular-nums">
                      {sec.tools.length}
                    </span>
                  </div>

                  {/* Tool Rows */}
                  <div className="space-y-0.5">
                    {sec.tools.map((tool) => {
                      const isActive = activeTool === tool.id;
                      const isFav = favorites.includes(tool.id);

                      return (
                        <div
                          key={tool.id}
                          onClick={() => handlePickTool(tool.id)}
                          onMouseEnter={(e) => {
                            const rowRect = e.currentTarget.getBoundingClientRect();
                            const flyRect = flyoutRef.current?.getBoundingClientRect();
                            const relTop = flyRect ? rowRect.top - flyRect.top : 48;
                            setHoveredTool({ tool, top: Math.max(8, relTop - 6) });
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handlePickTool(tool.id);
                            }
                          }}
                          className={`group flex items-center justify-between gap-2 px-2 py-2 sm:py-1.5 rounded-lg cursor-pointer transition ${
                            isActive
                              ? "bg-tv-hover text-tv-fg"
                              : "text-tv-fg-secondary hover:bg-tv-hover active:bg-tv-hover hover:text-tv-fg"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Rounded Icon Tile */}
                            <span
                              className={`w-[30px] h-[30px] rounded-[7px] border flex items-center justify-center shrink-0 transition ${
                                isActive
                                  ? "bg-tv-active border-tv-border-strong text-tv-fg"
                                  : "bg-tv-elev border-tv-border text-tv-fg-secondary group-hover:text-tv-fg group-hover:border-tv-border-strong"
                              }`}
                            >
                              <DrawingToolIcon tool={tool.id} className="w-[16px] h-[16px]" />
                            </span>
                            <span className="text-[13px] truncate">{tool.label}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {tool.shortcutKeys && (
                              <div className="flex items-center gap-1 mr-0.5">
                                {tool.shortcutKeys.map((k) => (
                                  <kbd key={k} className="tv-kbd">
                                    {k}
                                  </kbd>
                                ))}
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(tool.id);
                              }}
                              title={isFav ? "Remove from Favorites" : "Add to Favorites"}
                              className={`p-1 rounded transition ${
                                isFav
                                  ? "text-amber-400 opacity-100"
                                  : "text-tv-fg-muted opacity-0 group-hover:opacity-100 hover:text-tv-fg"
                              }`}
                            >
                              <Star
                                className="w-[14px] h-[14px]"
                                fill={isFav ? "currentColor" : "none"}
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {displayedSections.length === 0 && (
                <div className="py-8 text-center text-[12px] text-tv-fg-muted">
                  No drawing tools match &ldquo;{searchQuery}&rdquo;
                </div>
              )}
            </div>

            {/* Vela-Style Footer Tool Count */}
            <div className="shrink-0 px-3.5 py-2 border-t border-tv-border bg-tv-surface text-[11px] text-tv-fg-muted flex items-center justify-between">
              <span>
                {totalVisibleTools} {totalVisibleTools === 1 ? "tool" : "tools"}
              </span>
            </div>
          </div>

          {/* Vela Hover Description Card beside the Flyout (desktop / iPad) */}
          {hoveredTool && (
            <div
              style={{ top: `${hoveredTool.top}px` }}
              className="hidden md:block pointer-events-none absolute left-[calc(100%+8px)] w-[232px] rounded-xl p-3 tv-popover bg-tv-surface/98 shadow-2xl space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-[26px] h-[26px] rounded-[6px] border border-tv-border-strong bg-tv-elev text-tv-fg flex items-center justify-center shrink-0">
                  <DrawingToolIcon tool={hoveredTool.tool.id} className="w-[14px] h-[14px]" />
                </span>
                <span className="text-[13px] font-semibold text-tv-fg leading-tight">
                  {hoveredTool.tool.label}
                </span>
              </div>
              <p className="text-[12px] leading-[1.45] text-tv-fg-secondary">
                {hoveredTool.tool.description ?? DRAWING_TOOL_DESCRIPTIONS[hoveredTool.tool.id]}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
