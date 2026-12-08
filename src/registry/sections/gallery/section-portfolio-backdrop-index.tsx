"use client";

import React, { useState } from "react";

export interface BackdropProjectItem {
  id: number;
  title: string;
  category: string;
  image: string;
  href?: string;
}

export interface SectionPortfolioBackdropIndexProps {
  projects?: BackdropProjectItem[];
  defaultActiveId?: number;
  dimmedOpacity?: number;
  className?: string;
}

const DEFAULT_BACKDROP_PROJECTS: BackdropProjectItem[] = [
  {
    id: 1,
    title: "Silkvision",
    category: "Visual",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 2,
    title: "Diseño Gráfico",
    category: "Creative",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 3,
    title: "Brand System",
    category: "Branding",
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 4,
    title: "Fastwire",
    category: "Branding",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 5,
    title: "Kinetik",
    category: "Mobile Application",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 6,
    title: "Commerce",
    category: "Digital Design",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 7,
    title: "Cosmetic",
    category: "Visual",
    image:
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 8,
    title: "Waves",
    category: "UI Design",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1800&q=85",
  },
];

/**
 * SectionPortfolioBackdropIndex
 *
 * Full-viewport interactive project index featuring:
 * - Oversized condensed `Big Shoulders Display` inline-flow project directory with `/ Category` tags.
 * - Hovering any project ignites its title to 100% crisp ink while ghosting siblings down to
 *   `dimmedOpacity`, simultaneously blooming its full-bleed background photograph with a 900ms
 *   `scale(1.05) -> scale(1)` optical crossfade.
 */
export function SectionPortfolioBackdropIndex({
  projects = DEFAULT_BACKDROP_PROJECTS,
  defaultActiveId = 4,
  dimmedOpacity = 0.16,
  className = "",
}: SectionPortfolioBackdropIndexProps) {
  const [activeId, setActiveId] = useState<number>(defaultActiveId);

  return (
    <section
      className={`wui-bindex-root relative w-full min-h-screen flex items-center overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--wui-b-bg)",
        color: "var(--wui-b-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@500;700;800&family=Syne:wght@400;500;600&display=swap"
      />

      <style>{`
        .wui-bindex-root {
          --wui-b-bg: #0c0c0e;
          --wui-b-fg: #ffffff;
          --wui-b-veil: rgba(9, 9, 12, 0.52);
        }
        [data-wui-theme="obsidian"] .wui-bindex-root {
          --wui-b-bg: #09090b;
          --wui-b-fg: #fafafa;
          --wui-b-veil: rgba(9, 9, 11, 0.58);
        }
        [data-wui-theme="alabaster"] .wui-bindex-root {
          --wui-b-bg: #111113;
          --wui-b-fg: #ffffff;
          --wui-b-veil: rgba(0, 0, 0, 0.48);
        }
        [data-wui-theme="cream"] .wui-bindex-root {
          --wui-b-bg: #1c1917;
          --wui-b-fg: #f7f4ef;
          --wui-b-veil: rgba(28, 25, 23, 0.56);
        }
        [data-wui-theme="stone"] .wui-bindex-root {
          --wui-b-bg: #1c1917;
          --wui-b-fg: #f5f5f4;
          --wui-b-veil: rgba(28, 25, 23, 0.58);
        }
        [data-wui-theme="cobalt"] .wui-bindex-root {
          --wui-b-bg: #071324;
          --wui-b-fg: #f0f6fc;
          --wui-b-veil: rgba(7, 19, 36, 0.62);
        }
      `}</style>

      {/* Stacked Full-Bleed Crossfading Background Photographs */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {projects.map((project) => {
          const isActive = project.id === activeId;
          return (
            <img
              key={project.id}
              src={project.image}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? "opacity-100 scale-100" : "opacity-0 scale-105"
              }`}
            />
          );
        })}
        {/* Cinematic Contrast Veil */}
        <div
          className="absolute inset-0 transition-colors duration-300"
          style={{ backgroundColor: "var(--wui-b-veil)" }}
        />
      </div>

      {/* Subtle Top Corner Brand & Index Indicator */}
      <div className="absolute top-8 inset-x-6 sm:inset-x-12 z-20 flex items-center justify-between text-xs font-mono uppercase tracking-[0.22em] text-white/75">
        <span className="font-bold tracking-tighter text-base text-white">WUI.</span>
        <span>
          {String(
            Math.max(
              1,
              projects.findIndex((p) => p.id === activeId) + 1
            )
          ).padStart(2, "0")}{" "}
          / {String(projects.length).padStart(2, "0")}
        </span>
      </div>

      {/* Foreground Inline-Flow Condensed Editorial Directory */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 sm:px-12 lg:px-20 py-28 sm:py-32">
        <ul className="flex flex-wrap items-baseline gap-x-8 sm:gap-x-12 gap-y-5 sm:gap-y-7">
          {projects.map((project) => {
            const isActive = project.id === activeId;
            return (
              <li
                key={project.id}
                onMouseEnter={() => setActiveId(project.id)}
                onFocus={() => setActiveId(project.id)}
              >
                <a
                  href={project.href || "#"}
                  onClick={(e) => {
                    if (!project.href || project.href.startsWith("#")) e.preventDefault();
                    setActiveId(project.id);
                  }}
                  className="inline-flex items-end transition-opacity duration-400 ease-out outline-none"
                  style={{
                    opacity: isActive ? 1 : dimmedOpacity,
                    color: "var(--wui-b-fg)",
                  }}
                >
                  <h2
                    className="text-[clamp(2.9rem,7.8vw,8.2rem)] font-extrabold leading-[0.94] tracking-[-0.02em] uppercase"
                    style={{
                      fontFamily: "'Big Shoulders Display', Impact, sans-serif",
                    }}
                  >
                    {project.title}
                  </h2>
                  <span
                    className="ml-2.5 sm:ml-4 mb-1 sm:mb-2 text-lg sm:text-2xl lg:text-[30px] font-medium leading-none uppercase tracking-tight"
                    style={{
                      fontFamily: "'Big Shoulders Display', Impact, sans-serif",
                    }}
                  >
                    / {project.category}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export default SectionPortfolioBackdropIndex;
