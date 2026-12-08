"use client";

import React, { useState, useRef, useCallback } from "react";
import { Sparkles, Palette, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export type PixelMosaicColor = "emerald" | "cobalt" | "amber" | "violet" | "crimson" | "monochrome";
export type PixelMosaicShape = "square" | "rounded" | "pill";
export type PixelMosaicGlow = "subtle" | "vibrant" | "neon";

export interface HoverPixelMosaicProps {
  rows?: number;
  cols?: number;
  decayMs?: number;
  colorScheme?: PixelMosaicColor;
  cellShape?: PixelMosaicShape;
  glowIntensity?: PixelMosaicGlow;
  className?: string;
  displayMode?: "primitive" | "applied";
}

const COLOR_CONFIGS: Record<
  PixelMosaicColor,
  {
    activeBg: string;
    activeBorder: string;
    glowShadow: string;
    hoverBg: string;
    accentHex: string;
    label: string;
  }
> = {
  emerald: {
    activeBg: "bg-emerald-400 dark:bg-emerald-400",
    activeBorder: "border-emerald-300",
    glowShadow: "shadow-[0_0_14px_rgba(52,211,153,0.85)]",
    hoverBg: "hover:bg-emerald-500/30",
    accentHex: "#34d399",
    label: "Matrix Cyber Emerald",
  },
  cobalt: {
    activeBg: "bg-blue-500 dark:bg-blue-400",
    activeBorder: "border-blue-300",
    glowShadow: "shadow-[0_0_14px_rgba(96,165,250,0.85)]",
    hoverBg: "hover:bg-blue-500/30",
    accentHex: "#60a5fa",
    label: "Technical Blueprint Cobalt",
  },
  amber: {
    activeBg: "bg-amber-500 dark:bg-amber-400",
    activeBorder: "border-amber-300",
    glowShadow: "shadow-[0_0_14px_rgba(251,191,36,0.85)]",
    hoverBg: "hover:bg-amber-500/30",
    accentHex: "#fbbf24",
    label: "Warm Editorial Amber",
  },
  violet: {
    activeBg: "bg-purple-500 dark:bg-purple-400",
    activeBorder: "border-purple-300",
    glowShadow: "shadow-[0_0_14px_rgba(192,132,252,0.85)]",
    hoverBg: "hover:bg-purple-500/30",
    accentHex: "#c084fc",
    label: "Chromatic Violet Bloom",
  },
  crimson: {
    activeBg: "bg-rose-500 dark:bg-rose-500",
    activeBorder: "border-rose-300",
    glowShadow: "shadow-[0_0_14px_rgba(244,63,94,0.85)]",
    hoverBg: "hover:bg-rose-500/30",
    accentHex: "#f43f5e",
    label: "Neon Crimson Heat",
  },
  monochrome: {
    activeBg: "bg-foreground",
    activeBorder: "border-foreground",
    glowShadow: "shadow-[0_0_10px_rgba(255,255,255,0.4)]",
    hoverBg: "hover:bg-foreground/30",
    accentHex: "#ffffff",
    label: "Atelier Obsidian Monochrome",
  },
};

const SHAPE_CLASSES: Record<PixelMosaicShape, string> = {
  square: "rounded-none",
  rounded: "rounded-xs sm:rounded-sm",
  pill: "rounded-full scale-90",
};

/**
 * HoverPixelMosaic
 * 
 * Interactive pixel trail mosaic grid inspired by Atelier and Codrops.
 * Features a high-density grid of sensitive micro-cells that illuminate on pointer contact,
 * decaying smoothly with customizable color profiles, shapes, and glow intensities.
 */
export function HoverPixelMosaic({
  rows = 8,
  cols = 20,
  decayMs = 800,
  colorScheme = "emerald",
  cellShape = "square",
  glowIntensity = "vibrant",
  className = "",
}: HoverPixelMosaicProps) {
  const totalCells = rows * cols;
  const [activeIndices, setActiveIndices] = useState<Map<number, number>>(new Map());
  const timersRef = useRef<Map<number, NodeJS.Timeout>>(new Map());

  const colorCfg = COLOR_CONFIGS[colorScheme] || COLOR_CONFIGS.emerald;
  const shapeClass = SHAPE_CLASSES[cellShape] || SHAPE_CLASSES.square;

  const handleCellEnter = useCallback(
    (index: number) => {
      const existing = timersRef.current.get(index);
      if (existing) clearTimeout(existing);

      setActiveIndices((prev) => {
        const next = new Map(prev);
        next.set(index, Date.now());
        return next;
      });

      const timer = setTimeout(() => {
        setActiveIndices((prev) => {
          const next = new Map(prev);
          next.delete(index);
          return next;
        });
        timersRef.current.delete(index);
      }, decayMs);

      timersRef.current.set(index, timer);
    },
    [decayMs]
  );

  return (
    <div
      className={`relative grid w-full border border-border/80 bg-background/50 backdrop-blur-sm overflow-hidden select-none ${className}`}
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
      }}
    >
      {Array.from({ length: totalCells }).map((_, i) => {
        const isActive = activeIndices.has(i);
        return (
          <div
            key={i}
            onMouseEnter={() => handleCellEnter(i)}
            className={`aspect-square border-[0.5px] border-border/30 transition-all duration-300 ${shapeClass} ${
              isActive
                ? `${colorCfg.activeBg} ${colorCfg.activeBorder} ${
                    glowIntensity === "neon"
                      ? `${colorCfg.glowShadow} z-10 scale-105`
                      : glowIntensity === "vibrant"
                      ? colorCfg.glowShadow
                      : ""
                  }`
                : `bg-transparent ${colorCfg.hoverBg}`
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * Interactive Specimen Viewport with Scenario Presets
 */
export function HoverPixelMosaicDemo({
  rows = 8,
  cols = 20,
  decayMs = 800,
  colorScheme: initialColor = "emerald",
  cellShape: initialShape = "square",
  glowIntensity: initialGlow = "vibrant",
  displayMode = "primitive",
}: HoverPixelMosaicProps) {
  const [activeColor, setActiveColor] = useState<PixelMosaicColor>(initialColor);
  const [activeShape, setActiveShape] = useState<PixelMosaicShape>(initialShape);
  const [activeGlow, setActiveGlow] = useState<PixelMosaicGlow>(initialGlow);

  const handlePreset = (color: PixelMosaicColor, shape: PixelMosaicShape, glow: PixelMosaicGlow) => {
    setActiveColor(color);
    setActiveShape(shape);
    setActiveGlow(glow);

    if (typeof window !== "undefined" && window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: "WUI_SET_PLAYGROUND_VALUES",
          values: {
            colorScheme: color,
            cellShape: shape,
            glowIntensity: glow,
          },
        },
        "*"
      );
    }
  };

  const effectiveColor = initialColor !== "emerald" ? initialColor : activeColor;
  const effectiveShape = initialShape !== "square" ? initialShape : activeShape;
  const effectiveGlow = initialGlow !== "vibrant" ? initialGlow : activeGlow;

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full flex flex-col items-center justify-center py-8 px-4 select-none space-y-6">
        <div className="max-w-2xl w-full mx-auto rounded-2xl overflow-hidden shadow-xl border border-border/70 bg-card/60 p-2 sm:p-3">
          <HoverPixelMosaic
            rows={rows}
            cols={cols}
            decayMs={decayMs}
            colorScheme={effectiveColor}
            cellShape={effectiveShape}
            glowIntensity={effectiveGlow}
            className="rounded-xl"
          />
        </div>

        {/* Color Palette & Preset Switching Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {(["emerald", "cobalt", "amber", "violet", "crimson", "monochrome"] as PixelMosaicColor[]).map((c) => {
            const isSelected = effectiveColor === c;
            const cfg = COLOR_CONFIGS[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => handlePreset(c, effectiveShape, effectiveGlow)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono transition-all border cursor-pointer ${
                  isSelected
                    ? "bg-foreground text-background border-foreground shadow-xs font-semibold"
                    : "bg-card/70 hover:bg-muted text-muted-foreground hover:text-foreground border-border/60"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cfg.accentHex }}
                />
                <span className="capitalize">{c}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-3 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          <span>{rows * cols} Active Illuminators</span>
          <span>•</span>
          <span>{decayMs}ms Decay Persistence</span>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[460px] w-full flex flex-col items-center justify-center p-8 bg-background text-foreground overflow-hidden">
      <div className="relative z-10 max-w-3xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>INTERACTIVE PIXEL MOSAIC</span>
        </div>

        <h2 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
          Kinetic Pixel Trail
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md mx-auto">
          Brush cursor across the grid matrix to trigger illuminated trail decay.
        </p>

        <div className="max-w-xl mx-auto rounded-xl overflow-hidden border border-border shadow-2xl p-2 bg-card/40">
          <HoverPixelMosaic
            rows={rows}
            cols={cols}
            decayMs={decayMs}
            colorScheme={effectiveColor}
            cellShape={effectiveShape}
            glowIntensity={effectiveGlow}
          />
        </div>
      </div>
    </section>
  );
}

export default HoverPixelMosaicDemo;
