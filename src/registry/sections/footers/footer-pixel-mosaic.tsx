"use client";

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";

// 6 rows x 25 columns = 150 pixel cells matching Atelier North Codrops mechanics
// 0 = base background color (Cobalt / Primary)
// 1 = cream pixel (matches section background)
// 2 = cyan accent highlight pixel
const INITIAL_PIXEL_GRID: number[][] = [
  // Row 0: Solid blue with rare cyan accent
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // Row 1: Scattered accents and rare cream
  [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 0, 1, 2, 0],
  // Row 2: Increasing density
  [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 2, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0],
  // Row 3: Mid density clusters
  [0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
  // Row 4: High density
  [1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  // Row 5: Near-solid cream blending into base
  [1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1],
];

export type AnimationTrigger = "view" | "load" | "scroll";

export interface FooterPixelMosaicProps {
  trigger?: AnimationTrigger;
  scrollStart?: string;
  once?: boolean;
  className?: string;
}

export function FooterPixelMosaic({
  trigger = "load",
  once = true,
  className = "",
}: FooterPixelMosaicProps = {}) {
  const [pixels, setPixels] = useState<number[][]>(INITIAL_PIXEL_GRID);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Character array for "GET IN TOUCH"
  const titleChars = "GET IN TOUCH".split("");

  // Deterministic random delays for letter scale-up reveal (matching Atelier North GSAP stagger)
  const charDelays = [0.05, 0.25, 0.15, 0, 0.35, 0.1, 0, 0.3, 0.45, 0.2, 0.4, 0.18];

  const handleCellHover = (r: number, c: number) => {
    setPixels((prev) => {
      const next = prev.map((row) => [...row]);
      // Cycle through 0 -> 2 -> 1 -> 0 on hover for playful interaction
      next[r][c] = (next[r][c] + 1) % 3;
      return next;
    });
  };

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      className={`footer-atelier relative w-full overflow-hidden transition-colors duration-300 font-mono flex flex-col justify-between min-h-svh ${className}`}
      style={{
        backgroundColor: "var(--atelier-bg, var(--background))",
        color: "var(--atelier-text, var(--foreground))",
      }}
    >
      {/* 99.9% Authentic Google Fonts Injection */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Anton&family=Space+Mono:ital,wght@0,400;0,700;1,400&display=swap"
      />

      <style>{`
        .font-anton {
          font-family: 'Anton', 'Impact', 'Arial Narrow', sans-serif;
          letter-spacing: -0.015em;
          text-transform: uppercase;
        }

        .font-code {
          font-family: 'Space Mono', var(--font-geist-mono, monospace);
        }

        /* Default Atelier North Cream / Ultramarine Blue / Cyan Palette */
        :root, [data-wui-theme="cream"], .theme-cream {
          --atelier-bg: #fef0d5;
          --atelier-text: #0048ae;
          --atelier-primary: #0048ae;
          --atelier-text-on-primary: #fef0d5;
          --atelier-accent: #6fe3ff;
          --atelier-border: rgba(0, 72, 174, 0.25);
        }

        [data-wui-theme="obsidian"], .dark:not([data-wui-theme]) {
          --atelier-bg: #09090b;
          --atelier-text: #fafafa;
          --atelier-primary: #38bdf8;
          --atelier-text-on-primary: #09090b;
          --atelier-accent: #818cf8;
          --atelier-border: rgba(255, 255, 255, 0.15);
        }

        [data-wui-theme="alabaster"] {
          --atelier-bg: #ffffff;
          --atelier-text: #09090b;
          --atelier-primary: #09090b;
          --atelier-text-on-primary: #ffffff;
          --atelier-accent: #2563eb;
          --atelier-border: rgba(9, 9, 11, 0.2);
        }

        [data-wui-theme="stone"] {
          --atelier-bg: #1c1917;
          --atelier-text: #f5f5f4;
          --atelier-primary: #f5f5f4;
          --atelier-text-on-primary: #1c1917;
          --atelier-accent: #f97316;
          --atelier-border: rgba(245, 245, 244, 0.2);
        }

        [data-wui-theme="cobalt"] {
          --atelier-bg: #071324;
          --atelier-text: #f0f6fc;
          --atelier-primary: #3b82f6;
          --atelier-text-on-primary: #ffffff;
          --atelier-accent: #38bdf8;
          --atelier-border: rgba(59, 130, 246, 0.3);
        }

        /* Pixel grid seamless borders */
        .pixel-cell {
          box-shadow: none;
          background-clip: border-box;
          border: none;
          outline: none;
          margin: 0 -1px -1px 0;
        }
      `}</style>

      {/* Main Content Area with Fluid Dynamic Padding */}
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-8 sm:pt-12 lg:pt-14 flex flex-col justify-between flex-1">
        
        {/* Top Area: Desktop Split / Mobile Column-Reverse */}
        <div className="flex flex-col-reverse lg:flex-row lg:justify-between lg:items-start gap-10 lg:gap-8 mb-12 lg:mb-16">
          
          {/* Left Column: Contact Protocol & Address */}
          <motion.div
            initial={trigger === "view" || trigger === "scroll" ? { opacity: 0, y: 24 } : false}
            whileInView={trigger === "view" || trigger === "scroll" ? { opacity: 1, y: 0 } : undefined}
            animate={trigger === "load" && isMounted ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once, amount: 0.2 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col max-w-md shrink-0"
          >
            
            {/* Intro Header */}
            <div className="flex flex-col gap-3 sm:gap-4 mb-6 sm:mb-8 font-code">
              <p className="text-xs sm:text-sm tracking-wider font-semibold opacity-90">
                [STUDIO // CONTACT]
              </p>
              <p className="text-xs sm:text-sm leading-relaxed max-w-sm opacity-85">
                Thank you for exploring the WUI Architecture Library. Whether you are building a boutique studio showcase, high-craft SaaS interface, or editorial portfolio, let&apos;s start with a conversation.
              </p>
            </div>

            {/* Kinetic Pill CTA Link */}
            <a
              href="mailto:studio@wui.dev"
              className="group relative inline-flex items-center gap-3 w-fit mb-8 sm:mb-12 px-5 py-3 sm:px-6 sm:py-3.5 text-sm sm:text-base font-anton shadow-xs cursor-pointer select-none transition-transform duration-200 active:scale-95"
              style={{
                backgroundColor: "var(--atelier-primary)",
                color: "var(--atelier-text-on-primary)",
              }}
            >
              {/* Rolling Text */}
              <span className="relative overflow-hidden inline-flex h-5 items-center">
                <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
                  studio@wui.dev
                </span>
                <span className="absolute top-0 left-0 inline-block transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0">
                  studio@wui.dev
                </span>
              </span>

              {/* Hairline Divider */}
              <span
                className="w-px h-4 self-stretch my-auto opacity-40 shrink-0"
                style={{ backgroundColor: "var(--atelier-text-on-primary)" }}
              />

              {/* Kinetic Diagonal Arrow */}
              <span className="relative overflow-hidden inline-flex w-3.5 h-3.5 items-center justify-center">
                <span className="inline-block text-xs transition-transform duration-300 ease-out group-hover:translate-x-4 group-hover:-translate-y-4">
                  ↗
                </span>
                <span className="absolute top-0 left-0 inline-block text-xs transition-transform duration-300 ease-out -translate-x-4 translate-y-4 group-hover:translate-x-0 group-hover:translate-y-0">
                  ↗
                </span>
              </span>
            </a>

            {/* Office Address */}
            <div className="flex flex-col gap-1.5 font-anton text-lg sm:text-xl tracking-tight leading-snug">
              <p className="text-base sm:text-lg opacity-90">OUR STUDIO</p>
              <p className="leading-snug">
                442 Broadway, 4th Floor<br />
                SoHo, New York, NY 10013
              </p>
            </div>
          </motion.div>

          {/* Right Column: Massive Awwwards Condensed Kinetic Typography */}
          <div className="w-full lg:w-auto lg:text-right overflow-visible shrink-0">
            <h2 className="font-anton text-[clamp(2.8rem,1.2rem+5.8vw,8.75rem)] leading-[0.88] tracking-tight select-none whitespace-nowrap">
              <span className="inline-flex flex-nowrap lg:justify-end">
                {titleChars.map((char, idx) => (
                  <motion.span
                    key={idx}
                    initial={trigger === "view" || trigger === "scroll" ? { scaleY: 0 } : false}
                    whileInView={trigger === "view" || trigger === "scroll" ? { scaleY: 1 } : undefined}
                    animate={trigger === "load" ? (isMounted ? { scaleY: 1 } : { scaleY: 0 }) : undefined}
                    viewport={{ once, amount: 0.15 }}
                    transition={{
                      duration: 1.2,
                      delay: charDelays[idx % charDelays.length],
                      ease: [0.215, 0.61, 0.355, 1], // power3.out physics
                    }}
                    style={{
                      transformOrigin: "50% 0%",
                      display: "inline-block",
                    }}
                  >
                    {char === " " ? "\u00A0" : char}
                  </motion.span>
                ))}
              </span>
            </h2>
          </div>
        </div>

        {/* Metadata Row: 4-Column Architectural Alignment */}
        <div className="w-full grid grid-cols-2 lg:grid-cols-12 gap-y-8 gap-x-4 pb-6 sm:pb-8 text-xs font-code items-end border-b border-dashed border-current/15 mt-auto">
          
          {/* Meta Col 1: WUI Attribution */}
          <div className="col-span-2 lg:col-span-4 flex flex-col gap-1 pr-2">
            <p className="leading-relaxed opacity-80">
              High-craft architectural section block engineered for the WUI Registry. Built on Next.js 16, Motion, and Tailwind CSS v4.
            </p>
          </div>

          {/* Meta Col 2: Legal Slide-up Links */}
          <div className="col-span-1 lg:col-span-3 lg:pl-4 flex flex-col gap-1.5">
            <a href="#terms" className="group relative overflow-hidden inline-flex h-4 w-fit">
              <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
                TERMS OF USE
              </span>
              <span className="absolute top-0 left-0 inline-block transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0">
                TERMS OF USE
              </span>
            </a>
            <a href="#privacy" className="group relative overflow-hidden inline-flex h-4 w-fit">
              <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
                PRIVACY POLICY
              </span>
              <span className="absolute top-0 left-0 inline-block transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0">
                PRIVACY POLICY
              </span>
            </a>
          </div>

          {/* Meta Col 3: Copyright & Credits */}
          <div className="col-span-1 lg:col-span-3 flex flex-col gap-1">
            <p className="opacity-90">© 2026 WUI REGISTRY</p>
            <p className="opacity-80">
              ARCHITECTURE BY{" "}
              <span className="font-semibold underline underline-offset-2">
                WUI LABS
              </span>
            </p>
          </div>

          {/* Meta Col 4: Back to Top Trigger */}
          <div className="col-span-2 lg:col-span-2 flex justify-start lg:justify-end">
            <button
              type="button"
              onClick={scrollToTop}
              className="group relative overflow-hidden inline-flex items-center gap-1.5 h-5 cursor-pointer font-bold select-none text-xs"
            >
              <span className="relative overflow-hidden inline-flex h-4">
                <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
                  BACK TO TOP
                </span>
                <span className="absolute top-0 left-0 inline-block transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0">
                  BACK TO TOP
                </span>
              </span>
              <span className="transition-transform duration-300 group-hover:-translate-y-0.5">
                [↑]
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Pixel Mosaic Transition Grid (100% Full Bleed Edge-to-Edge) */}
      <div
        className="w-full grid h-[36vw] lg:h-[18vw] max-h-[220px] select-none transition-colors duration-300 shrink-0"
        style={{
          backgroundColor: "var(--atelier-primary)",
          gridTemplateColumns: "repeat(25, minmax(0, 1fr))",
          gridTemplateRows: "repeat(6, minmax(0, 1fr))",
        }}
      >
        {pixels.map((row, rIdx) =>
          row.map((cellVal, cIdx) => {
            // Determine cell color
            let cellBg = "transparent";
            if (cellVal === 1) {
              cellBg = "var(--atelier-bg)";
            } else if (cellVal === 2) {
              cellBg = "var(--atelier-accent)";
            }

            return (
              <div
                key={`${rIdx}-${cIdx}`}
                onMouseEnter={() => handleCellHover(rIdx, cIdx)}
                className="pixel-cell relative w-full h-full cursor-crosshair transition-colors duration-150"
                style={{
                  backgroundColor: cellBg,
                }}
              />
            );
          })
        )}
      </div>
    </footer>
  );
}

export default FooterPixelMosaic;
