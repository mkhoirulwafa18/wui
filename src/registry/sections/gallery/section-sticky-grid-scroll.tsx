"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  ArrowDown,
  SlidersHorizontal,
  X,
  RotateCcw,
  Play,
  Type,
} from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

// ============================================================================
// TYPES & EDITORIAL TYPOGRAPHY VOICES
// ============================================================================

export type TypographyVoice = "cormorant" | "syne" | "instrument" | "playfair";
export type TypeTreatment = "mixed-italic" | "outline-accent" | "uppercase-tight";
export type PlateAspect = "square" | "portrait" | "cinema";

export interface SectionStickyGridScrollProps {
  /** Curated display typography system */
  fontVoice?: TypographyVoice;
  /** Typographic contrast treatment on the accent display word */
  typeTreatment?: TypeTreatment;
  /** Primary display line */
  headlineTop?: string;
  /** Contrasting italic/accent display line */
  headlineAccent?: string;
  /** Editorial manifesto revealed inside the opened grid aperture */
  description?: string;
  /** CTA label revealed inside the aperture */
  ctaLabel?: string;
  /** Peak zoom scale during aperture expansion (1.5..2.6, default: 2.1) */
  zoomScale?: number;
  /** Horizontal/vertical column parting distance in percent (20..65, default: 44) */
  columnSpread?: number;
  /** Stagger interval between cards within each column in seconds (0.02..0.14, default: 0.06) */
  staggerEach?: number;
  /** Aspect ratio of the 12 monograph plates */
  plateAspect?: PlateAspect;
  /** GSAP ScrollTrigger scrub damping inertia (0.4..2.0, default: 0.9) */
  scrubInertia?: number;
  /** Include the full-bleed architectural prelude section above the sticky runway */
  showPrelude?: boolean;
  /** Show the collapsible on-canvas Type & Motion Studio bar */
  showCustomizer?: boolean;
  className?: string;
}

interface FontVoiceMeta {
  id: TypographyVoice;
  label: string;
  shortLabel: string;
  family: string;
  weight: number;
  italicWeight: number;
  tracking: string;
  leading: number;
  sizeClass: string;
}

const FONT_VOICES: Record<TypographyVoice, FontVoiceMeta> = {
  cormorant: {
    id: "cormorant",
    label: "Cormorant Editorial",
    shortLabel: "Cormorant",
    family: "'Cormorant Garamond', Georgia, serif",
    weight: 300,
    italicWeight: 400,
    tracking: "-0.03em",
    leading: 0.92,
    sizeClass: "text-[clamp(3.4rem,9.2vw,8.6rem)]",
  },
  syne: {
    id: "syne",
    label: "Syne Brutalist",
    shortLabel: "Syne",
    family: "'Syne', sans-serif",
    weight: 800,
    italicWeight: 700,
    tracking: "-0.045em",
    leading: 0.9,
    sizeClass: "text-[clamp(2.9rem,7.8vw,7.2rem)]",
  },
  instrument: {
    id: "instrument",
    label: "Instrument Condensed",
    shortLabel: "Instrument",
    family: "'Instrument Serif', Georgia, serif",
    weight: 400,
    italicWeight: 400,
    tracking: "-0.02em",
    leading: 0.94,
    sizeClass: "text-[clamp(3.6rem,9.6vw,9rem)]",
  },
  playfair: {
    id: "playfair",
    label: "Playfair Contrast",
    shortLabel: "Playfair",
    family: "'Playfair Display', Georgia, serif",
    weight: 600,
    italicWeight: 400,
    tracking: "-0.035em",
    leading: 0.95,
    sizeClass: "text-[clamp(3.1rem,8.1vw,7.5rem)]",
  },
};

const ASPECT_CLASSES: Record<PlateAspect, string> = {
  square: "aspect-square",
  portrait: "aspect-[4/5]",
  cinema: "aspect-[16/10]",
};

interface MonographPlate {
  id: string;
  index: string;
  label: string;
  material: string;
  src: string;
}

