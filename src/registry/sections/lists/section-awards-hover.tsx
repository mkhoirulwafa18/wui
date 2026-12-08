"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface AwardRowItem {
  id: number;
  count: string;
  title: string;
  date: string;
  image: string;
}

export interface SectionAwardsHoverProps {
  headingLine1?: string;
  headingLine2?: string;
  awards?: AwardRowItem[];
  trigger?: "load" | "view";
  className?: string;
}

const DEFAULT_AWARDS: AwardRowItem[] = [
  {
    id: 1,
    count: "x2",
    title: "FWA, Site of the Day",
    date: "Jun 24, 2024",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 2,
    count: "x3",
    title: "Awwwards Interior Excellence",
    date: "Nov 24, 2022",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 3,
    count: "x1",
    title: "Boundary Pushing Year in Review",
    date: "May 24, 2023",
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 4,
    count: "x1",
    title: "The New Studio Flagship Experience",
    date: "Sep 10, 2023",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 5,
    count: "x2",
    title: "Digital Agencies Worldwide",
    date: "Jun 12, 2024",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 6,
    count: "x1",
    title: "FWA, Developer Award",
    date: "Aug 18, 2025",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=900&q=85",
  },
];

/**
 * SectionAwardsHover
 *
 * Editorial awards & recognitions section crafted for WUI:
 * - Split-character 3D perspective heading entrance via modern useGSAP + ScrollTrigger.
 * - Left pinned visual frame that smoothly cross-fades and scales the matching award photograph on row hover.
 * - Right editorial directory rows with sweeping 0 -> 100% bottom hairline underlines and staggered fade-up entry.
 */
export function SectionAwardsHover({
  headingLine1 = "Awards",
  headingLine2 = "& Recognitions",
  awards = DEFAULT_AWARDS,
  trigger = "view",
  className = "",
}: SectionAwardsHoverProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<number>(awards[0]?.id ?? 1);

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const chars = root.querySelectorAll(".lk-award-char");
      const rows = root.querySelectorAll(".lk-award-row");

      const headingAnim = {
        x: 60,
        autoAlpha: 0,
        duration: 0.9,
        stagger: 0.035,
        ease: "power3.out",
      };

      if (trigger === "load") {
        gsap.from(chars, { ...headingAnim, delay: 0.1 });
        gsap.from(rows, {
          y: 60,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          delay: 0.25,
          ease: "power2.out",
        });
      } else {
        gsap.from(chars, {
          ...headingAnim,
          scrollTrigger: {
            trigger: root.querySelector(".lk-award-heading"),
            start: "top 88%",
            once: true,
          },
        });

        rows.forEach((row, idx) => {
          gsap.from(row, {
            y: 60,
            opacity: 0,
            duration: 1,
            delay: idx * 0.05,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 92%",
              once: true,
            },
          });
        });
      }
    },
    { scope: sectionRef, dependencies: [trigger] }
  );

  const renderSplitChars = (text: string) =>
    text.split("").map((char, idx) => (
      <span key={idx} className="lk-award-char inline-block will-change-transform">
        {char === " " ? "\u00A0" : char}
      </span>
    ));

  return (
    <section
      ref={sectionRef}
      className={`lk-award-root relative w-full min-h-screen flex flex-col justify-center py-20 sm:py-28 lg:py-32 transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .lk-award-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: #eaeaeb;
          --lk-surface: #f5f5f5;
        }
        [data-wui-theme="obsidian"] .lk-award-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-surface: #121215;
        }
        [data-wui-theme="alabaster"] .lk-award-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-surface: #f4f4f5;
        }
        [data-wui-theme="cream"] .lk-award-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-surface: #ede8df;
        }
        [data-wui-theme="stone"] .lk-award-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-surface: #292524;
        }
        [data-wui-theme="cobalt"] .lk-award-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-surface: #0d213f;
        }

        .lk-award-row {
          position: relative;
          border-bottom: 1px solid var(--lk-border);
        }
        .lk-award-row::after {
          content: "";
          position: absolute;
          bottom: -1px;
          left: 0;
          width: 0%;
          height: 1.5px;
          background-color: var(--lk-fg);
          opacity: 0;
          transition: width 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
        }
        .lk-award-row:hover::after,
        .lk-award-row[data-active="true"]::after {
          width: 100%;
          opacity: 1;
        }
      `}</style>

      <div className="max-w-[1630px] mx-auto px-5 sm:px-8 lg:px-14">
        {/* Split-Char Heading */}
        <div className="mb-14 sm:mb-20">
          <h2
            className="lk-award-heading text-[clamp(2.8rem,6.5vw,5.8rem)] font-medium leading-[1.02] tracking-tight"
            style={{ perspective: "400px" }}
            aria-label={`${headingLine1} ${headingLine2}`}
          >
            <span className="block" aria-hidden="true">
              {renderSplitChars(headingLine1)}
            </span>
            <span
              className="block sm:pl-14 lg:pl-24 font-normal italic"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              aria-hidden="true"
            >
              {renderSplitChars(headingLine2)}
            </span>
          </h2>
        </div>

        {/* 2-Column Content: Left Image Preview + Right Hover Directory */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky/Stacked Thumbnail Preview */}
          <div className="lg:col-span-4">
            <div
              className="relative w-full max-w-[360px] lg:ml-8 aspect-[4/3.6] overflow-hidden"
              style={{ backgroundColor: "var(--lk-surface)" }}
            >
              {awards.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <img
                    key={item.id}
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? "opacity-100 scale-100 visible"
                        : "opacity-0 scale-95 invisible pointer-events-none"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Right Interactive Awards List */}
          <div className="lg:col-span-8 lg:pl-8">
            <div className="flex flex-col">
              {awards.map((item, idx) => {
                const isActive = item.id === activeId;
                return (
                  <div
                    key={item.id}
                    data-active={isActive}
                    onMouseEnter={() => setActiveId(item.id)}
                    onFocus={() => setActiveId(item.id)}
                    tabIndex={0}
                    className={`lk-award-row group flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 cursor-pointer outline-none ${
                      idx === 0 ? "pt-0 pb-6 sm:pb-7" : "py-6 sm:py-7"
                    }`}
                  >
                    <div className="flex items-baseline sm:items-center gap-6 sm:gap-12 lg:gap-24">
                      <span
                        className="text-base sm:text-lg font-normal tabular-nums w-8 shrink-0 transition-opacity duration-300"
                        style={{
                          color: isActive ? "var(--lk-fg)" : "var(--lk-muted)",
                        }}
                      >
                        {item.count}
                      </span>
                      <p className="text-lg sm:text-2xl lg:text-[26px] font-medium leading-snug tracking-tight transition-transform duration-300 ease-out group-hover:translate-x-2">
                        {item.title}
                      </p>
                    </div>
                    <div className="pl-14 sm:pl-0 shrink-0">
                      <span
                        className="text-sm sm:text-base font-normal transition-colors duration-300"
                        style={{
                          color: isActive ? "var(--lk-fg)" : "var(--lk-muted)",
                        }}
                      >
                        {item.date}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SectionAwardsHover;
