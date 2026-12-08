"use client";

import React, { useRef, useState, useEffect } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export type SplitMaskVariant = "3d-rise" | "scale-y" | "blur-rise" | "slide-left";
export type SplitMaskUnit = "words" | "chars";
export type SplitMaskWeight = "semibold" | "bold" | "extrabold" | "black";
export type SplitMaskFamily = "display" | "sans" | "serif" | "mono";

export type AnimationTrigger = "view" | "load" | "scroll";

export interface TextSplitMaskRevealProps {
  text?: string;
  headline?: string;
  variant?: SplitMaskVariant;
  splitBy?: SplitMaskUnit;
  duration?: number;
  stagger?: number;
  ease?: string;
  fontWeight?: SplitMaskWeight;
  fontFamily?: SplitMaskFamily;
  perspective?: number;
  align?: "center" | "left" | "right";
  className?: string;
  trigger?: AnimationTrigger;
  scrollStart?: string;
  once?: boolean;
  triggerOnMount?: boolean;
  displayMode?: "primitive" | "applied";
}

/**
 * TextSplitMask
 * 
 * Production-grade masked typography entrance primitive.
 * Splits text into clean overflow-clipped word or character masks, animating
 * units via GSAP with zero FOUC using 3D spatial momentum, editorial vertical stretch,
 * cinematic blur lift, or masked sweep kinematics.
 */