const MONOGRAPH_PLATES: MonographPlate[] = [
  {
    id: "plate-01",
    index: "01",
    label: "Chrome Loop",
    material: "Steel / Clay",
    src: "/art/hero-01.webp",
  },
  {
    id: "plate-02",
    index: "02",
    label: "Cantilever Mass",
    material: "Raw Concrete",
    src: "/art/sticky-cards/card_1.jpg",
  },
  {
    id: "plate-03",
    index: "03",
    label: "Fluted Monolith",
    material: "Travertine / Glass",
    src: "/art/hero-02.webp",
  },
  {
    id: "plate-04",
    index: "04",
    label: "Basalt Specimen",
    material: "Ti-6Al-4V / Stone",
    src: "/art/sticky-cards/card_2.jpg",
  },
  {
    id: "plate-05",
    index: "05",
    label: "Vaulted Draft",
    material: "Limestone / Silk",
    src: "/art/hero-04.webp",
  },
  {
    id: "plate-06",
    index: "06",
    label: "Harmonic Frame",
    material: "Milled Brass",
    src: "/art/hero-05.webp",
  },
  {
    id: "plate-07",
    index: "07",
    label: "Optima Body",
    material: "Anodized Alloy",
    src: "/art/sticky-cards/card_3.jpg",
  },
  {
    id: "plate-08",
    index: "08",
    label: "Spectral Prism",
    material: "Optical Crystal",
    src: "/art/hero-07.webp",
  },
  {
    id: "plate-09",
    index: "09",
    label: "Type Totem",
    material: "Cast Concrete",
    src: "/art/hero-03.webp",
  },
  {
    id: "plate-10",
    index: "10",
    label: "Helix Torque",
    material: "Heat-Tinted Ti",
    src: "/art/hero-08.webp",
  },
  {
    id: "plate-11",
    index: "11",
    label: "Obsidian Fold",
    material: "Lacquer Study",
    src: "/art/greyloom/hero.jpg",
  },
  {
    id: "plate-12",
    index: "12",
    label: "Oculus Courtyard",
    material: "Cedar / Travertine",
    src: "/art/sticky-cards/card_4.jpg",
  },
];

// ============================================================================
// MAIN COMPONENT: SectionStickyGridScroll
// ============================================================================

