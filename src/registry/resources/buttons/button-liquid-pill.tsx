"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ButtonLiquidPillProps {
  label?: string;
  hoverLabel?: string;
  variant?: "outline" | "solid";
  size?: "lg" | "md" | "sm";
  bounceOnEnter?: boolean;
  trigger?: "load" | "view";
  href?: string;
  onClick?: () => void;
  className?: string;
  displayMode?: "primitive" | "applied";
}

/**
 * ButtonLiquidPill
 *
 * Signature WUI liquid-dome pill border button (`tp-btn-border` + `tp-btn-bounce`):
 * - Features a 200% circular ink dome that swoops cleanly across the pill over 800ms on hover.
 * - Dual-text vertical roll where the resting label exits upward and the inverted label glides into center.
 * - Modern GSAP `useGSAP` + `ScrollTrigger` `bounce.out` entrance supporting both `load` and `view` triggers.
 */
export function ButtonLiquidPill({
  label = "See All Services",
  hoverLabel,
  variant = "outline",
  size = "lg",
  bounceOnEnter = true,
  trigger = "load",
  href,
  onClick,
  className = "",
}: ButtonLiquidPillProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const secondaryText = hoverLabel || label;

  useGSAP(
    () => {
      if (!bounceOnEnter || !wrapperRef.current) return;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      if (trigger === "view") {
        gsap.fromTo(
          wrapperRef.current,
          { y: -72, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: "bounce.out",
            scrollTrigger: {
              trigger: wrapperRef.current,
              start: "top 88%",
              once: true,
            },
          }
        );
      } else {
        gsap.fromTo(
          wrapperRef.current,
          { y: -64, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: "bounce.out",
            delay: 0.1,
          }
        );
      }
    },
    { scope: wrapperRef, dependencies: [bounceOnEnter, trigger] }
  );

  const sizeClass = {
    lg: "h-[76px] px-14 sm:px-[70px] text-lg sm:text-[20px]",
    md: "h-[60px] px-10 text-base",
    sm: "h-[46px] px-7 text-sm",
  }[size];

  const isSolid = variant === "solid";

  const innerContent = (
    <span
      onClick={onClick}
      className={`lk-liquid-btn ${
        isSolid ? "lk-liquid-solid" : "lk-liquid-outline"
      } ${sizeClass} ${className}`}
    >
      <span className="lk-liquid-wrap">
        <span className="lk-liquid-t1">{label}</span>
        <span className="lk-liquid-t2" aria-hidden="true">
          {secondaryText}
        </span>
      </span>
    </span>
  );

  return (
    <div ref={wrapperRef} className="lk-btn-scope inline-block">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&display=swap"
      />
      <style>{`
        .lk-btn-scope {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-ink: #1e1e1e;
          --lk-paper: #ffffff;
          --lk-border: #d8d8dc;
        }
        [data-wui-theme="obsidian"] .lk-btn-scope {
          --lk-ink: #fafafa;
          --lk-paper: #09090b;
          --lk-border: #3f3f46;
        }
        [data-wui-theme="alabaster"] .lk-btn-scope {
          --lk-ink: #09090b;
          --lk-paper: #ffffff;
          --lk-border: #d4d4d8;
        }
        [data-wui-theme="cream"] .lk-btn-scope {
          --lk-ink: #9a3412;
          --lk-paper: #f7f4ef;
          --lk-border: #d6cfc2;
        }
        [data-wui-theme="stone"] .lk-btn-scope {
          --lk-ink: #f5f5f4;
          --lk-paper: #1c1917;
          --lk-border: #57534e;
        }
        [data-wui-theme="cobalt"] .lk-btn-scope {
          --lk-ink: #3b82f6;
          --lk-paper: #071324;
          --lk-border: #1d467e;
        }

        .lk-liquid-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 9999px;
          font-weight: 500;
          letter-spacing: 0.03em;
          overflow: hidden;
          cursor: pointer;
          user-select: none;
          transition: border-color 0.6s ease, background-color 0.6s ease;
        }
        .lk-liquid-outline {
          border: 1px solid var(--lk-border);
          background-color: transparent;
          color: var(--lk-ink);
        }
        .lk-liquid-solid {
          border: 1px solid var(--lk-ink);
          background-color: var(--lk-ink);
          color: var(--lk-paper);
        }

        .lk-liquid-btn::before {
          content: "";
          position: absolute;
          width: 210%;
          height: 210%;
          top: -225%;
          left: 50%;
          transform: translateX(-50%);
          border-radius: 50%;
          transition: top 800ms cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 1;
        }
        .lk-liquid-outline::before {
          background-color: var(--lk-ink);
        }
        .lk-liquid-solid::before {
          background-color: var(--lk-paper);
        }

        .lk-liquid-btn:hover {
          border-color: var(--lk-ink);
        }
        .lk-liquid-btn:hover::before {
          top: -42%;
        }

        .lk-liquid-wrap {
          position: relative;
          z-index: 2;
          display: inline-block;
          overflow: hidden;
          line-height: 1.25;
        }
        .lk-liquid-t1 {
          display: block;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-liquid-outline .lk-liquid-t1 {
          color: var(--lk-ink);
        }
        .lk-liquid-solid .lk-liquid-t1 {
          color: var(--lk-paper);
        }

        .lk-liquid-t2 {
          position: absolute;
          inset: 0;
          display: block;
          transform: translateY(120%);
          opacity: 0;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
        }
        .lk-liquid-outline .lk-liquid-t2 {
          color: var(--lk-paper);
        }
        .lk-liquid-solid .lk-liquid-t2 {
          color: var(--lk-ink);
        }

        .lk-liquid-btn:hover .lk-liquid-t1 {
          transform: translateY(-135%);
        }
        .lk-liquid-btn:hover .lk-liquid-t2 {
          transform: translateY(0%);
          opacity: 1;
        }
      `}</style>

      {href ? (
        <Link href={href} className="inline-block">
          {innerContent}
        </Link>
      ) : (
        innerContent
      )}
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 * Supports "primitive" (clean isolated liquid pill button matrix on authentic gallery canvas)
 * and "applied" (embedded inside SectionProjectsParallax).
 */
const LazySectionProjectsParallax = React.lazy(() =>
  import("@/registry/sections/gallery/section-projects-parallax").then((mod) => ({
    default: mod.SectionProjectsParallax,
  }))
);

export function ButtonLiquidPillDemo({
  label = "See All Services",
  hoverLabel = "See All Services",
  variant = "outline",
  size = "lg",
  bounceOnEnter = true,
  trigger = "load",
  displayMode = "primitive",
}: ButtonLiquidPillProps) {
  if (displayMode === "applied") {
    return (
      <React.Suspense fallback={<div className="min-h-[60vh] w-full" />}>
        <LazySectionProjectsParallax trigger="view" ctaLabel={label} />
      </React.Suspense>
    );
  }

  return (
    <div
      className="lk-demo-canvas relative w-full min-h-[84vh] rounded-2xl border flex flex-col items-center justify-center py-12 px-4 select-none transition-colors duration-300"
      style={{
        backgroundColor: "var(--lk-canvas-bg)",
        color: "var(--lk-canvas-fg)",
        borderColor: "var(--lk-canvas-border)",
      }}
    >
      <style>{`
        .lk-demo-canvas {
          --lk-canvas-bg: #ffffff;
          --lk-canvas-fg: #1e1e1e;
          --lk-canvas-muted: #5d5d63;
          --lk-canvas-border: #eaeaeb;
        }
        [data-wui-theme="obsidian"] .lk-demo-canvas {
          --lk-canvas-bg: #09090b;
          --lk-canvas-fg: #fafafa;
          --lk-canvas-muted: #a1a1aa;
          --lk-canvas-border: #27272a;
        }
        [data-wui-theme="alabaster"] .lk-demo-canvas {
          --lk-canvas-bg: #ffffff;
          --lk-canvas-fg: #09090b;
          --lk-canvas-muted: #64748b;
          --lk-canvas-border: #e4e4e7;
        }
        [data-wui-theme="cream"] .lk-demo-canvas {
          --lk-canvas-bg: #f7f4ef;
          --lk-canvas-fg: #1c1917;
          --lk-canvas-muted: #78716c;
          --lk-canvas-border: #d6cfc2;
        }
        [data-wui-theme="stone"] .lk-demo-canvas {
          --lk-canvas-bg: #1c1917;
          --lk-canvas-fg: #f5f5f4;
          --lk-canvas-muted: #a8a29e;
          --lk-canvas-border: #44403c;
        }
        [data-wui-theme="cobalt"] .lk-demo-canvas {
          --lk-canvas-bg: #071324;
          --lk-canvas-fg: #f0f6fc;
          --lk-canvas-muted: #93c5fd;
          --lk-canvas-border: #1d467e;
        }
      `}</style>

      {/* Primary Live-Tuned Target */}
      <div className="flex flex-col items-center gap-4">
        <ButtonLiquidPill
          label={label}
          hoverLabel={hoverLabel}
          variant={variant}
          size={size}
          bounceOnEnter={bounceOnEnter}
          trigger={trigger}
        />
        <span
          className="font-mono text-[10px] uppercase tracking-widest opacity-60"
          style={{ color: "var(--lk-canvas-muted)" }}
        >
          Hover for 800ms Liquid Dome Sweep
        </span>
      </div>

      {/* Variations Matrix */}
      <div
        className="mt-12 pt-8 border-t flex flex-wrap items-center justify-center gap-8 max-w-2xl w-full"
        style={{ borderColor: "var(--lk-canvas-border)" }}
      >
        <div className="flex flex-col items-center gap-2.5">
          <ButtonLiquidPill
            label="View all projects"
            variant="outline"
            size="md"
            bounceOnEnter={false}
          />
          <span
            className="font-mono text-[9px] uppercase tracking-wider"
            style={{ color: "var(--lk-canvas-muted)" }}
          >
            Outline Medium
          </span>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <ButtonLiquidPill
            label="Start a Project"
            hoverLabel="Let's Talk"
            variant="solid"
            size="md"
            bounceOnEnter={false}
          />
          <span
            className="font-mono text-[9px] uppercase tracking-wider"
            style={{ color: "var(--lk-canvas-muted)" }}
          >
            Solid Inverted
          </span>
        </div>
      </div>
    </div>
  );
}

export default ButtonLiquidPillDemo;
