"use client";

import React, { useState } from "react";
import {
  SlidersHorizontal,
  RotateCcw,
  Copy,
  Check,
  ChevronDown,
  Code2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { VaultControlDef, WuiTheme } from "@/registry/schema";

export interface VaultControlsPanelProps {
  controls: Record<string, VaultControlDef>;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  onReset: () => void;
  componentName: string;
  className?: string;
  theme?: WuiTheme;
}

const THEME_PANEL_STYLES: Record<
  WuiTheme,
  {
    outerCard: string;
    headerBg: string;
    headerBorder: string;
    iconBorder: string;
    iconBg: string;
    iconColor: string;
    titleColor: string;
    descColor: string;
    pill: string;
    actionBtn: string;
    rowCard: string;
    rowLabel: string;
    rowBadge: string;
    sliderTrack: string;
    switchActive: string;
    switchInactive: string;
    selectPill: string;
    colorPill: string;
    inputBg: string;
    snippetCard: string;
    codeBg: string;
    codeText: string;
    codeBorder: string;
  }
> = {
  cream: {
    outerCard: "border-[#DCD6C8] bg-[#FAF8F5]/95 text-[#1C1917] backdrop-blur-xl",
    headerBg: "bg-[#F4EFE6]/80",
    headerBorder: "border-[#DCD6C8]",
    iconBorder: "border-[#DCD6C8]",
    iconBg: "bg-white",
    iconColor: "text-amber-700",
    titleColor: "text-[#1C1917]",
    descColor: "text-[#78716C]",
    pill: "border-amber-600/30 bg-amber-100 text-amber-900",
    actionBtn: "border-[#DCD6C8] bg-white text-[#1C1917] hover:bg-[#EAE5DA] shadow-xs",
    rowCard: "border-[#DCD6C8]/80 bg-white/80 hover:bg-white hover:border-[#1C1917]/40 shadow-xs",
    rowLabel: "text-[#292524]",
    rowBadge: "border-[#DCD6C8] bg-[#F4EFE6] text-[#44403C]",
    sliderTrack: "accent-amber-700 bg-[#EAE5DA]",
    switchActive: "bg-amber-700",
    switchInactive: "bg-[#DCD6C8]",
    selectPill: "border-[#DCD6C8] bg-white text-[#1C1917] hover:border-amber-700",
    colorPill: "border-[#DCD6C8] bg-[#F4EFE6] text-[#1C1917]",
    inputBg: "border-[#DCD6C8] bg-white text-[#1C1917] focus:border-amber-700",
    snippetCard: "border-[#DCD6C8] bg-[#F4EFE6]",
    codeBg: "bg-white",
    codeText: "text-[#1C1917]",
    codeBorder: "border-[#DCD6C8]",
  },
  alabaster: {
    outerCard: "border-zinc-200 bg-white/95 text-zinc-900 backdrop-blur-xl",
    headerBg: "bg-zinc-50/80",
    headerBorder: "border-zinc-200",
    iconBorder: "border-zinc-200",
    iconBg: "bg-white",
    iconColor: "text-zinc-900",
    titleColor: "text-zinc-950",
    descColor: "text-zinc-500",
    pill: "border-zinc-300 bg-zinc-100 text-zinc-800",
    actionBtn: "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100 shadow-xs",
    rowCard: "border-zinc-200/80 bg-zinc-50/60 hover:bg-white hover:border-zinc-400 shadow-xs",
    rowLabel: "text-zinc-800",
    rowBadge: "border-zinc-200 bg-white text-zinc-700",
    sliderTrack: "accent-zinc-900 bg-zinc-200",
    switchActive: "bg-zinc-900",
    switchInactive: "bg-zinc-200",
    selectPill: "border-zinc-200 bg-white text-zinc-900 hover:border-zinc-900",
    colorPill: "border-zinc-200 bg-white text-zinc-900",
    inputBg: "border-zinc-200 bg-white text-zinc-900 focus:border-zinc-900",
    snippetCard: "border-zinc-200 bg-zinc-50",
    codeBg: "bg-white",
    codeText: "text-zinc-900",
    codeBorder: "border-zinc-200",
  },
  original: {
    outerCard: "border-white/10 bg-zinc-950/90 text-white backdrop-blur-xl",
    headerBg: "bg-zinc-900/60",
    headerBorder: "border-white/10",
    iconBorder: "border-white/10",
    iconBg: "bg-white/5",
    iconColor: "text-amber-400",
    titleColor: "text-white",
    descColor: "text-zinc-400",
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    actionBtn: "border-white/10 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white shadow-xs",
    rowCard: "border-white/5 bg-zinc-900/40 hover:bg-zinc-900/70 hover:border-white/15",
    rowLabel: "text-zinc-300",
    rowBadge: "border-white/10 bg-zinc-950 text-zinc-300",
    sliderTrack: "accent-amber-400 bg-zinc-800",
    switchActive: "bg-amber-500",
    switchInactive: "bg-white/15",
    selectPill: "border-white/10 bg-zinc-900/90 text-zinc-200 hover:border-white/30",
    colorPill: "border-white/10 bg-zinc-900/90 text-zinc-200",
    inputBg: "border-white/10 bg-zinc-900 text-white focus:border-amber-400",
    snippetCard: "border-white/10 bg-zinc-900/60",
    codeBg: "bg-zinc-950",
    codeText: "text-zinc-300",
    codeBorder: "border-white/10",
  },
  obsidian: {
    outerCard: "border-white/10 bg-zinc-950/90 text-white backdrop-blur-xl",
    headerBg: "bg-zinc-900/60",
    headerBorder: "border-white/10",
    iconBorder: "border-white/10",
    iconBg: "bg-white/5",
    iconColor: "text-emerald-400",
    titleColor: "text-white",
    descColor: "text-zinc-400",
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    actionBtn: "border-white/10 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white shadow-xs",
    rowCard: "border-white/5 bg-zinc-900/40 hover:bg-zinc-900/70 hover:border-white/15",
    rowLabel: "text-zinc-300",
    rowBadge: "border-white/10 bg-zinc-950 text-zinc-300",
    sliderTrack: "accent-emerald-400 bg-zinc-800",
    switchActive: "bg-emerald-500",
    switchInactive: "bg-white/15",
    selectPill: "border-white/10 bg-zinc-900/90 text-zinc-200 hover:border-white/30",
    colorPill: "border-white/10 bg-zinc-900/90 text-zinc-200",
    inputBg: "border-white/10 bg-zinc-900 text-white focus:border-emerald-400",
    snippetCard: "border-white/10 bg-zinc-900/60",
    codeBg: "bg-zinc-950",
    codeText: "text-zinc-300",
    codeBorder: "border-white/10",
  },
  stone: {
    outerCard: "border-[#44403C] bg-[#1C1917]/95 text-[#F5F5F4] backdrop-blur-xl",
    headerBg: "bg-[#292524]/70",
    headerBorder: "border-[#44403C]",
    iconBorder: "border-[#44403C]",
    iconBg: "bg-white/5",
    iconColor: "text-amber-400",
    titleColor: "text-[#F5F5F4]",
    descColor: "text-[#A8A29E]",
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    actionBtn: "border-[#44403C] bg-[#292524] text-stone-200 hover:bg-[#38332E] hover:text-white shadow-xs",
    rowCard: "border-[#44403C]/60 bg-[#292524]/40 hover:bg-[#292524]/70 hover:border-[#57534E]",
    rowLabel: "text-stone-300",
    rowBadge: "border-[#44403C] bg-[#1C1917] text-stone-300",
    sliderTrack: "accent-amber-400 bg-stone-800",
    switchActive: "bg-amber-500",
    switchInactive: "bg-stone-800",
    selectPill: "border-[#44403C] bg-[#292524] text-stone-200 hover:border-amber-400",
    colorPill: "border-[#44403C] bg-[#1C1917] text-stone-300",
    inputBg: "border-[#44403C] bg-[#292524] text-stone-100 focus:border-amber-400",
    snippetCard: "border-[#44403C] bg-[#292524]",
    codeBg: "bg-[#1C1917]",
    codeText: "text-stone-300",
    codeBorder: "border-[#44403C]",
  },
  cobalt: {
    outerCard: "border-[#1D467E] bg-[#071324]/95 text-[#F0F6FC] backdrop-blur-xl",
    headerBg: "bg-[#0D213F]/70",
    headerBorder: "border-[#1D467E]",
    iconBorder: "border-[#1D467E]",
    iconBg: "bg-[#3B82F6]/10",
    iconColor: "text-blue-400",
    titleColor: "text-[#F0F6FC]",
    descColor: "text-[#7FA1C9]",
    pill: "border-blue-500/30 bg-blue-500/15 text-blue-300",
    actionBtn: "border-[#1D467E] bg-[#0D213F] text-blue-200 hover:bg-[#16335E] hover:text-white shadow-xs",
    rowCard: "border-[#16335E]/70 bg-[#0D213F]/30 hover:bg-[#0D213F]/60 hover:border-blue-500/40",
    rowLabel: "text-blue-200",
    rowBadge: "border-[#1D467E] bg-[#071324] text-blue-300",
    sliderTrack: "accent-blue-400 bg-blue-950",
    switchActive: "bg-blue-500",
    switchInactive: "bg-blue-950",
    selectPill: "border-[#1D467E] bg-[#0D213F] text-blue-200 hover:border-blue-400",
    colorPill: "border-[#1D467E] bg-[#071324] text-blue-200",
    inputBg: "border-[#16335E] bg-[#0D213F] text-blue-100 focus:border-blue-400",
    snippetCard: "border-[#16335E] bg-[#0A182E]",
    codeBg: "bg-[#071324]",
    codeText: "text-blue-200",
    codeBorder: "border-blue-900/50",
  },
};

export function VaultControlsPanel({
  controls,
  values,
  onChange,
  onReset,
  componentName,
  className = "",
  theme = "obsidian",
}: VaultControlsPanelProps) {
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const panelTheme = THEME_PANEL_STYLES[theme] || THEME_PANEL_STYLES.obsidian;
  const controlKeys = Object.keys(controls);

  const generateJsxSnippet = () => {
    const propsList = controlKeys
      .map((key) => {
        const ctrl = controls[key];
        const val = values[key] ?? ctrl.defaultValue;
        if (ctrl.type === "boolean") {
          return val ? key : `${key}={false}`;
        }
        if (ctrl.type === "slider") {
          return `${key}={${val}}`;
        }
        if (ctrl.type === "select" || ctrl.type === "color" || ctrl.type === "text") {
          return `${key}="${val}"`;
        }
        return `${key}={${JSON.stringify(val)}}`;
      })
      .join("\n  ");

    return `<${componentName}\n  ${propsList}\n/>`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generateJsxSnippet());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  return (
    <div
      data-wui-theme={theme}
      className={`rounded-2xl border shadow-xl overflow-hidden font-sans transition-all duration-200 ${panelTheme.outerCard} ${className}`}
    >
      {/* Console Header Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3 transition-colors ${panelTheme.headerBg} ${panelTheme.headerBorder}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${panelTheme.iconBorder} ${panelTheme.iconBg} ${panelTheme.iconColor}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4
                className={`text-sm font-semibold tracking-tight ${panelTheme.titleColor}`}
              >
                Customize
              </h4>
              <span
                className={`rounded-full border px-2 py-0.5 text-[9px] font-mono tracking-wider ${panelTheme.pill}`}
              >
                {controlKeys.length} PROPS
              </span>
            </div>
            <p className={`text-[10px] font-mono ${panelTheme.descColor}`}>
              Interactive parameter playground • 60fps real-time reactive tuning
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Copy JSX */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className={`h-7 gap-1.5 px-2.5 text-xs font-mono cursor-pointer transition-colors border ${panelTheme.actionBtn}`}
            title="Copy configured component JSX"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-500 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy JSX</span>
              </>
            )}
          </Button>

          {/* Reset Parameters */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className={`h-7 gap-1.5 px-2.5 text-xs font-mono cursor-pointer transition-colors border ${panelTheme.actionBtn}`}
            title="Reset all parameters to default"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Body: Multi-Column Console Grid */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
          {controlKeys.map((key) => {
            const ctrl = controls[key];
            const curVal = values[key] ?? ctrl.defaultValue;

            return (
              <div
                key={key}
                className={`h-11 px-3.5 rounded-xl border flex items-center justify-between gap-3 overflow-hidden min-w-0 transition-colors ${panelTheme.rowCard} ${ctrl.type === "text" ? "md:col-span-2" : ""}`}
                title={ctrl.description}
              >
                {/* Left: Parameter Label */}
                <span
                  className={`font-mono text-xs font-medium whitespace-nowrap shrink-0 ${panelTheme.rowLabel}`}
                >
                  {ctrl.label}
                </span>

                {/* Right: Interactive Control Element */}
                <div className="flex items-center justify-end gap-2 flex-1 min-w-0 overflow-hidden">
                  {/* Select Dropdown Pill */}
                  {ctrl.type === "select" && (
                    <div className="relative inline-flex items-center min-w-0 max-w-[170px] sm:max-w-[200px] w-auto overflow-hidden">
                      <select
                        value={String(curVal)}
                        onChange={(e) => onChange(key, e.target.value)}
                        className={`w-full max-w-full min-w-0 truncate block appearance-none cursor-pointer pl-2.5 pr-6 py-1 rounded-lg text-xs font-mono font-medium border transition-all focus:outline-none ${panelTheme.selectPill}`}
                      >
                        {ctrl.options.map((opt) => {
                          const optVal =
                            typeof opt === "string" ? opt : opt.value;
                          const optLabel =
                            typeof opt === "string" ? opt : opt.label;
                          return (
                            <option
                              key={optVal}
                              value={optVal}
                              className="bg-zinc-950 text-white"
                            >
                              {optLabel}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-1.5 w-3.5 h-3.5 opacity-50 shrink-0" />
                    </div>
                  )}

                  {/* Inline Horizontal Slider with Badge */}
                  {ctrl.type === "slider" && (
                    <div className="flex items-center gap-2 flex-1 max-w-[160px] sm:max-w-[185px] justify-end">
                      <input
                        type="range"
                        min={ctrl.min}
                        max={ctrl.max}
                        step={ctrl.step}
                        value={Number(curVal)}
                        onChange={(e) =>
                          onChange(key, parseFloat(e.target.value))
                        }
                        className={`w-full h-1.5 rounded-full appearance-none cursor-pointer ${panelTheme.sliderTrack}`}
                      />
                      <span
                        className={`shrink-0 min-w-[44px] px-1.5 py-0.5 rounded-md border text-[10px] font-mono tabular-nums text-center font-medium ${panelTheme.rowBadge}`}
                      >
                        {String(curVal)}
                        {ctrl.unit || ""}
                      </span>
                    </div>
                  )}

                  {/* Tactile iOS/Framer Style Toggle Switch */}
                  {ctrl.type === "boolean" && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(curVal)}
                      onClick={() => onChange(key, !curVal)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ease-in-out focus:outline-none ${
                        curVal
                          ? panelTheme.switchActive
                          : panelTheme.switchInactive
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                          curVal ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  )}

                  {/* Color Swatch & Hex Badge */}
                  {ctrl.type === "color" && (
                    <div className="flex items-center gap-2 justify-end">
                      <label className="relative flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-white/20 shadow-xs transition-transform hover:scale-105">
                        <input
                          type="color"
                          value={String(curVal || "#ffffff")}
                          onChange={(e) => onChange(key, e.target.value)}
                          className="absolute -inset-4 h-16 w-16 cursor-pointer opacity-0"
                        />
                        <div
                          className="h-full w-full rounded-sm shadow-inner"
                          style={{
                            backgroundColor: String(curVal || "#ffffff"),
                          }}
                        />
                      </label>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-wider font-medium ${panelTheme.colorPill}`}
                      >
                        {String(curVal || "#ffffff")}
                      </span>
                    </div>
                  )}

                  {/* Text Input */}
                  {ctrl.type === "text" && (
                    <input
                      type="text"
                      value={String(curVal)}
                      onChange={(e) => onChange(key, e.target.value)}
                      placeholder={ctrl.placeholder}
                      className={`w-36 sm:w-56 rounded-lg border px-2.5 py-1 text-xs font-mono text-left focus:outline-none ${panelTheme.inputBg}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable Configured JSX Drawer */}
        <div className="pt-2 border-t border-border/40">
          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            className="flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer transition-colors py-1"
          >
            <Code2 className="w-3.5 h-3.5 text-primary" />
            <span>[ VIEW GENERATED JSX CODE ]</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                showCode ? "rotate-180" : ""
              }`}
            />
          </button>

          {showCode && (
            <div className={`mt-2.5 rounded-xl border p-3.5 space-y-2 transition-colors ${panelTheme.snippetCard}`}>
              <pre
                className={`overflow-x-auto rounded-lg p-3 text-[11px] font-mono leading-relaxed border ${panelTheme.codeBg} ${panelTheme.codeText} ${panelTheme.codeBorder}`}
              >
                <code>{generateJsxSnippet()}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default VaultControlsPanel;
