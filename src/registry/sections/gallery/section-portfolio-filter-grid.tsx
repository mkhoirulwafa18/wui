"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface FilterPortfolioItem {
  id: number;
  title: string;
  category: string;
  year: string;
  tags: string[];
  image: string;
  href?: string;
}

export interface SectionPortfolioFilterGridProps {
  columns?: "2" | "3" | "4";
  fullWidth?: boolean;
  showFilterBar?: boolean;
  showMoreButton?: boolean;
  items?: FilterPortfolioItem[];
  className?: string;
}

const DEFAULT_PORTFOLIO_ITEMS: FilterPortfolioItem[] = [
  {
    id: 1,
    title: "Roadtrip",
    category: "Shooting",
    year: "2024",
    tags: ["Visual", "Studio", "Shooting"],
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 2,
    title: "Fashion",
    category: "Studio",
    year: "2024",
    tags: ["Shooting", "Agency", "Studio"],
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 3,
    title: "Monolith EV",
    category: "Agency",
    year: "2025",
    tags: ["Studio", "Visual", "Agency"],
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 4,
    title: "Cosmetic",
    category: "Studio",
    year: "2025",
    tags: ["Agency", "Studio", "Shooting"],
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 5,
    title: "Grand Tourer",
    category: "Visual",
    year: "2026",
    tags: ["Studio", "Agency", "Visual"],
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 6,
    title: "Fiedunit",
    category: "Agency",
    year: "2026",
    tags: ["Agency", "Visual", "Shooting", "Studio"],
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 7,
    title: "Atelier Glass",
    category: "Visual",
    year: "2026",
    tags: ["Visual", "Studio"],
    image:
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1100&q=85",
  },
  {
    id: 8,
    title: "Nocturne",
    category: "Shooting",
    year: "2026",
    tags: ["Shooting", "Agency"],
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1100&q=85",
  },
];

const FILTERS = ["Show All", "Agency", "Visual", "Shooting", "Studio"];

function MagneticMoreCircle() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const qx = useRef<gsap.QuickToFunc | null>(null);
  const qy = useRef<gsap.QuickToFunc | null>(null);

  useGSAP(
    () => {
      if (!btnRef.current) return;
      qx.current = gsap.quickTo(btnRef.current, "x", {
        duration: 0.55,
        ease: "power3.out",
      });
      qy.current = gsap.quickTo(btnRef.current, "y", {
        duration: 0.55,
        ease: "power3.out",
      });
    },
    { scope: wrapRef }
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!wrapRef.current || !btnRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    qx.current?.((e.clientX - rect.left - rect.width / 2) * 0.35);
    qy.current?.((e.clientY - rect.top - rect.height / 2) * 0.35);

    if (dotRef.current) {
      const bRect = btnRef.current.getBoundingClientRect();
      dotRef.current.style.left = `${e.clientX - bRect.left}px`;
      dotRef.current.style.top = `${e.clientY - bRect.top}px`;
    }
  };

  return (
    <div
      ref={wrapRef}
      onMouseMove={onMove}
      onMouseLeave={() => {
        qx.current?.(0);
        qy.current?.(0);
      }}
      className="inline-block p-6"
    >
      <a
        ref={btnRef}
        href="#more"
        onClick={(e) => e.preventDefault()}
        className="group relative flex items-center justify-center w-[150px] h-[150px] rounded-full border overflow-hidden cursor-pointer select-none transition-colors duration-300"
        style={{
          borderColor: "var(--wui-g-border)",
          color: "var(--wui-g-fg)",
        }}
      >
        <span
          ref={dotRef}
          aria-hidden="true"
          className="pointer-events-none absolute w-5 h-5 rounded-full -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:w-[420px] group-hover:h-[420px]"
          style={{
            backgroundColor: "var(--wui-g-invert-bg)",
            left: "50%",
            top: "100%",
          }}
        />
        <span className="relative z-10 flex items-center gap-1.5 text-base font-medium leading-tight transition-colors duration-300 group-hover:text-[var(--wui-g-invert-fg)]">
          <span>
            More
            <br />
            Projects
          </span>
          <ArrowUpRight className="w-4 h-4 translate-y-2" />
        </span>
      </a>
    </div>
  );
}