export function SectionStickyGridScroll({
  fontVoice = "cormorant",
  typeTreatment = "mixed-italic",
  headlineTop = "Spatial",
  headlineAccent = "Aperture",
  description = "Twelve architectural studies choreographed across three opposing columns—cascading, scaling, and parting to frame expressive typography.",
  ctaLabel = "Explore Monograph",
  zoomScale = 2.1,
  columnSpread = 44,
  staggerEach = 0.06,
  plateAspect = "square",
  scrubInertia = 0.9,
  showPrelude = false,
  showCustomizer = true,
  className = "",
}: SectionStickyGridScrollProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const blockMainRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const phaseLabelRef = useRef<HTMLSpanElement>(null);
  const progressNumRef = useRef<HTMLSpanElement>(null);

  // Local interactive customization state (synced with external Vault props)
  const [liveVoice, setLiveVoice] = useState<TypographyVoice>(fontVoice);
  const [liveTreatment, setLiveTreatment] = useState<TypeTreatment>(typeTreatment);
  const [liveTop, setLiveTop] = useState(headlineTop);
  const [liveAccent, setLiveAccent] = useState(headlineAccent);
  const [liveZoom, setLiveZoom] = useState(zoomScale);
  const [liveSpread, setLiveSpread] = useState(columnSpread);
  const [liveStagger, setLiveStagger] = useState(staggerEach);
  const [liveAspect, setLiveAspect] = useState<PlateAspect>(plateAspect);
  const [liveScrub, setLiveScrub] = useState(scrubInertia);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => setLiveVoice(fontVoice), [fontVoice]);
  useEffect(() => setLiveTreatment(typeTreatment), [typeTreatment]);
  useEffect(() => setLiveTop(headlineTop), [headlineTop]);
  useEffect(() => setLiveAccent(headlineAccent), [headlineAccent]);
  useEffect(() => setLiveZoom(zoomScale), [zoomScale]);
  useEffect(() => setLiveSpread(columnSpread), [columnSpread]);
  useEffect(() => setLiveStagger(staggerEach), [staggerEach]);
  useEffect(() => setLiveAspect(plateAspect), [plateAspect]);
  useEffect(() => setLiveScrub(scrubInertia), [scrubInertia]);

  const voice = FONT_VOICES[liveVoice];

  // Auto-scroll helper to smoothly tour the sticky aperture runway
  const handleAutoTour = useCallback(() => {
    const block = blockMainRef.current;
    if (!block) return;
    const rect = block.getBoundingClientRect();
    const blockTop = window.scrollY + rect.top;
    const maxTarget = blockTop + Math.max(0, block.offsetHeight - window.innerHeight);
    const current = window.scrollY;
    const isNearEnd = current > maxTarget - 180;
    const dest = isNearEnd ? blockTop : maxTarget;

    const scrollObj = { y: current };
    gsap.to(scrollObj, {
      y: dest,
      duration: 2.6,
      ease: "power2.inOut",
      onUpdate: () => window.scrollTo(0, scrollObj.y),
    });
  }, []);

  const handleReset = useCallback(() => {
    setLiveVoice(fontVoice);
    setLiveTreatment(typeTreatment);
    setLiveTop(headlineTop);
    setLiveAccent(headlineAccent);
    setLiveZoom(zoomScale);
    setLiveSpread(columnSpread);
    setLiveStagger(staggerEach);
    setLiveAspect(plateAspect);
    setLiveScrub(scrubInertia);
  }, [
    fontVoice,
    typeTreatment,
    headlineTop,
    headlineAccent,
    zoomScale,
    columnSpread,
    staggerEach,
    plateAspect,
    scrubInertia,
  ]);

  // Core GSAP + ScrollTrigger Sticky Grid Choreography
  useGSAP(
    () => {
      const block = blockMainRef.current;
      const wrapper = wrapperRef.current;
      const content = contentRef.current;
      const title = titleRef.current;
      const desc = descRef.current;
      const cta = ctaRef.current;
      const grid = gridRef.current;
      const items = itemRefs.current.filter((el): el is HTMLLIElement => el !== null);

      if (!block || !wrapper || !content || !title || !desc || !cta || !grid || items.length === 0) {
        return;
      }

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        gsap.set([title, desc, cta], { opacity: 1, yPercent: 0, pointerEvents: "auto" });
        gsap.set(grid, { scale: 1 });
        gsap.set(items, { xPercent: 0, y: 0, yPercent: 0 });
        return;
      }

      // 1. Group 12 plates into 3 alternating vertical columns (col 0, col 1, col 2)
      const numColumns = 3;
      const columns: HTMLLIElement[][] = Array.from({ length: numColumns }, () => []);
      items.forEach((item, index) => {
        columns[index % numColumns].push(item);
      });

      // 2. Center display title initially, hide manifesto & CTA until aperture opens
      const contentH = Math.max(content.offsetHeight, window.innerHeight);
      const titleH = Math.max(title.offsetHeight, 120);
      const dyCenter = (contentH - titleH) / 2;
      const titleOffsetY = Math.min(28, Math.max(10, (dyCenter / contentH) * 45));

      gsap.set(title, { yPercent: titleOffsetY, opacity: showPrelude ? 0 : 1 });
      gsap.set([desc, cta], { opacity: 0, y: 20, pointerEvents: "none" });

      // 3. Optional Prelude Parallax Curtain (exact `addParallaxOnScroll` mechanic)
      if (showPrelude) {
        gsap.from(wrapper, {
          yPercent: -100,
          ease: "none",
          scrollTrigger: {
            trigger: block,
            start: "top bottom",
            end: "top top",
            scrub: true,
          },
        });

        gsap.to(title, {
          opacity: 1,
          duration: 0.7,
          ease: "power2.out",
          scrollTrigger: {
            trigger: block,
            start: "top 62%",
            toggleActions: "play none none reverse",
          },
        });
      }

      // 4. Master Scrubbed Grid Reveal + Aperture Zoom + Content Unfurl Timeline
      const wh = window.innerHeight;
      const gridH = Math.max(grid.offsetHeight, wh * 0.9);
      const travelY = wh - (wh - gridH) / 2;

      let contentRevealed = false;
      const toggleContent = (show: boolean) => {
        if (show === contentRevealed) return;
        contentRevealed = show;
        gsap
          .timeline({ defaults: { overwrite: true } })
          .to(title, {
            yPercent: show ? 0 : titleOffsetY,
            duration: 0.7,
            ease: "power2.inOut",
          })
          .to(
            [desc, cta],
            {
              opacity: show ? 1 : 0,
              y: show ? 0 : 20,
              duration: 0.45,
              stagger: 0.06,
              ease: show ? "power2.out" : "power1.in",
              pointerEvents: show ? "auto" : "none",
            },
            show ? "-=75%" : "<"
          );
      };

      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: block,
          start: showPrelude ? "top 25%" : "top top",
          end: "bottom bottom",
          scrub: liveScrub,
          onUpdate: (self) => {
            const p = self.progress;
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
            }
            if (progressNumRef.current) {
              progressNumRef.current.textContent = `${String(Math.round(p * 100)).padStart(2, "0")}%`;
            }
            if (phaseLabelRef.current) {
              phaseLabelRef.current.textContent =
                p < 0.15
                  ? "01 · STANDBY"
                  : p < 0.56
                    ? "02 · CASCADE"
                    : p < 0.86
                      ? "03 · APERTURE"
                      : "04 · MANIFESTO";
            }
            // Trigger editorial manifesto cleanly once the center column splits open
            toggleContent(p >= 0.72);
          },
        },
      });

      // Phase A: Opposing-column vertical cascade (even cols from top, odd center from bottom)
      const revealTl = gsap.timeline();
      columns.forEach((col, colIndex) => {
        const fromTop = colIndex % 2 === 0;
        revealTl.from(
          col,
          {
            y: travelY * 0.68 * (fromTop ? -1 : 1),
            opacity: 0.25,
            stagger: {
              each: liveStagger,
              from: fromTop ? "end" : "start",
            },
            duration: 0.9,
            ease: "power1.inOut",
          },
          "grid-reveal"
        );
      });

      // Phase B: Choreographed Aperture Zoom (scale up + lateral parting + center split)
      const zoomTl = gsap.timeline({ defaults: { duration: 1, ease: "power3.inOut" } });
      zoomTl.to(grid, { scale: liveZoom });
      zoomTl.to(columns[0], { xPercent: -liveSpread }, "<");
      zoomTl.to(columns[2], { xPercent: liveSpread }, "<");
      zoomTl.to(
        columns[1],
        {
          yPercent: (idx: number) =>
            (idx < Math.floor(columns[1].length / 2) ? -1 : 1) * liveSpread,
          duration: 0.55,
          ease: "power1.inOut",
        },
        "-=0.5"
      );

      masterTl.add(revealTl).add(zoomTl, "-=0.52");
    },
    {
      scope: rootRef,
      dependencies: [
        liveZoom,
        liveSpread,
        liveStagger,
        liveAspect,
        liveScrub,
        liveVoice,
        liveTreatment,
        showPrelude,
      ],
    }
  );

  const isUppercase = liveTreatment === "uppercase-tight" || liveVoice === "syne";
  const isOutlineAccent = liveTreatment === "outline-accent";
  const isItalicAccent = liveTreatment === "mixed-italic" || liveTreatment === "outline-accent";

  return (
    <div
      ref={rootRef}
      className={`wui-sticky-grid-root relative w-full transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--sg-bg)",
        color: "var(--sg-fg)",
      }}
    >
      {/* Curated Display Font Stack (Cormorant, Syne, Instrument Serif, Playfair, JetBrains Mono) */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,500;0,600;1,400;1,500&family=Syne:wght@600;700;800&display=swap"
      />

      {/* Original Stone-Paper Ground + Dual Adaptation Across All 5 WUI Palettes */}
      <style>{`
        .wui-sticky-grid-root {
          --sg-bg: #f4f1ea;
          --sg-surface: #eae5db;
          --sg-fg: #141311;
          --sg-muted: #726c63;
          --sg-accent: #9a3412;
          --sg-border: rgba(20, 19, 17, 0.14);
          --sg-scrim: rgba(244, 241, 234, 0.78);
          --sg-btn-bg: #141311;
          --sg-btn-fg: #f4f1ea;
        }
        [data-wui-theme="obsidian"] .wui-sticky-grid-root {
          --sg-bg: #09090b;
          --sg-surface: #141417;
          --sg-fg: #fafafa;
          --sg-muted: #a1a1aa;
          --sg-accent: #e4e4e7;
          --sg-border: rgba(255, 255, 255, 0.14);
          --sg-scrim: rgba(9, 9, 11, 0.76);
          --sg-btn-bg: #fafafa;
          --sg-btn-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .wui-sticky-grid-root {
          --sg-bg: #ffffff;
          --sg-surface: #f4f4f5;
          --sg-fg: #09090b;
          --sg-muted: #71717a;
          --sg-accent: #18181b;
          --sg-border: #e4e4e7;
          --sg-scrim: rgba(255, 255, 255, 0.82);
          --sg-btn-bg: #09090b;
          --sg-btn-fg: #ffffff;
        }
        [data-wui-theme="cream"] .wui-sticky-grid-root {
          --sg-bg: #f7f4ef;
          --sg-surface: #ede8df;
          --sg-fg: #1c1917;
          --sg-muted: #78716c;
          --sg-accent: #9a3412;
          --sg-border: #d6cfc2;
          --sg-scrim: rgba(247, 244, 239, 0.82);
          --sg-btn-bg: #9a3412;
          --sg-btn-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .wui-sticky-grid-root {
          --sg-bg: #1c1917;
          --sg-surface: #292524;
          --sg-fg: #f5f5f4;
          --sg-muted: #a8a29e;
          --sg-accent: #d6d3d1;
          --sg-border: #44403c;
          --sg-scrim: rgba(28, 25, 23, 0.78);
          --sg-btn-bg: #f5f5f4;
          --sg-btn-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .wui-sticky-grid-root {
          --sg-bg: #071324;
          --sg-surface: #0d213f;
          --sg-fg: #f0f6fc;
          --sg-muted: #93c5fd;
          --sg-accent: #3b82f6;
          --sg-border: #1d467e;
          --sg-scrim: rgba(7, 19, 36, 0.8);
          --sg-btn-bg: #3b82f6;
          --sg-btn-fg: #ffffff;
        }
      `}</style>

      {/* Optional Architectural Prelude (triggers yPercent: -100 curtain parallax) */}
      {showPrelude && (
        <section className="relative z-10 w-full h-[86vh] min-h-[560px] overflow-hidden flex items-center justify-center">
          <img
            src="/art/sticky-cards/card_4.jpg"
            alt="Architectural oculus pavilion prelude"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/38" />
          <div className="relative z-10 text-center text-white px-6 flex flex-col items-center gap-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.26em] text-white/80">
              Archive Monograph // 04
            </span>
            <p
              className="text-3xl sm:text-5xl max-w-xl leading-tight"
              style={{ fontFamily: voice.family, fontWeight: voice.weight }}
            >
              Architecture unfolded through kinetic grid cadence
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-white/75">
              <span>Scroll to enter runway</span>
              <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
            </div>
          </div>
        </section>
      )}

      {/* Main Sticky Scroll Runway (280vh tall for silky scrubbed pacing) */}
      <section ref={blockMainRef} className="relative w-full h-[280vh]">
        <div
          ref={wrapperRef}
          className="sticky top-0 w-full h-screen min-h-[640px] overflow-hidden will-change-transform"
        >
          {/* Architectural Corner Registration Marks & Top Telemetry Strip */}
          <div
            className="pointer-events-none absolute top-0 inset-x-0 z-30 flex items-center justify-between gap-3 px-5 sm:px-8 lg:px-10 py-5 text-[10px] uppercase tracking-[0.2em]"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              color: "var(--sg-muted)",
            }}
          >
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <span className="font-semibold whitespace-nowrap shrink-0" style={{ color: "var(--sg-fg)" }}>
                ATELIER // 04
              </span>
              <span className="hidden lg:inline opacity-60 whitespace-nowrap">STICKY APERTURE GRID</span>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0 pointer-events-auto">
              <span ref={phaseLabelRef} className="hidden lg:inline tabular-nums whitespace-nowrap">
                01 · STANDBY
              </span>
              <div
                className="hidden lg:block w-24 h-px overflow-hidden relative shrink-0"
                style={{ backgroundColor: "var(--sg-border)" }}
              >
                <div
                  ref={progressBarRef}
                  className="absolute inset-0 origin-left"
                  style={{
                    backgroundColor: "var(--sg-accent)",
                    transform: "scaleX(0)",
                  }}
                />
              </div>
              <span
                ref={progressNumRef}
                className="tabular-nums font-medium whitespace-nowrap shrink-0"
                style={{ color: "var(--sg-fg)" }}
              >
                00%
              </span>

              <button
                type="button"
                onClick={handleAutoTour}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[9px] uppercase tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  borderColor: "var(--sg-border)",
                  backgroundColor: "var(--sg-scrim)",
                  color: "var(--sg-fg)",
                }}
              >
                <Play className="w-2.5 h-2.5 shrink-0" />
                <span>Play Scroll</span>
              </button>

              {showCustomizer && (
                <button
                  type="button"
                  data-type-tuner
                  onClick={() => setPanelOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[9px] uppercase tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  style={{
                    borderColor: "var(--sg-border)",
                    backgroundColor: panelOpen ? "var(--sg-btn-bg)" : "var(--sg-scrim)",
                    color: panelOpen ? "var(--sg-btn-fg)" : "var(--sg-fg)",
                  }}
                >
                  <Type className="w-2.5 h-2.5 shrink-0" />
                  <span>Type &amp; Grid</span>
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Opposing Staggered Image Gallery (Centered Behind Typography) */}
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(86vw,780px)] z-10">
            <ul
              ref={gridRef}
              className="grid grid-cols-3 gap-x-4 sm:gap-x-7 gap-y-5 sm:gap-y-8 will-change-transform"
            >
              {MONOGRAPH_PLATES.map((plate, i) => (
                <li
                  key={plate.id}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  className={`relative w-full ${ASPECT_CLASSES[liveAspect]} overflow-hidden border will-change-transform`}
                  style={{
                    borderColor: "var(--sg-border)",
                    backgroundColor: "var(--sg-surface)",
                  }}
                >
                  <img
                    src={plate.src}
                    alt={`${plate.label} — ${plate.material}`}
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                  {/* Subtle Monograph Plate Coordinate Tag */}
                  <div
                    className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[8px] uppercase tracking-[0.14em] text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    <span>{plate.index}</span>
                    <span className="hidden sm:inline truncate ml-2">{plate.label}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Centered Editorial Typography & Aperture Manifesto */}
          <div
            ref={contentRef}
            className="relative z-20 w-full h-full flex flex-col items-center justify-center text-center px-6 pointer-events-none"
          >
            {/* Subtle radial reading halo so display type remains razor-sharp over cascading plates */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[min(90vw,740px)] h-[360px] rounded-full blur-3xl opacity-75 -z-10"
              style={{
                background:
                  "radial-gradient(circle, var(--sg-bg) 0%, var(--sg-scrim) 52%, transparent 78%)",
              }}
            />

            <h2
              ref={titleRef}
              className={`max-w-[960px] select-none ${voice.sizeClass}`}
              style={{
                fontFamily: voice.family,
                fontWeight: voice.weight,
                letterSpacing: voice.tracking,
                lineHeight: voice.leading,
                textTransform: isUppercase ? "uppercase" : "none",
              }}
            >
              <span className="block">{liveTop}</span>
              <span
                className="block"
                style={{
                  fontStyle: isItalicAccent ? "italic" : "normal",
                  fontWeight: voice.italicWeight,
                  color: isOutlineAccent ? "transparent" : "var(--sg-accent)",
                  WebkitTextStroke: isOutlineAccent ? "1.5px var(--sg-fg)" : undefined,
                }}
              >
                {liveAccent}
              </span>
            </h2>

            <p
              ref={descRef}
              className="mt-6 max-w-[460px] text-xs sm:text-[13px] leading-relaxed tracking-[0.04em]"
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                color: "var(--sg-muted)",
              }}
            >
              {description}
            </p>

            <div ref={ctaRef} className="mt-7 flex items-center gap-3">
              <a
                href="#monograph"
                onClick={(e) => {
                  e.preventDefault();
                  handleAutoTour();
                }}
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-full text-[11px] uppercase tracking-[0.18em] font-medium transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98]"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  backgroundColor: "var(--sg-btn-bg)",
                  color: "var(--sg-btn-fg)",
                }}
              >
                <span>{ctaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </div>

          {/* Bottom Editorial Registration Footnote */}
          <div
            className="pointer-events-none absolute bottom-0 inset-x-0 z-30 flex items-center justify-between px-6 sm:px-10 py-5 text-[9px] uppercase tracking-[0.2em]"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              color: "var(--sg-muted)",
            }}
          >
            <span>+ 12 PLATES · 3 OPPOSING COLUMNS</span>
            <span className="hidden sm:inline">
              {voice.label} · {liveZoom.toFixed(2)}× ZOOM
            </span>
          </div>

          {/* Collapsible On-Canvas Typography & Grid Motion Customizer */}
          {showCustomizer && panelOpen && (
            <aside
              className="absolute top-16 right-6 sm:right-10 z-40 w-[300px] max-h-[calc(100vh-110px)] overflow-y-auto rounded-2xl border shadow-2xl backdrop-blur-xl p-4 space-y-3.5 text-left"
              style={{
                backgroundColor: "var(--sg-scrim)",
                borderColor: "var(--sg-border)",
                color: "var(--sg-fg)",
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              <div
                className="flex items-center justify-between pb-2.5 border-b"
                style={{ borderColor: "var(--sg-border)" }}
              >
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] font-semibold">
                  <SlidersHorizontal className="w-3 h-3" style={{ color: "var(--sg-accent)" }} />
                  <span>Type &amp; Choreography</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleReset}
                    title="Reset defaults"
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(false)}
                    title="Close panel"
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Font Voice Picker */}
              <div className="space-y-1.5">
                <span className="text-[9px] uppercase tracking-[0.16em] opacity-65">
                  Display Typeface
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(FONT_VOICES) as TypographyVoice[]).map((k) => {
                    const active = liveVoice === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setLiveVoice(k)}
                        className="px-2.5 py-1.5 rounded-lg border text-[10px] transition-colors cursor-pointer"
                        style={{
                          borderColor: active ? "var(--sg-fg)" : "var(--sg-border)",
                          backgroundColor: active ? "var(--sg-btn-bg)" : "transparent",
                          color: active ? "var(--sg-btn-fg)" : "var(--sg-fg)",
                        }}
                      >
                        {FONT_VOICES[k].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Treatment */}
              <div className="space-y-1.5">
                <span className="text-[9px] uppercase tracking-[0.16em] opacity-65">
                  Accent Style
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "mixed-italic", label: "Italic" },
                      { id: "outline-accent", label: "Outline" },
                      { id: "uppercase-tight", label: "Caps" },
                    ] as const
                  ).map((t) => {
                    const active = liveTreatment === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLiveTreatment(t.id)}
                        className="px-2 py-1 rounded-md border text-[9px] uppercase tracking-[0.08em] cursor-pointer"
                        style={{
                          borderColor: active ? "var(--sg-fg)" : "var(--sg-border)",
                          backgroundColor: active ? "var(--sg-btn-bg)" : "transparent",
                          color: active ? "var(--sg-btn-fg)" : "var(--sg-fg)",
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Headline Inputs */}
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[9px] uppercase tracking-[0.12em] opacity-65">Line 1</span>
                  <input
                    type="text"
                    value={liveTop}
                    onChange={(e) => setLiveTop(e.target.value)}
                    className="w-full px-2 py-1 rounded-md border text-[11px] bg-transparent outline-none"
                    style={{ borderColor: "var(--sg-border)" }}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[9px] uppercase tracking-[0.12em] opacity-65">Line 2</span>
                  <input
                    type="text"
                    value={liveAccent}
                    onChange={(e) => setLiveAccent(e.target.value)}
                    className="w-full px-2 py-1 rounded-md border text-[11px] bg-transparent outline-none"
                    style={{ borderColor: "var(--sg-border)" }}
                  />
                </label>
              </div>

              {/* Plate Aspect Picker */}
              <div className="space-y-1.5">
                <span className="text-[9px] uppercase tracking-[0.16em] opacity-65">
                  Plate Aspect Ratio
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "square", label: "1:1" },
                      { id: "portrait", label: "4:5" },
                      { id: "cinema", label: "16:10" },
                    ] as const
                  ).map((a) => {
                    const active = liveAspect === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setLiveAspect(a.id)}
                        className="px-2 py-1 rounded-md border text-[9px] cursor-pointer"
                        style={{
                          borderColor: active ? "var(--sg-fg)" : "var(--sg-border)",
                          backgroundColor: active ? "var(--sg-btn-bg)" : "transparent",
                          color: active ? "var(--sg-btn-fg)" : "var(--sg-fg)",
                        }}
                      >
                        {a.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choreography Sliders */}
              <div
                className="space-y-2 pt-2 border-t"
                style={{ borderColor: "var(--sg-border)" }}
              >
                <label className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="opacity-70">Aperture Zoom</span>
                  <input
                    type="range"
                    min={1.5}
                    max={2.6}
                    step={0.05}
                    value={liveZoom}
                    onChange={(e) => setLiveZoom(Number.parseFloat(e.target.value))}
                    className="w-24 h-1 accent-current cursor-pointer"
                  />
                  <span className="w-9 text-right tabular-nums">{liveZoom.toFixed(2)}×</span>
                </label>

                <label className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="opacity-70">Column Spread</span>
                  <input
                    type="range"
                    min={20}
                    max={65}
                    step={2}
                    value={liveSpread}
                    onChange={(e) => setLiveSpread(Number.parseFloat(e.target.value))}
                    className="w-24 h-1 accent-current cursor-pointer"
                  />
                  <span className="w-9 text-right tabular-nums">{liveSpread}%</span>
                </label>

                <label className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="opacity-70">Col Stagger</span>
                  <input
                    type="range"
                    min={0.02}
                    max={0.14}
                    step={0.01}
                    value={liveStagger}
                    onChange={(e) => setLiveStagger(Number.parseFloat(e.target.value))}
                    className="w-24 h-1 accent-current cursor-pointer"
                  />
                  <span className="w-9 text-right tabular-nums">
                    {Math.round(liveStagger * 1000)}ms
                  </span>
                </label>

                <label className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="opacity-70">Scrub Inertia</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.0}
                    step={0.1}
                    value={liveScrub}
                    onChange={(e) => setLiveScrub(Number.parseFloat(e.target.value))}
                    className="w-24 h-1 accent-current cursor-pointer"
                  />
                  <span className="w-9 text-right tabular-nums">{liveScrub.toFixed(1)}s</span>
                </label>
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}

export default SectionStickyGridScroll;
