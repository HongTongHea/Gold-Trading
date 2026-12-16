"use client";

import React, { useEffect, useRef, useState } from "react";
import { DrawingLineStyle, DrawingObject } from "@/types/trading";
import {
  GripVertical,
  Bookmark,
  Paintbrush,
  ChevronDown,
  Settings,
  Lock,
  Unlock,
  Trash2,
  MoreVertical,
  Copy,
  EyeOff,
  ArrowUpToLine,
  ArrowDownToLine,
  Check,
} from "lucide-react";

interface DrawingToolbarProps {
  drawing: DrawingObject;
  anchor: { x: number; y: number };
  containerSize: { width: number; height: number };
  hasSavedTemplate: boolean;
  onUpdate: (patch: Partial<DrawingObject>) => void;
  onDelete: () => void;
  onClone: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onSaveTemplate: () => void;
  onApplyTemplate: () => void;
}

const COLOR_SWATCHES = [
  "#38bdf8",
  "#5b8def",
  "#818cf8",
  "#a855f7",
  "#f43f5e",
  "#f23645",
  "#f97316",
  "#f59e0b",
  "#facc15",
  "#089981",
  "#26a69a",
  "#22c55e",
  "#ececef",
  "#a1a1aa",
  "#71717a",
];

const WIDTH_OPTIONS = [1, 2, 3, 4];

