"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ImageCurtainRevealProps {
  src?: string;
  alt?: string;
  category?: string;
  title?: string;
  year?: string;
  direction?: "left" | "right" | "top" | "bottom";
  duration?: number;
  initialScale?: number;
  trigger?: "load" | "view";
  className?: string;
  displayMode?: "primitive" | "applied";
}

const PORTFOLIO_STANDARD_ITEMS = [
  {
    id: 1,
    title: "Art Direction",
    category: "Branding",
    year: "2024",
    src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: 2,
    title: "Petit Navire",
    category: "Branding",
    year: "2024",
    src: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: 3,
    title: "Big Dream",
    category: "Editorial",
    year: "2025",
    src: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: 4,
    title: "The Stage",
    category: "Branding",
    year: "2025",
    src: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: 5,
    title: "Nocturne Form",
    category: "Spatial",
    year: "2026",
    src: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: 6,
    title: "Sed Lectus",
    category: "Concept",
    year: "2026",
    src: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=85",
  },
];

/**
 * ImageCurtainReveal
 *
 * Signature counter-translating image curtain reveal crafted for WUI editorial `/portfolio-standard` (`.tp_img_reveal`):
 * - Outer overflow mask slides from `-100% -> 0%` while the inner photograph counter-translates
 *   from `+100% -> 0%` and eases down from `scale(1.45) -> scale(1)` in lockstep via `useGSAP`.
 * - Supports directional wipes (`left`, `right`, `top`, `bottom`) and both `load` and `view` triggers.
 */
