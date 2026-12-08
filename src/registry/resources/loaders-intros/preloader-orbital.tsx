"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

/**
 * Concentric orbit path geometry definitions calibrated around center (500, 500)
 */
const ORBITS_DATA = [
  {
    id: "orbit-1",
    r: 900,
    d: "M 500,-400 A 900,900 0 0,1 500,1400 A 900,900 0 0,1 500,-400 A 900,900 0 0,1 500,1400 A 900,900 0 0,1 500,-400 A 900,900 0 0,1 500,1400 A 900,900 0 0,1 499.99,-400",
    startLength: 700,
    targetLength: 4600,
    startOffset: 15,
    defaultWord: "KINETIC",
  },
  {
    id: "orbit-2",
    r: 790,
    d: "M 500,-290 A 790,790 0 0,1 500,1290 A 790,790 0 0,1 500,-290 A 790,790 0 0,1 500,1290 A 790,790 0 0,1 500,-290 A 790,790 0 0,1 500,1290 A 790,790 0 0,1 499.99,-290",
    startLength: 620,
    targetLength: 4100,
    startOffset: 48,
    defaultWord: "ATMOSPHERE",
  },
  {
    id: "orbit-3",
    r: 680,
    d: "M 500,-180 A 680,680 0 0,1 500,1180 A 680,680 0 0,1 500,-180 A 680,680 0 0,1 500,1180 A 680,680 0 0,1 500,-180 A 680,680 0 0,1 500,1180 A 680,680 0 0,1 499.99,-180",
    startLength: 530,
    targetLength: 3500,
    startOffset: 82,
    defaultWord: "CODING",
  },
  {
    id: "orbit-4",
    r: 570,
    d: "M 500,-70 A 570,570 0 0,1 500,1070 A 570,570 0 0,1 500,-70 A 570,570 0 0,1 500,1070 A 570,570 0 0,1 500,-70 A 570,570 0 0,1 500,1070 A 570,570 0 0,1 499.99,-70",
    startLength: 440,
    targetLength: 2900,
    startOffset: 25,
    defaultWord: "DIGITAL",
  },
  {
    id: "orbit-5",
    r: 460,
    d: "M 500,40 A 460,460 0 0,1 500,960 A 460,460 0 0,1 500,40 A 460,460 0 0,1 500,960 A 460,460 0 0,1 500,40 A 460,460 0 0,1 500,960 A 460,460 0 0,1 499.99,40",
    startLength: 360,
    targetLength: 2400,
    startOffset: 60,
    defaultWord: "STUDIO",
  },
  {
    id: "orbit-6",
    r: 350,
    d: "M 500,150 A 350,350 0 0,1 500,850 A 350,350 0 0,1 500,150 A 350,350 0 0,1 500,850 A 350,350 0 0,1 500,150 A 350,350 0 0,1 500,850 A 350,350 0 0,1 499.99,150",
    startLength: 270,
    targetLength: 1800,
    startOffset: 95,
    defaultWord: "SPATIAL",
  },
  {
    id: "orbit-7",
    r: 250,
    d: "M 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 500,250 A 250,250 0 0,1 500,750 A 250,250 0 0,1 499.99,250",
    startLength: 190,
    targetLength: 1250,
    startOffset: 32,
    defaultWord: "DESIGN",
  },
];

const FONT_CLASSES: Record<"mono" | "sans" | "display", string> = {
  mono: "font-mono font-light",
  sans: "font-sans font-normal",
  display: "font-clash font-medium",
};

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "text-2xl sm:text-3xl md:text-4xl",
  md: "text-3xl sm:text-4xl md:text-5xl",
  lg: "text-5xl sm:text-6xl md:text-7xl",
};

export interface PreloaderOrbitalTypography01Props {
  words?: string[];
  duration?: number;
  onComplete?: () => void;
  className?: string;
  autoExit?: boolean;
  counterFont?: "mono" | "sans" | "display";
  counterSize?: "sm" | "md" | "lg";
  showPercent?: boolean;
}

/**
 * PreloaderOrbital
 * 
 * Max Milkin & Codegrid-inspired kinetic SVG concentric orbital typography preloader.
 * 8 textPaths breathing elastically on repeating concentric orbits with alternating
 * radial rotation and a refined, non-overpowering central counter.
 */
