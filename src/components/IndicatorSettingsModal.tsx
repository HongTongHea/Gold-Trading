"use client";

import React, { useEffect, useState } from "react";
import {
  DEFAULT_INDICATOR_SETTINGS,
  IndicatorConfig,
  IndicatorSettings,
} from "@/types/trading";
import { Check, ChevronDown, X } from "lucide-react";

interface IndicatorSettingsModalProps {
  indicatorKey: keyof IndicatorConfig | null;
  settings: IndicatorSettings;
  onSave: (next: IndicatorSettings) => void;
  onClose: () => void;
}

const INDICATOR_TITLES: Record<keyof IndicatorConfig, string> = {
  chochSweep: "CHoCH Sweep",
  smartSignals: "LuxAlgo® - Signals & Overlays™ [7.3.4]",
  priceActionConcepts: "LuxAlgo® - Price Action Concepts™ [2.3.4]",
  oscillatorMatrix: "LuxAlgo® - Oscillator Matrix™ [7.2.3]",
  msFibQuarters: "MS Fib Quarters",
  nyOpens: "NY Opens",
  superTrend: "SuperTrend",
  macd: "MACD",
  cvd: "Cumulative Volume Delta (CVD)",
  volumeBubbles: "Volume Bubbles",
  emaRibbon: "EMA 20 / 50 Ribbon",
  bollinger: "Bollinger Bands (BB)",
  donchian: "Donchian Channels (DC)",
  sma200: "Simple Moving Average (SMA)",
  rsi: "Relative Strength Index (RSI)",
  vrvp: "Visible Range Volume Profile (VRVP)",
  tradeLevels: "Model · Real-Data Entry / TP / SL",
  orderBlocks: "Order Blocks · OB + CHoCH Confirmation",
  volume: "Volume Histogram",
  vwap: "Session VWAP",
  autoFvg: "Fair Value Gaps (FVG)",
  pivots: "Pivot Points Standard",
  keltner: "Keltner Channels (KC)",
  ichimoku: "Ichimoku Cloud",
  parabolicSar: "Parabolic SAR (SAR)",
  stochastic: "Stochastic Oscillator",
  atrPane: "Average True Range (ATR)",
  adxPane: "Average Directional Index (ADX)",
};

const InfoDot: React.FC<{ tip: string; onToggleTip?: () => void }> = ({ tip, onToggleTip }) => (
  <button
    type="button"
    title={tip}
    aria-label={tip}
    onClick={(e) => {
      e.preventDefault();
      e.stopPropagation();
      onToggleTip?.();
    }}
    className="inline-flex items-center justify-center w-[18px] h-[18px] sm:w-[15px] sm:h-[15px] rounded-full bg-white/[0.08] text-[#8d919e] hover:text-white hover:bg-white/[0.16] text-[10px] font-serif italic select-none cursor-help transition shrink-0"
  >
    i
  </button>
);

