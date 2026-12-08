"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface SplitTiltProjectItem {
  id: number;
  meta: string;
  title: string;
  ctaLabel?: string;
  leftImage: string;
  rightImage: string;
  accentGradient: string;
  href?: string;
}

export interface ScrollSplitTiltProps {
  items?: SplitTiltProjectItem[];
  tiltAngle?: number;
  spreadDistance?: number;
  className?: string;
  displayMode?: "primitive" | "applied";
}

const DEFAULT_SPLIT_PROJECTS: SplitTiltProjectItem[] = [
  {
    id: 1,
    meta: "DEC 2024 · Creative",
    title: "Pellente dapibus",
    ctaLabel: "See Project",
    leftImage:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=85",
    rightImage:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=85",
    accentGradient:
      "linear-gradient(90deg, rgba(76,73,104,0.85) 0%, rgba(115,3,192,0.85) 33%, rgba(236,56,188,0.85) 66%, rgba(253,239,249,0.85) 100%)",
  },
  {
    id: 2,
    meta: "NOV 2024 · Creative",
    title: "Chania tourism",
    ctaLabel: "See Project",
    leftImage:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1000&q=85",
    rightImage:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85",
    accentGradient:
      "linear-gradient(90deg, rgba(26,42,108,0.85) 0%, rgba(178,31,31,0.85) 50%, rgba(253,187,45,0.85) 100%)",
  },
  {
    id: 3,
    meta: "OCT 2024 · Editorial",
    title: "Fashion sentence",
    ctaLabel: "See Project",
    leftImage:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=85",
    rightImage:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=85",
    accentGradient:
      "linear-gradient(90deg, rgba(255,75,31,0.85) 0%, rgba(31,221,255,0.85) 100%)",
  },
];

/**
 * ScrollSplitTiltRow
 *
 * Single pinned split-tilt showcase row crafted for WUI editorial `/portfolio-wrapper` (`.tp-project-3-wrap`):
 * - Two flanking portrait frames tilted at opposing angles (`-tiltAngle` and `+tiltAngle`).
 * - Starts pulled inward toward the center axis (`+spreadDistance` and `-spreadDistance`) and glides
 *   horizontally apart while pinned on scroll via modern GSAP `ScrollTrigger`, unveiling the
 *   centered Marcellus display title, pill CTA, and chromatic gradient capsule bar.
 */
