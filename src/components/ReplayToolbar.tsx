"use client";

import React, { useEffect, useRef, useState } from "react";
import { Candle, MarketSymbol } from "@/types/trading";
import { formatCurrency, formatPrice } from "@/lib/marketData";
import {
  SkipBack,
  SkipForward,
  Play,
  Pause,
  ChevronLeft,
  ChevronDown,
  X,
  PauseCircle,
  Calendar,
  SlidersHorizontal,
  ChevronsLeft,
} from "lucide-react";

export type ReplaySpeed = 0.1 | 0.25 | 0.5 | 1 | 2 | 3 | 5 | 10;

export const REPLAY_SPEEDS: ReplaySpeed[] = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10];

export const REPLAY_SPEED_INTERVAL_MS: Record<ReplaySpeed, number> = {
  0.1: 2200,
  0.25: 1300,
  0.5: 850,
  1: 520,
  2: 310,
  3: 210,
  5: 130,
  10: 65,
};

export interface ReplayPosition {
  side: "long" | "short";
  size: number;
  entryPrice: number;
  entryIndex: number;
}

interface ReplayToolbarProps {
  mode: "selecting" | "active";
  symbol: string;
  market: MarketSymbol;
  candles: Candle[];
  cutIndex: number;
  startIndex: number;
  currentIndex: number;
  isPlaying: boolean;
  speed: ReplaySpeed;
  pauseOnFill: boolean;
  orderSize: number;
  position: ReplayPosition | null;
  closedPnl: number;
  openPnl: number;
  onStartHere: () => void;
  onCancelSelect: () => void;
  onJumpToStart: () => void;
  onStepBack: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onChangeSpeed: (speed: ReplaySpeed) => void;
  onTogglePauseOnFill: () => void;
  onScrubToIndex: (index: number) => void;
  onChangeOrderSize: (size: number) => void;
  onPlaceReplayOrder: (side: "long" | "short") => void;
  onCloseReplayPosition: () => void;
  onExitReplay: () => void;
}

