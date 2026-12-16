"use client";

import React, { useEffect, useState } from "react";
import { PriceScaleMode, Timeframe } from "@/types/trading";
import { RefreshCw } from "lucide-react";

interface BottomDrawerProps {
  activeRange: string;
  priceScaleMode: PriceScaleMode;
  feedSourceLabel: string;
  isRefreshing?: boolean;
  onRefreshData?: () => void;
  onSelectRange: (preset: { id: string; timeframe: Timeframe; bars: number }) => void;
  onChangePriceScale: (mode: PriceScaleMode) => void;
  onAutoFit: () => void;
}

const RANGE_PRESETS: { id: string; label: string; timeframe: Timeframe; bars: number }[] = [
  { id: "1D", label: "1D", timeframe: "5m", bars: 72 },
  { id: "5D", label: "5D", timeframe: "15m", bars: 96 },
  { id: "1M", label: "1M", timeframe: "1H", bars: 120 },
  { id: "3M", label: "3M", timeframe: "4H", bars: 110 },
  { id: "6M", label: "6M", timeframe: "1D", bars: 125 },
  { id: "1Y", label: "1Y", timeframe: "1D", bars: 200 },
  { id: "ALL", label: "ALL", timeframe: "1W", bars: 180 },
];

export const BottomDrawer: React.FC<BottomDrawerProps> = ({
  activeRange,
  priceScaleMode,
  feedSourceLabel,
  isRefreshing = false,
  onRefreshData,
  onSelectRange,
  onChangePriceScale,
  onAutoFit,
}) => {
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, "0");
      const mm = String(now.getUTCMinutes()).padStart(2, "0");
      const ss = String(now.getUTCSeconds()).padStart(2, "0");
      setClock(`${hh}:${mm}:${ss} (UTC)`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <footer className="h-[32px] w-full shrink-0 flex items-center justify-between gap-2 px-2 sm:px-3 bg-tv-surface border-t border-tv-border z-20 select-none text-[11px]">
      {/* Left: Date Range Quick Selectors */}
      <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar min-w-0">
        {RANGE_PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelectRange(p)}
            className={`h-6 px-1.5 sm:px-2 rounded text-[11px] font-medium shrink-0 transition ${
              activeRange === p.id
                ? "bg-tv-hover text-tv-fg font-semibold"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Right: Live Feed Source + UTC Clock + Scale Mode Toggles (%, log, auto) */}
      <div className="flex items-center gap-2 sm:gap-3 font-mono tabular-nums text-[11px] shrink-0">
        <span className="hidden lg:inline text-[10.5px] font-sans text-tv-fg-muted whitespace-nowrap truncate max-w-[260px]">
          {feedSourceLabel}
        </span>

        <span className="hidden sm:inline text-tv-fg-secondary">{clock}</span>

        <div className="hidden sm:block h-3.5 w-[1px] bg-tv-border" />

        <div className="flex items-center gap-0.5 font-sans">
          <button
            onClick={() =>
              onChangePriceScale(priceScaleMode === "percent" ? "normal" : "percent")
            }
            className={`h-6 px-1.5 rounded text-[11px] font-medium transition ${
              priceScaleMode === "percent"
                ? "bg-tv-hover text-tv-fg font-semibold"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
            title="Toggle Percentage Scale"
          >
            %
          </button>
          <button
            onClick={() => onChangePriceScale(priceScaleMode === "log" ? "normal" : "log")}
            className={`h-6 px-1.5 rounded text-[11px] font-medium transition ${
              priceScaleMode === "log"
                ? "bg-tv-hover text-tv-fg font-semibold"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
            }`}
            title="Toggle Logarithmic Scale"
          >
            log
          </button>
          <button
            onClick={onAutoFit}
            className="h-6 px-1.5 rounded text-[11px] font-medium text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
            title="Auto-fit Chart Scale"
          >
            auto
          </button>

          {onRefreshData && (
            <>
              <div className="h-3.5 w-[1px] bg-tv-border mx-1" />
              <button
                type="button"
                onClick={onRefreshData}
                disabled={isRefreshing}
                title="Refresh live chart & market data"
                aria-label="Refresh live data"
                className={`h-6 px-1.5 rounded flex items-center gap-1 text-[11px] font-medium transition ${
                  isRefreshing
                    ? "bg-tv-up/12 text-tv-up"
                    : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                }`}
              >
                <RefreshCw
                  className={`w-3 h-3 ${isRefreshing ? "animate-spin text-tv-up" : ""}`}
                />
                <span className="hidden md:inline">{isRefreshing ? "Syncing" : "Refresh"}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </footer>
  );
};
