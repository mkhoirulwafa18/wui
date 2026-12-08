"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Sparkles } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface StickyStackCardData {
  id: string | number;
  index: string;
  title: string;
  image: string;
  subtitle?: string;
  description: string;
  tag?: string;
  href?: string;
}

const DEFAULT_STACK_CARDS: StickyStackCardData[] = [
  {
    id: 1,
    index: "01",
    title: "Modularity",
    image: "/art/sticky-cards/card_1.jpg",
    subtitle: "(SYSTEM PRINCIPLE)",
    description:
      "Every element is engineered to snap into place. We design modular systems where clarity, structure, and reuse come first—zero clutter, zero excess.",
    tag: "ARCHITECTURE",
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
  },
  {
    id: 3,
    index: "03",
    title: "Precision",
    image: "/art/sticky-cards/card_3.jpg",
    subtitle: "(MICRON TOLERANCE)",
    description:
      "Details matter. We work with intention—aligning subpixels, calibrating typographic contrast, and obsessing over every hairline border.",
    tag: "ENGINEERING",
  },
  {
    id: 4,
    index: "04",
    title: "Character",
    image: "/art/sticky-cards/card_4.jpg",
    subtitle: "(HUMAN MOMENTS)",
    description:
      "Interfaces should have personality. We embed deliberate micro-interactions and play to bring warmth, charisma, and human rhythm to the digital realm.",
    tag: "CREATIVE CRAFT",
  },
];

export interface ScrollStickyStackDeck01Props {
  cards?: StickyStackCardData[];
  scaleDownRatio?: number;
  rotationDeg?: number;
  maxDim?: number;
  className?: string;
  displayMode?: "primitive" | "applied";
}

/**
 * ScrollStickyDeck
 * 
 * Modular Sticky Pinning Deck with progressive dimensional depth scaling.
 * Pins preceding cards to the viewport top while incoming cards scroll over,
 * driving real-time scale reduction (1 -> 0.75), alternating rotation (±5°),
 * and progressive z-depth overlay dimming.
 */
