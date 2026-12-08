"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, Star, Quote, CheckCircle2 } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface MarqueeTestimonialCard {
  author: string;
  role: string;
  company: string;
  avatar: string;
  quote: string;
  metric?: string;
  rating?: number;
}

export interface MarqueeVelocityTickerProps {
  cards?: MarqueeTestimonialCard[];
  baseSpeed?: number;
  reverse?: boolean;
  pauseOnHover?: boolean;
  cardVariant?: "editorial" | "compact" | "minimal";
  className?: string;
  displayMode?: "primitive" | "applied";
}

const DEFAULT_EDITORIAL_CARDS: MarqueeTestimonialCard[] = [
  {
    author: "Elena Rostova",
    role: "VP Engineering",
    company: "Aether Spatial",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
    quote: "Replacing bloated atomic libraries with single-file sections allowed our team to ship in days.",
    metric: "4.8× Faster",
    rating: 5,
  },
  {
    author: "Marcus Vance",
    role: "Design Architect",
    company: "Monolith Studio",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    quote: "The aesthetic restraint and typography hierarchy in WUI is museum-grade.",
    metric: "100 / 100",
    rating: 5,
  },
  {
    author: "Sarah Lindqvist",
    role: "Lead Architect",
    company: "Kinetics Platform",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80",
    quote: "Zero unnecessary helper files. When I run shadcn add, getting 100% self-contained code is bliss.",
    metric: "0 Bloat",
    rating: 5,
  },
  {
    author: "David Chen",
    role: "Staff Engineer",
    company: "Vesper Labs",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
    quote: "Tailwind v4 inline tokens make semantic theme switching completely instantaneous.",
    metric: "+340% Conv",
    rating: 5,
  },
  {
    author: "Camila Torres",
    role: "Design Director",
    company: "Alabaster Creative",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
    quote: "The Swiss typography rhythm and micro-interactions give our SaaS the presence of an Awwwards winner.",
    metric: "SOTD Caliber",
    rating: 5,
  },
  {
    author: "Julian Thorne",
    role: "Creative Technologist",
    company: "Atelier North",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80",
    quote: "The GSAP velocity coupling responds with tactile fluid weight that feels like physical inertia.",
    metric: "60fps Fixed",
    rating: 5,
  },
];

/**
 * Single Velocity Ticker Row
 */
