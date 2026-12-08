"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Sparkles, RotateCcw, Sliders, Check, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, SplitText, ScrollTrigger);
}

export interface TextCopyReveal01Props {
  children: React.ReactNode;
  trigger?: "view" | "load" | "scroll";
  animateOnScroll?: boolean;
  scrollStart?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  ease?: string;
  className?: string;
  onComplete?: () => void;
  triggerOnMount?: boolean;
}

/**
 * Universal SplitText Masked Line Copy Reveal Component
 *
 * Spotted on almost every award-winning Awwwards site.
 * Wraps arbitrary React children (single headings, paragraphs, or multi-paragraph blocks),
 * splits them into overflow-clipped lines with automatic text-indent preservation,
 * and choreographs an explosive upward reveal using GSAP's power4.out ease.
 */
export function TextCopyReveal({
  children,
  trigger = "load",
  animateOnScroll = true,
  scrollStart = "top 80%",
  delay = 0,
  duration = 1.0,
  stagger = 0.08,
  ease = "power4.out",
  className = "",
  onComplete,
  triggerOnMount = false,
}: TextCopyReveal01Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const splitRefs = useRef<any[]>([]);

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      // Clean up any existing splits
      splitRefs.current.forEach((sp) => sp?.revert?.());
      splitRefs.current = [];

      let elements: HTMLElement[] = [];
      if (container.hasAttribute("data-copy-wrapper")) {
        elements = Array.from(container.children) as HTMLElement[];
      } else {
        elements = [container];
      }

      const allLines: HTMLElement[] = [];

      elements.forEach((el) => {
        // Create lines split with overflow mask
        const split = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "wui-copy-line++",
          lineThreshold: 0.1,
        });

        splitRefs.current.push(split);

        // Preserve text-indent by transferring it to the first line's padding-left
        if (typeof window !== "undefined") {
          const computed = window.getComputedStyle(el);
          const textIndent = computed.textIndent;
          if (textIndent && textIndent !== "0px" && textIndent !== "0") {
            if (split.lines.length > 0) {
              (split.lines[0] as HTMLElement).style.paddingLeft = textIndent;
            }
            el.style.textIndent = "0";
          }
        }

        allLines.push(...(split.lines as HTMLElement[]));
      });

      // Initial state: shifted 105% down behind mask
      gsap.set(allLines, { y: "105%", willChange: "transform" });

      const animProps: gsap.TweenVars = {
        y: "0%",
        duration,
        stagger,
        ease,
        delay,
        onComplete: () => {
          if (onComplete) onComplete();
        },
      };

      const shouldScroll =
        trigger === "view" || (trigger !== "load" && animateOnScroll && !triggerOnMount);

      if (shouldScroll) {
        gsap.to(allLines, {
          ...animProps,
          scrollTrigger: {
            trigger: container,
            start: scrollStart,
            once: true,
          },
        });
        ScrollTrigger.refresh();
      } else {
        gsap.to(allLines, animProps);
      }

      return () => {
        splitRefs.current.forEach((sp) => sp?.revert?.());
      };
    },
    {
      scope: containerRef,
      dependencies: [trigger, animateOnScroll, delay, duration, stagger, ease, triggerOnMount],
    }
  );

  if (React.Children.count(children) === 1 && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      ref: containerRef,
      className: `${(children as React.ReactElement<any>).props.className || ""} ${className}`.trim(),
    });
  }

  return (
    <div ref={containerRef} data-copy-wrapper="true" className={className}>
      {children}
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export interface TextCopyReveal01DemoProps {
  headline?: string;
  duration?: number;
  stagger?: number;
  delay?: number;
  ease?: string;
  trigger?: "view" | "load" | "scroll";
  displayMode?: "primitive" | "applied";
}

export function TextCopyRevealDemo({
  headline = "We craft identities and digital experiences for the bold.",
  duration = 1.0,
  stagger = 0.08,
  delay = 0,
  ease = "power4.out",
  trigger = "load",
  displayMode = "primitive",
}: TextCopyReveal01DemoProps) {
  const [replayKey, setReplayKey] = useState(0);

  // In applied real-world concept specimen, always animate on scroll / on view
  const effectiveTrigger = displayMode === "applied" ? "view" : trigger;

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full max-w-4xl mx-auto py-8 sm:py-12 px-4 sm:px-6 flex flex-col items-center justify-center select-none space-y-8">
        <div key={`${replayKey}-${headline}-${duration}-${stagger}-${delay}-${ease}-${trigger}`} className="w-full space-y-8">
          {/* Primary Editorial Headline Specimen */}
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={delay}
            ease={ease}
            trigger={trigger}
          >
            <h1 className="font-clash text-3xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight text-foreground leading-[1.08]">
              {headline}
            </h1>
          </TextCopyReveal>

          {/* Indented Sub-Editorial Statement (Demonstrates 25% text-indent preservation) */}
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={delay + 0.15}
            ease={ease}
            trigger={trigger}
          >
            <p className="font-sans text-base sm:text-xl text-muted-foreground leading-relaxed [text-indent:15%] sm:[text-indent:25%]">
              We partner with founders, innovators, and change-makers to shape brands that resonate.
              From first lines of code to global launches, we bring focus, elegance, and intent to every stage.
            </p>
          </TextCopyReveal>

          {/* Multi-paragraph Stagger Block */}
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={delay + 0.3}
            ease={ease}
            trigger={trigger}
            className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-border/50 text-xs sm:text-sm font-sans text-muted-foreground leading-relaxed"
          >
            <p>
              Born from a simple belief: creativity, when wielded with intention, quietly reshapes the world. In an era of fleeting trends, we choose long-form conviction.
            </p>
            <p>
              No templates, no shortcuts. Just honest, critical execution and high-fidelity motion systems built for longevity.
            </p>
          </TextCopyReveal>
        </div>

        {/* Floating Replay Action Pill */}
        <div className="flex items-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReplayKey((k) => k + 1)}
            className="rounded-full font-mono text-xs uppercase tracking-wider gap-2 shadow-md hover:bg-foreground hover:text-background border-border/80"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay SplitText Mask Reveal</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      key={`${replayKey}-${effectiveTrigger}`}
      className="relative w-full bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground select-none overflow-hidden"
    >
      {/* 1. Hero Architectural Takeover with Overlaid Blended Nav & Line Copy Reveal */}
      <section className="relative min-h-screen w-full flex flex-col justify-between p-6 sm:p-12 lg:p-20 overflow-hidden border-b border-border/60">
        {/* Blended / Overlaid Nav on top of Hero (z-30) */}
        <nav className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-6 sm:px-12 sm:py-8 lg:px-20 border-b border-border/20 bg-background/25 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none font-mono text-xs uppercase tracking-widest text-muted-foreground transition-all duration-300">
          <div className="flex items-center gap-6 sm:gap-10">
            <div className="flex items-center gap-2 text-foreground font-bold tracking-wider">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span>GREYLOOM</span>
            </div>

            <div className="hidden sm:flex items-center gap-6 text-[11px] text-muted-foreground/80">
              <span className="hover:text-foreground transition-colors cursor-pointer">Projects</span>
              <span className="hover:text-foreground transition-colors cursor-pointer">About</span>
              <span className="hover:text-foreground transition-colors cursor-pointer">Philosophy</span>
              <span className="hover:text-foreground transition-colors cursor-pointer">Archive</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden md:inline text-[11px] text-muted-foreground/70">STUDIO SOTD // 2026</span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full font-mono text-[11px] uppercase tracking-wider gap-1.5 h-8 px-4 border-border/60 bg-background/50 hover:bg-foreground hover:text-background backdrop-blur-md transition-colors cursor-pointer"
            >
              <span>Let&apos;s talk</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </nav>

        {/* Hero Background Media with Cinematic Atmospheric Gradient */}
        <div className="absolute inset-0 w-full h-full z-0 overflow-hidden pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/greyloom/hero.jpg"
            alt="Greyloom Archival Hero"
            className="w-full h-full object-cover scale-105 transition-transform duration-1000"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/65 to-background/20" />
        </div>

        {/* Top Spacer & Archival Prologue Metadata (below the nav) */}
        <div className="relative z-10 pt-20 sm:pt-24 lg:pt-28 flex items-center justify-between font-mono text-xs text-muted-foreground uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>ARCHIVAL PROLOGUE</span>
          </div>
          <span>VOL. 01 / REVEAL</span>
        </div>

        {/* Centerpiece SplitText Headline */}
        <div className="relative z-10 max-w-5xl my-auto py-10 sm:py-16">
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={0.2}
            trigger={effectiveTrigger}
          >
            <h1 className="font-clash text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-tight text-foreground leading-[1.04]">
              {headline || "We craft identities and experiences for the bold."}
            </h1>
          </TextCopyReveal>
        </div>

        {/* Bottom Metadata Bar */}
        <div className="relative z-10 flex items-center justify-between pt-6 border-t border-border/40 font-mono text-xs text-muted-foreground">
          <span>Scroll to uncover masked typography sequencing</span>
          <span className="font-bold text-foreground">GSAP SPLITTEXT ENGINE</span>
        </div>
      </section>

      {/* 2. About Statement with 25% Text-Indent Preservation */}
      <section className="relative min-h-[70svh] w-full flex flex-col justify-between p-6 sm:p-12 lg:p-20 border-b border-border/60 bg-background">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground pb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          <span>DESIGN &amp; STRATEGY FOR THE VISION-DRIVEN</span>
        </div>

        <div className="my-auto py-12 max-w-6xl">
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={0.1}
            scrollStart="top 85%"
            trigger={effectiveTrigger}
          >
            <h2 className="font-clash text-3xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight text-foreground leading-[1.12] [text-indent:12%] sm:[text-indent:25%]">
              We partner with founders, innovators, and change-makers to shape brands that resonate. From first lines of code to global launches, we bring focus, elegance, and intent to every stage.
            </h2>
          </TextCopyReveal>
        </div>

        <div className="flex items-center justify-between font-mono text-xs text-muted-foreground pt-4 border-t border-border/40">
          <span>Swiss Typographic Intent</span>
          <span>Automatic Indent Preservation</span>
        </div>
      </section>

      {/* 3. Centered Archival Portrait Aperture */}
      <section className="relative w-full py-16 sm:py-24 px-6 sm:px-12 flex justify-center items-center border-b border-border/60 bg-card/40">
        <div className="relative w-full max-w-md sm:max-w-lg aspect-[4/5] rounded-2xl overflow-hidden border border-border/80 shadow-2xl bg-muted group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/greyloom/about.jpg"
            alt="Greyloom Archival Portrait"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />
          <div className="absolute bottom-6 left-6 right-6 font-mono text-xs text-white/90 uppercase tracking-widest">
            PORTRAIT NO. 04 // GREYLOOM ARCHIVES
          </div>
        </div>
      </section>

      {/* 4. Philosophy Statement Line Reveal on Scroll */}
      <section className="relative min-h-[60svh] w-full flex flex-col justify-between p-6 sm:p-12 lg:p-20 bg-background border-b border-border/60">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground pb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
          <span>OUR OPERATING PHILOSOPHY</span>
        </div>

        <div className="my-auto py-12">
          <TextCopyReveal
            duration={duration}
            stagger={stagger}
            delay={0.1}
            scrollStart="top 85%"
            trigger={effectiveTrigger}
          >
            <p className="font-sans text-xl sm:text-3xl lg:text-4xl text-foreground font-light leading-relaxed max-w-5xl">
              We believe in the power of quiet conviction. In work that speaks softly but lingers long. In design as a tool for clarity, not decoration. The best ideas don&apos;t demand attention. They earn it.
            </p>
          </TextCopyReveal>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-border/40 font-mono text-xs text-muted-foreground">
          <span>GREYLOOM STUDIO • 2026 ARCHIVE</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReplayKey((k) => k + 1)}
            className="rounded-full font-mono text-xs uppercase tracking-wider gap-2 shadow-xs cursor-pointer hover:bg-foreground hover:text-background transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay Full Sequence</span>
          </Button>
        </div>
      </section>
    </div>
  );
}

export default TextCopyRevealDemo;
