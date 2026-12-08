"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";
import { Sparkles, RotateCcw, ArrowUpRight, Compass, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, CustomEase);
  try {
    CustomEase.create("hop", "0.9, 0, 0.1, 1");
  } catch {
    // Fallback if already defined
  }
}

export interface OrbitConfig {
  id: string;
  r: number;
  d: string;
  startLength: number;
  targetLength: number;
  startOffset: number;
  word: string;
}

const DEFAULT_ORBITS: OrbitConfig[] = [
  {
    id: "hero-orbit-1",
    r: 775,
    d: "M 500,-275 A 775,775 0 0,1 500,1275 A 775,775 0 0,1 500,-275 A 775,775 0 0,1 500,1275 A 775,775 0 0,1 500,-275 A 775,775 0 0,1 500,1275 A 775,775 0 0,1 499.99,-275",
    startLength: 300,
    targetLength: 4000,
    startOffset: 30,
    word: "DEVELOPER",
  },
  {
    id: "hero-orbit-2",
    r: 700,
    d: "M 500,-200 A 700,700 0 0,1 500,1200 A 700,700 0 0,1 500,-200 A 700,700 0 0,1 500,1200 A 700,700 0 0,1 500,-200 A 700,700 0 0,1 500,1200 A 700,700 0 0,1 499.99,-200",
    startLength: 280,
    targetLength: 3500,
    startOffset: 31,
    word: "FRONTEND",
  },
  {
    id: "hero-orbit-3",
    r: 625,
    d: "M 500,-125 A 625,625 0 0,1 500,1125 A 625,625 0 0,1 500,-125 A 625,625 0 0,1 500,1125 A 625,625 0 0,1 500,-125 A 625,625 0 0,1 500,1125 A 625,625 0 0,1 499.99,-125",
    startLength: 240,
    targetLength: 3250,
    startOffset: 33,
    word: "CREATIVE",
  },
  {
    id: "hero-orbit-4",
    r: 550,
    d: "M 500,-50 A 550,550 0 0,1 500,1050 A 550,550 0 0,1 500,-50 A 550,550 0 0,1 500,1050 A 550,550 0 0,1 500,-50 A 550,550 0 0,1 500,1050 A 550,550 0 0,1 499.99,-50",
    startLength: 260,
    targetLength: 3000,
    startOffset: 32,
    word: "DESIGNER",
  },
  {
    id: "hero-orbit-5",
    r: 475,
    d: "M 500,25 A 475,475 0 0,1 500,975 A 475,475 0 0,1 500,25 A 475,475 0 0,1 500,975 A 475,475 0 0,1 500,25 A 475,475 0 0,1 500,975 A 475,475 0 0,1 499.99,25",
    startLength: 290,
    targetLength: 2500,
    startOffset: 30,
    word: "PORTFOLIO",
  },
  {
    id: "hero-orbit-6",
    r: 400,
    d: "M 500,100 A 400,400 0 0,1 500,900 A 400,400 0 0,1 500,100 A 400,400 0 0,1 500,900 A 400,400 0 0,1 500,100 A 400,400 0 0,1 500,900 A 400,400 0 0,1 499.99,100",
    startLength: 200,
    targetLength: 2000,
    startOffset: 31,
    word: "DIGITAL",
  },
  {
    id: "hero-orbit-7",
    r: 325,
    d: "M 500,175 A 325,325 0 0,1 500,825 A 325,325 0 0,1 500,175 A 325,325 0 0,1 500,825 A 325,325 0 0,1 500,175 A 325,325 0 0,1 500,825 A 325,325 0 0,1 499.99,175",
    startLength: 210,
    targetLength: 1500,
    startOffset: 33,
    word: "MODERN",
  },
  {
    id: "hero-orbit-8",
    r: 250,
    d: "M 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 499.99,250",
    startLength: 190,
    targetLength: 1250,
    startOffset: 32,
    word: "DESIGN",
  },
];

export interface HeroMaxmilkinOrbitalPreloader01Props {
  headline?: string;
  tagline?: string;
  heroImage?: string;
  counterDuration?: number;
  className?: string;
}

