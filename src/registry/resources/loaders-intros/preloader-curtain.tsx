"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export type CurtainColor = "foreground" | "obsidian" | "stone" | "cobalt" | "emerald";
export type CurtainDirection = "up" | "down";

export interface PreloaderCounterCurtainProps {
  onComplete?: () => void;
  duration?: number;
  columns?: number;
  targetNumber?: number;
  stagger?: number;
  curtainDirection?: CurtainDirection;
  curtainColor?: CurtainColor;
  subtitle?: string;
  ease?: string;
  className?: string;
  displayMode?: "primitive" | "applied";
}

const CURTAIN_THEMES: Record<
  CurtainColor,
  {
    bg: string;
    border: string;
    counter: string;
    subtitle: string;
    badge: string;
  }
> = {
  foreground: {
    bg: "bg-foreground",
    border: "border-background/15",
    counter: "text-background",
    subtitle: "text-background/70",
    badge: "border-background/25 bg-background/10 text-background/90",
  },
  obsidian: {
    bg: "bg-[#09090b]",
    border: "border-white/10",
    counter: "text-white",
    subtitle: "text-zinc-400",
    badge: "border-white/20 bg-white/10 text-zinc-300",
  },
  stone: {
    bg: "bg-[#1c1917]",
    border: "border-stone-700/40",
    counter: "text-[#fafaf9]",
    subtitle: "text-[#a8a29e]",
    badge: "border-stone-600/50 bg-stone-800/40 text-stone-300",
  },
  cobalt: {
    bg: "bg-[#071324]",
    border: "border-sky-900/40",
    counter: "text-[#f0f6fc]",
    subtitle: "text-[#8ba2be]",
    badge: "border-sky-500/30 bg-sky-950/40 text-sky-200",
  },
  emerald: {
    bg: "bg-[#064e3b]",
    border: "border-emerald-700/40",
    counter: "text-emerald-50",
    subtitle: "text-emerald-200/80",
    badge: "border-emerald-400/30 bg-emerald-950/40 text-emerald-200",
  },
};

/**
 * PreloaderCurtain
 * 
 * Osmo & Awwwards-style kinetic percentage preloader with vertical column curtain wipe.
 * Rapidly interpolates numeric progression from 000% to target percentage with high-inertia easing,
 * followed by a staggered column curtain collapse that reveals content underneath.
 */
export function PreloaderCurtain({
  onComplete,
  duration = 2.2,
  columns = 5,
  targetNumber = 100,
  stagger = 0.08,
  curtainDirection = "up",
  curtainColor = "foreground",
  subtitle = "INITIALIZING ARCHIVAL VAULT",
  ease = "power4.inOut",
  className = "",
}: PreloaderCounterCurtainProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);

  const currentTheme = CURTAIN_THEMES[curtainColor] || CURTAIN_THEMES.foreground;
  const origin = curtainDirection === "up" ? "top center" : "bottom center";

  useGSAP(
    () => {
      const container = containerRef.current;
      const counterEl = counterRef.current;
      if (!container || !counterEl) return;

      const progressObj = { val: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          if (onComplete) onComplete();
        },
      });

      // 1. Numeric percentage roll with easing
      tl.to(progressObj, {
        val: targetNumber,
        duration: duration * 0.65,
        ease: "power2.inOut",
        onUpdate: () => {
          const current = Math.floor(progressObj.val);
          counterEl.textContent = `${current.toString().padStart(3, "0")}%`;
        },
      });

      // 2. Scale down and fade counter digits
      tl.to(
        counterEl,
        {
          scale: 0.85,
          opacity: 0,
          duration: 0.35,
          ease: "power3.in",
        },
        "-=0.1"
      );

      // 3. Staggered vertical curtain wipe
      tl.to(
        ".preloader-column",
        {
          scaleY: 0,
          transformOrigin: origin,
          duration: Math.max(0.6, duration * 0.4),
          stagger,
          ease,
        },
        "-=0.15"
      );

      // 4. Hide wrapper completely
      tl.set(container, { display: "none" });
    },
    {
      scope: containerRef,
      dependencies: [duration, columns, targetNumber, stagger, curtainDirection, curtainColor, ease],
    }
  );

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden ${className}`}
    >
      {/* Staggered Vertical Curtain Columns */}
      <div className="absolute inset-0 flex w-full h-full pointer-events-none">
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={i}
            className={`preloader-column flex-1 h-full ${currentTheme.bg} ${currentTheme.border} border-r last:border-r-0 will-change-transform`}
          />
        ))}
      </div>

      {/* Floating Precision Numeric Counter */}
      <div className="relative z-10 flex flex-col items-center gap-3 select-none">
        <span
          ref={counterRef}
          className={`font-mono text-6xl sm:text-8xl md:text-9xl font-extrabold tracking-tighter tabular-nums ${currentTheme.counter} drop-shadow-xl`}
        >
          000%
        </span>
        {subtitle && (
          <span className={`font-mono text-[10px] sm:text-xs uppercase tracking-widest ${currentTheme.subtitle}`}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export function PreloaderCurtainDemo({
  duration = 2.2,
  columns = 5,
  targetNumber = 100,
  stagger = 0.08,
  curtainDirection = "up",
  curtainColor = "foreground",
  subtitle = "INITIALIZING ARCHIVAL VAULT",
  ease = "power4.inOut",
}: PreloaderCounterCurtainProps) {
  const [playKey, setPlayKey] = useState(0);

  return (
    <section className="relative min-h-screen h-full w-full flex-1 flex flex-col items-center justify-center p-8 bg-background text-foreground overflow-hidden">
      {/* Background Architectural Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:28px_28px] opacity-40 pointer-events-none" />

      {/* The Preloader Instance Keyed for Replay */}
      <PreloaderCurtain
        key={`${playKey}-${duration}-${columns}-${targetNumber}-${stagger}-${curtainDirection}-${curtainColor}-${ease}`}
        duration={duration}
        columns={columns}
        targetNumber={targetNumber}
        stagger={stagger}
        curtainDirection={curtainDirection}
        curtainColor={curtainColor}
        subtitle={subtitle}
        ease={ease}
      />

      <div className="relative z-10 max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>CURTAIN PRELOADER</span>
        </div>

        <h2 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
          Kinetic Curtain Reveal
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md mx-auto">
          Numeric percentage countdown with staggered vertical column collapse and high-inertia exit easing.
        </p>

        <div className="pt-4">
          <Button
            variant="default"
            size="sm"
            onClick={() => setPlayKey((k) => k + 1)}
            className="font-mono text-xs rounded-full uppercase gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Re-trigger Intro Curtain
          </Button>
        </div>
      </div>
    </section>
  );
}

export default PreloaderCurtainDemo;
