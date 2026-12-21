"use client";

import React, { useEffect, useState } from "react";
import {
  CandleSettings,
  ChartPrecision,
  DEFAULT_CANDLE_SETTINGS,
} from "@/types/trading";
import { Check, X } from "lucide-react";

interface CandleSettingsModalProps {
  open: boolean;
  settings: CandleSettings;
  onSave: (next: CandleSettings) => void;
  onClose: () => void;
}

const PRECISION_OPTIONS: { value: ChartPrecision; label: string }[] = [
  { value: "Default", label: "Default" },
  { value: "0", label: "0" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
  { value: "6", label: "6" },
];

const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "UTC", label: "UTC" },
  { value: "Local", label: "Local (device)" },
  { value: "America/New_York", label: "New York (UTC−5/−4)" },
  { value: "America/Chicago", label: "Chicago (UTC−6/−5)" },
  { value: "Europe/London", label: "London (UTC+0/+1)" },
  { value: "Europe/Berlin", label: "Berlin (UTC+1/+2)" },
  { value: "Asia/Dubai", label: "Dubai (UTC+4)" },
  { value: "Asia/Bangkok", label: "Bangkok (UTC+7)" },
  { value: "Asia/Tokyo", label: "Tokyo (UTC+9)" },
  { value: "Australia/Sydney", label: "Sydney (UTC+10/+11)" },
];

const Toggle: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    className="flex items-center gap-2.5 min-h-[34px] text-left select-none group"
    onClick={() => onChange(!checked)}
  >
    <span
      className={`w-[18px] h-[18px] rounded-[4px] border flex items-center justify-center transition shrink-0 ${
        checked
          ? "bg-white border-white text-[#111216]"
          : "bg-transparent border-white/[0.25] text-transparent group-hover:border-white/[0.45]"
      }`}
    >
      <Check className="w-3 h-3 stroke-[3]" />
    </span>
    <span className="text-[13px] text-[#e3e5ec] group-hover:text-white transition">
      {label}
    </span>
  </button>
);

const ColorSwatch: React.FC<{
  value: string;
  label: string;
  onChange: (next: string) => void;
}> = ({ value, label, onChange }) => (
  <label
    title={label}
    className="relative block w-[38px] h-[34px] rounded-[7px] border border-white/[0.2] bg-[#17181d] p-[5px] cursor-pointer hover:border-white/[0.4] transition"
  >
    <span
      className="block w-full h-full rounded-[4px] border border-white/[0.12]"
      style={{ backgroundColor: value }}
    />
    <input
      type="color"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
    />
  </label>
);

export const CandleSettingsModal: React.FC<CandleSettingsModalProps> = ({
  open,
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<CandleSettings>(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const set = <K extends keyof CandleSettings>(key: K, value: CandleSettings[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[3px] sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Candle Settings"
        className="w-full sm:w-[390px] max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-xl bg-[#17171b] border border-white/[0.12] shadow-[0_28px_80px_rgba(0,0,0,0.82)] text-[#e6e8ef]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 h-[52px] border-b border-white/[0.08] bg-[#17171b]">
          <div>
            <div className="text-[14px] font-semibold text-white">Candle Settings</div>
            <div className="text-[10px] text-[#7c808d] mt-0.5">
              Appearance, precision and chart timezone
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Candle Settings"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9ca0ae] hover:text-white hover:bg-white/[0.08] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-4 space-y-5">
          <section>
            <div className="text-[10.5px] font-semibold tracking-[0.12em] text-[#8b8f9c] uppercase mb-2">
              Candles
            </div>
            <Toggle
              label="Color bars based on previous close"
              checked={draft.colorBasedOnPrevClose}
              onChange={(v) => set("colorBasedOnPrevClose", v)}
            />
            <div className="mt-3">
              <div className="flex justify-end gap-2 pr-0.5 mb-1 text-[9px] font-semibold tracking-wider text-[#777b88] uppercase">
                <span className="w-[38px] text-center">Up</span>
                <span className="w-[38px] text-center">Down</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <Toggle
                    label="Body"
                    checked={draft.showBody}
                    onChange={(v) => set("showBody", v)}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <ColorSwatch
                      label="Bullish body color"
                      value={draft.upBodyColor}
                      onChange={(v) => set("upBodyColor", v)}
                    />
                    <ColorSwatch
                      label="Bearish body color"
                      value={draft.downBodyColor}
                      onChange={(v) => set("downBodyColor", v)}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Toggle
                    label="Borders"
                    checked={draft.showBorders}
                    onChange={(v) => set("showBorders", v)}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <ColorSwatch
                      label="Bullish border color"
                      value={draft.upBorderColor}
                      onChange={(v) => set("upBorderColor", v)}
                    />
                    <ColorSwatch
                      label="Bearish border color"
                      value={draft.downBorderColor}
                      onChange={(v) => set("downBorderColor", v)}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Toggle
                    label="Wick"
                    checked={draft.showWick}
                    onChange={(v) => set("showWick", v)}
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <ColorSwatch
                      label="Bullish wick color"
                      value={draft.upWickColor}
                      onChange={(v) => set("upWickColor", v)}
                    />
                    <ColorSwatch
                      label="Bearish wick color"
                      value={draft.downWickColor}
                      onChange={(v) => set("downWickColor", v)}
                    />
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#7c808d]">
              Previous close colors a candle green when its close is at or above the previous
              close, even if the candle opened higher. Body, borders and wicks can each use
              separate up/down colors.
            </p>
          </section>

          <section>
            <div className="text-[10.5px] font-semibold tracking-[0.12em] text-[#8b8f9c] uppercase mb-2">
              Data Modification
            </div>
            <div className="space-y-2.5">
              <label className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-[#e3e5ec]">Precision</span>
                <select
                  aria-label="Precision"
                  value={draft.precision}
                  onChange={(e) => set("precision", e.target.value as ChartPrecision)}
                  className="h-[36px] w-[176px] px-3 rounded-[8px] bg-[#17181d] border border-white/[0.16] focus:border-white/[0.38] text-[12.5px] text-[#e3e5ec] outline-none"
                >
                  {PRECISION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center justify-between gap-3">
                <span className="text-[13px] text-[#e3e5ec]">Timezone</span>
                <select
                  aria-label="Timezone"
                  value={draft.timezone}
                  onChange={(e) => set("timezone", e.target.value)}
                  className="h-[36px] w-[176px] px-3 rounded-[8px] bg-[#17181d] border border-white/[0.16] focus:border-white/[0.38] text-[12.5px] text-[#e3e5ec] outline-none"
                >
                  {TIMEZONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-2 px-4 py-3 border-t border-white/[0.08] bg-[#14151a]">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_CANDLE_SETTINGS })}
            className="h-[36px] px-3 rounded-[7px] border border-white/[0.14] hover:border-white/[0.28] text-[12px] font-medium text-[#cfd3de] hover:text-white transition"
          >
            Reset defaults
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[36px] px-4 rounded-[7px] border border-white/[0.14] hover:border-white/[0.28] text-[12.5px] font-medium text-[#cfd3de] hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="h-[36px] px-5 rounded-[7px] bg-white hover:bg-[#e5e7ef] text-[#111216] text-[12.5px] font-semibold transition"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