function formatUtcTimestamp(unixSec?: number): string {
  if (!unixSec) return "—";
  const d = new Date(unixSec * 1000);
  const mon = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
  const day = d.getUTCDate();
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${mon} ${day}, ${hh}:${mm}`;
}

export const ReplayToolbar: React.FC<ReplayToolbarProps> = ({
  mode,
  symbol,
  market,
  candles,
  cutIndex,
  startIndex,
  currentIndex,
  isPlaying,
  speed,
  pauseOnFill,
  orderSize,
  position,
  closedPnl,
  openPnl,
  onStartHere,
  onCancelSelect,
  onJumpToStart,
  onStepBack,
  onTogglePlay,
  onStepForward,
  onChangeSpeed,
  onTogglePauseOnFill,
  onScrubToIndex,
  onChangeOrderSize,
  onPlaceReplayOrder,
  onCloseReplayPosition,
  onExitReplay,
}) => {
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [scrubberOpen, setScrubberOpen] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setSpeedMenuOpen(false);
        setScrubberOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, []);

  const totalBars = candles.length;
  const maxIndex = Math.max(0, totalBars - 1);
  const barsLeft = Math.max(0, maxIndex - currentIndex);
  const currentBar = candles[mode === "selecting" ? cutIndex : currentIndex];
  const firstBar = candles[0];
  const lastBar = candles[maxIndex];
  const totalPnl = closedPnl + openPnl;
  const unitLabel =
    market.category === "Commodities" && (symbol.includes("XAU") || symbol.includes("XAG") || symbol.includes("XPT") || symbol === "GC1!" || symbol === "PAXGUSDT")
      ? "oz"
      : "qty";

  // Stage 1: Cut-Line Selection Bar ("Bar replay start")
  if (mode === "selecting") {
    return (
      <div
        ref={barRef}
        role="toolbar"
        aria-label="Bar replay start"
        className="h-[40px] w-full shrink-0 flex items-center justify-between px-3 bg-tv-surface border-t border-tv-border z-25 select-none text-[12px]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#3b82f6]/15 border border-[#3b82f6]/40 text-[#60a5fa] text-[11px] font-semibold">
            <ChevronsLeft className="w-3.5 h-3.5" />
            Bar Replay
          </span>
          <span className="text-tv-fg-secondary truncate">
            Replay from{" "}
            <span className="font-mono font-semibold text-tv-fg">
              {formatUtcTimestamp(currentBar?.time)} UTC
            </span>
          </span>
          <span className="hidden md:inline text-[11px] text-tv-fg-muted">
            ({Math.max(0, maxIndex - cutIndex)} bars to replay)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancelSelect}
            className="h-7 px-3 rounded-md bg-tv-elev border border-tv-border text-[11.5px] font-medium text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onStartHere}
            className="h-7 px-3.5 rounded-md bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-[11.5px] font-semibold shadow-sm transition"
          >
            Start here
          </button>
        </div>
      </div>
    );
  }

  // Stage 2: Active Bar Replay Toolbar
  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Bar replay"
      className="relative h-[42px] w-full shrink-0 flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-2.5 bg-tv-surface border-t border-[#3b82f6]/35 z-30 select-none text-[11.5px] overflow-x-auto md:overflow-visible no-scrollbar"
    >
      {/* Left Cluster: Playback Transport + Pause on Fill + Speed + Date & Scrubber */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Return to Start Bar */}
        <button
          type="button"
          onClick={onJumpToStart}
          disabled={currentIndex <= startIndex}
          title="Start bar — Return to replay start bar"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg disabled:opacity-35 transition"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>

        {/* Step Backward 1 Bar */}
        <button
          type="button"
          onClick={onStepBack}
          disabled={currentIndex <= 1}
          title="Previous bar (Left Arrow)"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg disabled:opacity-35 transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Play / Pause */}
        <button
          type="button"
          onClick={onTogglePlay}
          title={isPlaying ? "Pause replay (Space)" : "Play replay (Space)"}
          className={`w-8 h-7 rounded-md flex items-center justify-center transition ${
            isPlaying
              ? "bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
              : "bg-tv-elev border border-tv-border-strong text-tv-fg hover:bg-tv-hover"
          }`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        {/* Next Update / Advance 1 Bar */}
        <button
          type="button"
          onClick={onStepForward}
          disabled={currentIndex >= maxIndex}
          title="Next bar — Advance the replay by one bar (Right Arrow)"
          className="w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg disabled:opacity-35 transition"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>

        {/* Pause when an order fills */}
        <button
          type="button"
          onClick={onTogglePauseOnFill}
          title="Pause when an order fills"
          className={`w-7 h-7 rounded-md flex items-center justify-center border transition ${
            pauseOnFill
              ? "bg-[#3b82f6]/15 border-[#3b82f6]/45 text-[#60a5fa]"
              : "border-transparent text-tv-fg-muted hover:bg-tv-hover hover:text-tv-fg"
          }`}
        >
          <PauseCircle className="w-3.5 h-3.5" />
        </button>

        {/* Replay Speed Selector (0.1x - 10x) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setSpeedMenuOpen((v) => !v);
              setScrubberOpen(false);
            }}
            title="Replay speed — Choose how quickly the replay advances"
            className="h-7 px-2 rounded-md bg-tv-elev border border-tv-border hover:border-tv-border-strong flex items-center gap-1 font-mono text-[11px] font-semibold text-tv-fg transition"
          >
            <span>{speed}x</span>
            <ChevronDown className="w-3 h-3 opacity-60" />
          </button>

          {speedMenuOpen && (
            <div className="tv-popover fixed bottom-[100px] left-3 md:absolute md:bottom-9 md:left-0 w-28 rounded-lg p-1 z-50">
              <div className="px-2 py-1 text-[9.5px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                Replay Speed
              </div>
              {REPLAY_SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => {
                    onChangeSpeed(sp);
                    setSpeedMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1 rounded text-[11.5px] font-mono transition ${
                    speed === sp
                      ? "bg-[#2563eb]/20 text-[#60a5fa] font-semibold"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  <span>{sp}x</span>
                  {speed === sp && <span className="w-1.5 h-1.5 rounded-full bg-[#60a5fa]" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-1 hidden sm:block" />

        {/* Current Replay Date/Time */}
        <div
          className="hidden sm:flex items-center gap-1.5 h-7 px-2 rounded-md bg-tv-bg border border-tv-border font-mono text-[11px] text-tv-fg-secondary"
          title="Current replay candle timestamp (UTC)"
        >
          <Calendar className="w-3 h-3 text-tv-fg-muted" />
          <span>{formatUtcTimestamp(currentBar?.time)}</span>
        </div>

        {/* Move Through History (Scrubber Popover) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setScrubberOpen((v) => !v);
              setSpeedMenuOpen(false);
            }}
            title="Move through history — Scrub to any bar"
            className={`h-7 px-2 rounded-md border flex items-center gap-1.5 font-mono text-[11px] transition ${
              scrubberOpen
                ? "bg-[#3b82f6]/15 border-[#3b82f6]/45 text-[#60a5fa]"
                : "bg-tv-elev border-tv-border text-tv-fg-secondary hover:border-tv-border-strong hover:text-tv-fg"
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>
              {barsLeft} {barsLeft === 1 ? "bar" : "bars"} left
            </span>
          </button>

          {scrubberOpen && (
            <div className="tv-popover fixed inset-x-3 bottom-[100px] md:inset-x-auto md:absolute md:bottom-9 md:left-0 md:w-72 rounded-xl p-3 z-50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                  Replay Position
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#60a5fa]">
                  {formatUtcTimestamp(currentBar?.time)} UTC
                </span>
              </div>

              <input
                type="range"
                min={Math.min(10, maxIndex)}
                max={maxIndex}
                value={currentIndex}
                onChange={(e) => onScrubToIndex(Number(e.target.value))}
                className="w-full accent-[#3b82f6] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[10px] font-mono text-tv-fg-muted">
                <span>{formatUtcTimestamp(firstBar?.time)}</span>
                <span>
                  Bar {currentIndex + 1} / {totalBars}
                </span>
                <span>{formatUtcTimestamp(lastBar?.time)}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Cluster: Built-in Replay Order Execution (Sell / Size / Buy) + Live Replay P&L + Exit */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden lg:flex items-center gap-1 bg-tv-bg border border-tv-border rounded-md p-0.5">
          <button
            type="button"
            onClick={() => onPlaceReplayOrder("short")}
            title={`Sell ${orderSize} ${symbol} at market on the replay`}
            className="h-6 px-2.5 rounded bg-[#f23645]/15 hover:bg-[#f23645]/30 text-[#f23645] font-semibold text-[11px] transition"
          >
            Sell
          </button>

          <div className="flex items-center h-6 px-1.5 rounded bg-tv-elev border border-tv-border">
            <input
              type="number"
              min={0.01}
              step={1}
              value={orderSize}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v > 0) onChangeOrderSize(v);
              }}
              aria-label="Replay order size"
              className="w-10 bg-transparent text-center font-mono text-[11px] text-tv-fg outline-none tabular-nums"
            />
            <span className="text-[10px] text-tv-fg-muted pl-0.5">{unitLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => onPlaceReplayOrder("long")}
            title={`Buy ${orderSize} ${symbol} at market on the replay`}
            className="h-6 px-2.5 rounded bg-[#089981]/15 hover:bg-[#089981]/30 text-[#089981] font-semibold text-[11px] transition"
          >
            Buy
          </button>
        </div>

        {/* Open Position Badge + Quick Flatten */}
        {position && (
          <button
            type="button"
            onClick={onCloseReplayPosition}
            title={`Close open ${position.side.toUpperCase()} ${position.size} ${unitLabel} @ ${formatPrice(
              position.entryPrice,
              market.decimals
            )}`}
            className={`hidden xl:flex items-center gap-1 h-7 px-2 rounded-md border font-mono text-[10.5px] transition ${
              position.side === "long"
                ? "bg-[#089981]/12 border-[#089981]/35 text-[#089981] hover:bg-[#089981]/20"
                : "bg-[#f23645]/12 border-[#f23645]/35 text-[#f23645] hover:bg-[#f23645]/20"
            }`}
          >
            <span className="font-semibold">
              {position.side === "long" ? "L" : "S"} {position.size}
            </span>
            <span className="opacity-75">@{formatPrice(position.entryPrice, market.decimals)}</span>
            <X className="w-3 h-3 ml-0.5" />
          </button>
        )}

        {/* Replay P&L Readout */}
        <div
          className="hidden md:flex items-center gap-1.5 h-7 px-2 rounded-md bg-tv-elev border border-tv-border font-mono tabular-nums text-[11px]"
          title={`Replay P&L: ${formatCurrency(closedPnl, true)} closed, ${formatCurrency(
            openPnl,
            true
          )} open`}
        >
          <span className="text-[10px] font-sans text-tv-fg-muted">P&amp;L</span>
          <span
            className={`font-semibold ${
              totalPnl > 0
                ? "text-tv-up"
                : totalPnl < 0
                  ? "text-tv-down"
                  : "text-tv-fg-secondary"
            }`}
          >
            {formatCurrency(totalPnl, totalPnl !== 0)}
          </span>
        </div>

        <div className="h-4 w-[1px] bg-tv-border mx-0.5" />

        {/* Exit Replay */}
        <button
          type="button"
          onClick={onExitReplay}
          title="Exit replay — Leave replay and return to the live chart"
          className="h-7 px-2 rounded-md flex items-center gap-1 text-tv-fg-secondary hover:bg-[#f23645]/15 hover:text-[#f23645] transition text-[11px] font-medium"
        >
          <X className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Exit</span>
        </button>
      </div>
    </div>
  );
};
