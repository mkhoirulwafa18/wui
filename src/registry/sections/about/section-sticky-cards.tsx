"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Sparkles, ArrowUpRight, ShieldCheck, Compass, Layers, Activity } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface StickyCardData {
  id: string | number;
  index: string;
  title: string;
  image: string;
  subtitle: string;
  description: string;
  tag: string;
  badge: string;
  href?: string;
}

const DEFAULT_STACK_CARDS: StickyCardData[] = [
  {
    id: 1,
    index: "01",
    title: "Modularity",
    image: "/art/sticky-cards/card_1.jpg",
    subtitle: "(SYSTEM PRINCIPLE)",
    description:
      "Every element is engineered to snap into place. We design modular systems where clarity, structure, and reuse come first—zero clutter, zero excess.",
    tag: "ARCHITECTURE",
    badge: "FOUNDATION // 01",
  },
  {
    id: 2,
    index: "02",
    title: "Materials",
    image: "/art/sticky-cards/card_2.jpg",
    subtitle: "(TACTILE DEPTH)",
    description:
      "From soft gradients to hard edges, our design language draws from physical materials—elevating digital interfaces that feel both spatial and tangible.",
    tag: "PBR PHYSICAL",
    badge: "SUBSTRATE // 02",
  },
  {
    id: 3,
    index: "03",
    title: "Precision",
    image: "/art/sticky-cards/card_3.jpg",
    subtitle: "(MICRON TOLERANCE)",
    description:
      "Details matter. We work with intention—aligning subpixels, calibrating typographic contrast, and obsessing over every hairline border until it feels inevitable.",
    tag: "ENGINEERING",
    badge: "TOLERANCE // 03",
  },
  {
    id: 4,
    index: "04",
    title: "Character",
    image: "/art/sticky-cards/card_4.jpg",
    subtitle: "(HUMAN MOMENTS)",
    description:
      "Interfaces should have personality. We embed deliberate micro-interactions and rhythm to bring warmth, charisma, and human texture to the digital screen.",
    tag: "CREATIVE CRAFT",
    badge: "SIGNATURE // 04",
  },
];

export interface SectionStickyCardsStack01Props {
  introEyebrow?: string;
  introTitle?: string;
  introSubtitle?: string;
  cards?: StickyCardData[];
  scaleDownRatio?: number;
  rotationDeg?: number;
  maxDim?: number;
  className?: string;
}

/**
 * SectionStickyCards
 * 
 * Codegrid-inspired dimensional sticky pinned cards stack.
 * Full 100svh cards that pin hard to the top, progressively scale down,
 * alternate in subtle rotation (±4.5°), and dim with z-depth shadow as
 * subsequent cards slide over them.
 */