export function ImageCurtainReveal({
  src = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
  alt = "Editorial architecture",
  category = "Branding",
  title = "Art Direction",
  year = "2026",
  direction = "left",
  duration = 1.4,
  initialScale = 1.45,
  trigger = "load",
  className = "",
}: ImageCurtainRevealProps) {
  const maskRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useGSAP(
    () => {
      const mask = maskRef.current;
      const img = imgRef.current;
      if (!mask || !img) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) {
        gsap.set(mask, { autoAlpha: 1, xPercent: 0, yPercent: 0 });
        gsap.set(img, { xPercent: 0, yPercent: 0, scale: 1 });
        return;
      }

      const axisProp =
        direction === "left" || direction === "right" ? "xPercent" : "yPercent";
      const fromVal = direction === "left" || direction === "top" ? -100 : 100;

      const tl = gsap.timeline(
        trigger === "view"
          ? {
              scrollTrigger: {
                trigger: mask,
                start: "top 80%",
                once: true,
              },
            }
          : { delay: 0.1 }
      );

      tl.set(mask, { autoAlpha: 1 })
        .fromTo(
          mask,
          { [axisProp]: fromVal },
          { [axisProp]: 0, duration, ease: "power2.out" },
          0
        )
        .fromTo(
          img,
          { [axisProp]: -fromVal, scale: initialScale },
          { [axisProp]: 0, scale: 1, duration, ease: "power2.out" },
          0
        );
    },
    { scope: maskRef, dependencies: [direction, duration, initialScale, trigger] }
  );

  return (
    <div className={`group relative overflow-hidden ${className}`}>
      <div
        ref={maskRef}
        className="relative w-full h-full overflow-hidden invisible"
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          className="w-full h-full object-cover will-change-transform transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      </div>

      {/* Category pill (top-left) */}
      {category && (
        <div className="pointer-events-none absolute top-5 left-5 z-10">
          <span className="inline-block px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.14em] bg-white/90 text-[#1e1e1e] backdrop-blur-sm">
            {category}
          </span>
        </div>
      )}

      {/* Meta + Title overlay (bottom-left) */}
      {(title || year) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-6 sm:p-7 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white">
          {year && (
            <span className="block text-xs font-mono tracking-[0.18em] text-white/75 mb-1">
              {year}
            </span>
          )}
          {title && (
            <h4 className="text-2xl sm:text-3xl font-medium tracking-tight leading-tight">
              {title}
            </h4>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Magnetic Expanding-Dot Circle CTA from `/portfolio-standard` (`.tp-btn-circle`)
 */
function MagneticCircleButton({ label1 = "More", label2 = "Projects" }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const qx = useRef<gsap.QuickToFunc | null>(null);
  const qy = useRef<gsap.QuickToFunc | null>(null);

  useGSAP(
    () => {
      if (!btnRef.current) return;
      qx.current = gsap.quickTo(btnRef.current, "x", {
        duration: 0.6,
        ease: "power3.out",
      });
      qy.current = gsap.quickTo(btnRef.current, "y", {
        duration: 0.6,
        ease: "power3.out",
      });
    },
    { scope: wrapRef }
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!wrapRef.current || !btnRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left - rect.width / 2) * 0.35;
    const ry = (e.clientY - rect.top - rect.height / 2) * 0.35;
    qx.current?.(rx);
    qy.current?.(ry);

    if (dotRef.current) {
      const bRect = btnRef.current.getBoundingClientRect();
      dotRef.current.style.left = `${e.clientX - bRect.left}px`;
      dotRef.current.style.top = `${e.clientY - bRect.top}px`;
    }
  };

  const onLeave = () => {
    qx.current?.(0);
    qy.current?.(0);
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="inline-block p-6"
    >
      <a
        ref={btnRef}
        href="#more-projects"
        onClick={(e) => e.preventDefault()}
        className="lk-circle-cta group relative flex items-center justify-center w-[150px] h-[150px] rounded-full border overflow-hidden cursor-pointer select-none transition-colors duration-300"
        style={{
          borderColor: "var(--lk-border)",
          color: "var(--lk-fg)",
        }}
      >
        <span
          ref={dotRef}
          aria-hidden="true"
          className="pointer-events-none absolute w-5 h-5 rounded-full -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-[420px] group-hover:h-[420px]"
          style={{ backgroundColor: "var(--lk-invert-bg)", left: "50%", top: "100%" }}
        />
        <span className="relative z-10 flex items-center gap-1.5 text-base font-medium leading-tight transition-colors duration-300 group-hover:text-[var(--lk-invert-fg)]">
          <span>
            {label1}
            <br />
            {label2}
          </span>
          <ArrowUpRight className="w-4 h-4 translate-y-2" />
        </span>
      </a>
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 * Supports "primitive" (isolated curtain reveal with replay/direction tuning)
 * and "applied" (full `/portfolio-standard` 2-column showcase with View Demo magnetic cursor & Circle CTA).
 */
export function ImageCurtainRevealDemo({
  direction = "left",
  duration = 1.4,
  initialScale = 1.45,
  trigger = "load",
  displayMode = "primitive",
}: ImageCurtainRevealProps) {
  const appliedRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cQx = useRef<gsap.QuickToFunc | null>(null);
  const cQy = useRef<gsap.QuickToFunc | null>(null);
  const [cursorOn, setCursorOn] = useState(false);

  useGSAP(
    () => {
      if (displayMode !== "applied" || !cursorRef.current) return;
      cQx.current = gsap.quickTo(cursorRef.current, "x", {
        duration: 0.32,
        ease: "power3.out",
      });
      cQy.current = gsap.quickTo(cursorRef.current, "y", {
        duration: 0.32,
        ease: "power3.out",
      });
    },
    { scope: appliedRef, dependencies: [displayMode] }
  );

  const themeStyleBlock = (
    <style>{`
      .lk-curtain-root {
        font-family: 'Syne', var(--font-geist-sans, sans-serif);
        --lk-bg: #ffffff;
        --lk-fg: #1e1e1e;
        --lk-muted: #5d5d63;
        --lk-border: rgba(25, 25, 26, 0.16);
        --lk-invert-bg: #1e1e1e;
        --lk-invert-fg: #ffffff;
      }
      [data-wui-theme="obsidian"] .lk-curtain-root {
        --lk-bg: #09090b;
        --lk-fg: #fafafa;
        --lk-muted: #a1a1aa;
        --lk-border: rgba(255, 255, 255, 0.18);
        --lk-invert-bg: #fafafa;
        --lk-invert-fg: #09090b;
      }
      [data-wui-theme="alabaster"] .lk-curtain-root {
        --lk-bg: #ffffff;
        --lk-fg: #09090b;
        --lk-muted: #64748b;
        --lk-border: #d4d4d8;
        --lk-invert-bg: #09090b;
        --lk-invert-fg: #ffffff;
      }
      [data-wui-theme="cream"] .lk-curtain-root {
        --lk-bg: #f7f4ef;
        --lk-fg: #1c1917;
        --lk-muted: #78716c;
        --lk-border: #d6cfc2;
        --lk-invert-bg: #9a3412;
        --lk-invert-fg: #fafaf9;
      }
      [data-wui-theme="stone"] .lk-curtain-root {
        --lk-bg: #1c1917;
        --lk-fg: #f5f5f4;
        --lk-muted: #a8a29e;
        --lk-border: #44403c;
        --lk-invert-bg: #f5f5f4;
        --lk-invert-fg: #1c1917;
      }
      [data-wui-theme="cobalt"] .lk-curtain-root {
        --lk-bg: #071324;
        --lk-fg: #f0f6fc;
        --lk-muted: #93c5fd;
        --lk-border: #1d467e;
        --lk-invert-bg: #3b82f6;
        --lk-invert-fg: #ffffff;
      }
    `}</style>
  );

  if (displayMode === "primitive") {
    return (
      <div
        className="lk-curtain-root w-full min-h-[82vh] rounded-2xl border flex flex-col items-center justify-center p-6 sm:p-10 transition-colors duration-300"
        style={{
          backgroundColor: "var(--lk-bg)",
          color: "var(--lk-fg)",
          borderColor: "var(--lk-border)",
        }}
      >
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&display=swap"
        />
        {themeStyleBlock}
        <div className="w-full max-w-[440px]">
          <ImageCurtainReveal
            src={PORTFOLIO_STANDARD_ITEMS[0].src}
            category="Branding"
            title="Art Direction"
            year="2026"
            direction={direction}
            duration={duration}
            initialScale={initialScale}
            trigger={trigger}
            className="aspect-[515/620] w-full"
          />
        </div>
      </div>
    );
  }

  // Applied Mode: Full `/portfolio-standard` 2-column showcase
  return (
    <section
      ref={appliedRef}
      onPointerMove={(e) => {
        if (!appliedRef.current) return;
        const rect = appliedRef.current.getBoundingClientRect();
        cQx.current?.(e.clientX - rect.left);
        cQy.current?.(e.clientY - rect.top);
      }}
      onPointerLeave={() => setCursorOn(false)}
      className="lk-curtain-root relative w-full py-20 sm:py-28 overflow-hidden transition-colors duration-300"
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&display=swap"
      />
      {themeStyleBlock}

      {/* Scoped View Demo Magnetic Cursor */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none hidden md:flex items-center justify-center absolute top-0 left-0 z-40 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full text-center text-[11px] font-semibold uppercase tracking-[0.14em] leading-tight whitespace-pre-line shadow-2xl ${
          cursorOn ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
        style={{
          backgroundColor: "var(--lk-invert-bg)",
          color: "var(--lk-invert-fg)",
          transition: "opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {"View\nDemo"}
      </div>

      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="mb-14 sm:mb-20">
          <span
            className="text-xs font-mono uppercase tracking-[0.2em]"
            style={{ color: "var(--lk-muted)" }}
          >
            Selected Portfolio
          </span>
          <h2 className="mt-2 text-4xl sm:text-6xl font-semibold tracking-tight">
            Curated Works
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 lg:gap-x-24 gap-y-16 lg:gap-y-28">
          {PORTFOLIO_STANDARD_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#project-${item.id}`}
              onClick={(e) => e.preventDefault()}
              onMouseEnter={() => setCursorOn(true)}
              onMouseLeave={() => setCursorOn(false)}
              className="block md:cursor-none"
            >
              <ImageCurtainReveal
                src={item.src}
                alt={item.title}
                category={item.category}
                title={item.title}
                year={item.year}
                direction={direction}
                duration={duration}
                initialScale={initialScale}
                trigger="view"
                className="aspect-[515/640] w-full"
              />
            </a>
          ))}
        </div>

        {/* Bottom Magnetic Expanding-Dot Circle Button */}
        <div className="mt-20 flex justify-center">
          <MagneticCircleButton label1="More" label2="Projects" />
        </div>
      </div>
    </section>
  );
}

export default ImageCurtainRevealDemo;
