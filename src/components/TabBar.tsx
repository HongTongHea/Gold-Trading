"use client";

import React, { useEffect, useRef, useState } from "react";
import { ThemeMode, Timeframe } from "@/types/trading";
import { MarketAssetIcon } from "./WatchlistPanel";
import {
  Plus,
  X,
  Activity,
  Pause,
  Play,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Palette,
  Check,
  RefreshCw,
} from "lucide-react";

export interface TabBarItem {
  id: string;
  symbol: string;
  timeframe: Timeframe;
}

interface TabBarProps {
  tabs: TabBarItem[];
  activeTabId: string;
  theme: ThemeMode;
  isLive: boolean;
  feedStatus: "connecting" | "live" | "fallback";
  feedSourceLabel: string;
  isRefreshing?: boolean;
  onRefreshData?: () => void;
  onSelectTab: (tabId: string) => void;
  onAddTab: () => void;
  onCloseTab: (tabId: string) => void;
  onToggleLive: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
}

const ChromeTabSpinner: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={`chrome-spinner-svg shrink-0 ${className}`}
  >
    <circle
      cx="12"
      cy="12"
      r="8.5"
      stroke="currentColor"
      strokeOpacity="0.18"
      strokeWidth="2.4"
    />
    <circle
      cx="12"
      cy="12"
      r="8.5"
      stroke="#60a5fa"
      strokeWidth="2.4"
      className="chrome-spinner-arc"
    />
  </svg>
);

