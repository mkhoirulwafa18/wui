"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, SlidersHorizontal, Sparkles, Terminal, Search, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

interface HeroArtCard {
  id: string;
  img: string;
  title: string;
  caption: string;
  pos: string;
  w: string;
  rot: number;
  speed: number;
  drift: number;
}

const HERO_CARDS: HeroArtCard[] = [
  {
    id: "hero-01",
    img: "/art/hero-01.webp",
    title: "The Bezier Equilibrium",
    caption: "FIG. 01 // BEZIER PHYSICS",
    pos: "top-[6%] left-[2%] xl:left-[4%]",
    w: "w-[170px] sm:w-[210px] xl:w-[250px]",
    rot: -4,
    speed: 0.65,
    drift: 1.2,
  },
  {
    id: "hero-02",
    img: "/art/hero-02.webp",
    title: "Fluted Glass Bento Monolith",
    caption: "FIG. 02 // CAUSTIC BENTO",
    pos: "top-[40%] left-[6%] xl:left-[11%]",
    w: "w-[150px] sm:w-[190px] xl:w-[220px]",
    rot: 3.5,
    speed: 1.35,
    drift: 1.6,
  },
  {
    id: "hero-03",
    img: "/art/hero-03.webp",
    title: "Kinetic Type Totem",
    caption: "FIG. 03 // KINETIC TOTEM",
    pos: "top-[70%] left-[2%] xl:left-[5%]",
    w: "w-[160px] sm:w-[200px] xl:w-[235px]",
    rot: -2.5,
    speed: 0.85,
    drift: 0.9,
  },
  {
    id: "hero-04",
    img: "/art/hero-04.webp",
    title: "Topographic Shader Ribbon",
    caption: "FIG. 04 // TOPOGRAPHIC SILK",
    pos: "top-[7%] right-[2%] xl:right-[4%]",
    w: "w-[180px] sm:w-[220px] xl:w-[260px]",
    rot: 4,
    speed: 0.7,
    drift: 1.1,
  },
  {
    id: "hero-05",
    img: "/art/hero-05.webp",
    title: "Harmonic Spring Pendulum",
    caption: "FIG. 05 // SPRING DYNAMICS",
    pos: "top-[42%] right-[7%] xl:right-[12%]",
    w: "w-[145px] sm:w-[185px] xl:w-[215px]",
    rot: -3.5,
    speed: 1.45,
    drift: 1.7,
  },
  {
    id: "hero-06",
    img: "/art/hero-06.webp",
    title: "Layout Grid Architecture",
    caption: "FIG. 06 // MODULAR PLANES",
    pos: "top-[72%] right-[2%] xl:right-[5%]",
    w: "w-[170px] sm:w-[210px] xl:w-[245px]",
    rot: 2,
    speed: 0.9,
    drift: 1.0,
  },
  {
    id: "hero-07",
    img: "/art/hero-07.webp",
    title: "Optical Raycast Prism",
    caption: "FIG. 07 // RAYCAST PRISM",
    pos: "top-[2%] left-[42%] hidden 2xl:block",
    w: "w-[160px]",
    rot: -1.5,
    speed: 0.5,
    drift: 0.7,
  },
  {
    id: "hero-08",
    img: "/art/hero-08.webp",
    title: "Vinyl & Shader Lathe",
    caption: "FIG. 08 // ANISOTROPIC LATHE",
    pos: "bottom-[4%] right-[36%] hidden 2xl:block",
    w: "w-[175px]",
    rot: 2.5,
    speed: 1.1,
    drift: 1.3,
  },
];