const STYLE_OPTIONS: { id: DrawingLineStyle; label: string; dash: string }[] = [
  { id: "solid", label: "Solid", dash: "" },
  { id: "dashed", label: "Dashed", dash: "5 3" },
  { id: "dotted", label: "Dotted", dash: "2 3" },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  drawing,
  anchor,
  containerSize,
  hasSavedTemplate,
  onUpdate,
  onDelete,
  onClone,
  onBringToFront,
  onSendToBack,
  onSaveTemplate,
  onApplyTemplate,
}) => {
  const [openMenu, setOpenMenu] = useState<
    "template" | "color" | "width" | "style" | "text" | "settings" | "more" | null
  >(null);
  const [textDraft, setTextDraft] = useState(drawing.label ?? "");
  const [dragOffset, setDragOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(
    null
  );
  const barRef = useRef<HTMLDivElement | null>(null);

  // Sync text input when selected drawing changes
  useEffect(() => {
    setTextDraft(drawing.label ?? "");
    setOpenMenu(null);
    setDragOffset({ dx: 0, dy: 0 });
  }, [drawing.id]);

  // Close menus when clicking/tapping outside the toolbar
  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, []);

  // Drag handle for repositioning the floating toolbar (mouse + mobile/iPad touch)
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      setDragOffset({
        dx: dragRef.current.origDx + (e.clientX - dragRef.current.startX),
        dy: dragRef.current.origDy + (e.clientY - dragRef.current.startY),
      });
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!dragRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      setDragOffset({
        dx: dragRef.current.origDx + (t.clientX - dragRef.current.startX),
        dy: dragRef.current.origDy + (t.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onUp);
    window.addEventListener("touchcancel", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
  }, []);

  const lineWidth = drawing.lineWidth ?? 2;
  const lineStyle = drawing.lineStyle ?? "solid";
  const opacity = drawing.opacity ?? 1;

  // Clamp position safely within the chart viewport (mobile, iPad & desktop)
  const isCompactViewport = containerSize.width > 0 && containerSize.width < 500;
  const rawLeft = anchor.x + dragOffset.dx;
  const rawTop = anchor.y + dragOffset.dy;
  const halfW = isCompactViewport ? Math.max(120, (containerSize.width - 16) / 2) : 195;
  const left = isCompactViewport
    ? containerSize.width / 2
    : Math.max(halfW + 10, Math.min(Math.max(halfW + 10, containerSize.width - halfW - 92), rawLeft));
  const top = Math.max(48, Math.min(Math.max(48, containerSize.height - 72), rawTop));

  const saveText = () => {
    onUpdate({ label: textDraft.trim() || undefined });
    setOpenMenu(null);
  };

  return (
    <div
      ref={barRef}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      style={{ left: `${left}px`, top: `${top}px`, transform: "translate(-50%, 0)" }}
      className="absolute z-30 select-none max-w-[calc(100%-16px)]"
    >
      {/* Main Floating Pill Bar */}
      <div className="tv-popover flex items-center gap-0.5 h-[40px] px-1.5 rounded-[11px] bg-[#16161a]/95 backdrop-blur-md overflow-x-auto sm:overflow-visible no-scrollbar">
        {/* 1. Drag Grip */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            dragRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origDx: dragOffset.dx,
              origDy: dragOffset.dy,
            };
          }}
          onTouchStart={(e) => {
            if (e.touches.length !== 1) return;
            const t = e.touches[0];
            dragRef.current = {
              startX: t.clientX,
              startY: t.clientY,
              origDx: dragOffset.dx,
              origDy: dragOffset.dy,
            };
          }}
          title="Drag toolbar"
          className="h-7 w-5 shrink-0 flex items-center justify-center text-tv-fg-muted hover:text-tv-fg cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {/* 2. Bookmark / Style Template */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "template" ? null : "template")}
            title="Drawing Style Templates"
            className={`h-7 w-7 rounded-md flex items-center justify-center transition ${
              openMenu === "template"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <Bookmark className="w-[15px] h-[15px]" />
          </button>
          {openMenu === "template" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:translate-x-0 sm:absolute sm:top-10 sm:left-0 w-44 rounded-lg p-1.5 z-50 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  onSaveTemplate();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-tv-hover text-tv-fg"
              >
                Save as Default Style
              </button>
              <button
                type="button"
                disabled={!hasSavedTemplate}
                onClick={() => {
                  onApplyTemplate();
                  setOpenMenu(null);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-tv-hover text-tv-fg-secondary disabled:opacity-40"
              >
                Apply Default Style
              </button>
            </div>
          )}
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5" />

        {/* 3. Color Picker (Brush + active color underline bar) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
            title="Stroke Color"
            className={`h-7 w-8 rounded-md flex flex-col items-center justify-center gap-[2px] transition ${
              openMenu === "color"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <Paintbrush className="w-[14px] h-[14px]" />
            <span
              className="w-4 h-[2.5px] rounded-full"
              style={{ backgroundColor: drawing.color }}
            />
          </button>

          {openMenu === "color" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:translate-x-0 sm:absolute sm:top-10 sm:left-0 w-[196px] sm:w-[184px] rounded-xl p-2.5 z-50 space-y-2">
              <div className="grid grid-cols-5 gap-1.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      onUpdate({ color: hex });
                      setOpenMenu(null);
                    }}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center transition hover:scale-105 ${
                      drawing.color.toLowerCase() === hex.toLowerCase()
                        ? "border-white ring-1 ring-white/50"
                        : "border-white/10"
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  >
                    {drawing.color.toLowerCase() === hex.toLowerCase() && (
                      <Check className="w-3 h-3 text-black drop-shadow" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-tv-border text-[11px] text-tv-fg-muted">
                <span>Custom</span>
                <input
                  type="color"
                  value={drawing.color}
                  onChange={(e) => onUpdate({ color: e.target.value })}
                  className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* 4. Line Width Dropdown (— 2px ⌄) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "width" ? null : "width")}
            title="Line Thickness"
            className={`h-7 px-2 rounded-md flex items-center gap-1.5 text-[11.5px] font-mono transition ${
              openMenu === "width"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <span
              className="inline-block w-3.5 rounded-full bg-current"
              style={{ height: `${Math.min(3.5, Math.max(1.2, lineWidth))}px` }}
            />
            <span>{lineWidth}px</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {openMenu === "width" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:translate-x-0 sm:absolute sm:top-10 sm:left-0 w-32 sm:w-28 rounded-lg p-1 z-50">
              {WIDTH_OPTIONS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => {
                    onUpdate({ lineWidth: w });
                    setOpenMenu(null);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[11.5px] font-mono transition ${
                    lineWidth === w
                      ? "bg-tv-hover text-tv-fg"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  <span
                    className="inline-block w-8 rounded-full bg-current"
                    style={{ height: `${w}px` }}
                  />
                  <span>{w}px</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 5. Line Style Dropdown (Solid / Dashed / Dotted) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "style" ? null : "style")}
            title="Line Style"
            className={`h-7 px-2 rounded-md flex items-center gap-1 transition ${
              openMenu === "style"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <svg viewBox="0 0 22 10" className="w-5 h-2.5" stroke="currentColor" strokeWidth="1.8">
              <line
                x1="1"
                y1="5"
                x2="21"
                y2="5"
                strokeDasharray={STYLE_OPTIONS.find((s) => s.id === lineStyle)?.dash || undefined}
              />
            </svg>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {openMenu === "style" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:translate-x-0 sm:absolute sm:top-10 sm:left-0 w-36 sm:w-32 rounded-lg p-1 z-50">
              {STYLE_OPTIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    onUpdate({ lineStyle: st.id });
                    setOpenMenu(null);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[11.5px] transition ${
                    lineStyle === st.id
                      ? "bg-tv-hover text-tv-fg"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  <span>{st.label}</span>
                  <svg viewBox="0 0 24 10" className="w-6 h-2.5" stroke="currentColor" strokeWidth="1.6">
                    <line x1="1" y1="5" x2="23" y2="5" strokeDasharray={st.dash || undefined} />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 6. Text Label Button (T) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setTextDraft(drawing.label ?? "");
              setOpenMenu(openMenu === "text" ? null : "text");
            }}
            title="Add / Edit Text Label"
            className={`h-7 w-7 rounded-md flex items-center justify-center font-serif text-[15px] font-medium transition ${
              openMenu === "text" || drawing.label
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            T
          </button>

          {openMenu === "text" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveText();
              }}
              className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:left-auto sm:translate-x-0 sm:absolute sm:top-10 sm:right-0 w-60 rounded-xl p-2.5 z-50 space-y-2"
            >
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                Drawing Label
              </div>
              <input
                autoFocus
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                placeholder="Type label..."
                className="w-full h-8 px-2.5 rounded-md bg-tv-bg border border-tv-border focus:border-tv-border-strong text-[12px] text-tv-fg outline-none"
              />
              <div className="flex items-center justify-end gap-1.5">
                {drawing.label && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdate({ label: undefined });
                      setTextDraft("");
                      setOpenMenu(null);
                    }}
                    className="px-2 py-1 rounded text-[11px] text-tv-down hover:bg-tv-down/15"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded bg-tv-fg text-tv-bg text-[11px] font-semibold"
                >
                  Apply
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5" />

        {/* 7. Settings Gear */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "settings" ? null : "settings")}
            title="Drawing Settings"
            className={`h-7 w-7 rounded-md flex items-center justify-center transition ${
              openMenu === "settings"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <Settings className="w-[15px] h-[15px]" />
          </button>

          {openMenu === "settings" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:left-auto sm:translate-x-0 sm:absolute sm:top-10 sm:right-0 w-56 rounded-xl p-3 z-50 space-y-3 text-[11.5px]">
              <div className="font-semibold text-tv-fg">Drawing Style</div>
              <div className="space-y-1">
                <div className="flex justify-between text-tv-fg-muted">
                  <span>Opacity</span>
                  <span className="font-mono text-tv-fg">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={Math.round(opacity * 100)}
                  onChange={(e) => onUpdate({ opacity: Number(e.target.value) / 100 })}
                  className="w-full accent-white cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-tv-border">
                <span className="text-tv-fg-muted">Lock Position</span>
                <button
                  type="button"
                  onClick={() => onUpdate({ locked: !drawing.locked })}
                  className={`px-2 py-0.5 rounded text-[11px] border ${
                    drawing.locked
                      ? "bg-tv-hover border-tv-border-strong text-tv-fg"
                      : "border-tv-border text-tv-fg-secondary"
                  }`}
                >
                  {drawing.locked ? "Locked" : "Unlocked"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 8. Lock / Unlock Toggle */}
        <button
          type="button"
          onClick={() => onUpdate({ locked: !drawing.locked })}
          title={drawing.locked ? "Unlock Drawing" : "Lock Drawing"}
          className={`h-7 w-7 rounded-md flex items-center justify-center transition ${
            drawing.locked
              ? "bg-tv-accent/20 text-tv-accent"
              : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
          }`}
        >
          {drawing.locked ? (
            <Lock className="w-[15px] h-[15px]" />
          ) : (
            <Unlock className="w-[15px] h-[15px]" />
          )}
        </button>

        {/* 9. Red Trash Delete Button */}
        <button
          type="button"
          onClick={() => {
            if (!drawing.locked) onDelete();
          }}
          disabled={Boolean(drawing.locked)}
          title={drawing.locked ? "Unlock drawing before deleting" : "Delete Drawing (Del)"}
          className="h-7 w-7 rounded-md flex items-center justify-center text-[#f23645] hover:bg-[#f23645]/15 disabled:opacity-35 disabled:hover:bg-transparent transition"
        >
          <Trash2 className="w-[15px] h-[15px]" />
        </button>

        {/* 10. More Menu (⋮) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "more" ? null : "more")}
            title="More Actions"
            className={`h-7 w-6 rounded-md flex items-center justify-center transition ${
              openMenu === "more"
                ? "bg-tv-hover text-tv-fg"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            <MoreVertical className="w-[15px] h-[15px]" />
          </button>

          {openMenu === "more" && (
            <div className="tv-popover fixed left-1/2 -translate-x-1/2 top-[132px] sm:left-auto sm:translate-x-0 sm:absolute sm:top-10 sm:right-0 w-44 rounded-lg p-1 z-50 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  onClone();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                <Copy className="w-3.5 h-3.5" /> Clone Drawing
              </button>
              <button
                type="button"
                onClick={() => {
                  onBringToFront();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                <ArrowUpToLine className="w-3.5 h-3.5" /> Bring to Front
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendToBack();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" /> Send to Back
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdate({ visible: false });
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
              >
                <EyeOff className="w-3.5 h-3.5" /> Hide Drawing
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