export function ScrollStickyDeck({
  cards = DEFAULT_STACK_CARDS,
  scaleDownRatio = 0.22,
  rotationDeg = 4.5,
  maxDim = 0.6,
  className = "",
}: ScrollStickyStackDeck01Props) {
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
        // Pin each card (except the last) until the last card reaches the top
        if (index < cardElements.length - 1) {
          ScrollTrigger.create({
            trigger: card,
            start: "top top",
            endTrigger: cardElements[cardElements.length - 1],
            end: "top top",
            pin: true,
            pinSpacing: false,
          });

          // Link next card's upward scroll progress to current card's shrink, tilt, and dim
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
    <div
      ref={containerRef}
      className={`relative w-full bg-background text-foreground ${className}`}
    >
      {cards.map((card, index) => (
        <div
          key={card.id}
          ref={(el) => {
            cardRefs.current[index] = el;
          }}
          style={{ zIndex: index + 1 }}
          className="sticky-deck-card relative w-full min-h-screen flex items-center justify-center p-4 sm:p-8 lg:p-12 will-change-transform"
        >
          {/* Dimensional Floating Card Deck with Enhanced High-Contrast Specular Rims */}
          <div className="relative w-full max-w-5xl rounded-3xl border border-border/80 dark:border-white/25 bg-card/95 dark:bg-[#19191e]/98 text-foreground overflow-hidden shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25),inset_0_0_0_1px_rgba(255,255,255,0.08),0_30px_90px_-15px_rgba(0,0,0,0.85),0_0_35px_-5px_rgba(0,0,0,0.45)] backdrop-blur-2xl p-6 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[580px]">
            {/* Top Specular Rim */}
            <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
            {/* Bottom Ambient Rim */}
            <div className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />
          {/* Depth dimming overlay */}
          <div
            ref={(el) => {
              overlayRefs.current[index] = el;
            }}
            className="absolute inset-0 bg-black pointer-events-none z-20 opacity-0 will-change-opacity transition-opacity duration-75"
          />

          {/* Card Top Header */}
          <div className="relative z-10 w-full flex items-center justify-between border-b border-border/60 pb-6">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                {card.tag || `[PHASE // ${card.index}]`}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-wider hidden sm:inline">
                STICKY PEEL ARCHITECTURE
              </span>
            </div>

            <div className="font-mono text-xs font-bold text-muted-foreground">
              {card.index} / 0{cards.length}
            </div>
          </div>

          {/* Card Center Body: Asymmetric Index + Content */}
          <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-8">
            {/* Left Giant Numeric Watermark */}
            <div className="lg:col-span-4 flex flex-col justify-center">
              <span className="font-clash text-7xl sm:text-9xl lg:text-[11rem] font-bold tracking-tighter text-foreground/15 leading-none select-none">
                {card.index}
              </span>
              <h3 className="font-clash text-3xl sm:text-5xl font-bold uppercase tracking-tight text-foreground -mt-6 sm:-mt-10 lg:-mt-14">
                {card.title}
              </h3>
            </div>

            {/* Right Media Aperture + Copy */}
            <div className="lg:col-span-8 space-y-6">
              <div className="relative w-full aspect-[16/10] sm:aspect-[5/3] rounded-2xl overflow-hidden border border-border/80 shadow-2xl bg-muted group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 will-change-transform"
                  loading="eager"
                />
                <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-background/80 backdrop-blur-md border border-border/80 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                  35MM ARCHIVAL FRAME
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2">
                <div className="sm:col-span-4 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {card.subtitle || "(ABOUT THIS STATE)"}
                </div>
                <div className="sm:col-span-8 text-sm sm:text-base font-sans text-muted-foreground leading-relaxed">
                  {card.description}
                </div>
              </div>
            </div>
          </div>

          {/* Card Bottom Edge Bar */}
          <div className="relative z-10 w-full flex items-center justify-between border-t border-border/60 pt-4 font-mono text-xs text-muted-foreground">
            <span>GSAP ScrollTrigger Pinning</span>
            <span className="hidden sm:inline">Scroll down to slide next deck</span>
            <span className="font-bold uppercase tracking-widest text-foreground">
              DECK {card.index}
            </span>
          </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export interface ScrollStickyStackDeck01DemoProps {
  scaleDownRatio?: number;
  rotationDeg?: number;
  maxDim?: number;
  displayMode?: "primitive" | "applied";
}

export function ScrollStickyDeckDemo({
  scaleDownRatio = 0.22,
  rotationDeg = 4.5,
  maxDim = 0.6,
  displayMode = "primitive",
}: ScrollStickyStackDeck01DemoProps) {
  if (displayMode === "primitive") {
    return (
      <div className="relative w-full">
        <ScrollStickyDeck
          scaleDownRatio={scaleDownRatio}
          rotationDeg={rotationDeg}
          maxDim={maxDim}
        />
      </div>
    );
  }

  return (
    <section className="relative w-full bg-background text-foreground">
      {/* Intro Hook Banner */}
      <div className="min-h-[45vh] w-full flex flex-col items-center justify-center p-8 text-center space-y-4 border-b border-border">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>STICKY PINNED CARDS DECK</span>
        </div>

        <h2 className="text-4xl sm:text-6xl font-clash font-bold uppercase tracking-tight text-foreground">
          The Foundations
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md">
          Scroll down to watch the pinned cards scale down, tilt, and drift backward as subsequent cards arrive.
        </p>
      </div>

      {/* The 4-Card Sticky Stacking Deck */}
      <ScrollStickyDeck
        scaleDownRatio={scaleDownRatio}
        rotationDeg={rotationDeg}
        maxDim={maxDim}
      />

      {/* Outro Anchor */}
      <div className="min-h-[45vh] w-full flex flex-col items-center justify-center p-8 text-center space-y-4 border-t border-border">
        <h3 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
          Ends in Form
        </h3>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider">
          All 4 cards stacked seamlessly with zero layout jump.
        </p>
      </div>
    </section>
  );
}

export default ScrollStickyDeckDemo;