export function PreloaderOrbital({
  words,
  duration = 3.6,
  onComplete,
  className = "",
  autoExit = true,
  counterFont = "mono",
  counterSize = "md",
  showPercent = true,
}: PreloaderOrbitalTypography01Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rotatorGroupRef = useRef<SVGGElement>(null);
  const counterRef = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      if (!containerRef.current || !rotatorGroupRef.current) return;

      const textPathEls = containerRef.current.querySelectorAll<SVGTextPathElement>(
        "svg textPath"
      );
      const orbitTextEls = containerRef.current.querySelectorAll<SVGTextElement>(
        "svg .orbit-text"
      );

      const maxOrbitRadius = ORBITS_DATA[0].r;
      const minAnimDuration = 1.0;
      const maxAnimDuration = 1.35;

      // 1. Elastic Breathing Animation for each TextPath
      textPathEls.forEach((tp, i) => {
        const config = ORBITS_DATA[i];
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

      // 2. Alternating Smooth Radial Rotation around exact SVG coordinate center (500, 500)
      let currentRotation = 0;
      let rotationTween: gsap.core.Tween | null = null;

      const triggerRotation = () => {
        if (!rotatorGroupRef.current) return;
        const dir = Math.random() < 0.5 ? 1 : -1;
        currentRotation += 18 * dir;

        rotationTween = gsap.to(rotatorGroupRef.current, {
          rotation: currentRotation,
          svgOrigin: "500 500",
          duration: 2.4,
          ease: "power2.inOut",
          onComplete: triggerRotation,
        });
      };
      triggerRotation();

      // 3. Staggered Orbit Texts Fade In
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

      const counterTween = gsap.to(count, {
        val: 100,
        duration: duration,
        delay: 0.4,
        ease: "power1.out",
        onUpdate: () => {
          if (counterEl) {
            counterEl.textContent = `${Math.floor(count.val)}`;
          }
        },
        onComplete: () => {
          if (!autoExit) {
            if (onComplete) onComplete();
            return;
          }

          // Fade out counter digits
          gsap.to(".counter-wrapper", {
            opacity: 0,
            scale: 0.9,
            duration: 0.4,
          });

          // Stagger out orbit texts
          gsap.to(orbitReversed, {
            opacity: 0,
            duration: 0.6,
            stagger: 0.06,
            ease: "power1.in",
            onComplete: () => {
              // Fade out and collapse preloader curtain
              gsap.to(containerRef.current, {
                opacity: 0,
                duration: 0.8,
                ease: "power2.inOut",
                onComplete: () => {
                  if (containerRef.current) {
                    gsap.set(containerRef.current, { display: "none" });
                  }
                  if (onComplete) onComplete();
                },
              });
            },
          });
        },
      });

      return () => {
        if (rotationTween) rotationTween.kill();
        counterTween.kill();
      };
    },
    { scope: containerRef, dependencies: [duration, autoExit] }
  );

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-background text-foreground select-none overflow-hidden ${className}`}
    >
      {/* SVG Concentric TextPath System */}
      <svg
        viewBox="-425 -425 1850 1850"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[90%] h-[90%] max-w-[840px] max-h-[840px] pointer-events-none select-none"
      >
        <defs>
          {ORBITS_DATA.map((orbit) => (
            <path key={orbit.id} id={orbit.id} d={orbit.d} fill="none" />
          ))}
        </defs>

        {/* Concentric Rotating Group (pivots strictly about 500 500 with zero off-axis swing) */}
        <g ref={rotatorGroupRef} style={{ transformOrigin: "500px 500px" }}>
          {ORBITS_DATA.map((orbit, index) => {
            const displayWord =
              words && words[index] ? words[index] : orbit.defaultWord;

            return (
              <text
                key={`orbit-text-${orbit.id}`}
                className="orbit-text fill-foreground font-clash uppercase font-semibold text-4xl sm:text-5xl tracking-widest opacity-0 select-none"
              >
                <textPath
                  href={`#${orbit.id}`}
                  startOffset={`${orbit.startOffset}%`}
                  textLength={orbit.startLength}
                >
                  {displayWord}
                </textPath>
              </text>
            );
          })}
        </g>
      </svg>

      {/* Center Numeric Counter (Refined Swiss Precision Styling) */}
      <div className="counter-wrapper absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none select-none text-center">
        <div className="flex items-baseline justify-center">
          <p
            ref={counterRef}
            className={`${FONT_CLASSES[counterFont]} ${SIZE_CLASSES[counterSize]} tracking-tight text-foreground tabular-nums select-none leading-none`}
          >
            0
          </p>
          {showPercent && (
            <span className="font-mono text-xs sm:text-sm font-light text-muted-foreground ml-0.5 select-none">
              %
            </span>
          )}
        </div>
        <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground/70 mt-1 select-none">
          SEQUENCE
        </span>
      </div>
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export interface PreloaderOrbitalTypography01DemoProps {
  duration?: number;
  displayMode?: "primitive" | "applied";
  counterFont?: "mono" | "sans" | "display";
  counterSize?: "sm" | "md" | "lg";
}