const VelaCheckbox: React.FC<{
  label: string;
  checked: boolean;
  tip: string;
  onChange: (next: boolean) => void;
}> = ({ label, checked, tip, onChange }) => {
  const [showTip, setShowTip] = useState(false);
  return (
    <div className="py-2 sm:py-1.5">
      <div className="flex items-center justify-between sm:justify-start gap-2.5">
        <label className="flex items-center gap-2.5 cursor-pointer select-none group min-h-[28px] sm:min-h-0">
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`w-[20px] h-[20px] sm:w-[18px] sm:h-[18px] rounded-[5px] sm:rounded-[4px] border flex items-center justify-center transition shrink-0 ${
              checked
                ? "bg-white border-white text-[#111216]"
                : "bg-[#17181d] border-white/[0.22] text-transparent hover:border-white/[0.4]"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </button>
          <span className="text-[13.5px] sm:text-[13px] text-[#e2e4ec] group-hover:text-white transition">
            {label}
          </span>
        </label>
        <InfoDot tip={tip} onToggleTip={() => setShowTip((s) => !s)} />
      </div>
      {showTip && (
        <p className="text-[11.5px] text-[#8b8f9c] mt-1 pl-[30px] sm:pl-7 leading-relaxed">{tip}</p>
      )}
    </div>
  );
};

const VelaNumberRow: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  tip: string;
  onChange: (next: number) => void;
}> = ({ label, value, min = 0, max = 50000, step = 1, tip, onChange }) => {
  const [showTip, setShowTip] = useState(false);
  const [rawText, setRawText] = useState<string>(String(value));

  useEffect(() => {
    setRawText(String(value));
  }, [value]);

  const commitVal = (n: number) => {
    const clamped = Math.max(min, Math.min(max, n));
    const rounded = step < 1 ? Number(clamped.toFixed(2)) : Math.round(clamped);
    setRawText(String(rounded));
    onChange(rounded);
  };

  return (
    <div className="py-2 sm:py-1.5">
      <div className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[1fr_236px] sm:items-center sm:gap-3">
        <div className="flex items-center justify-between sm:block">
          <span className="text-[13.5px] sm:text-[13px] text-[#e2e4ec]">{label}</span>
          <span className="sm:hidden">
            <InfoDot tip={tip} onToggleTip={() => setShowTip((s) => !s)} />
          </span>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            onClick={() => commitVal(value - step)}
            className="sm:hidden w-[40px] h-[40px] rounded-[8px] bg-[#1b1c22] border border-white/[0.16] active:bg-white/[0.14] text-white text-[18px] font-medium flex items-center justify-center shrink-0"
          >
            −
          </button>
          <input
            type="text"
            inputMode={step < 1 ? "decimal" : "numeric"}
            value={rawText}
            onChange={(e) => {
              const nextStr = e.target.value;
              setRawText(nextStr);
              if (nextStr.trim() === "" || nextStr === "-" || nextStr.endsWith(".")) return;
              const parsed = Number(nextStr);
              if (Number.isFinite(parsed)) {
                onChange(Math.max(min, Math.min(max, parsed)));
              }
            }}
            onBlur={() => {
              const parsed = Number(rawText);
              if (!Number.isFinite(parsed) || rawText.trim() === "") {
                setRawText(String(value));
              } else {
                commitVal(parsed);
              }
            }}
            className="w-full sm:w-[122px] h-[40px] sm:h-[34px] px-3 sm:px-2.5 rounded-[8px] sm:rounded-[7px] bg-[#17181d] border border-white/[0.16] focus:border-white/[0.38] text-[14px] sm:text-[13px] font-mono text-white text-center sm:text-left outline-none transition"
          />
          <button
            type="button"
            aria-label={`Increase ${label}`}
            onClick={() => commitVal(value + step)}
            className="sm:hidden w-[40px] h-[40px] rounded-[8px] bg-[#1b1c22] border border-white/[0.16] active:bg-white/[0.14] text-white text-[18px] font-medium flex items-center justify-center shrink-0"
          >
            +
          </button>
          <span className="hidden sm:inline-flex">
            <InfoDot tip={tip} onToggleTip={() => setShowTip((s) => !s)} />
          </span>
        </div>
      </div>
      {showTip && <p className="text-[11.5px] text-[#8b8f9c] mt-1 leading-relaxed">{tip}</p>}
    </div>
  );
};

const VelaSelectRow: React.FC<{
  label: string;
  value: string;
  options: string[];
  tip: string;
  onChange: (next: string) => void;
}> = ({ label, value, options, tip, onChange }) => {
  const [open, setOpen] = useState(false);
  const [showTip, setShowTip] = useState(false);

  return (
    <div className="py-2 sm:py-1.5">
      <div className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[1fr_236px] sm:items-center sm:gap-3">
        <div className="flex items-center justify-between sm:block">
          <span className="text-[13.5px] sm:text-[13px] text-[#e2e4ec]">{label}</span>
          <span className="sm:hidden">
            <InfoDot tip={tip} onToggleTip={() => setShowTip((s) => !s)} />
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-none">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="w-full sm:w-[210px] h-[40px] sm:h-[34px] px-3 sm:px-2.5 rounded-[8px] sm:rounded-[7px] bg-[#17181d] border border-white/[0.16] hover:border-white/[0.28] focus:border-white/[0.38] text-[13.5px] sm:text-[12.5px] text-white outline-none cursor-pointer transition flex items-center justify-between gap-2 text-left"
            >
              <span className="truncate">{value}</span>
              <ChevronDown
                className={`w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#9ca0ae] shrink-0 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
            {open && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                <div className="absolute left-0 top-[44px] sm:top-[38px] z-20 w-full sm:w-[210px] rounded-[9px] sm:rounded-[8px] bg-[#1b1c22] border border-white/[0.14] shadow-[0_12px_32px_rgba(0,0,0,0.65)] py-1 overflow-hidden">
                  {options.map((opt) => {
                    const active = opt === value;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          onChange(opt);
                          setOpen(false);
                        }}
                        className={`w-full px-3 sm:px-2.5 py-2.5 sm:py-2 text-left text-[13px] sm:text-[12.5px] flex items-center justify-between transition ${
                          active
                            ? "bg-white/[0.08] text-white font-medium"
                            : "text-[#cfd3de] hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        <span className="truncate">{opt}</span>
                        {active && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <span className="hidden sm:inline-flex">
            <InfoDot tip={tip} onToggleTip={() => setShowTip((s) => !s)} />
          </span>
        </div>
      </div>
      {showTip && <p className="text-[11.5px] text-[#8b8f9c] mt-1 leading-relaxed">{tip}</p>}
    </div>
  );
};

const SectionHeading: React.FC<{ title: string; first?: boolean }> = ({ title, first }) => (
  <div
    className={`text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#7c808d] pb-2 ${
      first ? "pt-1" : "pt-5"
    }`}
  >
    {title}
  </div>
);

export const IndicatorSettingsModal: React.FC<IndicatorSettingsModalProps> = ({
  indicatorKey,
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<IndicatorSettings>(settings);
  const [activeTab, setActiveTab] = useState<"inputs" | "properties">("inputs");

  useEffect(() => {
    if (indicatorKey) {
      setDraft(JSON.parse(JSON.stringify(settings)) as IndicatorSettings);
      setActiveTab("inputs");
    }
  }, [indicatorKey, settings]);

  useEffect(() => {
    if (!indicatorKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [indicatorKey, onClose]);

  if (!indicatorKey) return null;

  const title = INDICATOR_TITLES[indicatorKey] ?? "Indicator Settings";

  const handleResetDefaults = () => {
    setDraft((prev) => ({
      ...prev,
      ...(indicatorKey in DEFAULT_INDICATOR_SETTINGS
        ? {
            [indicatorKey]: JSON.parse(
              JSON.stringify(
                DEFAULT_INDICATOR_SETTINGS[indicatorKey as keyof IndicatorSettings]
              )
            ),
          }
        : {}),
      properties: { ...DEFAULT_INDICATOR_SETTINGS.properties },
    }));
  };

  const handleConfirm = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/72 backdrop-blur-[3px] p-0 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] max-h-[90dvh] sm:max-h-[88vh] bg-[#16171c] border-t sm:border border-white/[0.12] rounded-t-[16px] sm:rounded-[12px] shadow-[0_24px_70px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden text-[#e6e8ef]">
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/[0.18]" />
        </div>
        {/* Header */}
        <div className="px-4 sm:px-5 pt-2.5 sm:pt-4 pb-2.5 flex items-center justify-between shrink-0">
          <h2 className="text-[16px] sm:text-[17px] font-semibold tracking-[-0.01em] text-white truncate pr-2">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Indicator Settings"
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#9ca0ae] hover:text-white hover:bg-white/[0.08] transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Vela Underlined Tabs: Inputs + Properties */}
        <div className="px-5 border-b border-white/[0.08] flex items-center gap-6 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("inputs")}
            className={`pb-2.5 text-[13px] font-medium border-b-2 -mb-[1px] transition ${
              activeTab === "inputs"
                ? "text-white border-white"
                : "text-[#8b8f9c] border-transparent hover:text-white"
            }`}
          >
            Inputs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("properties")}
            className={`pb-2.5 text-[13px] font-medium border-b-2 -mb-[1px] transition ${
              activeTab === "properties"
                ? "text-white border-white"
                : "text-[#8b8f9c] border-transparent hover:text-white"
            }`}
          >
            Properties
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-0.5">
          {activeTab === "properties" ? (
            <>
              <SectionHeading title="SCRIPT EXECUTION & LIMITS" first />
              <VelaNumberRow
                label="Max bars back"
                value={draft.properties.maxBarsBack}
                min={0}
                max={5000}
                tip="Maximum historical bar buffer allocated for series lookbacks (0 = auto)."
                onChange={(v) =>
                  setDraft((d) => ({ ...d, properties: { ...d.properties, maxBarsBack: Math.max(0, Math.round(v)) } }))
                }
              />
              <VelaNumberRow
                label="Max lines count"
                value={draft.properties.maxLinesCount}
                min={10}
                max={500}
                tip="Maximum horizontal and trend lines kept on chart."
                onChange={(v) =>
                  setDraft((d) => ({ ...d, properties: { ...d.properties, maxLinesCount: Math.max(10, Math.round(v)) } }))
                }
              />
              <VelaNumberRow
                label="Max labels count"
                value={draft.properties.maxLabelsCount}
                min={10}
                max={500}
                tip="Maximum signal/structure labels kept on chart."
                onChange={(v) =>
                  setDraft((d) => ({ ...d, properties: { ...d.properties, maxLabelsCount: Math.max(10, Math.round(v)) } }))
                }
              />
              <VelaNumberRow
                label="Max boxes count"
                value={draft.properties.maxBoxesCount}
                min={10}
                max={500}
                tip="Maximum order block, FVG, and zone boxes kept on chart."
                onChange={(v) =>
                  setDraft((d) => ({ ...d, properties: { ...d.properties, maxBoxesCount: Math.max(10, Math.round(v)) } }))
                }
              />
              <VelaNumberRow
                label="Calc bars count"
                value={draft.properties.calcBarsCount}
                min={100}
                max={50000}
                step={500}
                tip="Maximum historical bars evaluated during script execution."
                onChange={(v) =>
                  setDraft((d) => ({ ...d, properties: { ...d.properties, calcBarsCount: Math.max(100, Math.round(v)) } }))
                }
              />
            </>
          ) : (
            <>
              {/* 1. CHoCH SWEEP (Exact Vela Match) */}
              {indicatorKey === "chochSweep" && (
                <>
                  <SectionHeading title="MARKET STRUCTURE" first />
                  <VelaNumberRow
                    label="Swing Length"
                    value={draft.chochSweep.swingLength}
                    min={2}
                    max={30}
                    tip="Number of candles used on each side to detect swing highs and lows."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, swingLength: Math.max(2, Math.min(30, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show BOS"
                    checked={draft.chochSweep.showBos}
                    tip="Display Break of Structure continuation lines and labels."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, chochSweep: { ...d.chochSweep, showBos: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show CHoCH"
                    checked={draft.chochSweep.showChoch}
                    tip="Display Change of Character reversal lines and labels."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, chochSweep: { ...d.chochSweep, showChoch: checked } }))
                    }
                  />

                  <SectionHeading title="SWEEP SETUP" />
                  <VelaNumberRow
                    label="Setup Expiry (bars)"
                    value={draft.chochSweep.setupExpiryBars}
                    min={10}
                    max={400}
                    tip="Maximum number of bars a pending liquidity sweep setup remains active."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, setupExpiryBars: Math.max(10, Math.min(400, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Pending Levels"
                    checked={draft.chochSweep.showPendingLevels}
                    tip="Show active pending CHoCH Sweep TP/SL target projections."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, chochSweep: { ...d.chochSweep, showPendingLevels: checked } }))
                    }
                  />

                  <SectionHeading title="STOP LOSS / TAKE PROFIT" />
                  <VelaSelectRow
                    label="Exit Mode"
                    value={draft.chochSweep.exitMode}
                    options={[
                      "ATR Stop + ATR Target",
                      "Swing Stop + 2R Target",
                      "Fixed R:R (1:2.5)",
                    ]}
                    tip="Method used to project CHoCH Sweep Stop Loss and Take Profit zones."
                    onChange={(next) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: {
                          ...d.chochSweep,
                          exitMode: next as IndicatorSettings["chochSweep"]["exitMode"],
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="ATR Length"
                    value={draft.chochSweep.atrLength}
                    min={2}
                    max={100}
                    tip="Lookback period for Average True Range volatility."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, atrLength: Math.max(2, Math.min(100, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Stop ATR Multiplier"
                    value={draft.chochSweep.stopAtrMult}
                    min={0.2}
                    max={10}
                    step={0.1}
                    tip="ATR multiplier distance from entry to Stop Loss."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, stopAtrMult: Math.max(0.2, Math.min(10, Number(v.toFixed(2)))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Target ATR Multiplier"
                    value={draft.chochSweep.targetAtrMult}
                    min={0.5}
                    max={15}
                    step={0.1}
                    tip="ATR multiplier distance from entry to Take Profit."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, targetAtrMult: Math.max(0.5, Math.min(15, Number(v.toFixed(2)))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Sweep Stop Buffer (ATR)"
                    value={draft.chochSweep.sweepStopBufferAtr}
                    min={0}
                    max={5}
                    step={0.1}
                    tip="Extra ATR padding beyond the sweep wick extreme for stop placement."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        chochSweep: { ...d.chochSweep, sweepStopBufferAtr: Math.max(0, Math.min(5, Number(v.toFixed(2)))) },
                      }))
                    }
                  />
                </>
              )}

              {/* 2. ORDER BLOCKS · OB + REJECTION + ENGULFING + CHoCH */}
              {indicatorKey === "orderBlocks" && (
                <>
                  <SectionHeading title="ORDER BLOCK CONFIRMATION" first />
                  <div className="mb-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[11.5px] leading-relaxed text-[#9ca0ae]">
                    <div className="font-semibold text-white">Rule: OB + CHoCH = setup</div>
                    <div className="mt-1">
                      Bullish OB: touch → lower-wick rejection → bullish engulfing → bullish
                      CHoCH → BUY. Bearish OB mirrors this for SELL.
                    </div>
                    <div className="mt-1 text-amber-300/90">
                      Touch without confirmation = WAIT. A close through the OB far side
                      invalidates the zone — do not chase against the break.
                    </div>
                    <div className="mt-1 text-[#7c808d]">
                      Suggested use on XAUUSD: H1 for direction bias, M15 to locate the OB,
                      M5 to wait for the entry confirmation.
                    </div>
                  </div>
                  <VelaNumberRow
                    label="Structure Lookback"
                    value={draft.orderBlocks.structureLookback}
                    min={3}
                    max={50}
                    tip="Prior candle count used to detect the displacement break, CHoCH prior high/low, and swing target."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: {
                          ...d.orderBlocks,
                          structureLookback: Math.max(3, Math.min(50, Math.round(v))),
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Confirmation Window (bars)"
                    value={draft.orderBlocks.confirmationWindowBars}
                    min={5}
                    max={200}
                    tip="Maximum bars after the first OB touch for rejection, engulfing and CHoCH to complete. Expired zones are discarded."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: {
                          ...d.orderBlocks,
                          confirmationWindowBars: Math.max(5, Math.min(200, Math.round(v))),
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Rejection Wick (% of range)"
                    value={draft.orderBlocks.rejectionWickPct}
                    min={20}
                    max={80}
                    step={5}
                    tip="Minimum rejection wick as a percentage of the candle range: lower wick for a bullish OB, upper wick for a bearish OB."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: {
                          ...d.orderBlocks,
                          rejectionWickPct: Math.max(20, Math.min(80, Math.round(v))),
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Impulse Size (ATR multiple)"
                    value={draft.orderBlocks.impulseAtrMult}
                    min={0.3}
                    max={4}
                    step={0.1}
                    tip="Minimum displacement candle body versus ATR(14) required to create an order block."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: {
                          ...d.orderBlocks,
                          impulseAtrMult: Math.max(0.3, Math.min(4, Number(v.toFixed(2)))),
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Invalidation Close Buffer (ATR)"
                    value={draft.orderBlocks.invalidationBufferAtr}
                    min={0}
                    max={2}
                    step={0.05}
                    tip="How far a candle close must pass the OB far side before the zone is invalidated. Wicks through that close back inside do not invalidate."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: {
                          ...d.orderBlocks,
                          invalidationBufferAtr: Math.max(0, Math.min(2, Number(v.toFixed(2)))),
                        },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show OB Confirmation Checklist"
                    checked={draft.orderBlocks.showChecklist}
                    tip="Show the top-left Touch → Rejection → Engulfing → CHoCH checklist with the confirmed Entry, SL and TP levels."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: { ...d.orderBlocks, showChecklist: checked },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Confirmed Setup Levels"
                    checked={draft.orderBlocks.showSetupLevels}
                    tip="Draw Entry, SL beyond the OB and structural TP lines on the chart only after all confirmations are complete."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        orderBlocks: { ...d.orderBlocks, showSetupLevels: checked },
                      }))
                    }
                  />
                </>
              )}

              {/* 2. SIGNALS & OVERLAYS [7.3.4] */}
              {indicatorKey === "smartSignals" && (
                <>
                  <SectionHeading title="BASIC SETTINGS" first />
                  <VelaSelectRow
                    label="Presets / Filters"
                    value={draft.smartSignals.presetFilter}
                    options={["None", "Trend Filter", "Squeeze Filter"]}
                    tip="Optional signal confirmation filter applied to entry triggers."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        smartSignals: {
                          ...d.smartSignals,
                          presetFilter: v as IndicatorSettings["smartSignals"]["presetFilter"],
                        },
                      }))
                    }
                  />
                  <VelaSelectRow
                    label="Signal Mode"
                    value={draft.smartSignals.signalMode}
                    options={["Confirmation + Exits", "Confirmation Only", "Contrarian + Exits"]}
                    tip="Choose between Confirmation signals, Contrarian reversals, and exit marks."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        smartSignals: {
                          ...d.smartSignals,
                          signalMode: v as IndicatorSettings["smartSignals"]["signalMode"],
                        },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Signals Sensitivity"
                    value={draft.smartSignals.sensitivity}
                    min={4}
                    max={25}
                    tip="Higher values reduce signal frequency and focus on major swing trends."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        smartSignals: { ...d.smartSignals, sensitivity: Math.max(4, Math.min(25, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Confirmation Badges"
                    checked={draft.smartSignals.showBadges}
                    tip="Display ▲+ / ▲ / ▼+ / ▼ confirmation badges on the chart."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, smartSignals: { ...d.smartSignals, showBadges: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Exit Markers (×)"
                    checked={draft.smartSignals.showExitMarkers}
                    tip="Plot exhaustion cross markers when momentum stretches beyond baseline."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, smartSignals: { ...d.smartSignals, showExitMarkers: checked } }))
                    }
                  />

                  <SectionHeading title="INDICATOR OVERLAY" />
                  <VelaCheckbox
                    label="Smart Trail"
                    checked={draft.smartSignals.showSmartTrail}
                    tip="Dynamic blue/crimson volatility trailing cloud that adapts to trend direction."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, smartSignals: { ...d.smartSignals, showSmartTrail: checked } }))
                    }
                  />
                  <VelaNumberRow
                    label="Smart Trail Strength"
                    value={draft.smartSignals.smartTrailStrength}
                    min={1}
                    max={10}
                    tip="Smoothing factor controlling Smart Trail reactivity."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        smartSignals: { ...d.smartSignals, smartTrailStrength: Math.max(1, Math.min(10, Math.round(v))) },
                      }))
                    }
                  />

                  <SectionHeading title="ADVANCED & DASHBOARD" />
                  <VelaSelectRow
                    label="Autopilot Sensitivity"
                    value={draft.smartSignals.autopilotSensitivity}
                    options={["Off", "Short-Term", "Mid-Term", "Long-Term"]}
                    tip="Automatically tunes Signals Sensitivity based on recent market volatility."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        smartSignals: {
                          ...d.smartSignals,
                          autopilotSensitivity: v as IndicatorSettings["smartSignals"]["autopilotSensitivity"],
                        },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Bottom-Right Dashboard"
                    checked={draft.smartSignals.showDashboard}
                    tip="Show Optimal Sensitivity, Trend Strength %, and Regime table."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, smartSignals: { ...d.smartSignals, showDashboard: checked } }))
                    }
                  />
                </>
              )}

              {/* 3. PRICE ACTION CONCEPTS [2.3.4] */}
              {indicatorKey === "priceActionConcepts" && (
                <>
                  <SectionHeading title="MARKET STRUCTURE" first />
                  <VelaSelectRow
                    label="Internal Structure"
                    value={draft.priceActionConcepts.internalStructure}
                    options={["All", "BOS Only", "CHoCH Only", "None"]}
                    tip="Filter real-time internal market structure breaks (BOS, CHoCH, CHoCH+)."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: {
                          ...d.priceActionConcepts,
                          internalStructure: v as IndicatorSettings["priceActionConcepts"]["internalStructure"],
                        },
                      }))
                    }
                  />
                  <VelaSelectRow
                    label="Swing Structure"
                    value={draft.priceActionConcepts.swingStructure}
                    options={["All", "None"]}
                    tip="Toggle macro swing structure BOS / CHoCH / CHoCH+ breaks."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: {
                          ...d.priceActionConcepts,
                          swingStructure: v as IndicatorSettings["priceActionConcepts"]["swingStructure"],
                        },
                      }))
                    }
                  />

                  <SectionHeading title="VOLUMETRIC ORDER BLOCKS" />
                  <VelaNumberRow
                    label="Show Last"
                    value={draft.priceActionConcepts.obShowLast}
                    min={1}
                    max={12}
                    tip="Maximum number of recent Volumetric Order Blocks displayed on chart."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, obShowLast: Math.max(1, Math.min(12, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Volume Metrics"
                    checked={draft.priceActionConcepts.showObMetrics}
                    tip="Display executed volume and percentage share inside each Order Block (e.g. 64.84K (49%))."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, showObMetrics: checked },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Breaker Blocks"
                    checked={draft.priceActionConcepts.showBreakers}
                    tip="Highlight mitigated Order Blocks that flipped into Breaker Blocks."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, showBreakers: checked },
                      }))
                    }
                  />

                  <SectionHeading title="LIQUIDITY, IMBALANCES & ZONES" />
                  <VelaCheckbox
                    label="Fair Value Gaps (FVG)"
                    checked={draft.priceActionConcepts.showFvg}
                    tip="Shade unmitigated 3-candle bullish and bearish imbalance gaps."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, showFvg: checked },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Equal Highs & Lows (EQH/EQL)"
                    checked={draft.priceActionConcepts.showEqhl}
                    tip="Detect resting liquidity pools at equal swing highs and equal swing lows."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, showEqhl: checked },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Premium & Discount Zones"
                    checked={draft.priceActionConcepts.showPremiumDiscount}
                    tip="Plot macro Premium, Equilibrium (50%), and Discount bands."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        priceActionConcepts: { ...d.priceActionConcepts, showPremiumDiscount: checked },
                      }))
                    }
                  />
                </>
              )}

              {/* 4. OSCILLATOR MATRIX [7.2.3] */}
              {indicatorKey === "oscillatorMatrix" && (
                <>
                  <SectionHeading title="SMART MONEY FLOW" first />
                  <VelaCheckbox
                    label="Show Money Flow"
                    checked={draft.oscillatorMatrix.showMoneyFlow}
                    tip="Plot volume-weighted Smart Money Flow cloud centered on 50."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, showMoneyFlow: checked },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Money Flow Length"
                    value={draft.oscillatorMatrix.moneyFlowLength}
                    min={5}
                    max={100}
                    tip="Lookback window for Smart Money Flow accumulation."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, moneyFlowLength: Math.max(5, Math.min(100, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Smooth"
                    value={draft.oscillatorMatrix.moneyFlowSmooth}
                    min={2}
                    max={30}
                    tip="EMA smoothing applied to Smart Money Flow."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, moneyFlowSmooth: Math.max(2, Math.min(30, Math.round(v))) },
                      }))
                    }
                  />

                  <SectionHeading title="HYPERWAVE & DIVERGENCES" />
                  <VelaCheckbox
                    label="Show HyperWave"
                    checked={draft.oscillatorMatrix.showHyperWave}
                    tip="Plot the adaptive HyperWave oscillator and SMA signal line."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, showHyperWave: checked },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="HyperWave Length"
                    value={draft.oscillatorMatrix.hyperWaveLength}
                    min={3}
                    max={50}
                    tip="Lookback length for the HyperWave momentum wave."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, hyperWaveLength: Math.max(3, Math.min(50, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Signal Length (SMA)"
                    value={draft.oscillatorMatrix.signalLength}
                    min={2}
                    max={20}
                    tip="Moving average length for the HyperWave signal line."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, signalLength: Math.max(2, Math.min(20, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Divergences"
                    checked={draft.oscillatorMatrix.showDivergences}
                    tip="Draw bullish and bearish price vs. HyperWave divergence lines."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, showDivergences: checked },
                      }))
                    }
                  />

                  <SectionHeading title="REVERSALS & CONFLUENCE" />
                  <VelaNumberRow
                    label="Reversal Factor"
                    value={draft.oscillatorMatrix.reversalFactor}
                    min={1}
                    max={10}
                    tip="Sensitivity for oversold/overbought HyperWave turning points."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, reversalFactor: Math.max(1, Math.min(10, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Reversals"
                    checked={draft.oscillatorMatrix.showReversals}
                    tip="Plot green/red reversal dots at HyperWave cross pivots."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, showReversals: checked },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Upper / Lower Confluence"
                    checked={draft.oscillatorMatrix.showConfluence}
                    tip="Highlight upper/lower confluence bands when HyperWave and Money Flow align."
                    onChange={(checked) =>
                      setDraft((d) => ({
                        ...d,
                        oscillatorMatrix: { ...d.oscillatorMatrix, showConfluence: checked },
                      }))
                    }
                  />
                </>
              )}

              {/* 5. SUPERTREND */}
              {indicatorKey === "superTrend" && (
                <>
                  <SectionHeading title="SUPERTREND PARAMETERS" first />
                  <VelaNumberRow
                    label="ATR Length"
                    value={draft.superTrend.atrLength}
                    min={2}
                    max={100}
                    tip="Period for ATR volatility bands."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, superTrend: { ...d.superTrend, atrLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Factor / Multiplier"
                    value={draft.superTrend.multiplier}
                    min={0.5}
                    max={10}
                    step={0.1}
                    tip="ATR multiplier distance for the trailing SuperTrend stop."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, superTrend: { ...d.superTrend, multiplier: Math.max(0.5, Number(v.toFixed(2))) } }))
                    }
                  />
                </>
              )}

              {/* 6. MACD */}
              {indicatorKey === "macd" && (
                <>
                  <SectionHeading title="MACD INPUTS" first />
                  <VelaNumberRow
                    label="Fast Length"
                    value={draft.macd.fastLength}
                    min={2}
                    max={100}
                    tip="Fast EMA period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, macd: { ...d.macd, fastLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Slow Length"
                    value={draft.macd.slowLength}
                    min={3}
                    max={200}
                    tip="Slow EMA period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, macd: { ...d.macd, slowLength: Math.max(3, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Signal Smoothing"
                    value={draft.macd.signalLength}
                    min={2}
                    max={50}
                    tip="Signal line EMA smoothing period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, macd: { ...d.macd, signalLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {/* 7. CVD */}
              {indicatorKey === "cvd" && (
                <>
                  <SectionHeading title="ORDER FLOW DELTA" first />
                  <VelaSelectRow
                    label="Anchor Period"
                    value={draft.cvd.anchor}
                    options={["Session", "Day", "Week", "Month"]}
                    tip="Reset interval for cumulative volume delta."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        cvd: { ...d.cvd, anchor: v as IndicatorSettings["cvd"]["anchor"] },
                      }))
                    }
                  />
                  <VelaSelectRow
                    label="Plot Style"
                    value={draft.cvd.style}
                    options={["Histogram", "Line", "Candles"]}
                    tip="Visual display style in the lower CVD pane."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        cvd: { ...d.cvd, style: v as IndicatorSettings["cvd"]["style"] },
                      }))
                    }
                  />
                </>
              )}

              {/* 8. VOLUME BUBBLES */}
              {indicatorKey === "volumeBubbles" && (
                <>
                  <SectionHeading title="LARGE TRADES DETECTION" first />
                  <VelaNumberRow
                    label="Volume Z-Score Threshold"
                    value={draft.volumeBubbles.thresholdMult}
                    min={0.5}
                    max={4}
                    step={0.1}
                    tip="Minimum standard deviations above average volume required to draw a bubble."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        volumeBubbles: { ...d.volumeBubbles, thresholdMult: Math.max(0.5, Number(v.toFixed(2))) },
                      }))
                    }
                  />
                  <VelaNumberRow
                    label="Max Bubble Radius (px)"
                    value={draft.volumeBubbles.maxRadius}
                    min={8}
                    max={36}
                    tip="Maximum visual circle radius for peak institutional volume bars."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        volumeBubbles: { ...d.volumeBubbles, maxRadius: Math.max(8, Math.min(36, Math.round(v))) },
                      }))
                    }
                  />
                </>
              )}

              {/* 9. MS FIB QUARTERS */}
              {indicatorKey === "msFibQuarters" && (
                <>
                  <SectionHeading title="STRUCTURE & FIBONACCI" first />
                  <VelaNumberRow
                    label="Lookback Bars"
                    value={draft.msFibQuarters.lookbackBars}
                    min={20}
                    max={250}
                    tip="Bars scanned to anchor the active 0%–100% swing leg."
                    onChange={(v) =>
                      setDraft((d) => ({
                        ...d,
                        msFibQuarters: { ...d.msFibQuarters, lookbackBars: Math.max(20, Math.min(250, Math.round(v))) },
                      }))
                    }
                  />
                  <VelaCheckbox
                    label="Show BOS"
                    checked={draft.msFibQuarters.showBos}
                    tip="Display Break of Structure lines."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, msFibQuarters: { ...d.msFibQuarters, showBos: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show CHoCH"
                    checked={draft.msFibQuarters.showChoch}
                    tip="Display Change of Character lines."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, msFibQuarters: { ...d.msFibQuarters, showChoch: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Quarter Levels (25/50/75%)"
                    checked={draft.msFibQuarters.showQuarterLevels}
                    tip="Plot Fibonacci quarter horizontal bands and labels."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, msFibQuarters: { ...d.msFibQuarters, showQuarterLevels: checked } }))
                    }
                  />
                </>
              )}

              {/* 10. NY OPENS */}
              {indicatorKey === "nyOpens" && (
                <>
                  <SectionHeading title="SESSION ANCHORS" first />
                  <VelaCheckbox
                    label="Show NY 08:30 / 09:30 Open"
                    checked={draft.nyOpens.showNyOpen}
                    tip="Plot key New York equities and futures opening reference prices."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, nyOpens: { ...d.nyOpens, showNyOpen: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Midnight Open (00:00)"
                    checked={draft.nyOpens.showMidnightUtc}
                    tip="Plot daily midnight open reference level."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, nyOpens: { ...d.nyOpens, showMidnightUtc: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Session Background Tint"
                    checked={draft.nyOpens.showSessionTint}
                    tip="Shade New York session windows lightly behind candles."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, nyOpens: { ...d.nyOpens, showSessionTint: checked } }))
                    }
                  />
                </>
              )}

              {/* 11. EMA RIBBON */}
              {indicatorKey === "emaRibbon" && (
                <>
                  <SectionHeading title="MOVING AVERAGES" first />
                  <VelaNumberRow
                    label="Fast EMA Length"
                    value={draft.emaRibbon.fastLength}
                    min={2}
                    max={200}
                    tip="Period for fast exponential moving average."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, emaRibbon: { ...d.emaRibbon, fastLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Slow EMA Length"
                    value={draft.emaRibbon.slowLength}
                    min={5}
                    max={400}
                    tip="Period for slow exponential moving average."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, emaRibbon: { ...d.emaRibbon, slowLength: Math.max(5, Math.round(v)) } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Directional Cloud Fill"
                    checked={draft.emaRibbon.showCloudFill}
                    tip="Fill space between Fast and Slow EMAs."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, emaRibbon: { ...d.emaRibbon, showCloudFill: checked } }))
                    }
                  />
                </>
              )}

              {/* 12. BOLLINGER BANDS */}
              {indicatorKey === "bollinger" && (
                <>
                  <SectionHeading title="BOLLINGER BANDS" first />
                  <VelaNumberRow
                    label="Length"
                    value={draft.bollinger.length}
                    min={5}
                    max={200}
                    tip="Simple moving average basis length."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, bollinger: { ...d.bollinger, length: Math.max(5, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="StdDev Multiplier"
                    value={draft.bollinger.mult}
                    min={0.5}
                    max={5}
                    step={0.1}
                    tip="Standard deviation band width."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, bollinger: { ...d.bollinger, mult: Math.max(0.5, Number(v.toFixed(2))) } }))
                    }
                  />
                </>
              )}

              {/* 13. DONCHIAN / SMA200 / RSI / VRVP */}
              {indicatorKey === "donchian" && (
                <>
                  <SectionHeading title="DONCHIAN CHANNELS" first />
                  <VelaNumberRow
                    label="Length"
                    value={draft.donchian.length}
                    min={5}
                    max={200}
                    tip="Highest high and lowest low channel lookback."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, donchian: { length: Math.max(5, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "sma200" && (
                <>
                  <SectionHeading title="MOVING AVERAGE" first />
                  <VelaNumberRow
                    label="SMA Length"
                    value={draft.sma200.length}
                    min={5}
                    max={500}
                    tip="Simple Moving Average period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, sma200: { length: Math.max(5, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "rsi" && (
                <>
                  <SectionHeading title="MOMENTUM OSCILLATOR" first />
                  <VelaNumberRow
                    label="RSI Length"
                    value={draft.rsi.length}
                    min={2}
                    max={100}
                    tip="Relative Strength Index smoothing period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, rsi: { length: Math.max(2, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "vrvp" && (
                <>
                  <SectionHeading title="VOLUME PROFILE" first />
                  <VelaNumberRow
                    label="Row Size (Bins)"
                    value={draft.vrvp.bins}
                    min={8}
                    max={60}
                    tip="Horizontal histogram price rows across visible range."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, vrvp: { ...d.vrvp, bins: Math.max(8, Math.min(60, Math.round(v))) } }))
                    }
                  />
                  <VelaCheckbox
                    label="Highlight Point of Control (POC)"
                    checked={draft.vrvp.showPoc}
                    tip="Highlight peak volume price level across the chart."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, vrvp: { ...d.vrvp, showPoc: checked } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "tradeLevels" && (
                <>
                  <SectionHeading title="REAL-DATA MODEL ENGINE" first />
                  <VelaCheckbox
                    label="Auto Re-enter After Exit"
                    checked={draft.tradeLevels.autoReenterOnExit}
                    tip="Stops and full targets always close the trade. When enabled, the model may enter at the next candle open as soon as its factor score is still above threshold after an exit; otherwise it waits for a fresh threshold crossing."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, autoReenterOnExit: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Model Win Rate"
                    checked={draft.tradeLevels.showWinRate}
                    tip="Display win rate, wins/losses, net R and profit factor from closed trades only. Entries fill at the next candle open and every trade deducts the modeled round-trip cost."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, showWinRate: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Closed Trade Markers"
                    checked={draft.tradeLevels.showHistoryMarks}
                    tip="Plot compact exit badges for closed model trades on the chart."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, showHistoryMarks: checked } }))
                    }
                  />
                  <VelaCheckbox
                    label="Show Price Numbers on Chart Lines"
                    checked={draft.tradeLevels.showPriceOnLines}
                    tip="Keep off for clean TP1/TP2/TP3/SL/ENTRY labels on chart without price clutter."
                    onChange={(checked) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, showPriceOnLines: checked } }))
                    }
                  />

                  <SectionHeading title="SIGNAL CONFLUENCE & EXECUTION COST" />
                  <VelaNumberRow
                    label="Entry Score Threshold"
                    value={draft.tradeLevels.entryThreshold}
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    tip="Minimum absolute multi-factor score (EMA trend, slope, RSI momentum and 20-bar breakout). A signal is evaluated at each closed candle and executed at the next candle open."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, entryThreshold: Math.max(0.1, Math.min(0.9, Number(v.toFixed(2)))) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Round-trip Cost (R)"
                    value={draft.tradeLevels.costR}
                    min={0}
                    max={1}
                    step={0.01}
                    tip="Spread, slippage and commission modeled as a deduction from every closed trade, expressed in initial-risk R."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, costR: Math.max(0, Math.min(1, Number(v.toFixed(2)))) } }))
                    }
                  />

                  <SectionHeading title="RISK & SCALE-OUT TAKE PROFIT" />
                  <VelaNumberRow
                    label="ATR Length"
                    value={draft.tradeLevels.atrLength}
                    min={5}
                    max={50}
                    tip="ATR lookback period used for the initial stop and for the multi-factor model score."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, atrLength: Math.max(5, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Stop ATR Multiplier"
                    value={draft.tradeLevels.stopAtrMult}
                    min={0.5}
                    max={5}
                    step={0.1}
                    tip="ATR multiplier for Stop Loss distance from Entry."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, stopAtrMult: Math.max(0.5, Number(v.toFixed(2))) } }))
                    }
                  />
                  <VelaNumberRow
                    label="TP1 Target (R)"
                    value={draft.tradeLevels.tp1RR}
                    min={0.5}
                    max={5}
                    step={0.5}
                    tip="First target in R. Closes one third of the position and moves the runner's stop to breakeven."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, tp1RR: Math.max(0.5, Number(v.toFixed(2))) } }))
                    }
                  />
                  <VelaNumberRow
                    label="TP2 Target (R)"
                    value={draft.tradeLevels.tp2RR}
                    min={1}
                    max={8}
                    step={0.5}
                    tip="Second target in R. Closes another third and trails the runner's stop to TP1."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, tp2RR: Math.max(1, Number(v.toFixed(2))) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Full TP3 Target (R)"
                    value={draft.tradeLevels.tp3RR}
                    min={1.5}
                    max={12}
                    step={0.5}
                    tip="Final target in R. Closes the last third and completes the trade. Every target uses real candle highs/lows; ambiguous same-candle stop/target touches are resolved conservatively."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, tradeLevels: { ...d.tradeLevels, tp3RR: Math.max(1.5, Number(v.toFixed(2))) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "keltner" && (
                <>
                  <SectionHeading title="KELTNER CHANNELS" first />
                  <VelaNumberRow
                    label="EMA Length"
                    value={draft.keltner.emaLength}
                    min={2}
                    max={200}
                    tip="Center exponential moving average period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, keltner: { ...d.keltner, emaLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="ATR Length"
                    value={draft.keltner.atrLength}
                    min={2}
                    max={100}
                    tip="ATR volatility period for upper and lower channel bands."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, keltner: { ...d.keltner, atrLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="ATR Multiplier"
                    value={draft.keltner.mult}
                    min={0.5}
                    max={6}
                    step={0.1}
                    tip="Channel band width multiplier around the EMA basis."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, keltner: { ...d.keltner, mult: Math.max(0.5, Number(v.toFixed(2))) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "ichimoku" && (
                <>
                  <SectionHeading title="ICHIMOKU CLOUD" first />
                  <VelaNumberRow
                    label="Conversion Line (Tenkan)"
                    value={draft.ichimoku.conversionLength}
                    min={2}
                    max={100}
                    tip="Fast midpoint lookback (default 9)."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, ichimoku: { ...d.ichimoku, conversionLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Base Line (Kijun)"
                    value={draft.ichimoku.baseLength}
                    min={4}
                    max={200}
                    tip="Medium trend baseline midpoint (default 26)."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, ichimoku: { ...d.ichimoku, baseLength: Math.max(4, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Leading Span B"
                    value={draft.ichimoku.spanBLength}
                    min={8}
                    max={300}
                    tip="Long cloud boundary midpoint (default 52)."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, ichimoku: { ...d.ichimoku, spanBLength: Math.max(8, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "parabolicSar" && (
                <>
                  <SectionHeading title="PARABOLIC SAR" first />
                  <VelaNumberRow
                    label="Acceleration Step"
                    value={draft.parabolicSar.step}
                    min={0.005}
                    max={0.2}
                    step={0.005}
                    tip="Initial acceleration factor step (default 0.02)."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, parabolicSar: { ...d.parabolicSar, step: Math.max(0.005, Number(v.toFixed(3))) } }))
                    }
                  />
                  <VelaNumberRow
                    label="Max Acceleration"
                    value={draft.parabolicSar.maxStep}
                    min={0.05}
                    max={1}
                    step={0.02}
                    tip="Maximum acceleration factor cap (default 0.2)."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, parabolicSar: { ...d.parabolicSar, maxStep: Math.max(0.05, Number(v.toFixed(2))) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "stochastic" && (
                <>
                  <SectionHeading title="STOCHASTIC OSCILLATOR" first />
                  <VelaNumberRow
                    label="%K Length"
                    value={draft.stochastic.kLength}
                    min={2}
                    max={100}
                    tip="High/low range lookback for raw %K."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, stochastic: { ...d.stochastic, kLength: Math.max(2, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="%K Smoothing"
                    value={draft.stochastic.smoothK}
                    min={1}
                    max={30}
                    tip="SMA smoothing applied to %K."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, stochastic: { ...d.stochastic, smoothK: Math.max(1, Math.round(v)) } }))
                    }
                  />
                  <VelaNumberRow
                    label="%D Smoothing"
                    value={draft.stochastic.dLength}
                    min={1}
                    max={30}
                    tip="Signal line (%D) SMA period."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, stochastic: { ...d.stochastic, dLength: Math.max(1, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "atrPane" && (
                <>
                  <SectionHeading title="AVERAGE TRUE RANGE" first />
                  <VelaNumberRow
                    label="ATR Length"
                    value={draft.atrPane.length}
                    min={2}
                    max={100}
                    tip="Wilder smoothing length for Average True Range volatility."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, atrPane: { length: Math.max(2, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {indicatorKey === "adxPane" && (
                <>
                  <SectionHeading title="AVERAGE DIRECTIONAL INDEX" first />
                  <VelaNumberRow
                    label="DI / ADX Length"
                    value={draft.adxPane.length}
                    min={2}
                    max={100}
                    tip="Wilder period for +DI, -DI, and ADX trend strength."
                    onChange={(v) =>
                      setDraft((d) => ({ ...d, adxPane: { length: Math.max(2, Math.round(v)) } }))
                    }
                  />
                </>
              )}

              {/* Generic fallback for non-parameterized overlays */}
              {!(
                indicatorKey === "chochSweep" ||
                indicatorKey === "orderBlocks" ||
                indicatorKey === "smartSignals" ||
                indicatorKey === "priceActionConcepts" ||
                indicatorKey === "oscillatorMatrix" ||
                indicatorKey === "superTrend" ||
                indicatorKey === "macd" ||
                indicatorKey === "cvd" ||
                indicatorKey === "volumeBubbles" ||
                indicatorKey === "msFibQuarters" ||
                indicatorKey === "nyOpens" ||
                indicatorKey === "emaRibbon" ||
                indicatorKey === "bollinger" ||
                indicatorKey === "donchian" ||
                indicatorKey === "sma200" ||
                indicatorKey === "rsi" ||
                indicatorKey === "vrvp" ||
                indicatorKey === "tradeLevels" ||
                indicatorKey === "keltner" ||
                indicatorKey === "ichimoku" ||
                indicatorKey === "parabolicSar" ||
                indicatorKey === "stochastic" ||
                indicatorKey === "atrPane" ||
                indicatorKey === "adxPane"
              ) && (
                <div className="py-6 text-[13px] text-[#9ca0ae]">
                  This indicator uses automatic live candle parameters. Switch to the <strong className="text-white">Properties</strong> tab to adjust execution limits.
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-white/[0.08] flex items-center justify-between gap-2.5 sm:gap-3 shrink-0 bg-[#14151a]">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-[40px] sm:h-[34px] px-3 sm:px-3.5 rounded-[8px] sm:rounded-[7px] border border-white/[0.14] hover:border-white/[0.28] text-[12.5px] font-medium text-[#cfd3de] hover:text-white transition"
          >
            Reset defaults
          </button>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-[40px] sm:h-[34px] px-4 rounded-[8px] sm:rounded-[7px] border border-white/[0.14] hover:border-white/[0.28] text-[13px] sm:text-[12.5px] font-medium text-[#cfd3de] hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="h-[40px] sm:h-[34px] px-5 sm:px-5 rounded-[8px] sm:rounded-[7px] bg-white hover:bg-[#e5e7ef] text-[#111216] text-[13.5px] sm:text-[13px] font-semibold transition"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
