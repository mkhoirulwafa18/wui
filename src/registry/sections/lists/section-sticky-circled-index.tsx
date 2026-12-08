"use client";

import React, { useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface StickyCircledEntry {
  id: string;
  name: string;
  period: string;
  role?: string;
  strokeColor: string;
  images: { src: string; alt: string }[];
}

export interface SectionStickyCircledIndexProps {
  entries?: StickyCircledEntry[];
  /** SVG stroke draw duration in seconds */
  strokeDuration?: number;
  /** SVG stroke thickness in px */
  strokeWidth?: number;
  /** Show period metadata pill next to active title */
  showPeriod?: boolean;
  /** Allow clicking left-column titles to smooth-scroll to that gallery group */
  clickableIndex?: boolean;
  /** Aspect ratio for right-column gallery frames */
  mediaAspect?: "square" | "portrait" | "landscape";
  className?: string;
}

const DEFAULT_ENTRIES: StickyCircledEntry[] = [
  {
    id: "independent",
    name: "Independent",
    period: "2024 — Now",
    role: "Creative Direction & WebGL",
    strokeColor: "#3D8DE0",
    images: [
      {
        src: "/art/sticky-cards/card_1.jpg",
        alt: "Independent studio architectural lighting study",
      },
    ],
  },
  {
    id: "northwind",
    name: "Northwind",
    period: "2022 — 24",
    role: "Principal Motion Engineer",
    strokeColor: "#4FB548",
    images: [
      {
        src: "/art/sticky-cards/card_2.jpg",
        alt: "Northwind tactile material showcase",
      },
    ],
  },
  {
    id: "lattice-studio",
    name: "Lattice Studio",
    period: "2020 — 22",
    role: "Interactive Design Lead",
    strokeColor: "#E2392B",
    images: [
      {
        src: "/art/sticky-cards/card_3.jpg",
        alt: "Lattice Studio geometric brand architecture",
      },
    ],
  },
  {
    id: "fieldwork",
    name: "Fieldwork",
    period: "2018 — 20",
    role: "Design Technologist",
    strokeColor: "#E6A800",
    images: [
      {
        src: "/art/sticky-cards/card_4.jpg",
        alt: "Fieldwork spatial installation photography",
      },
    ],
  },
  {
    id: "ember",
    name: "Ember",
    period: "2016 — 18",
    role: "Frontend Craftsperson",
    strokeColor: "#2F7FD6",
    images: [
      {
        src: "/art/greyloom/hero.jpg",
        alt: "Ember editorial web platform launch",
      },
    ],
  },
];

// Organic hand-drawn calligraphic oval loop (pathLength=1 normalized stroke draw)
const HAND_DRAWN_OVAL_PATH =
  "M 170 9 C 128 -1, 46 1, 15 20 C -7 35, 16 55, 82 57 C 150 59, 197 48, 194 29 C 191 11, 148 3, 90 6 C 62 8, 42 11, 30 16";

const ASPECT_CLASS_MAP: Record<
  NonNullable<SectionStickyCircledIndexProps["mediaAspect"]>,
  string
> = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  landscape: "aspect-[4/3]",
};

/**
 * SectionStickyCircledIndex
 *
 * Editorial 2-column sticky scroll-spy index paired with a vertical media gallery:
 * - Left column pins cleanly to the viewport (`position: sticky; top: 0; height: 100vh`)
 *   displaying the full chronological directory of studios/chapters.
 * - Powered by GSAP `ScrollTrigger` (fully synced with Lenis smooth scroll) so as each
 *   media group crosses the vertical viewport midpoint, the active entry shifts into full ink,
 *   draws a live hand-drawn SVG oval loop in its signature color, and slides in its period pill.
 * - Clicking any title smoothly scrolls directly to its corresponding gallery group.
 * - Preserves the crisp editorial `#fafaf9` paper ground in `original` mode while adapting
 *   cleanly across all 5 WUI semantic themes.
 */
