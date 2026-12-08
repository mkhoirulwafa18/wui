"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ProjectCardItem {
  id: number;
  title: string;
  category: string;
  year: string;
  image: string;
  href?: string;
  heightClass: string;
  alignClass: string;
}

export interface SectionProjectsParallaxProps {
  marqueePrimary?: string;
  marqueeSecondary?: string;
  ctaLabel?: string;
  ctaHref?: string;
  fullBannerImage?: string;
  projects?: ProjectCardItem[];
  trigger?: "load" | "view";
  className?: string;
}

const DEFAULT_PROJECTS: ProjectCardItem[] = [
  {
    id: 1,
    title: "Monolith Pavilion",
    category: "Spatial Identity",
    year: "2026",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
    href: "#project-1",
    heightClass: "h-[300px] sm:h-[400px] lg:h-[450px] w-full",
    alignClass: "lg:mr-[90px]",
  },
  {
    id: 2,
    title: "Atelier Lumiere",
    category: "Editorial Commerce",
    year: "2026",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=85",
    href: "#project-2",
    heightClass: "h-[340px] sm:h-[480px] lg:h-[580px] w-full sm:w-[82%] ml-auto",
    alignClass: "",
  },
  {
    id: 3,
    title: "Solstice Acoustics",
    category: "Brand Architecture",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85",
    href: "#project-3",
    heightClass: "h-[340px] sm:h-[540px] lg:h-[760px] w-full",
    alignClass: "lg:mr-[90px]",
  },
  {
    id: 4,
    title: "Kinetik Studio",
    category: "Digital Flagship",
    year: "2026",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
    href: "#project-4",
    heightClass: "h-[340px] sm:h-[560px] lg:h-[780px] w-full",
    alignClass: "",
  },
  {
    id: 5,
    title: "Vesper Objects",
    category: "Art Direction",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1000&q=85",
    href: "#project-5",
    heightClass: "h-[300px] sm:h-[380px] lg:h-[410px] w-full sm:w-[68%]",
    alignClass: "lg:ml-[90px]",
  },
  {
    id: 6,
    title: "Nordic Archive",
    category: "Interactive Exhibition",
    year: "2026",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=85",
    href: "#project-6",
    heightClass: "h-[300px] sm:h-[420px] lg:h-[460px] w-full lg:mt-16",
    alignClass: "",
  },
];

const DEFAULT_FULL_BANNER =
  "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=2000&q=85";

function StarburstEmblem() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="inline-block w-[0.68em] h-[0.68em] mx-[0.22em] -mt-[0.14em] animate-[lkRotateSlow_15s_linear_infinite]"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="60"
        cy="60"
        r="54"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="6 6"
        opacity="0.35"
      />
      <path
        d="M60 6L69.5 41.5L103 24L82.5 54.5L114 68L78 73.5L88 109L60 84.5L32 109L42 73.5L6 68L37.5 54.5L17 24L50.5 41.5L60 6Z"
        fill="currentColor"
      />
      <circle cx="60" cy="60" r="14" fill="var(--lk-bg)" />
    </svg>
  );
}

/**
 * SectionProjectsParallax
 *
 * Editorial creative-agency showcase featuring:
 * 1. Scroll-scrubbed giant display marquee with continuous spinning starburst emblem.
 * 2. Asymmetric 2-column staggered gallery with GSAP ScrollTrigger optical image parallax.
 * 3. Scoped gsap.quickTo floating "VIEW DEMO" magnetic cursor pill on card hover.
 * 4. Liquid-dome border pill CTA button with GSAP bounce entrance.
 * 5. Full-bleed viewport-height parallax architectural finale.
 */
