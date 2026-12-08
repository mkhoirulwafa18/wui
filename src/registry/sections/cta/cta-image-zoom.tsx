"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Terminal,
  Copy,
  Check,
  Sparkles,
  Maximize2,
  Sliders,
  Layers,
  Compass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface CtaImageZoomProps {
  headline?: string;
  subtitle?: string;
  trigger?: "view" | "load" | "scroll";
  scrollStart?: string;
  once?: boolean;
  className?: string;
}

interface ShowcaseCard {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  image: string;
  aspect: string;
  span: string;
}

const SHOWCASE_CARDS: ShowcaseCard[] = [
  {
    id: "monolith",
    tag: "01 // MONOLITH SLABS",
    title: "Brutalist Concrete Pavilion",
    subtitle: "Tactile architectural volume with razor-sharp light grazing",
    image: "/art/hero-01.webp",
    aspect: "aspect-[16/10] sm:aspect-[16/9] lg:aspect-[21/9]",
    span: "col-span-1 lg:col-span-12",
  },
  {
    id: "kinetic",
    tag: "02 // KINETIC VIEWPORT",
    title: "Masked Kinetic Typography",
    subtitle: "High-inertia line reveals with damped cursor spring tracking",
    image: "/art/hero-02.webp",
    aspect: "aspect-[4/3] sm:aspect-[16/10]",
    span: "col-span-1 lg:col-span-6",
  },
  {
    id: "spatial",
    tag: "03 // SPATIAL GEOMETRY",
    title: "Optical Reflection Shaders",
    subtitle: "Procedural WebGL normal maps and anisotropic clearcoat glaze",
    image: "/art/hero-04.webp",
    aspect: "aspect-[4/3] sm:aspect-[16/10]",
    span: "col-span-1 lg:col-span-6",
  },
];

