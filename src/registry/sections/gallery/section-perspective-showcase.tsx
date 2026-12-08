"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Share2 } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface PerspectiveSlideItem {
  id: number;
  title: string;
  category: string;
  image: string;
  href?: string;
}

export interface SectionPerspectiveShowcaseProps {
  slides?: PerspectiveSlideItem[];
  perspectiveDepth?: number;
  curvedEdges?: boolean;
  className?: string;
}

const DEFAULT_SLIDES: PerspectiveSlideItem[] = [
  {
    id: 1,
    title: "Keepgrading",
    category: "Branding",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 2,
    title: "Fiedunit",
    category: "Architecture",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 3,
    title: "Roadtrip",
    category: "Art Direction",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 4,
    title: "Perspective",
    category: "Photography",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 5,
    title: "Solstice",
    category: "Identity",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1800&q=85",
  },
];

/**
 * SectionPerspectiveShowcase
 *
 * 3D shallow-perspective full-viewport portfolio reel:
 * - Each 88vh editorial slide tilts smoothly along the X-axis & recedes along Z on scroll via
 *   modern `useGSAP` + `ScrollTrigger` (`perspective: 60px`, `rotationX: 1.8 -> -0.5`, `z: 0 -> -2vh`).
 * - Signature concave lateral edge masks (`::before` / `::after`) sculpt each frame like a curved cinema reel.
 * - Scoped `gsap.quickTo` magnetic `"VIEW DEMO"` cursor over Marcellus display titles + bottom utility bar.
 */
export function SectionPerspectiveShowcase({
  slides = DEFAULT_SLIDES,
  perspectiveDepth = 60,
  curvedEdges = true,
  className = "",
}: SectionPerspectiveShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const qx = useRef<gsap.QuickToFunc | null>(null);
  const qy = useRef<gsap.QuickToFunc | null>(null);
  const [cursorOn, setCursorOn] = useState(false);

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root) return;

      if (cursorRef.current) {
        qx.current = gsap.quickTo(cursorRef.current, "x", {
          duration: 0.34,
          ease: "power3.out",
        });
        qy.current = gsap.quickTo(cursorRef.current, "y", {
          duration: 0.34,
          ease: "power3.out",
        });
      }

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const innerWraps = root.querySelectorAll<HTMLElement>(".wui-persp-inner");
      gsap.set(innerWraps, { perspective: perspectiveDepth });

      const imageCards = root.querySelectorAll<HTMLElement>(".wui-persp-card");
      imageCards.forEach((card) => {
        gsap.fromTo(
          card,
          {
            rotationX: 1.8,
            scaleX: 1,
            z: "0vh",
          },
          {
            rotationX: -0.5,
            scaleX: 1,
            z: "-2vh",
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top+=120px bottom",
              end: "bottom top",
              immediateRender: false,
              scrub: 0.25,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    },
    { scope: sectionRef, dependencies: [perspectiveDepth, slides.length] }
  );

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
      className={`wui-persp-root relative w-full overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--wui-p-bg)",
        color: "var(--wui-p-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .wui-persp-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --wui-p-bg: #ffffff;
          --wui-p-fg: #1e1e1e;
          --wui-p-muted: #5d5d63;
          --wui-p-invert-bg: #1e1e1e;
          --wui-p-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .wui-persp-root {
          --wui-p-bg: #09090b;
          --wui-p-fg: #fafafa;
          --wui-p-muted: #a1a1aa;
          --wui-p-invert-bg: #fafafa;
          --wui-p-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .wui-persp-root {
          --wui-p-bg: #ffffff;
          --wui-p-fg: #09090b;
          --wui-p-muted: #64748b;
          --wui-p-invert-bg: #09090b;
          --wui-p-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .wui-persp-root {
          --wui-p-bg: #f7f4ef;
          --wui-p-fg: #1c1917;
          --wui-p-muted: #78716c;
          --wui-p-invert-bg: #9a3412;
          --wui-p-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .wui-persp-root {
          --wui-p-bg: #1c1917;
          --wui-p-fg: #f5f5f4;
          --wui-p-muted: #a8a29e;
          --wui-p-invert-bg: #f5f5f4;
          --wui-p-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .wui-persp-root {
          --wui-p-bg: #071324;
          --wui-p-fg: #f0f6fc;
          --wui-p-muted: #93c5fd;
          --wui-p-invert-bg: #3b82f6;
          --wui-p-invert-fg: #ffffff;
        }

        .wui-persp-curved::before,
        .wui-persp-curved::after {
          content: "";
          position: absolute;
          top: -1.5%;
          width: 40px;
          height: 103%;
          background: var(--wui-p-bg);
          border-radius: 100%;
          z-index: 15;
          pointer-events: none;
          transition: background-color 0.3s ease;
        }
        .wui-persp-curved::before {
          left: -20px;
        }
        .wui-persp-curved::after {
          right: -20px;
        }
      `}</style>

      {/* Scoped Magnetic Cursor Pill */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none hidden md:flex items-center justify-center absolute top-0 left-0 z-40 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full text-center text-[11px] font-semibold uppercase tracking-[0.14em] leading-tight whitespace-pre-line shadow-2xl ${
          cursorOn ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
        style={{
          backgroundColor: "var(--wui-p-invert-bg)",
          color: "var(--wui-p-invert-fg)",
          transition: "opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {"View\nDemo"}
      </div>

      {/* Perspective Reel Stack */}
      <div className="w-full px-[3vw] pt-[2.5vw] pb-16 space-y-6 sm:space-y-8">
        {slides.map((slide) => (
          <div key={slide.id} className="wui-persp-inner relative w-full h-[78vh] sm:h-[88vh]">
            <div
              className={`wui-persp-card relative w-full h-full bg-cover bg-center overflow-hidden will-change-transform ${
                curvedEdges ? "wui-persp-curved" : ""
              }`}
              style={{ backgroundImage: `url(${slide.image})` }}
            >
              {/* Atmospheric Contrast Veil */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/35 to-black/45"
              />

              {/* Centered Editorial Content */}
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center text-white">
                <span
                  className="text-xl sm:text-3xl lg:text-[40px] font-normal tracking-[-0.02em] mb-2 sm:mb-3 text-white/90"
                  style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                >
                  {slide.category}
                </span>

                <h2
                  onMouseEnter={() => setCursorOn(true)}
                  onMouseLeave={() => setCursorOn(false)}
                  className="text-[clamp(2.8rem,11.5vw,11rem)] font-normal leading-[0.96] tracking-[-0.03em] md:cursor-none"
                  style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                >
                  <a
                    href={slide.href || "#"}
                    onClick={(e) => {
                      if (!slide.href || slide.href.startsWith("#")) e.preventDefault();
                    }}
                    className="inline-block transition-opacity duration-300 hover:opacity-85 md:cursor-none"
                  >
                    {slide.title}
                  </a>
                </h2>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Editorial Utility Strip */}
      <div className="max-w-[1685px] mx-auto px-6 sm:px-10 pb-10 flex items-center justify-between text-xs sm:text-sm font-medium uppercase tracking-[0.16em]">
        <div className="inline-flex items-center gap-2.5">
          <span>Follow Us</span>
          <Share2 className="w-3.5 h-3.5 opacity-75" />
        </div>
        <a
          href="#top"
          onClick={scrollToTop}
          className="hover:opacity-65 transition-opacity"
        >
          (Scroll ↑)
        </a>
      </div>
    </section>
  );
}

export default SectionPerspectiveShowcase;
