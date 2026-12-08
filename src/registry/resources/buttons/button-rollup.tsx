"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export interface ButtonDualRollupProps {
  label?: string;
  hoverLabel?: string;
  duration?: number;
  showArrow?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  displayMode?: "primitive" | "applied";
}

/**
 * ButtonRollup
 * 
 * Atelier North-inspired dual-label vertical roll-up pill button.
 * Uses hardware-accelerated CSS cubic-bezier translations with a diagonal
 * arrow shoot-through animation (exits top-right, enters bottom-left).
 */
export function ButtonRollup({
  label = "Explore Collection",
  hoverLabel = "View Archives",
  duration = 0.5,
  showArrow = true,
  href,
  onClick,
  className = "",
  variant = "primary",
}: ButtonDualRollupProps) {
  const isGhost = variant === "ghost";

  const variantStyles = {
    primary:
      "px-5 py-3 rounded-full border bg-foreground text-background border-foreground hover:bg-foreground/90",
    secondary:
      "px-5 py-3 rounded-full border bg-card text-foreground border-border hover:border-foreground/40",
    outline:
      "px-5 py-3 rounded-full border bg-transparent text-foreground border-border hover:border-foreground",
    ghost:
      "px-0 py-1 bg-transparent text-foreground border-transparent hover:text-foreground/80",
  }[variant];

  const durationStyle = {
    transitionDuration: `${duration}s`,
  };

  const content = (
    <div
      onClick={onClick}
      className={`group relative inline-flex items-center ${
        isGhost ? "gap-1.5" : "gap-3"
      } text-xs font-mono tracking-wider uppercase overflow-hidden transition-all duration-300 cursor-pointer select-none ${variantStyles} ${className}`}
    >
      {/* Dual Rollup Label Container */}
      <span className="relative block h-4 overflow-hidden leading-4">
        {/* Primary Resting Label */}
        <span
          style={durationStyle}
          className="block transition-transform ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-full"
        >
          {label}
        </span>
        {/* Secondary Incoming Label */}
        <span
          style={durationStyle}
          className="absolute inset-0 block translate-y-full font-semibold transition-transform ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
        >
          {hoverLabel}
        </span>
      </span>

      {/* Diagonal Shoot-Through Arrow Container */}
      {showArrow && (
        <span className="relative block w-3.5 h-3.5 overflow-hidden">
          {/* Outgoing Arrow */}
          <ArrowUpRight
            style={durationStyle}
            className="w-3.5 h-3.5 transition-transform ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-4 group-hover:-translate-y-4"
          />
          {/* Incoming Arrow */}
          <ArrowUpRight
            style={durationStyle}
            className="absolute inset-0 w-3.5 h-3.5 -translate-x-4 translate-y-4 transition-transform ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:translate-y-0"
          />
        </span>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block">
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Interactive Specimen Viewport
 * 
 * Supports "primitive" (clean isolated buttons with zero boilerplate)
 * and "applied" (full architectural section specimen).
 */
const LazyFooterPixelMosaic = React.lazy(() =>
  import("@/registry/sections/footers/footer-pixel-mosaic").then((mod) => ({
    default: mod.FooterPixelMosaic,
  }))
);

export function ButtonRollupDemo({
  label = "Initialize Stack",
  hoverLabel = "Deploy to Cloud",
  duration = 0.5,
  showArrow = true,
  variant = "primary",
  displayMode = "primitive",
}: ButtonDualRollupProps) {
  if (displayMode === "primitive") {
    return (
      <div className="relative w-full flex flex-col items-center justify-center py-12 px-4 select-none">
        {/* Primary Live-Tuned Target */}
        <div className="flex flex-col items-center gap-3">
          <ButtonRollup
            label={label}
            hoverLabel={hoverLabel}
            duration={duration}
            showArrow={showArrow}
            variant={variant}
          />
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60">
            Interactive Target
          </span>
        </div>

        {/* Variations Matrix */}
        <div className="mt-10 pt-6 border-t border-border/40 flex flex-wrap items-center justify-center gap-6 max-w-xl w-full">
          <div className="flex flex-col items-center gap-2">
            <ButtonRollup
              label="Secondary"
              hoverLabel="Confirmed"
              duration={duration}
              showArrow={showArrow}
              variant="secondary"
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Secondary
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <ButtonRollup
              label="Outline"
              hoverLabel="Explore"
              duration={duration}
              showArrow={showArrow}
              variant="outline"
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Outline
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <ButtonRollup
              label="Ghost"
              hoverLabel="Proceed"
              duration={duration}
              showArrow={showArrow}
              variant="ghost"
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Ghost
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <React.Suspense fallback={<div className="min-h-[60vh] w-full" />}>
      <LazyFooterPixelMosaic trigger="view" />
    </React.Suspense>
  );
}

export default ButtonRollupDemo;