export function VelocityTickerRow({
  cards = DEFAULT_EDITORIAL_CARDS,
  baseSpeed = 1.0,
  reverse = false,
  pauseOnHover = true,
  className = "",
}: {
  cards?: MarqueeTestimonialCard[];
  baseSpeed?: number;
  reverse?: boolean;
  pauseOnHover?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;

      // Duplicate sets = 4, so half track width is 2 full cycles
      const cycleWidth = track.scrollWidth / 2;
      let currentX = reverse ? -cycleWidth : 0;
      let velocityMultiplier = 1;
      let isHovered = false;

      // ScrollTrigger coupling to detect scroll velocity
      const st = ScrollTrigger.create({
        onUpdate: (self) => {
          const vel = Math.abs(self.getVelocity() / 250);
          velocityMultiplier = Math.min(Math.max(1 + vel, 1), 5.5);
        },
      });

      const tickerFn = () => {
        if (pauseOnHover && isHovered) {
          velocityMultiplier += (0 - velocityMultiplier) * 0.1;
        } else {
          velocityMultiplier += (1 - velocityMultiplier) * 0.05;
        }

        const effectiveCycle = track.scrollWidth > 0 ? track.scrollWidth / 2 : cycleWidth;
        const step = baseSpeed * velocityMultiplier;

        if (reverse) {
          currentX += step;
          if (currentX >= 0) {
            currentX -= effectiveCycle;
          }
        } else {
          currentX -= step;
          if (currentX <= -effectiveCycle) {
            currentX += effectiveCycle;
          }
        }

        gsap.set(track, { x: currentX });
      };

      gsap.ticker.add(tickerFn);

      const onEnter = () => {
        isHovered = true;
      };
      const onLeave = () => {
        isHovered = false;
      };

      track.addEventListener("mouseenter", onEnter);
      track.addEventListener("mouseleave", onLeave);

      return () => {
        gsap.ticker.remove(tickerFn);
        st.kill();
        track.removeEventListener("mouseenter", onEnter);
        track.removeEventListener("mouseleave", onLeave);
      };
    },
    { scope: containerRef, dependencies: [baseSpeed, reverse, pauseOnHover] }
  );

  const quadrupledCards = [...cards, ...cards, ...cards, ...cards];

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden select-none py-2 ${className}`}
    >
      <div
        ref={trackRef}
        className="flex items-center gap-4 sm:gap-6 w-max will-change-transform"
      >
        {quadrupledCards.map((card, idx) => (
          <div
            key={`${card.author}-${idx}`}
            className="group relative w-[320px] sm:w-[380px] shrink-0 rounded-2xl border border-border/70 bg-card/85 p-5 sm:p-6 backdrop-blur-md shadow-sm transition-all duration-300 hover:shadow-xl hover:border-foreground/30 hover:-translate-y-1"
          >
            {/* Top Bar: Author, Role & Company */}
            <div className="flex items-center justify-between gap-3 border-b border-border/40 pb-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={card.avatar}
                  alt={card.author}
                  className="h-10 w-10 shrink-0 rounded-full object-cover border border-border/80 shadow-xs"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-clash text-sm font-semibold truncate text-foreground">
                    <span>{card.author}</span>
                    <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground truncate">
                    {card.role} • {card.company}
                  </p>
                </div>
              </div>

              {card.metric && (
                <span className="shrink-0 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {card.metric}
                </span>
              )}
            </div>

            {/* Quote Snippet */}
            <p className="mt-3.5 text-xs sm:text-sm font-sans leading-relaxed text-foreground/90 line-clamp-3">
              &ldquo;{card.quote}&rdquo;
            </p>

            {/* Bottom Rating Stars */}
            <div className="mt-3.5 flex items-center justify-between pt-2 text-[10px] font-mono text-muted-foreground border-t border-border/30">
              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: card.rating || 5 }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-amber-500 text-amber-500" />
                ))}
              </div>
              <span className="opacity-60 uppercase tracking-widest text-[9px]">Verified Client</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * MarqueeVelocity
 * 
 * Infinite dual-track horizontal ticker with dynamic scroll velocity coupling.
 * Accelerates seamlessly when scrolling with inertia dampening and smoothly pauses on hover.
 */
export function MarqueeVelocity({
  cards = DEFAULT_EDITORIAL_CARDS,
  baseSpeed = 1.1,
  reverse = false,
  pauseOnHover = true,
  className = "",
}: MarqueeVelocityTickerProps) {
  return (
    <div className={`relative w-full space-y-4 overflow-hidden py-4 ${className}`}>
      {/* Edge Blur Gradients */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />

      {/* Row 1: Forward Direction */}
      <VelocityTickerRow
        cards={cards}
        baseSpeed={baseSpeed}
        reverse={reverse}
        pauseOnHover={pauseOnHover}
      />

      {/* Row 2: Reverse Direction for Dynamic Choreography */}
      <VelocityTickerRow
        cards={[...cards].reverse()}
        baseSpeed={baseSpeed * 0.9}
        reverse={!reverse}
        pauseOnHover={pauseOnHover}
      />
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export function MarqueeVelocityDemo({
  baseSpeed = 1.1,
  reverse = false,
  pauseOnHover = true,
  displayMode = "primitive",
}: MarqueeVelocityTickerProps) {
  if (displayMode === "primitive") {
    return (
      <div className="relative w-full py-8 select-none">
        <MarqueeVelocity
          baseSpeed={baseSpeed}
          reverse={reverse}
          pauseOnHover={pauseOnHover}
        />
        <div className="mt-4 flex items-center justify-center gap-3 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          <span>Dual-Track Velocity Coupling</span>
          <span>•</span>
          <span>Scroll to Accelerate</span>
          <span>•</span>
          <span>Hover to Inspect</span>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[500px] w-full flex flex-col items-center justify-center py-16 bg-background text-foreground overflow-hidden">
      <div className="relative z-10 max-w-4xl w-full text-center space-y-4 mb-8 px-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>VELOCITY MARQUEE TICKER</span>
        </div>

        <h2 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
          Editorial Velocity Stream
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md mx-auto">
          Scroll rapidly to witness inertia-damped velocity acceleration across dual testimonial tracks.
        </p>
      </div>

      <MarqueeVelocity
        baseSpeed={baseSpeed}
        reverse={reverse}
        pauseOnHover={pauseOnHover}
      />
    </section>
  );
}

export default MarqueeVelocityDemo;