export function ScrollSplitTiltRow({
  item,
  tiltAngle = 2,
  spreadDistance = 260,
}: {
  item: SplitTiltProjectItem;
  tiltAngle?: number;
  spreadDistance?: number;
}) {
  const rowRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = rowRef.current;
      if (!el) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const leftImg = el.querySelector<HTMLElement>(".lk-split-left");
      const rightImg = el.querySelector<HTMLElement>(".lk-split-right");
      if (!leftImg || !rightImg) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        gsap.set(leftImg, { x: spreadDistance, rotate: 0 });
        gsap.set(rightImg, { x: -spreadDistance, rotate: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start: "top 16%",
            end: "+=70%",
            scrub: 1,
            pin: true,
            invalidateOnRefresh: true,
          },
        });

        tl.to(
          leftImg,
          { x: 0, rotate: -tiltAngle, ease: "none" },
          0
        ).to(
          rightImg,
          { x: 0, rotate: tiltAngle, ease: "none" },
          0
        );
      });

      return () => mm.revert();
    },
    { scope: rowRef, dependencies: [tiltAngle, spreadDistance] }
  );

  return (
    <div ref={rowRef} className="w-full py-12 lg:py-0">
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Tilted Portrait */}
          <div className="lg:col-span-4 relative z-20">
            <div className="lk-split-left origin-bottom-left will-change-transform">
              <div className="overflow-hidden rounded-[20px] aspect-[570/680] shadow-2xl">
                <img
                  src={item.leftImage}
                  alt={`${item.title} left visual`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Center Editorial Title, Pill Button & Gradient Capsule */}
          <div className="lg:col-span-4 relative z-10 flex flex-col items-center text-center py-6 lg:py-0">
            <span
              className="text-sm sm:text-base uppercase tracking-[0.2em] mb-10 lg:mb-20"
              style={{
                fontFamily: "'Marcellus', Georgia, serif",
                color: "var(--lk-muted)",
              }}
            >
              {item.meta}
            </span>

            <h3
              className="text-4xl sm:text-6xl xl:text-[78px] font-normal leading-[0.98] tracking-[-0.02em] mb-8"
              style={{ fontFamily: "'Marcellus', Georgia, serif" }}
            >
              <a
                href={item.href || "#"}
                onClick={(e) => {
                  if (!item.href || item.href.startsWith("#")) e.preventDefault();
                }}
                className="hover:opacity-80 transition-opacity"
              >
                {item.title}
              </a>
            </h3>

            <a
              href={item.href || "#"}
              onClick={(e) => {
                if (!item.href || item.href.startsWith("#")) e.preventDefault();
              }}
              className="inline-flex items-center justify-center h-9 px-6 rounded-full text-xs font-semibold uppercase tracking-[0.14em] border transition-colors duration-300 hover:bg-[var(--lk-fg)] hover:text-[var(--lk-bg)] hover:border-[var(--lk-fg)]"
              style={{
                borderColor: "var(--lk-border)",
                color: "var(--lk-fg)",
              }}
            >
              {item.ctaLabel || "See Project"}
            </a>

            {/* Signature Chromatic Capsule Divider */}
            <div className="mt-12 lg:mt-20">
              <span
                className="block w-[210px] sm:w-[240px] h-5 rounded-full"
                style={{ background: item.accentGradient }}
              />
            </div>
          </div>

          {/* Right Tilted Portrait */}
          <div className="lg:col-span-4 relative z-20">
            <div className="lk-split-right origin-bottom-right will-change-transform">
              <div className="overflow-hidden rounded-[20px] aspect-[570/680] shadow-2xl">
                <img
                  src={item.rightImage}
                  alt={`${item.title} right visual`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const ScrollSplitTilt = ScrollSplitTiltRow;

/**
 * Interactive Specimen Viewport
 * Supports "primitive" (single focused pinned split-tilt stage with natural scroll depth)
 * and "applied" (full `/portfolio-wrapper` multi-project dark editorial showcase).
 */
export function ScrollSplitTiltDemo({
  items = DEFAULT_SPLIT_PROJECTS,
  tiltAngle = 2,
  spreadDistance = 240,
  displayMode = "primitive",
}: ScrollSplitTiltProps) {
  const list = displayMode === "primitive" ? items.slice(0, 1) : items;

  return (
    <section
      className="lk-splittilt-root relative w-full min-h-screen transition-colors duration-300 overflow-x-clip"
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .lk-splittilt-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #121212;
          --lk-fg: #f5f7f5;
          --lk-muted: rgba(255, 255, 255, 0.72);
          --lk-border: rgba(255, 255, 255, 0.16);
        }
        [data-wui-theme="obsidian"] .lk-splittilt-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
        }
        [data-wui-theme="alabaster"] .lk-splittilt-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #52525b;
          --lk-border: #d4d4d8;
        }
        [data-wui-theme="cream"] .lk-splittilt-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
        }
        [data-wui-theme="stone"] .lk-splittilt-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
        }
        [data-wui-theme="cobalt"] .lk-splittilt-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
        }
      `}</style>

      {/* Top Editorial Lead-In */}
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-16 pb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span
            className="text-xs font-mono uppercase tracking-[0.22em]"
            style={{ color: "var(--lk-muted)" }}
          >
            WUI Portfolio Wrapper
          </span>
          <h2
            className="mt-2 text-3xl sm:text-5xl font-normal tracking-tight"
            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
          >
            {displayMode === "primitive"
              ? "Scroll to Part & Tilt Frames"
              : "Our Latest & Great Projects"}
          </h2>
        </div>
        <span
          className="text-xs font-mono uppercase tracking-widest"
          style={{ color: "var(--lk-muted)" }}
        >
          Scroll down to scrub pinned split ↓
        </span>
      </div>

      {/* Pinned Split-Tilt Rows */}
      <div className="space-y-24 lg:space-y-44 pb-36">
        {list.map((item) => (
          <ScrollSplitTiltRow
            key={item.id}
            item={item}
            tiltAngle={tiltAngle}
            spreadDistance={spreadDistance}
          />
        ))}
      </div>
    </section>
  );
}

export default ScrollSplitTiltDemo;