export function PreloaderOrbitalDemo({
  duration = 3.6,
  displayMode = "primitive",
  counterFont: initialFont = "mono",
  counterSize: initialSize = "md",
}: PreloaderOrbitalTypography01DemoProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [activeFont, setActiveFont] = useState<"mono" | "sans" | "display">(initialFont);
  const [activeSize, setActiveSize] = useState<"sm" | "md" | "lg">(initialSize);

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full h-[600px] flex items-center justify-center overflow-hidden bg-background select-none">
        <PreloaderOrbital
          key={`${replayKey}-${activeFont}-${activeSize}`}
          duration={duration}
          autoExit={false}
          counterFont={activeFont}
          counterSize={activeSize}
          className="!relative !inset-auto w-full h-full flex items-center justify-center"
        />

        {/* Floating Interactive Controls Pill */}
        <div className="absolute bottom-6 z-50 flex flex-wrap items-center justify-center gap-2 px-3">
          {/* Font Style Toggles */}
          <div className="inline-flex items-center rounded-full p-1 bg-card/90 backdrop-blur-md border border-border/80 shadow-md">
            <button
              type="button"
              onClick={() => {
                setActiveFont("mono");
                setReplayKey((k) => k + 1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-all ${
                activeFont === "mono"
                  ? "bg-foreground text-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Mono
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveFont("sans");
                setReplayKey((k) => k + 1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-all ${
                activeFont === "sans"
                  ? "bg-foreground text-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sans
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveFont("display");
                setReplayKey((k) => k + 1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-all ${
                activeFont === "display"
                  ? "bg-foreground text-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Display
            </button>
          </div>

          {/* Size Toggles */}
          <div className="inline-flex items-center rounded-full p-1 bg-card/90 backdrop-blur-md border border-border/80 shadow-md">
            <button
              type="button"
              onClick={() => {
                setActiveSize("sm");
                setReplayKey((k) => k + 1);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-mono transition-all ${
                activeSize === "sm"
                  ? "bg-foreground text-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Small
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSize("md");
                setReplayKey((k) => k + 1);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-mono transition-all ${
                activeSize === "md"
                  ? "bg-foreground text-background font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Medium
            </button>
          </div>

          {/* Replay Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReplayKey((k) => k + 1)}
            className="rounded-full font-mono text-xs uppercase tracking-wider gap-1.5 shadow-md bg-card/90 backdrop-blur-md hover:bg-foreground hover:text-background border-border/80 h-8 px-3"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[520px] w-full flex flex-col items-center justify-center p-8 bg-background text-foreground overflow-hidden">
      {/* Background Architectural Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:28px_28px] opacity-35 pointer-events-none" />

      {/* The Preloader Instance Keyed for Replay */}
      <PreloaderOrbital
        key={replayKey}
        duration={duration}
        autoExit={true}
        counterFont={activeFont}
        counterSize={activeSize}
      />

      <div className="relative z-10 max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>ORBITAL TYPOGRAPHY PRELOADER</span>
        </div>

        <h2 className="text-3xl sm:text-5xl font-clash font-bold uppercase tracking-tight text-foreground">
          Concentric Orbit Countdown
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md mx-auto">
          8 breathing textPaths wrapped around concentric SVG orbits with alternating radial rotation and center counter.
        </p>

        <div className="pt-4">
          <Button
            variant="default"
            size="sm"
            onClick={() => setReplayKey((k) => k + 1)}
            className="font-mono text-xs rounded-full uppercase gap-2 shadow-md"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Re-trigger Intro Sequence
          </Button>
        </div>
      </div>
    </section>
  );
}

export default PreloaderOrbitalDemo;