export function SectionStickyCircledIndex({
  entries = DEFAULT_ENTRIES,
  strokeDuration = 0.8,
  strokeWidth = 2.4,
  showPeriod = true,
  clickableIndex = true,
  mediaAspect = "square",
  className = "",
}: SectionStickyCircledIndexProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const groupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // GSAP ScrollTrigger scroll-spy synchronized with Lenis & window scroll
  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const groups = groupRefs.current.filter(Boolean) as HTMLDivElement[];
      if (!groups.length) return;

      const triggers = groups.map((groupEl, idx) =>
        ScrollTrigger.create({
          trigger: groupEl,
          start: "top 52%",
          end: "bottom 52%",
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        })
      );

      // Ensure boundary items stay accurately highlighted at the very top/bottom
      const boundaryTrigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          if (self.progress <= 0.02) setActiveIndex(0);
          else if (self.progress >= 0.98) setActiveIndex(groups.length - 1);
        },
      });

      return () => {
        triggers.forEach((t) => t.kill());
        boundaryTrigger.kill();
      };
    },
    { scope: rootRef, dependencies: [entries.length, mediaAspect] }
  );

  const handleJumpTo = useCallback(
    (idx: number) => {
      if (!clickableIndex) return;
      const target = groupRefs.current[idx];
      if (!target) return;
      setActiveIndex(idx);
      const rect = target.getBoundingClientRect();
      const targetY =
        window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2;
      window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
    },
    [clickableIndex]
  );

  const aspectClass = ASPECT_CLASS_MAP[mediaAspect] || "aspect-square";

  return (
    <section
      ref={rootRef}
      className={`wui-sci-root relative w-full ${className}`}
      style={{
        backgroundColor: "var(--sci-bg)",
        color: "var(--sci-fg)",
      }}
    >
      <style>{`
        .wui-sci-root {
          --sci-bg: #fafaf9;
          --sci-fg: #0a0a0a;
          --sci-muted: #b7bcc5;
          --sci-pill-bg: #ececea;
          --sci-pill-fg: #6b6a64;
          --sci-frame-bg: #ececeb;
        }
        [data-wui-theme="obsidian"] .wui-sci-root {
          --sci-bg: #09090b;
          --sci-fg: #fafafa;
          --sci-muted: #3f3f46;
          --sci-pill-bg: #18181b;
          --sci-pill-fg: #a1a1aa;
          --sci-frame-bg: #141417;
        }
        [data-wui-theme="alabaster"] .wui-sci-root {
          --sci-bg: #ffffff;
          --sci-fg: #09090b;
          --sci-muted: #c4c4cc;
          --sci-pill-bg: #f4f4f5;
          --sci-pill-fg: #52525b;
          --sci-frame-bg: #f4f4f5;
        }
        [data-wui-theme="cream"] .wui-sci-root {
          --sci-bg: #f7f4ef;
          --sci-fg: #1c1917;
          --sci-muted: #bfb7aa;
          --sci-pill-bg: #ebe5db;
          --sci-pill-fg: #6b6258;
          --sci-frame-bg: #ebe5db;
        }
        [data-wui-theme="stone"] .wui-sci-root {
          --sci-bg: #1c1917;
          --sci-fg: #f5f5f4;
          --sci-muted: #57534e;
          --sci-pill-bg: #292524;
          --sci-pill-fg: #a8a29e;
          --sci-frame-bg: #292524;
        }
        [data-wui-theme="cobalt"] .wui-sci-root {
          --sci-bg: #071324;
          --sci-fg: #f0f6fc;
          --sci-muted: #2d4d7c;
          --sci-pill-bg: #0d213f;
          --sci-pill-fg: #93c5fd;
          --sci-frame-bg: #0d213f;
        }

        @keyframes wuiSciDraw {
          from { stroke-dashoffset: 1; }
          to { stroke-dashoffset: 0; }
        }
        .wui-sci-oval path {
          fill: none;
          stroke-linecap: round;
          stroke-linejoin: round;
          vector-effect: non-scaling-stroke;
          stroke-dasharray: 1;
          stroke-dashoffset: 1;
          animation: wuiSciDraw var(--sci-dur, 0.8s) cubic-bezier(0.65, 0.05, 0.36, 1) 0.08s forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .wui-sci-oval path {
            animation: none;
            stroke-dashoffset: 0;
          }
        }
      `}</style>

      <div className="grid grid-cols-[1fr_44vw] md:grid-cols-[1fr_minmax(280px,31vw)] gap-3 sm:gap-8 lg:gap-16 pr-2 sm:pr-5">
        {/* LEFT COLUMN: STICKY CHRONOLOGICAL DIRECTORY */}
        <div className="relative">
          <div className="sticky top-0 h-screen flex items-center pl-5 sm:pl-8 lg:pl-14">
            <div className="-mt-[5vh] lg:pl-[clamp(0px,4vw,68px)]">
              <ul className="list-none m-0 p-0 space-y-0.5">
                {entries.map((entry, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={entry.id}
                      className="flex items-center gap-3 h-[clamp(34px,4.1vw,56px)] whitespace-nowrap"
                    >
                      <button
                        type="button"
                        onClick={() => handleJumpTo(idx)}
                        disabled={!clickableIndex}
                        aria-current={isActive ? "true" : undefined}
                        className={`relative inline-flex items-center text-left text-[clamp(24px,3.3vw,46px)] font-normal tracking-[-0.035em] leading-none transition-colors duration-400 ${
                          clickableIndex ? "cursor-pointer" : "cursor-default"
                        }`}
                        style={{
                          color: isActive ? "var(--sci-fg)" : "var(--sci-muted)",
                        }}
                      >
                        <span className="relative inline-block">
                          {entry.name}
                          {isActive && (
                            <svg
                              key={`oval-${entry.id}-${strokeDuration}-${strokeWidth}`}
                              className="wui-sci-oval absolute -left-4 -top-2.5 w-[calc(100%+32px)] h-[calc(100%+20px)] overflow-visible pointer-events-none"
                              viewBox="0 0 200 60"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                              style={
                                {
                                  "--sci-dur": `${strokeDuration}s`,
                                } as React.CSSProperties
                              }
                            >
                              <path
                                d={HAND_DRAWN_OVAL_PATH}
                                pathLength={1}
                                style={{
                                  stroke: entry.strokeColor,
                                  strokeWidth,
                                }}
                              />
                            </svg>
                          )}
                        </span>
                      </button>

                      {showPeriod && (
                        <span
                          className="hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium tracking-normal transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)]"
                          style={{
                            backgroundColor: "var(--sci-pill-bg)",
                            color: "var(--sci-pill-fg)",
                            opacity: isActive ? 1 : 0,
                            transform: isActive
                              ? "translateX(0px)"
                              : "translateX(-6px)",
                          }}
                        >
                          {entry.period}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: VERTICAL GALLERY STREAM */}
        <div className="py-[32vh] space-y-3">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              ref={(el) => {
                groupRefs.current[idx] = el;
              }}
              data-entry-index={idx}
              className="flex flex-col gap-3"
            >
              {entry.images.map((img, imgIdx) => (
                <figure
                  key={`${entry.id}-${imgIdx}`}
                  className={`group relative ${aspectClass} w-full overflow-hidden rounded-[4px] m-0`}
                  style={{ backgroundColor: "var(--sci-frame-bg)" }}
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SectionStickyCircledIndex;
