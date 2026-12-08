"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Sparkles } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface HoverDirectionalShutterRowProps {
  primaryLeft?: React.ReactNode;
  primaryRight?: React.ReactNode;
  hoverLeft?: React.ReactNode;
  hoverRight?: React.ReactNode;
  height?: number;
  duration?: number;
  ease?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
  onHoverStateChange?: (isHovered: boolean, e?: React.MouseEvent) => void;
  displayMode?: "primitive" | "applied";
}

/**
 * HoverShutterRow
 * 
 * Direction-aware triple-deck vertical kinetic shutter row.
 * Detects cursor entry/exit vector to roll content seamlessly up or down
 * in the exact direction of pointer travel ("slides like ice on glass").
 */
export function HoverShutterRow({
  primaryLeft = "Site of the day",
  primaryRight = "Awwwards Nominee",
  hoverLeft = "Sun Eater Studios",
  hoverRight = "Explore Project ↗",
  height = 84,
  duration = 0.38,
  ease = "power2.out",
  href,
  onClick,
  className = "",
  onHoverStateChange,
}: HoverDirectionalShutterRowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const currentPosRef = useRef<-1 | 0 | 1>(-1); // -1 = TOP (-2*H), 0 = MIDDLE (-1*H), 1 = BOTTOM (0)

  // Positions
  const posTop = -2 * height;
  const posMiddle = -1 * height;
  const posBottom = 0;

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const rect = el.getBoundingClientRect();
    const enterFromTop = e.clientY < rect.top + rect.height / 2;

    if (enterFromTop) {
      if (currentPosRef.current === -1) {
        gsap.set(track, { y: posBottom });
      }
      currentPosRef.current = 0;
      gsap.to(track, {
        y: posMiddle,
        duration,
        ease,
        overwrite: "auto",
      });
    } else {
      if (currentPosRef.current === 1) {
        gsap.set(track, { y: posTop });
      }
      currentPosRef.current = 0;
      gsap.to(track, {
        y: posMiddle,
        duration,
        ease,
        overwrite: "auto",
      });
    }

    onHoverStateChange?.(true, e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const rect = el.getBoundingClientRect();
    const leavingFromTop = e.clientY < rect.top + rect.height / 2;

    const targetY = leavingFromTop ? posTop : posBottom;
    currentPosRef.current = leavingFromTop ? -1 : 1;

    gsap.to(track, {
      y: targetY,
      duration,
      ease,
      overwrite: "auto",
    });

    onHoverStateChange?.(false, e);
  };

  const content = (
    <div
      ref={containerRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ height: `${height}px` }}
      className={`group relative w-full overflow-hidden border-b border-border select-none cursor-pointer ${className}`}
    >
      {/* 3-Deck Vertical Shutter Track */}
      <div
        ref={trackRef}
        style={{
          height: `${height * 3}px`,
          transform: `translate3d(0, ${posTop}px, 0)`,
        }}
        className="will-change-transform flex flex-col w-full"
      >
        {/* Deck 0 (Top - Resting State) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-5 sm:px-8 bg-card text-foreground transition-colors"
        >
          <div className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight truncate pr-4">
            {primaryLeft}
          </div>
          <div className="font-mono text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-wider shrink-0">
            {primaryRight}
          </div>
        </div>

        {/* Deck 1 (Middle - Active Hover Inverted State) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-5 sm:px-8 bg-foreground text-background font-medium"
        >
          <div className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight truncate pr-4 flex items-center gap-2">
            <span>{hoverLeft}</span>
            <ArrowUpRight className="w-5 h-5 stroke-[2.5] opacity-90 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <div className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider shrink-0 opacity-90">
            {hoverRight}
          </div>
        </div>

        {/* Deck 2 (Bottom - Duplicate Resting State) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-5 sm:px-8 bg-card text-foreground transition-colors"
        >
          <div className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight truncate pr-4">
            {primaryLeft}
          </div>
          <div className="font-mono text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-wider shrink-0">
            {primaryRight}
          </div>
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block w-full">
        {content}
      </Link>
    );
  }

  return content;
}

/**
 * Interactive Specimen Viewport & Live Demo Wrapper
 */
export interface HoverDirectionalShutterRow01DemoProps {
  primaryLeft?: string;
  primaryRight?: string;
  hoverLeft?: string;
  hoverRight?: string;
  height?: number;
  duration?: number;
  displayMode?: "primitive" | "applied";
}

export function HoverShutterRowDemo({
  primaryLeft = "Site of the day",
  primaryRight = "Awwwards Nominee",
  hoverLeft = "Sun Eater Studios",
  hoverRight = "Explore Project ↗",
  height = 84,
  duration = 0.38,
  displayMode = "primitive",
}: HoverDirectionalShutterRow01DemoProps) {
  if (displayMode === "primitive") {
    return (
      <div className="w-full h-full min-h-[560px] flex-1 flex flex-col justify-center max-w-4xl mx-auto py-6 px-4 sm:px-8 select-none">
        <div className="border-t border-border/80 shadow-xs rounded-lg overflow-hidden">
          <HoverShutterRow
            primaryLeft={primaryLeft}
            primaryRight={primaryRight}
            hoverLeft={hoverLeft}
            hoverRight={hoverRight}
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Independent Studio of the Year"
            primaryRight="FWA Annual Honors"
            hoverLeft="Atelier North Creative"
            hoverRight="Inspect Source ↗"
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Developer Portfolio SOTM"
            primaryRight="Codrops Featured"
            hoverLeft="Kinetic Spatial Labs"
            hoverRight="Launch Stage ↗"
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Autonomous Agentic Interface"
            primaryRight="Awwwards Site of the Day"
            hoverLeft="Monolith Creative System"
            hoverRight="Case Study ↗"
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Micro-Interaction Motion Rig"
            primaryRight="Design System Benchmark"
            hoverLeft="Vesper Spatial Foundry"
            hoverRight="View Blueprint ↗"
            height={height}
            duration={duration}
          />
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[460px] w-full flex flex-col items-center justify-center p-6 sm:p-10 bg-background text-foreground overflow-hidden">
      <div className="relative z-10 max-w-3xl w-full space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>DIRECTIONAL SHUTTER ROW</span>
        </div>

        <div className="space-y-1">
          <h2 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
            Kinetic Shutter Directory
          </h2>
          <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider">
            Move your cursor across the rows from different angles to feel the momentum.
          </p>
        </div>

        <div className="border-t border-border mt-6">
          <HoverShutterRow
            primaryLeft={primaryLeft}
            primaryRight={primaryRight}
            hoverLeft={hoverLeft}
            hoverRight={hoverRight}
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Independent of the Year"
            primaryRight="Nominee"
            hoverLeft="INNOVATE 2026"
            hoverRight="See Live ↗"
            height={height}
            duration={duration}
          />
          <HoverShutterRow
            primaryLeft="Best Spatial Experience"
            primaryRight="CSSDA Winner"
            hoverLeft="Open Field Audio"
            hoverRight="Explore ↗"
            height={height}
            duration={duration}
          />
        </div>
      </div>
    </section>
  );
}

export default HoverShutterRowDemo;