export const TabBar: React.FC<TabBarProps> = ({
  tabs,
  activeTabId,
  theme,
  isLive,
  feedStatus,
  feedSourceLabel,
  isRefreshing = false,
  onRefreshData,
  onSelectTab,
  onAddTab,
  onCloseTab,
  onToggleLive,
  onChangeTheme,
}) => {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      ref={barRef}
      className="relative h-[36px] sm:h-[38px] w-full shrink-0 flex items-end justify-between px-2 sm:px-2.5 bg-tv-bg border-b border-tv-border z-40 select-none"
    >
      {/* Left: TH-VIEW-TRADER Brand + Browser-Style Switchable Chart Tabs */}
      <div className="flex items-end gap-1 min-w-0 flex-1 overflow-x-auto no-scrollbar">
        {/* TH-VIEW-TRADER Brand Emblem */}
        <div className="flex items-center gap-2 pr-2.5 sm:pr-3.5 mr-0.5 sm:mr-1 self-center shrink-0">
          <img
            src="/logo.svg"
            alt="TH-VIEW-TRADER"
            className="w-[26px] h-[26px] shrink-0 block select-none"
          />
          <div className="hidden sm:flex items-center gap-1 leading-none">
            <span className="text-[12.5px] font-bold tracking-[-0.01em] text-tv-fg whitespace-nowrap">
              TH-VIEW
            </span>
            <span className="text-[10.5px] font-semibold tracking-[0.06em] text-tv-up whitespace-nowrap px-1.5 py-[2px] rounded bg-tv-up/10 border border-tv-up/25">
              TRADER
            </span>
          </div>
        </div>

        {/* Chart Tabs Strip */}
        <div role="tablist" aria-label="Chart tabs" className="flex items-end gap-0.5 min-w-0">
          {tabs.map((tab, idx) => {
            const isActive = tab.id === activeTabId;
            const nextIsActive = tabs[idx + 1]?.id === activeTabId;

            return (
              <div key={tab.id} className="flex items-end shrink-0">
                <div
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={0}
                  onClick={() => onSelectTab(tab.id)}
                  onMouseDown={(e) => {
                    // Middle-click closes tab when more than 1 tab is open
                    if (e.button === 1 && tabs.length > 1) {
                      e.preventDefault();
                      onCloseTab(tab.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectTab(tab.id);
                    }
                  }}
                  title={`${tab.symbol} · ${tab.timeframe}`}
                  className={`group relative flex items-center gap-1.5 sm:gap-2 h-[31px] sm:h-[33px] pl-2 sm:pl-2.5 pr-1.5 sm:pr-2 cursor-pointer transition-colors ${
                    isActive
                      ? "bg-tv-surface text-tv-fg rounded-t-[9px] border-t border-x border-tv-border-strong -mb-[1px] pb-[1px] z-10"
                      : "bg-transparent text-tv-fg-secondary hover:bg-tv-hover/40 hover:text-tv-fg rounded-t-[8px]"
                  }`}
                >
                  {isActive && isRefreshing ? (
                    <ChromeTabSpinner className="w-[15px] h-[15px]" />
                  ) : (
                    <MarketAssetIcon symbol={tab.symbol} size="xs" />
                  )}

                  <span
                    className={`text-[12px] tracking-tight whitespace-nowrap ${
                      isActive ? "font-semibold text-tv-fg" : "font-medium"
                    }`}
                  >
                    {tab.symbol}
                  </span>

                  <span className="text-[11px] font-mono text-tv-fg-muted whitespace-nowrap">
                    {tab.timeframe}
                  </span>

                  {tabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                      title={`Close ${tab.symbol} tab`}
                      aria-label={`Close ${tab.symbol} tab`}
                      className={`w-4 h-4 rounded flex items-center justify-center transition ${
                        isActive
                          ? "text-tv-fg-muted opacity-60 hover:opacity-100 hover:bg-tv-hover hover:text-tv-fg"
                          : "text-tv-fg-muted opacity-0 group-hover:opacity-80 hover:!opacity-100 hover:bg-tv-hover hover:text-tv-fg"
                      }`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Subtle hairline separator between inactive tabs */}
                {!isActive && !nextIsActive && (
                  <span className="self-center h-3.5 w-[1px] bg-tv-border/80 mx-0.5 shrink-0" />
                )}
              </div>
            );
          })}

          {/* Add New Chart Tab (+) */}
          <button
            type="button"
            onClick={onAddTab}
            title="New chart tab"
            aria-label="New chart tab"
            className="self-center ml-1 w-7 h-7 rounded-md flex items-center justify-center text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right: Feed Status + Fullscreen + Theme Switcher */}
      <div className="flex items-center gap-1.5 self-center shrink-0 pl-2">
        <button
          onClick={onToggleLive}
          className={`flex items-center gap-1.5 h-6 px-2 rounded text-[10.5px] font-medium border transition ${
            isLive
              ? feedStatus === "live"
                ? "bg-tv-up/10 border-tv-up/30 text-tv-up"
                : feedStatus === "connecting"
                  ? "bg-tv-elev border-tv-border-strong text-tv-fg-secondary"
                  : "bg-tv-down/10 border-tv-down/30 text-tv-down"
              : "bg-tv-elev border-tv-border text-tv-fg-muted hover:text-tv-fg"
          }`}
          title={
            isLive
              ? `Real-time feed (${feedSourceLabel}) — Click to pause`
              : "Resume real-time market feed"
          }
        >
          {isLive ? (
            <>
              <span
                className={`w-1.5 h-1.5 rounded-full tv-live-dot ${
                  feedStatus === "live"
                    ? "bg-tv-up"
                    : feedStatus === "connecting"
                      ? "bg-tv-fg-secondary"
                      : "bg-tv-down"
                }`}
              />
              <span className="hidden sm:inline">
                {feedStatus === "live"
                  ? "LIVE"
                  : feedStatus === "connecting"
                    ? "SYNCING"
                    : "OFFLINE"}
              </span>
              <Pause className="w-2.5 h-2.5" />
            </>
          ) : (
            <>
              <Activity className="w-3 h-3" />
              <span className="hidden sm:inline">PAUSED</span>
              <Play className="w-2.5 h-2.5" />
            </>
          )}
        </button>

        {onRefreshData && (
          <button
            type="button"
            onClick={onRefreshData}
            disabled={isRefreshing}
            title={isRefreshing ? "Loading..." : "Reload live market feed"}
            aria-label="Refresh live market feed"
            className={`flex items-center justify-center w-6 h-6 rounded-full transition ${
              isRefreshing
                ? "bg-[#3b82f6]/15 text-[#60a5fa]"
                : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg active:scale-95"
            }`}
          >
            {isRefreshing ? (
              <ChromeTabSpinner className="w-3.5 h-3.5" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        <button
          onClick={toggleFullscreen}
          className="hidden sm:flex items-center justify-center w-6 h-6 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
        </button>

        <div className="relative">
          <button
            onClick={() => setThemeMenuOpen((v) => !v)}
            className="flex items-center justify-center w-6 h-6 rounded text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg transition"
            title="Switch Theme"
          >
            {theme === "light" ? (
              <Sun className="w-3.5 h-3.5" />
            ) : theme === "midnight" ? (
              <Palette className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>
          {themeMenuOpen && (
            <div className="tv-popover absolute top-8 right-0 w-52 rounded-lg p-1.5 z-50">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-tv-fg-muted">
                TH-VIEW-TRADER Themes
              </div>
              {(
                [
                  { id: "obsidian", label: "TH-VIEW-TRADER Charcoal", dot: "#121215" },
                  { id: "midnight", label: "Midnight Violet", dot: "#8b5cf6" },
                  { id: "light", label: "Daylight Crisp", dot: "#f8fafc" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onChangeTheme(t.id);
                    setThemeMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12px] transition ${
                    theme === t.id
                      ? "bg-tv-hover text-tv-fg font-medium"
                      : "text-tv-fg-secondary hover:bg-tv-hover hover:text-tv-fg"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full border border-tv-border-strong"
                      style={{ backgroundColor: t.dot }}
                    />
                    {t.label}
                  </span>
                  {theme === t.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