export function HeroOrbitalIntro({
  headline = "Your Vision Unfolds In Continuous Motion",
  tagline = "An architectural digital studio crafting award-winning spatial systems and generative kinetic interfaces.",
  heroImage = "/art/maxmilkin/hero.jpg",
  counterDuration = 3.4,
  className = "",
}: HeroMaxmilkinOrbitalPreloader01Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const rotatorGroupRef = useRef<SVGGElement>(null);
  const counterRef = useRef<HTMLParagraphElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);

  const [sequenceKey, setSequenceKey] = useState(0);

  const words = headline.split(" ");

  useGSAP(
    () => {
      if (
        !containerRef.current ||
        !loaderRef.current ||
        !rotatorGroupRef.current ||
        !counterRef.current ||
        !heroBgRef.current
      ) {
        return;
      }

      // Initial state
      gsap.set(loaderRef.current, { display: "flex", opacity: 1 });
      gsap.set(heroBgRef.current, { scale: 1.25 });
      gsap.set(".hero-word", { y: "115%" });
      gsap.set(".hero-meta", { opacity: 0, y: 15 });

      const textPathEls = loaderRef.current.querySelectorAll<SVGTextPathElement>(
        "svg textPath"
      );
      const orbitTextEls = loaderRef.current.querySelectorAll<SVGTextElement>(
        "svg .orbit-text"
      );

      const maxOrbitRadius = DEFAULT_ORBITS[0].r;
      const minAnimDuration = 1.0;
      const maxAnimDuration = 1.35;

      // 1. Elastic Breathing Animation for each TextPath
      textPathEls.forEach((tp, i) => {
        const config = DEFAULT_ORBITS[i];
        if (!config) return;

        const animationDelay = (textPathEls.length - 1 - i) * 0.08;
        const currentDuration =
          minAnimDuration +
          (config.r / maxOrbitRadius) * (maxAnimDuration - minAnimDuration);

        const pathLength = 2 * Math.PI * config.r * 3;
        const textLengthIncrease = config.targetLength - config.startLength;
        const offsetAdjustment = (textLengthIncrease / 2 / pathLength) * 100;
        const targetOffset = config.startOffset - offsetAdjustment;

        gsap.to(tp, {
          attr: {
            textLength: config.targetLength,
            startOffset: `${targetOffset}%`,
          },
          duration: currentDuration,
          delay: animationDelay,
          ease: "power2.inOut",
          yoyo: true,
          repeat: -1,
        });
      });

      // 2. Alternating Smooth Radial Wobble around exact SVG coordinate center (500, 500)
      let currentRotation = 0;
      const triggerRotation = () => {
        if (!rotatorGroupRef.current) return;
        const dir = Math.random() < 0.5 ? 1 : -1;
        currentRotation += 18 * dir;

        gsap.to(rotatorGroupRef.current, {
          rotation: currentRotation,
          svgOrigin: "500 500",
          duration: 2.4,
          ease: "power2.inOut",
          onComplete: triggerRotation,
        });
      };
      triggerRotation();

      // 3. Stagger Orbit Texts Fade In
      const orbitReversed = Array.from(orbitTextEls).reverse();
      gsap.set(orbitReversed, { opacity: 0 });
      gsap.to(orbitReversed, {
        opacity: 1,
        duration: 0.6,
        stagger: 0.09,
        ease: "power1.out",
      });

      // 4. Center Counter Progression
      const count = { val: 0 };
      const counterEl = counterRef.current;

      gsap.to(count, {
        val: 100,
        duration: counterDuration,
        delay: 0.4,
        ease: "power1.out",
        onUpdate: () => {
          if (counterEl) {
            counterEl.textContent = `${Math.floor(count.val)}`;
          }
        },
        onComplete: () => {
          // Counter fade
          gsap.to(".counter-wrapper", {
            opacity: 0,
            scale: 0.9,
            duration: 0.4,
          });

          // Orbit text stagger out
          gsap.to(orbitReversed, {
            opacity: 0,
            duration: 0.6,
            stagger: 0.06,
            ease: "power1.in",
            onComplete: () => {
              // Fade out loader curtain
              gsap.to(loaderRef.current, {
                opacity: 0,
                duration: 0.9,
                ease: "power2.inOut",
                onComplete: () => {
                  if (loaderRef.current) {
                    gsap.set(loaderRef.current, { display: "none" });
                  }
                },
              });

              // Hero background scales down with extracted "hop" ease
              gsap.to(heroBgRef.current, {
                scale: 1,
                duration: 2.2,
                ease: "hop",
              });

              // Masked headline words reveal
              gsap.to(".hero-word", {
                y: "0%",
                duration: 1.8,
                stagger: 0.08,
                ease: "hop",
              });

              // Subhead and meta fade in
              gsap.to(".hero-meta", {
                opacity: 1,
                y: 0,
                duration: 1.2,
                delay: 0.4,
                ease: "power3.out",
              });
            },
          });
        },
      });
    },
    { scope: containerRef, dependencies: [sequenceKey, counterDuration] }
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full min-h-screen bg-background text-foreground select-none overflow-hidden ${className}`}
    >
      {/* =========================================================================
          PRELOADER CURTAIN OVERLAY
      ========================================================================= */}
      <div
        ref={loaderRef}
        className="fixed inset-0 z-50 flex items-center justify-center bg-background text-foreground overflow-hidden will-change-transform"
      >
        {/* SVG Concentric TextPaths */}
        <svg
          viewBox="-425 -425 1850 1850"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[88%] h-[88%] max-w-[860px] max-h-[860px] pointer-events-none select-none"
        >
          <defs>
            {DEFAULT_ORBITS.map((orbit) => (
              <path key={orbit.id} id={orbit.id} d={orbit.d} fill="none" />
            ))}
          </defs>

          <g ref={rotatorGroupRef} style={{ transformOrigin: "500px 500px" }}>
            {DEFAULT_ORBITS.map((orbit) => (
              <text
                key={`orbit-text-${orbit.id}`}
                className="orbit-text fill-foreground font-clash uppercase font-semibold text-4xl sm:text-5xl tracking-widest opacity-0 select-none"
              >
                <textPath
                  href={`#${orbit.id}`}
                  startOffset={`${orbit.startOffset}%`}
                  textLength={orbit.startLength}
                >
                  {orbit.word}
                </textPath>
              </text>
            ))}
          </g>
        </svg>

        {/* Centered Numeric Counter (Refined Swiss Precision Styling) */}
        <div className="counter-wrapper absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none select-none text-center">
          <div className="flex items-baseline justify-center">
            <p
              ref={counterRef}
              className="font-mono text-4xl sm:text-6xl md:text-7xl font-light tracking-tight text-foreground tabular-nums select-none leading-none"
            >
              0
            </p>
            <span className="font-mono text-xs sm:text-sm font-light text-muted-foreground ml-1">
              %
            </span>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70 mt-1.5">
            INITIALIZING SHOWCASE
          </span>
        </div>
      </div>

      {/* =========================================================================
          HERO MAIN STAGE
      ========================================================================= */}
      <div className="relative min-h-screen w-full flex flex-col justify-between p-6 sm:p-12 lg:p-20 overflow-hidden">
        {/* Scaled Background Architectural Asset */}
        <div
          ref={heroBgRef}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroImage}
            alt="MaxMilkin Architectural Hero"
            className="w-full h-full object-cover"
          />
          {/* Gradient readability shroud */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/30" />
        </div>

        {/* Top Header Telemetry Reticles */}
        <div className="relative z-20 w-full flex items-center justify-between border-b border-border/40 pb-4 font-mono text-xs uppercase tracking-widest text-muted-foreground hero-meta">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="font-bold text-foreground">[MAXMILKIN REVEAL]</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">KINETIC ORBIT SYSTEM</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden md:flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>SOTD CERTIFIED</span>
            </span>
            <span className="text-primary font-semibold">GSAP HOP CURVE</span>
          </div>
        </div>

        {/* Hero Center Display Content */}
        <div
          ref={heroContentRef}
          className="relative z-20 max-w-5xl my-auto py-12 space-y-6"
        >
          <div className="hero-meta inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-border bg-card/70 backdrop-blur-md text-[10px] font-mono tracking-widest uppercase text-muted-foreground shadow-sm">
            <Sparkles className="w-3 h-3 text-primary" />
            <span>KINETIC TYPOGRAPHY HERO</span>
            <span>•</span>
            <span>8-ORBIT SYSTEM</span>
          </div>

          {/* Masked Upward Words Reveal */}
          <h1 className="font-clash text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-tight text-foreground leading-[1.04]">
            {words.map((word, i) => (
              <span key={i} className="inline-block overflow-hidden mr-2 sm:mr-3.5 pb-1">
                <span className="hero-word inline-block translate-y-[115%] will-change-transform">
                  {word}
                </span>
              </span>
            ))}
          </h1>

          <p className="hero-meta font-sans text-base sm:text-xl text-foreground/80 max-w-2xl leading-relaxed">
            {tagline}
          </p>

          <div className="hero-meta pt-4 flex flex-wrap items-center gap-4">
            <Button
              variant="default"
              size="lg"
              className="rounded-full font-mono text-xs uppercase tracking-wider gap-2 shadow-lg hover:scale-105 transition-transform"
            >
              <span>Explore Projects</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setSequenceKey((k) => k + 1)}
              className="rounded-full font-mono text-xs uppercase tracking-wider gap-2 bg-card/80 backdrop-blur-md border-border/80 hover:bg-foreground hover:text-background"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay Intro Sequence</span>
            </Button>
          </div>
        </div>

        {/* Bottom Technical Coordinates Edge Bar */}
        <div className="hero-meta relative z-20 w-full flex items-center justify-between pt-6 border-t border-border/40 font-mono text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-primary" />
            <span>LAT 48°51&apos;24&quot;N • LON 2°21&apos;07&quot;E</span>
          </div>
          <div className="flex items-center gap-2 font-bold text-foreground">
            <span>READY STATE</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HeroOrbitalIntro;