export function SectionStickyCards({
  introEyebrow = "[02 // ARCHITECTURAL SHOWCASE] • DIMENSIONAL PINNED STACK",
  introTitle = "THE FOUNDATIONS",
  introSubtitle = "Four modular design principles engineered for museum-grade software craft. Scroll down to experience the pinned 3D perspective drift.",
  cards = DEFAULT_STACK_CARDS,
  scaleDownRatio = 0.22,
  rotationDeg = 4.5,
  maxDim = 0.6,
  className = "",
}: SectionStickyCardsStack01Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      if (typeof window === "undefined") return;

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReduced) return;

      const cardElements = cardRefs.current.filter(Boolean) as HTMLDivElement[];
      if (cardElements.length <= 1) return;

      cardElements.forEach((card, index) => {
        // Pin preceding card until the final card reaches viewport top
        if (index < cardElements.length - 1) {
          ScrollTrigger.create({
            trigger: card,
            start: "top top",
            endTrigger: cardElements[cardElements.length - 1],
            end: "top top",
            pin: true,
            pinSpacing: false,
          });

          // Link next card's scroll progress to current card's shrink, tilt, and dimming
          ScrollTrigger.create({
            trigger: cardElements[index + 1],
            start: "top bottom",
            end: "top top",
            onUpdate: (self) => {
              const progress = self.progress;
              const scale = 1 - progress * scaleDownRatio;
              const rotation = (index % 2 === 0 ? rotationDeg : -rotationDeg) * progress;
              const overlayOpacity = progress * maxDim;

              gsap.set(card, {
                scale,
                rotation,
                transformOrigin: "center center",
              });

              const overlay = overlayRefs.current[index];
              if (overlay) {
                gsap.set(overlay, { opacity: overlayOpacity });
              }
            },
          });
        }
      });
    },
    {
      scope: containerRef,
      dependencies: [cards, scaleDownRatio, rotationDeg, maxDim],
    }
  );

  return (
    <section
      ref={containerRef}
      className={`relative w-full bg-background text-foreground transition-colors duration-200 overflow-hidden ${className}`}
    >
      {/* 1. INTRO HOOK HERO */}
      <div className="relative min-h-[60vh] sm:min-h-[75vh] w-full flex flex-col justify-between p-6 sm:p-12 lg:p-20 border-b border-border">
        {/* Precision Background Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
            backgroundSize: "4.5rem 4.5rem",
          }}
        />

        {/* Eyebrow Pill */}
        <div className="relative z-10 flex items-center justify-between w-full">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border bg-card/60 backdrop-blur-md text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{introEyebrow}</span>
          </div>

          <div className="font-mono text-xs font-bold text-muted-foreground hidden sm:block">
            04 ARCHITECTURAL PHASES
          </div>
        </div>

        {/* Intro Big Headline */}
        <div className="relative z-10 space-y-4 my-auto py-12 max-w-5xl">
          <h1 className="font-clash text-5xl sm:text-7xl md:text-8xl lg:text-9xl font-bold uppercase tracking-tight text-foreground leading-[0.9]">
            {introTitle}
          </h1>
          <p className="font-mono text-xs sm:text-sm md:text-base font-medium uppercase tracking-wider text-muted-foreground max-w-2xl leading-relaxed">
            {introSubtitle}
          </p>
        </div>

        {/* Scroll Instruction */}
        <div className="relative z-10 flex items-center justify-between border-t border-border/80 pt-6 font-mono text-xs text-muted-foreground">
          <span className="flex items-center gap-2 font-bold text-foreground">
            <Activity className="w-3.5 h-3.5 text-primary" />
            SCROLL TO COMMENCE PINNED CARDS STACK
          </span>
          <span className="hidden sm:inline">GSAP SCROLLTRIGGER PINNING ENGINE</span>
        </div>
      </div>

      {/* 2. THE 4 STICKY CARDS */}
      <div className="relative w-full">
        {cards.map((card, index) => (
          <div
            key={card.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            style={{ zIndex: index + 1 }}
            className="sticky-card-surface relative w-full min-h-screen flex items-center justify-center p-4 sm:p-8 lg:p-14 will-change-transform"
          >
            {/* Dimensional Floating Card Deck */}
            <div className="relative w-full max-w-6xl rounded-3xl border border-white/12 dark:border-white/12 bg-zinc-900/95 dark:bg-[#151518]/95 text-foreground overflow-hidden shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_30px_90px_-10px_rgba(0,0,0,0.85)] backdrop-blur-xl p-6 sm:p-12 lg:p-16 flex flex-col justify-between min-h-[640px]">
              {/* Top Specular Rim */}
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
            {/* Depth dimming overlay */}
            <div
              ref={(el) => {
                overlayRefs.current[index] = el;
              }}
              className="absolute inset-0 bg-black pointer-events-none z-20 opacity-0 will-change-opacity transition-opacity duration-75"
            />

            {/* Card Header Strip */}
            <div className="relative z-10 w-full flex items-center justify-between border-b border-border/60 pb-6">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
                  {card.badge}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider hidden sm:inline">
                  {card.tag}
                </span>
              </div>

              <div className="font-mono text-xs font-bold text-foreground">
                PHASE 0{index + 1} OF 0{cards.length}
              </div>
            </div>

            {/* Card Body Grid */}
            <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center my-auto py-10">
              {/* Left Asymmetric Index Watermark & Title */}
              <div className="lg:col-span-5 flex flex-col justify-center space-y-2">
                <span className="font-clash text-7xl sm:text-9xl lg:text-[12rem] font-bold tracking-tighter text-foreground/15 leading-none select-none">
                  {card.index}
                </span>
                <h2 className="font-clash text-4xl sm:text-6xl md:text-7xl font-bold uppercase tracking-tight text-foreground -mt-8 sm:-mt-12 lg:-mt-16">
                  {card.title}
                </h2>
              </div>

              {/* Right Architectural Image & Dual Column Copy */}
              <div className="lg:col-span-7 space-y-6">
                <div className="relative w-full aspect-[16/10] sm:aspect-[5/3] rounded-3xl overflow-hidden border border-border/80 shadow-2xl bg-muted group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 will-change-transform"
                    loading="eager"
                  />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-background/80 backdrop-blur-md border border-border/80 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>35MM ARCHIVAL FRAME</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2">
                  <div className="sm:col-span-4 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {card.subtitle}
                  </div>
                  <div className="sm:col-span-8 text-sm sm:text-base font-sans text-muted-foreground leading-relaxed">
                    {card.description}
                  </div>
                </div>
              </div>
            </div>

            {/* Card Footer Bar */}
            <div className="relative z-10 w-full flex items-center justify-between border-t border-border/60 pt-6 font-mono text-xs text-muted-foreground">
              <span>GSAP ScrollTrigger Pinning System</span>
              <span className="hidden sm:inline">Keep scrolling to reveal next card</span>
              <span className="font-bold uppercase tracking-widest text-foreground">
                DECK {card.index}
              </span>
            </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3. OUTRO ANCHOR SECTION */}
      <div className="relative min-h-[50vh] w-full flex flex-col items-center justify-center p-8 sm:p-16 text-center space-y-4 border-t border-border bg-background">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
          [CONTINUUM // ZERO GAP]
        </span>
        <h2 className="text-4xl sm:text-6xl md:text-7xl font-clash font-bold uppercase tracking-tight text-foreground">
          ENDS IN FORM
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md">
          All 4 cards stacked smoothly with zero layout jump and mathematical perspective drift.
        </p>
      </div>
    </section>
  );
}

export default SectionStickyCards;