export function CtaImageZoom({
  headline = "EXPLORE THE MONOLITHS",
  subtitle = "High-craft editorial spatial cards engineered with zero-latency dual-axis aperture hover tracking, responsive Lummi-grade photography, and production-grade WebGL aesthetics.",
  trigger = "load",
  scrollStart = "top 80%",
  once = true,
  className = "",
}: CtaImageZoomProps = {}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const magneticBtnRef = useRef<HTMLDivElement | null>(null);

  const [copied, setCopied] = useState(false);
  const command = "npx shadcn@latest add @wui/cta-image-zoom";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  useGSAP(
    () => {
      const container = containerRef.current;
      if (!container) return;

      // 1. Entrance choreography matching raw.js (fromTo to prevent FOUC)
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        ...(trigger !== "load" && {
          scrollTrigger: {
            trigger: container,
            start: scrollStart,
            once,
          },
        }),
      });

      if (headlineRef.current) {
        tl.fromTo(
          headlineRef.current,
          { opacity: 0, y: 35 },
          {
            opacity: 1,
            y: 0,
            duration: 1.0,
          }
        );
      }

      if (subtitleRef.current) {
        tl.fromTo(
          subtitleRef.current,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
          },
          "-=0.75"
        );
      }

      tl.fromTo(
        ".cta-showcase-card",
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.12,
          duration: 0.9,
        },
        "-=0.6"
      );

      // 2. Interactive aperture image zoom with dual-axis cursor tracking on each card
      const cardElements = container.querySelectorAll<HTMLElement>(".cta-showcase-card");

      cardElements.forEach((card) => {
        const img = card.querySelector<HTMLElement>(".cta-card-image");
        const badge = card.querySelector<HTMLElement>(".cta-card-badge");
        const overlay = card.querySelector<HTMLElement>(".cta-card-overlay");
        const title = card.querySelector<HTMLElement>(".cta-card-title");

        if (!img) return;

        // Damped high-precision quickTo setters for 60fps zero-allocation tracking
        const xToImg = gsap.quickTo(img, "x", { duration: 0.5, ease: "power3.out" });
        const yToImg = gsap.quickTo(img, "y", { duration: 0.5, ease: "power3.out" });
        const rotToImg = gsap.quickTo(img, "rotation", { duration: 0.6, ease: "power3.out" });

        let xToBadge: ((val: number) => void) | null = null;
        let yToBadge: ((val: number) => void) | null = null;

        if (badge) {
          xToBadge = gsap.quickTo(badge, "x", { duration: 0.35, ease: "power3.out" });
          yToBadge = gsap.quickTo(badge, "y", { duration: 0.35, ease: "power3.out" });
        }

        const onMouseEnter = (e: MouseEvent) => {
          gsap.to(img, {
            scale: 1.14,
            duration: 0.75,
            ease: "power3.out",
            overwrite: "auto",
          });

          if (overlay) {
            gsap.to(overlay, {
              opacity: 0.12,
              duration: 0.45,
              ease: "power2.out",
            });
          }

          if (title) {
            gsap.to(title, {
              x: 8,
              duration: 0.4,
              ease: "power3.out",
            });
          }

          if (badge && xToBadge && yToBadge) {
            const rect = card.getBoundingClientRect();
            badge.style.transform = `translate3d(${e.clientX - rect.left}px, ${e.clientY - rect.top}px, 0)`;
            gsap.to(badge, {
              scale: 1,
              opacity: 1,
              duration: 0.35,
              ease: "back.out(1.8)",
              overwrite: "auto",
            });
          }
        };

        const onMouseMove = (e: MouseEvent) => {
          const rect = card.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;

          // Normalized coordinates [-1, 1]
          const normX = (e.clientX - centerX) / (rect.width / 2);
          const normY = (e.clientY - centerY) / (rect.height / 2);

          // Subtle aperture displacement counter to cursor motion
          xToImg(normX * -22);
          yToImg(normY * -22);
          rotToImg(normX * 0.85);

          if (badge && xToBadge && yToBadge) {
            const localX = e.clientX - rect.left;
            const localY = e.clientY - rect.top;
            xToBadge(localX);
            yToBadge(localY);
          }
        };

        const onMouseLeave = () => {
          gsap.to(img, {
            scale: 1.0,
            x: 0,
            y: 0,
            rotation: 0,
            duration: 0.85,
            ease: "power3.out",
            overwrite: "auto",
          });

          if (overlay) {
            gsap.to(overlay, {
              opacity: 0.32,
              duration: 0.5,
              ease: "power2.out",
            });
          }

          if (title) {
            gsap.to(title, {
              x: 0,
              duration: 0.5,
              ease: "power3.out",
            });
          }

          if (badge) {
            gsap.to(badge, {
              scale: 0,
              opacity: 0,
              duration: 0.3,
              ease: "power2.in",
              overwrite: "auto",
            });
          }
        };

        card.addEventListener("mouseenter", onMouseEnter);
        card.addEventListener("mousemove", onMouseMove);
        card.addEventListener("mouseleave", onMouseLeave);
      });

      // 3. Magnetic CTA Button tracking
      const button = magneticBtnRef.current;
      if (button) {
        const xToBtn = gsap.quickTo(button, "x", { duration: 0.4, ease: "power3.out" });
        const yToBtn = gsap.quickTo(button, "y", { duration: 0.4, ease: "power3.out" });

        const handleBtnMove = (e: MouseEvent) => {
          const rect = button.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);

          if (dist < 140) {
            xToBtn((e.clientX - centerX) * 0.32);
            yToBtn((e.clientY - centerY) * 0.32);
          } else {
            xToBtn(0);
            yToBtn(0);
          }
        };

        const handleBtnLeave = () => {
          xToBtn(0);
          yToBtn(0);
        };

        container.addEventListener("mousemove", handleBtnMove);
        button.addEventListener("mouseleave", handleBtnLeave);
      }
    },
    { scope: containerRef, dependencies: [trigger, scrollStart, once] }
  );

  return (
    <section
      ref={containerRef}
      className="relative w-full min-h-screen py-24 sm:py-32 px-4 sm:px-8 lg:px-12 xl:px-16 2xl:px-24 bg-background text-foreground overflow-hidden flex flex-col justify-between selection:bg-primary selection:text-primary-foreground"
    >
      {/* Background Architectural Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.035)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Top Header & Mission Statement */}
      <div className="relative z-10 max-w-[1600px] 2xl:max-w-[1760px] mx-auto w-full mb-16 sm:mb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-border/80">
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="font-mono text-[10px] tracking-widest uppercase rounded-full px-3 py-0.5 border-border/80 bg-muted/30"
              >
                [ 07 // CTA ]
              </Badge>
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
                GSAP APERTURE ZOOM
              </span>
            </div>

            <h1
              ref={headlineRef}
              className="opacity-0 font-serif text-4xl sm:text-6xl lg:text-8xl font-normal tracking-tight uppercase leading-[0.92] text-foreground text-balance"
            >
              Engineered Elegance
            </h1>

            <p
              ref={subtitleRef}
              className="opacity-0 font-mono text-xs sm:text-sm text-muted-foreground uppercase tracking-wider max-w-xl leading-relaxed"
            >
              Next-gen component registry crafted for high-performance marketing and editorial
              experiences. Smooth cursor-anchored image zoom and tactile depth.
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-3 font-mono text-[11px] text-muted-foreground tracking-wider">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span>ALABASTER WHITE & OBSIDIAN INK</span>
            </div>
            <span>60FPS DAMPED QUICKTO PHYSICS</span>
          </div>
        </div>
      </div>

      <noscript>
        <style>{".opacity-0 { opacity: 1 !important; transform: none !important; }"}</style>
      </noscript>

      {/* Main Interactive Showcase Cards Grid */}
      <div className="relative z-10 max-w-[1600px] 2xl:max-w-[1760px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mb-20 sm:mb-28">
        {SHOWCASE_CARDS.map((card) => (
          <div
            key={card.id}
            className={`opacity-0 cta-showcase-card relative rounded-2xl overflow-hidden border border-border/80 bg-card group cursor-pointer shadow-xs hover:border-foreground/30 transition-colors duration-500 ${card.span}`}
          >
            {/* Aspect Ratio Container with Overflow Clip */}
            <div className={`relative w-full ${card.aspect} overflow-hidden`}>
              {/* Scaled/Parallax Image Canvas */}
              <div className="cta-card-image absolute inset-[-5%] w-[110%] h-[110%] will-change-transform">
                <img
                  src={card.image}
                  alt={card.title}
                  loading="eager"
                  className="absolute inset-0 w-full h-full object-cover object-center filter contrast-[105%] brightness-[96%]"
                />
              </div>

              {/* Tint Overlay */}
              <div className="cta-card-overlay absolute inset-0 bg-background/35 backdrop-blur-[0.5px] transition-colors pointer-events-none" />

              {/* Card Metadata Top Badge */}
              <div className="absolute top-5 left-5 right-5 flex items-center justify-between pointer-events-none z-10">
                <span className="font-mono text-[10px] tracking-widest uppercase px-2.5 py-1 rounded-full bg-background/85 backdrop-blur-md border border-border text-foreground font-semibold">
                  {card.tag}
                </span>
                <div className="w-8 h-8 rounded-full bg-background/85 backdrop-blur-md border border-border flex items-center justify-center text-foreground group-hover:scale-110 transition-transform">
                  <Maximize2 className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Card Title & Description Overlay */}
              <div className="absolute bottom-5 left-5 right-5 p-4 sm:p-6 rounded-xl bg-background/90 backdrop-blur-xl border border-border/70 z-10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <h2 className="cta-card-title font-serif text-xl sm:text-2xl lg:text-3xl font-medium tracking-tight text-foreground transition-transform">
                      {card.title}
                    </h2>
                    <p className="font-mono text-[11px] sm:text-xs text-muted-foreground tracking-wider">
                      {card.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 sm:pt-0">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-foreground font-semibold">
                      EXPLORE ARCHIVE
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-foreground group-hover:translate-x-1.5 transition-transform" />
                  </div>
                </div>
              </div>

              {/* Floating Dynamic Cursor Pill Follower */}
              <div
                className="cta-card-badge pointer-events-none absolute top-0 left-0 -ml-14 -mt-5 z-30 scale-0 opacity-0 px-3.5 py-1.5 rounded-full bg-foreground text-background font-mono text-[10px] font-semibold uppercase tracking-widest shadow-2xl flex items-center gap-1.5"
                style={{ willChange: "transform" }}
              >
                <span>OPEN</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Conversion Deck & CLI Installer */}
      <div className="relative z-10 max-w-[1600px] 2xl:max-w-[1760px] mx-auto w-full pt-10 border-t border-border/80">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
          {/* CLI One-Click Copy */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground whitespace-nowrap">
              INSTALL SECTION
            </span>
            <div className="relative flex items-center justify-between gap-4 px-4 py-2.5 rounded-full border border-border bg-card/80 backdrop-blur-md w-full sm:w-auto min-w-[320px]">
              <div className="flex items-center gap-2.5 font-mono text-xs text-foreground truncate">
                <Terminal className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="truncate">{command}</span>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                aria-label="Copy command"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-primary" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Magnetic CTA Trigger Button */}
          <div ref={magneticBtnRef} className="w-full sm:w-auto">
            <Button
              size="lg"
              className="w-full sm:w-auto h-12 px-8 rounded-full font-mono text-xs uppercase tracking-widest bg-foreground text-background hover:bg-foreground/90 gap-2 shadow-lg cursor-pointer"
              asChild
            >
              <Link href="/blocks">
                <span>View All 15 Registry Blocks</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Technical Specification Footer */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[10px] text-muted-foreground tracking-widest uppercase">
          <div className="flex items-center gap-3">
            <span>LEVEL 2 COMPLEXITY</span>
            <span>•</span>
            <span>GSAP 3 QUICKTO</span>
            <span>•</span>
            <span>ALABASTER PALETTE</span>
          </div>
          <div>100% SELF-CONTAINED SINGLE FILE ARCHITECTURE</div>
        </div>
      </div>
    </section>
  );
}

export default CtaImageZoom;