export function TextSplitMask({
  text,
  headline,
  variant = "3d-rise",
  splitBy = "words",
  duration = 1.0,
  stagger = 0.045,
  ease = "power4.out",
  fontWeight = "bold",
  fontFamily = "display",
  perspective = 1000,
  align = "center",
  className = "",
  trigger = "load",
  scrollStart = "top 85%",
  once = true,
  triggerOnMount = true,
}: TextSplitMaskRevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawText = text || headline || "Atmospheric Kinetic Momentum";
  const words = rawText.split(" ");

  const weightClass =
    fontWeight === "extrabold"
      ? "font-extrabold"
      : fontWeight === "black"
      ? "font-black"
      : fontWeight === "semibold"
      ? "font-semibold"
      : "font-bold";

  const familyClass =
    fontFamily === "sans"
      ? "font-sans"
      : fontFamily === "serif"
      ? "font-serif"
      : fontFamily === "mono"
      ? "font-mono"
      : "font-clash";

  const alignClass =
    align === "left"
      ? "justify-start text-left"
      : align === "right"
      ? "justify-end text-right"
      : "justify-center text-center";

  useGSAP(
    () => {
      if (triggerOnMount === false && trigger === "load") return;
      const container = containerRef.current;
      if (!container) return;

      const items = container.querySelectorAll(".split-reveal-item");
      if (!items.length) return;

      let fromVars: gsap.TweenVars = {};
      let toVars: gsap.TweenVars = {};

      if (variant === "3d-rise") {
        fromVars = {
          yPercent: 125,
          rotateX: 30,
          opacity: 0,
          transformOrigin: "50% 100% -25px",
        };
        toVars = {
          yPercent: 0,
          rotateX: 0,
          opacity: 1,
          duration,
          stagger,
          ease,
        };
      } else if (variant === "scale-y") {
        fromVars = {
          scaleY: 0,
          yPercent: 75,
          opacity: 0,
          transformOrigin: "bottom center",
        };
        toVars = {
          scaleY: 1,
          yPercent: 0,
          opacity: 1,
          duration: duration * 0.9,
          stagger,
          ease: ease === "power4.out" ? "expo.out" : ease,
        };
      } else if (variant === "blur-rise") {
        fromVars = {
          yPercent: 110,
          filter: "blur(14px)",
          opacity: 0,
          transformOrigin: "bottom center",
        };
        toVars = {
          yPercent: 0,
          filter: "blur(0px)",
          opacity: 1,
          duration,
          stagger,
          ease,
        };
      } else if (variant === "slide-left") {
        fromVars = {
          xPercent: 110,
          skewX: -15,
          opacity: 0,
        };
        toVars = {
          xPercent: 0,
          skewX: 0,
          opacity: 1,
          duration,
          stagger,
          ease,
        };
      }

      if (trigger === "view" || trigger === "scroll") {
        gsap.fromTo(items, fromVars, {
          ...toVars,
          scrollTrigger: {
            trigger: container,
            start: scrollStart,
            once,
          },
        });
      } else {
        gsap.fromTo(items, fromVars, toVars);
      }
    },
    {
      scope: containerRef,
      dependencies: [
        rawText,
        variant,
        splitBy,
        duration,
        stagger,
        ease,
        perspective,
        trigger,
        scrollStart,
        once,
        triggerOnMount,
      ],
    }
  );

  return (
    <div
      ref={containerRef}
      className={`inline-flex flex-wrap ${alignClass} gap-y-[0.1em] overflow-hidden select-none max-w-full ${familyClass} ${weightClass} ${className}`}
      style={{ perspective: `${perspective}px` }}
    >
      {words.map((word, wordIdx) => {
        if (splitBy === "chars") {
          return (
            <span
              key={wordIdx}
              className="inline-block whitespace-nowrap overflow-hidden pb-[0.08em] -mb-[0.08em] mr-[0.28em]"
            >
              {Array.from(word).map((char, charIdx) => (
                <span
                  key={charIdx}
                  className="split-reveal-item inline-block will-change-transform opacity-0"
                >
                  {char}
                </span>
              ))}
            </span>
          );
        }

        return (
          <span
            key={wordIdx}
            className="inline-block whitespace-nowrap overflow-hidden pb-[0.08em] -mb-[0.08em] mr-[0.28em]"
          >
            <span className="split-reveal-item inline-block will-change-transform opacity-0">
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export function TextSplitMaskDemo({
  text,
  headline,
  variant = "3d-rise",
  splitBy = "words",
  duration = 1.0,
  stagger = 0.045,
  ease = "power4.out",
  fontWeight = "bold",
  fontFamily = "display",
  perspective = 1000,
  align = "center",
  trigger = "load",
  scrollStart = "top 85%",
  once = true,
  displayMode = "primitive",
}: TextSplitMaskRevealProps) {
  const content = text || headline || "Atmospheric Kinetic Momentum";
  const [activeVariant, setActiveVariant] = useState<SplitMaskVariant>(variant);
  const [remountKey, setRemountKey] = useState(0);

  // Synchronize when variant changes from the playground controls
  useEffect(() => {
    setActiveVariant(variant);
  }, [variant]);

  const replay = () => setRemountKey((k) => k + 1);

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center justify-center py-8 sm:py-12 px-3 sm:px-6 select-none space-y-6">
        <div className="min-h-[140px] flex items-center justify-center max-w-3xl w-full px-2">
          <TextSplitMask
            key={`${remountKey}-${activeVariant}-${splitBy}-${content}-${duration}-${stagger}-${ease}-${fontWeight}-${fontFamily}-${perspective}-${align}`}
            text={content}
            variant={activeVariant}
            splitBy={splitBy}
            duration={duration}
            stagger={stagger}
            ease={ease}
            fontWeight={fontWeight}
            fontFamily={fontFamily}
            perspective={perspective}
            align={align}
            trigger={trigger}
            scrollStart={scrollStart}
            once={once}
            className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl leading-[1.08] tracking-tight text-foreground text-center"
          />
        </div>

        {/* Quick-Switch Motion Variant Buttons & Replay */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Button
            variant={activeVariant === "3d-rise" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("3d-rise");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase h-7 px-3 cursor-pointer"
          >
            3D Spatial Rise
          </Button>
          <Button
            variant={activeVariant === "scale-y" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("scale-y");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase h-7 px-3 cursor-pointer"
          >
            Scale-Y Unmask
          </Button>
          <Button
            variant={activeVariant === "blur-rise" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("blur-rise");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase h-7 px-3 cursor-pointer"
          >
            Blur Lift
          </Button>
          <Button
            variant={activeVariant === "slide-left" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("slide-left");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase h-7 px-3 cursor-pointer"
          >
            Slide Sweep
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={replay}
            className="font-mono text-xs rounded-full uppercase h-7 px-2.5 text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1.5"
            title="Replay reveal animation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Replay</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[480px] w-full flex flex-col items-center justify-center p-6 sm:p-10 lg:p-16 bg-background text-foreground overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:28px_28px] opacity-40 pointer-events-none" />

      <div className="relative z-10 max-w-3xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>MASKED SPLITTEXT REVEAL</span>
        </div>

        <div className="min-h-[160px] flex items-center justify-center w-full">
          <TextSplitMask
            key={`${remountKey}-${activeVariant}-${splitBy}-${content}-${duration}-${stagger}-${ease}-${fontWeight}-${fontFamily}-${perspective}-${align}`}
            text={content}
            variant={activeVariant}
            splitBy={splitBy}
            duration={duration}
            stagger={stagger}
            ease={ease}
            fontWeight={fontWeight}
            fontFamily={fontFamily}
            perspective={perspective}
            align={align}
            trigger={trigger}
            scrollStart={scrollStart}
            once={once}
            className="text-3xl sm:text-5xl lg:text-6xl tracking-tight text-foreground text-center"
          />
        </div>

        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-lg mx-auto">
          Masked line & word kinematics with overflow clipping and 3D perspective momentum.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button
            variant={activeVariant === "3d-rise" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("3d-rise");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase cursor-pointer"
          >
            3D Spatial Rise
          </Button>
          <Button
            variant={activeVariant === "scale-y" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("scale-y");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase cursor-pointer"
          >
            Scale-Y Unmask
          </Button>
          <Button
            variant={activeVariant === "blur-rise" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setActiveVariant("blur-rise");
              replay();
            }}
            className="font-mono text-xs rounded-full uppercase cursor-pointer"
          >
            Blur Lift
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={replay}
            className="font-mono text-xs rounded-full uppercase text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Replay Reveal</span>
          </Button>
        </div>
      </div>
    </section>
  );
}

export default TextSplitMaskDemo;