export function LummiProHero() {
  const heroRef = useRef<HTMLDivElement | null>(null);
  const cardsContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useGSAP(
    () => {
      const hero = heroRef.current;
      if (!hero) return;

      const activeCards = cardRefs.current.filter(Boolean) as HTMLDivElement[];

      // 1. Entrance choreography
      gsap.from(activeCards, {
        opacity: 0,
        y: 40,
        scale: 0.92,
        duration: 1.2,
        stagger: 0.08,
        ease: "power4.out",
      });

      // 2. Scroll Parallax physics (Multi-depth translation)
      activeCards.forEach((card, idx) => {
        const meta = HERO_CARDS[idx];
        if (!meta) return;

        gsap.to(card, {
          yPercent: -35 * meta.speed,
          rotation: meta.rot + (meta.rot > 0 ? 3 : -3),
          ease: "none",
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      });

      // 3. Pointer Depth Drift with zero-allocation quickTo setters
      const quickX = activeCards.map((card) =>
        gsap.quickTo(card, "x", { duration: 0.7, ease: "power3.out" })
      );
      const quickY = activeCards.map((card) =>
        gsap.quickTo(card, "y", { duration: 0.7, ease: "power3.out" })
      );

      const handlePointerMove = (e: MouseEvent) => {
        const rect = hero.getBoundingClientRect();
        const normX = (e.clientX - rect.left) / rect.width - 0.5;
        const normY = (e.clientY - rect.top) / rect.height - 0.5;

        activeCards.forEach((_, idx) => {
          const meta = HERO_CARDS[idx];
          if (!meta) return;
          quickX[idx](normX * 55 * meta.drift);
          quickY[idx](normY * 45 * meta.drift);
        });
      };

      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      return () => {
        window.removeEventListener("pointermove", handlePointerMove);
      };
    },
    { scope: heroRef }
  );

  return (
    <section
      ref={heroRef}
      className="relative min-h-[82vh] lg:min-h-[88vh] flex flex-col justify-center items-center overflow-hidden bg-[#F6F3EC] text-[#141311] border-b border-[#DCD6C8] px-4 sm:px-6 lg:px-8 py-20 lg:py-28 select-none"
    >
      {/* Warm Archival Gallery Grid Lines */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(20,19,17,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(20,19,17,0.035)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Floating Perimeter Artworks (8 Bespoke WUI Sculptures) */}
      <div ref={cardsContainerRef} className="absolute inset-0 pointer-events-none overflow-hidden">
        {HERO_CARDS.map((card, idx) => (
          <div
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className={`absolute ${card.pos} ${card.w} pointer-events-auto group cursor-pointer z-10 transition-shadow duration-300`}
            style={{
              transform: `rotate(${card.rot}deg)`,
            }}
          >
            <div className="relative aspect-4/5 w-full rounded-2xl overflow-hidden bg-[#EAE5DA] p-1.5 border border-[#D5CFC2] shadow-[0_12px_36px_-12px_rgba(20,19,17,0.18)] group-hover:shadow-[0_24px_50px_-12px_rgba(20,19,17,0.28)] transition-all duration-300 group-hover:scale-[1.03]">
              <img
                src={card.img}
                alt={card.title}
                className="w-full h-full object-cover rounded-xl"
                loading="eager"
              />

              {/* Museum Micro-Caption Tag on Hover */}
              <div className="absolute bottom-2.5 left-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                <div className="inline-flex items-center px-2 py-1 rounded-md bg-[#141311]/90 backdrop-blur-md text-[#F6F3EC] font-mono text-[9px] uppercase tracking-wider shadow-lg">
                  <span>{card.caption}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Center Editorial Core */}
      <div className="relative z-20 max-w-4xl mx-auto text-center space-y-6 sm:space-y-8 pointer-events-auto">
        {/* Top Tactile Pill Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#D5CFC2] bg-[#EAE5DA]/80 px-4 py-1.5 text-xs text-[#141311] backdrop-blur-md shadow-xs">
          <Sparkles className="h-3.5 w-3.5 text-[#C84B31]" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider">
            THE CREATIVE DEVELOPER'S VAULT — NEXT.JS, GSAP, MOTION & THREE.JS
          </span>
        </div>

        {/* Expressive Editorial Headline mixing Sans and Italic Serif */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[#141311] leading-[1.05] text-balance">
          Unreasonably good{" "}
          <span className="font-serif italic font-normal text-[#C84B31]">creative primitives & scenes</span>{" "}
          engineered with Motion, GSAP & Three.js.
        </h1>

        {/* High-Contrast Editorial Subheadline */}
        <p className="text-base sm:text-lg text-[#524E48] max-w-2xl mx-auto leading-relaxed font-normal">
          The Osmo-aligned creative development vault for Next.js 16 and Tailwind CSS v4.
          Modular atomic resources, micro-interactions, utilities, and Awwwards-grade composed blueprints with zero iframe overhead.
        </p>

        {/* Primary Action Row */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
          <Button
            size="lg"
            className="h-12 px-7 rounded-full bg-[#141311] text-[#F6F3EC] hover:bg-[#292724] text-xs font-medium tracking-wide shadow-xl hover:shadow-2xl transition-all active:scale-95 cursor-pointer"
            asChild
          >
            <Link href="/vault">
              <span>Enter The Vault</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Link>
          </Button>

          <Button
            size="lg"
            variant="outline"
            className="h-12 px-6 rounded-full bg-white hover:bg-[#FCFBF9] border border-[#D5CFC2] text-[#141311] text-xs font-mono shadow-sm transition-all active:scale-95 cursor-pointer"
            asChild
          >
            <Link href="/studio">
              <SlidersHorizontal className="h-3.5 w-3.5 mr-2 text-[#C84B31]" />
              <span>Open Page Studio ↗</span>
            </Link>
          </Button>

          <Button
            size="lg"
            variant="ghost"
            className="h-12 px-4 rounded-full border border-transparent hover:border-[#D5CFC2] bg-transparent text-[#524E48] hover:text-[#141311] text-xs font-mono transition-colors"
            asChild
          >
            <Link href="/r/index.json" target="_blank">
              <span>/r/index.json</span>
              <ExternalLink className="h-3 w-3 ml-1.5 opacity-60" />
            </Link>
          </Button>
        </div>

        {/* Telemetry Strip Pills */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-[11px] font-mono text-[#524E48]">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C84B31]" />
            24 VAULT ITEMS (8 RESOURCES + 16 SCENES)
          </span>
          <span className="text-[#D5CFC2]">•</span>
          <span>BIDIRECTIONAL RECIPE GRAPH</span>
          <span className="text-[#D5CFC2]">•</span>
          <span>RETINA 2X PREVIEWS</span>
          <span className="text-[#D5CFC2]">•</span>
          <span>5 CURATED PALETTES</span>
        </div>
      </div>
    </section>
  );
}

export default LummiProHero;