export function SectionProjectsParallax({
  marqueePrimary = "Coolest",
  marqueeSecondary = "Project",
  ctaLabel = "View all projects",
  ctaHref = "#projects",
  fullBannerImage = DEFAULT_FULL_BANNER,
  projects = DEFAULT_PROJECTS,
  trigger = "view",
  className = "",
}: SectionProjectsParallaxProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const quickX = useRef<gsap.QuickToFunc | null>(null);
  const quickY = useRef<gsap.QuickToFunc | null>(null);

  const [cursorActive, setCursorActive] = useState(false);
  const [cursorLabel, setCursorLabel] = useState("View\nDemo");

  useGSAP(
    () => {
      const root = sectionRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Setup smooth magnetic cursor tracker
      if (cursorRef.current) {
        quickX.current = gsap.quickTo(cursorRef.current, "x", {
          duration: 0.35,
          ease: "power3.out",
        });
        quickY.current = gsap.quickTo(cursorRef.current, "y", {
          duration: 0.35,
          ease: "power3.out",
        });
      }

      if (prefersReduced) return;

      // 1. Scroll-scrubbed horizontal giant marquee textline
      const marqueeTrack = root.querySelector<HTMLElement>(".lk-project-marquee");
      if (marqueeTrack) {
        gsap.fromTo(
          marqueeTrack,
          { xPercent: 12 },
          {
            xPercent: -48,
            ease: "none",
            scrollTrigger: {
              trigger: marqueeTrack,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.1,
              invalidateOnRefresh: true,
            },
          }
        );
      }

      // 2. Optical image parallax inside each staggered project card
      const parallaxImgs = root.querySelectorAll<HTMLElement>(".lk-parallax-img");
      parallaxImgs.forEach((img) => {
        const frame = img.closest(".lk-project-frame");
        if (!frame) return;
        gsap.fromTo(
          img,
          { yPercent: -10, scale: 1.06 },
          {
            yPercent: 10,
            scale: 1.06,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // 3. GSAP Bounce entrance for the Liquid Pill CTA button
      const bounceBtn = root.querySelector<HTMLElement>(".lk-btn-bounce");
      if (bounceBtn) {
        if (trigger === "load") {
          gsap.fromTo(
            bounceBtn,
            { y: -64, opacity: 0 },
            { y: 0, opacity: 1, duration: 1, ease: "bounce.out", delay: 0.15 }
          );
        } else {
          gsap.fromTo(
            bounceBtn,
            { y: -72, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 1,
              ease: "bounce.out",
              scrollTrigger: {
                trigger: bounceBtn,
                start: "top 88%",
                once: true,
              },
            }
          );
        }
      }

      // 4. Full-bleed viewport-height parallax finale
      const fullImg = root.querySelector<HTMLElement>(".lk-full-banner-img");
      const fullWrap = root.querySelector<HTMLElement>(".lk-full-banner-wrap");
      if (fullImg && fullWrap) {
        gsap.fromTo(
          fullImg,
          { yPercent: -14, scale: 1.08 },
          {
            yPercent: 14,
            scale: 1.0,
            ease: "none",
            scrollTrigger: {
              trigger: fullWrap,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          }
        );
      }
    },
    { scope: sectionRef, dependencies: [trigger] }
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!sectionRef.current || !quickX.current || !quickY.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    quickX.current(e.clientX - rect.left);
    quickY.current(e.clientY - rect.top);
  };

  // Split marqueePrimary around "oo" or middle to inject the spinning starburst emblem
  const splitPrimary = () => {
    const idx = marqueePrimary.toLowerCase().indexOf("o");
    if (idx > 0 && idx < marqueePrimary.length - 1) {
      return {
        before: marqueePrimary.slice(0, idx + 1),
        after: marqueePrimary.slice(idx + 2),
      };
    }
    return { before: marqueePrimary, after: "" };
  };
  const { before: primaryBefore, after: primaryAfter } = splitPrimary();

  const leftCol = projects.slice(0, Math.ceil(projects.length / 2));
  const rightCol = projects.slice(Math.ceil(projects.length / 2));

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setCursorActive(false)}
      className={`lk-projects-root relative w-full overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .lk-projects-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: #eaeaeb;
          --lk-surface: #f7f7f7;
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-projects-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-surface: #121215;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-projects-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-surface: #f4f4f5;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-projects-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-surface: #ede8df;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-projects-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-surface: #292524;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-projects-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-surface: #0d213f;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }

        .lk-display-serif {
          font-family: 'Cormorant Garamond', var(--font-cormorant, Georgia, serif);
        }

        @keyframes lkRotateSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Signature WUI Liquid Dome Pill Border Button */
        .lk-pill-border {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 80px;
          padding: 0 70px;
          border-radius: 9999px;
          border: 1px solid var(--lk-border);
          color: var(--lk-fg);
          font-size: 20px;
          font-weight: 500;
          letter-spacing: 0.03em;
          overflow: hidden;
          transition: border-color 0.6s ease;
        }
        @media (max-width: 768px) {
          .lk-pill-border {
            height: 60px;
            padding: 0 42px;
            font-size: 16px;
          }
        }
        .lk-pill-border::before {
          content: "";
          position: absolute;
          width: 210%;
          height: 210%;
          top: -225%;
          left: 50%;
          transform: translateX(-50%);
          border-radius: 50%;
          background: var(--lk-invert-bg);
          transition: top 800ms cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 1;
        }
        .lk-pill-border:hover {
          border-color: var(--lk-invert-bg);
        }
        .lk-pill-border:hover::before {
          top: -42%;
        }
        .lk-pill-border-wrap {
          position: relative;
          z-index: 2;
          display: inline-block;
          overflow: hidden;
          line-height: 1.2;
        }
        .lk-pill-border-wrap .lk-t1 {
          display: block;
          color: var(--lk-fg);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-pill-border-wrap .lk-t2 {
          position: absolute;
          inset: 0;
          display: block;
          color: var(--lk-invert-fg);
          transform: translateY(115%);
          opacity: 0;
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
        }
        .lk-pill-border:hover .lk-pill-border-wrap .lk-t1 {
          transform: translateY(-130%);
        }
        .lk-pill-border:hover .lk-pill-border-wrap .lk-t2 {
          transform: translateY(0%);
          opacity: 1;
        }
      `}</style>

      {/* Scoped Magnetic Cursor Pill ("View Demo") */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none hidden md:flex items-center justify-center absolute top-0 left-0 z-40 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full text-center text-[11px] font-semibold uppercase tracking-[0.14em] leading-tight whitespace-pre-line shadow-2xl transition-opacity duration-300 ${
          cursorActive ? "opacity-100 scale-100" : "opacity-0 scale-50"
        }`}
        style={{
          backgroundColor: "var(--lk-invert-bg)",
          color: "var(--lk-invert-fg)",
          transition: "opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {cursorLabel}
      </div>

      {/* 1. Giant Scroll-Scrubbed Marquee Textline */}
      <div className="w-full overflow-hidden pt-20 sm:pt-28 pb-16 sm:pb-28 select-none">
        <div className="lk-project-marquee flex items-center whitespace-nowrap will-change-transform">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="flex items-center shrink-0">
              <span className="lk-display-serif text-[clamp(4.2rem,11vw,12.5rem)] font-normal leading-none uppercase tracking-tight mr-8 sm:mr-14 inline-flex items-center">
                {primaryBefore}
                <StarburstEmblem />
                {primaryAfter}
              </span>
              <span className="text-[clamp(3.8rem,10vw,11.5rem)] font-normal leading-none uppercase tracking-tight mr-8 sm:mr-14">
                {marqueeSecondary}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Asymmetric 2-Column Staggered Parallax Gallery */}
      <div className="max-w-[1630px] mx-auto px-5 sm:px-8 lg:px-12 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-16 md:gap-y-0 md:gap-x-12 lg:gap-x-24">
          {/* Left Column (Offset Downward staggered editorial cadence) */}
          <div className="flex flex-col gap-16 sm:gap-28 lg:gap-44 md:mt-36 lg:mt-48 lg:pr-12">
            {leftCol.map((project) => (
              <article key={project.id} className={`group ${project.alignClass}`}>
                <a
                  href={project.href || "#"}
                  onClick={(e) => {
                    if (!project.href || project.href.startsWith("#")) e.preventDefault();
                  }}
                  onMouseEnter={() => {
                    setCursorLabel("View\nDemo");
                    setCursorActive(true);
                  }}
                  onMouseLeave={() => setCursorActive(false)}
                  className="block md:cursor-none"
                >
                  <div
                    className={`lk-project-frame relative overflow-hidden ${project.heightClass}`}
                    style={{ backgroundColor: "var(--lk-surface)" }}
                  >
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="lk-parallax-img absolute inset-x-0 -top-[12%] w-full h-[124%] object-cover will-change-transform transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <h3 className="lk-display-serif text-2xl sm:text-3xl uppercase tracking-tight transition-transform duration-300 group-hover:translate-x-2">
                      {project.title}
                    </h3>
                    <span
                      className="text-xs uppercase tracking-[0.16em] shrink-0"
                      style={{ color: "var(--lk-muted)" }}
                    >
                      {project.category} · {project.year}
                    </span>
                  </div>
                </a>
              </article>
            ))}
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-16 sm:gap-28 lg:gap-44 lg:pl-12">
            {rightCol.map((project) => (
              <article key={project.id} className={`group ${project.alignClass}`}>
                <a
                  href={project.href || "#"}
                  onClick={(e) => {
                    if (!project.href || project.href.startsWith("#")) e.preventDefault();
                  }}
                  onMouseEnter={() => {
                    setCursorLabel("View\nDemo");
                    setCursorActive(true);
                  }}
                  onMouseLeave={() => setCursorActive(false)}
                  className="block md:cursor-none"
                >
                  <div
                    className={`lk-project-frame relative overflow-hidden ${project.heightClass}`}
                    style={{ backgroundColor: "var(--lk-surface)" }}
                  >
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                      className="lk-parallax-img absolute inset-x-0 -top-[12%] w-full h-[124%] object-cover will-change-transform transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <h3 className="lk-display-serif text-2xl sm:text-3xl uppercase tracking-tight transition-transform duration-300 group-hover:translate-x-2">
                      {project.title}
                    </h3>
                    <span
                      className="text-xs uppercase tracking-[0.16em] shrink-0"
                      style={{ color: "var(--lk-muted)" }}
                    >
                      {project.category} · {project.year}
                    </span>
                  </div>
                </a>
              </article>
            ))}

            {/* 3. Liquid Dome Pill Border CTA with GSAP Bounce Entrance */}
            <div className="pt-4 pb-12 lg:pb-20">
              <div className="lk-btn-bounce inline-block">
                <a
                  href={ctaHref}
                  onClick={(e) => {
                    if (ctaHref.startsWith("#")) e.preventDefault();
                  }}
                  className="lk-pill-border"
                >
                  <span className="lk-pill-border-wrap">
                    <span className="lk-t1">{ctaLabel}</span>
                    <span className="lk-t2" aria-hidden="true">
                      {ctaLabel}
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Full-Bleed Viewport Parallax Reveal Banner */}
      <div className="lk-full-banner-wrap relative w-full h-[70vh] sm:h-[90vh] lg:h-screen overflow-hidden">
        <div
          className="lk-full-banner-img absolute inset-x-0 -top-[15%] w-full h-[130%] bg-cover bg-center will-change-transform"
          style={{ backgroundImage: `url(${fullBannerImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15 pointer-events-none" />
      </div>
    </section>
  );
}

export default SectionProjectsParallax;