/**
 * SectionPortfolioFilterGrid
 *
 * Unified filterable portfolio grid consolidating 2-col, 3-col, 4-col, contained, and full-width variants:
 * - Parameterized via `columns: "2" | "3" | "4"` and `fullWidth: boolean` (zero duplicate templates needed).
 * - Modern `motion/react` `layout` + `AnimatePresence` spring reflow replacing legacy Isotope/jQuery.
 * - Sweeping bottom-underline category filter tabs, smooth zoom-in image framing, scoped `gsap.quickTo`
 *   `"VIEW DEMO"` magnetic cursor, and magnetic expanding-dot `"More Projects"` circle CTA.
 */
export function SectionPortfolioFilterGrid({
  columns = "3",
  fullWidth = false,
  showFilterBar = true,
  showMoreButton = true,
  items = DEFAULT_PORTFOLIO_ITEMS,
  className = "",
}: SectionPortfolioFilterGridProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const qx = useRef<gsap.QuickToFunc | null>(null);
  const qy = useRef<gsap.QuickToFunc | null>(null);

  const [activeFilter, setActiveFilter] = useState<string>("Show All");
  const [cursorOn, setCursorOn] = useState(false);

  useGSAP(
    () => {
      if (!cursorRef.current) return;
      qx.current = gsap.quickTo(cursorRef.current, "x", {
        duration: 0.32,
        ease: "power3.out",
      });
      qy.current = gsap.quickTo(cursorRef.current, "y", {
        duration: 0.32,
        ease: "power3.out",
      });
    },
    { scope: sectionRef }
  );

  const visibleItems = useMemo(() => {
    if (activeFilter === "Show All") return items;
    return items.filter(
      (item) =>
        item.category.toLowerCase() === activeFilter.toLowerCase() ||
        item.tags.some((t) => t.toLowerCase() === activeFilter.toLowerCase())
    );
  }, [items, activeFilter]);

  const gridColsClass = {
    "2": "grid-cols-1 md:grid-cols-2 gap-7 lg:gap-9",
    "3": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7",
    "4": "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6",
  }[columns];

  return (
    <section
      ref={sectionRef}
      onPointerMove={(e) => {
        if (!sectionRef.current) return;
        const rect = sectionRef.current.getBoundingClientRect();
        qx.current?.(e.clientX - rect.left);
        qy.current?.(e.clientY - rect.top);
      }}
      onPointerLeave={() => setCursorOn(false)}
      className={`wui-pgrid-root relative w-full min-h-screen py-16 sm:py-24 overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--wui-g-bg)",
        color: "var(--wui-g-fg)",
      }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700&display=swap"
      />
      <style>{`
        .wui-pgrid-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --wui-g-bg: #ffffff;
          --wui-g-surface: #f4f4f3;
          --wui-g-fg: #1e1e1e;
          --wui-g-muted: #5d5d63;
          --wui-g-border: rgba(25, 25, 26, 0.16);
          --wui-g-invert-bg: #1e1e1e;
          --wui-g-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .wui-pgrid-root {
          --wui-g-bg: #09090b;
          --wui-g-surface: #121215;
          --wui-g-fg: #fafafa;
          --wui-g-muted: #a1a1aa;
          --wui-g-border: rgba(255, 255, 255, 0.16);
          --wui-g-invert-bg: #fafafa;
          --wui-g-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .wui-pgrid-root {
          --wui-g-bg: #ffffff;
          --wui-g-surface: #f4f4f5;
          --wui-g-fg: #09090b;
          --wui-g-muted: #64748b;
          --wui-g-border: #d4d4d8;
          --wui-g-invert-bg: #09090b;
          --wui-g-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .wui-pgrid-root {
          --wui-g-bg: #f7f4ef;
          --wui-g-surface: #ede8df;
          --wui-g-fg: #1c1917;
          --wui-g-muted: #78716c;
          --wui-g-border: #d6cfc2;
          --wui-g-invert-bg: #9a3412;
          --wui-g-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .wui-pgrid-root {
          --wui-g-bg: #1c1917;
          --wui-g-surface: #292524;
          --wui-g-fg: #f5f5f4;
          --wui-g-muted: #a8a29e;
          --wui-g-border: #44403c;
          --wui-g-invert-bg: #f5f5f4;
          --wui-g-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .wui-pgrid-root {
          --wui-g-bg: #071324;
          --wui-g-surface: #0d213f;
          --wui-g-fg: #f0f6fc;
          --wui-g-muted: #93c5fd;
          --wui-g-border: #1d467e;
          --wui-g-invert-bg: #3b82f6;
          --wui-g-invert-fg: #ffffff;
        }

        .wui-filter-tab {
          position: relative;
        }
        .wui-filter-tab::after {
          content: "";
          position: absolute;
          bottom: -4px;
          left: 0;
          height: 1.5px;
          width: 0%;
          background-color: var(--wui-g-fg);
          transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wui-filter-tab:hover::after,
        .wui-filter-tab[data-active="true"]::after {
          width: 100%;
        }
      `}</style>

      {/* Scoped View Demo Magnetic Cursor */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none hidden md:flex items-center justify-center absolute top-0 left-0 z-40 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full text-center text-[11px] font-semibold uppercase tracking-[0.14em] leading-tight whitespace-pre-line shadow-2xl ${
          cursorOn ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
        style={{
          backgroundColor: "var(--wui-g-invert-bg)",
          color: "var(--wui-g-invert-fg)",
          transition: "opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {"View\nDemo"}
      </div>

      {/* Container (Contained vs Full-Width via Live Param) */}
      <div
        className={`mx-auto transition-[max-width,padding] duration-500 ${
          fullWidth ? "max-w-full px-4 sm:px-6 lg:px-8" : "max-w-[1530px] px-5 sm:px-8 lg:px-12"
        }`}
      >
        {/* Filter Bar */}
        {showFilterBar && (
          <div className="flex flex-wrap items-center justify-center gap-x-7 sm:gap-x-10 gap-y-4 mb-12 sm:mb-16">
            {FILTERS.map((filter) => {
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  data-active={isActive}
                  onClick={() => setActiveFilter(filter)}
                  className="wui-filter-tab text-sm sm:text-base font-medium uppercase tracking-[0.12em] cursor-pointer transition-colors duration-300"
                  style={{
                    color: isActive ? "var(--wui-g-fg)" : "var(--wui-g-muted)",
                  }}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        )}

        {/* Animated Layout-Reflow Portfolio Grid */}
        <motion.div layout className={`grid ${gridColsClass}`}>
          <AnimatePresence mode="popLayout">
            {visibleItems.map((item) => (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
                className="group relative overflow-hidden"
                style={{ backgroundColor: "var(--wui-g-surface)" }}
              >
                <a
                  href={item.href || "#"}
                  onClick={(e) => {
                    if (!item.href || item.href.startsWith("#")) e.preventDefault();
                  }}
                  onMouseEnter={() => setCursorOn(true)}
                  onMouseLeave={() => setCursorOn(false)}
                  className="block relative aspect-[735/840] overflow-hidden md:cursor-none"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                  />

                  {/* Top-Left Category Tag */}
                  <div className="pointer-events-none absolute top-5 left-5 z-10">
                    <span className="inline-block px-3.5 py-1.5 rounded-full text-[11px] font-medium uppercase tracking-[0.14em] bg-white/90 text-[#1e1e1e] backdrop-blur-sm">
                      {item.category}
                    </span>
                  </div>

                  {/* Bottom-Left Year & Title Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-6 bg-gradient-to-t from-black/75 via-black/30 to-transparent text-white">
                    <span className="block text-xs font-mono tracking-[0.18em] text-white/75 mb-1">
                      {item.year}
                    </span>
                    <h4 className="text-2xl sm:text-3xl font-medium tracking-tight leading-tight">
                      {item.title}
                    </h4>
                  </div>
                </a>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Bottom Magnetic Expanding-Dot Circle CTA */}
        {showMoreButton && (
          <div className="mt-16 flex justify-center">
            <MagneticMoreCircle />
          </div>
        )}
      </div>
    </section>
  );
}

export default SectionPortfolioFilterGrid;
