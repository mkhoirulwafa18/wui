"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface FlipPillarItem {
  label: string;
  hoverLabel: string;
  detail: string;
  image: string;
  hoverImage: string;
  elevated?: boolean;
}

export interface SectionFlipPillarsProps {
  eyebrow?: string;
  leadSentence?: string;
  headline?: string;
  accentColor?: string;
  pillars?: FlipPillarItem[];
  className?: string;
}

const DEFAULT_PILLARS: FlipPillarItem[] = [
  {
    label: "Optical",
    hoverLabel: "WebGL2 Prism",
    detail: "Real-time light refraction",
    image: "/art/hero-07.webp",
    hoverImage: "/art/hero-02.webp",
    elevated: false,
  },
  {
    label: "Kinetic",
    hoverLabel: "Weighted Motion",
    detail: "Inertial scroll choreography",
    image: "/art/hero-05.webp",
    hoverImage: "/art/hero-01.webp",
    elevated: true,
  },
  {
    label: "Spatial",
    hoverLabel: "Bespoke Systems",
    detail: "Architectural web craft",
    image: "/art/hero-08.webp",
    hoverImage: "/art/hero-04.webp",
    elevated: false,
  },
];

export function SectionFlipPillars({
  eyebrow = "Why Wafastarz",
  leadSentence = "Beyond static screens.",
  headline = "We shape optical light, weighted motion, and digital craft built to endure.",
  accentColor = "#C84B24",
  pillars = DEFAULT_PILLARS,
  className = "",
}: SectionFlipPillarsProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".wui-flip-center",
          { y: 36 },
          {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className={`w-full py-24 sm:py-32 bg-background text-foreground ${className}`}
    >
      <div className="max-w-4xl mx-auto px-6 text-center">
        <p
          className="text-sm sm:text-base uppercase tracking-[0.06em] mb-5"
          style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
        >
          {eyebrow}
        </p>
        <h2
          className="text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[1.06] tracking-[-0.03em] font-normal"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block italic" style={{ color: accentColor }}>
            {leadSentence}
          </span>
          <span>{headline}</span>
        </h2>
      </div>

      <div className="mt-16 sm:mt-24 max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {pillars.map((pillar) => (
          <article
            key={pillar.label}
            className={`group relative grid grid-cols-2 overflow-hidden bg-[#141413] text-[#F6F3EC] shadow-xl ${
              pillar.elevated ? "wui-flip-center md:-mt-10" : ""
            }`}
            style={{ perspective: "900px" }}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-neutral-900">
              <img
                src={pillar.image}
                alt={pillar.label}
                className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:opacity-0"
                loading="lazy"
              />
              <img
                src={pillar.hoverImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-100"
                loading="lazy"
              />
            </div>

            <div className="relative flex flex-col items-center justify-center p-5 text-center overflow-hidden">
              <div
                aria-hidden="true"
                style={{ backgroundColor: accentColor }}
                className="absolute inset-0 origin-bottom transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:rotateX(90deg)] group-hover:[transform:rotateX(0deg)]"
              />

              <div
                className="relative z-10 h-9 overflow-hidden text-xl sm:text-2xl uppercase leading-9 tracking-[0.01em]"
                style={{ fontFamily: "var(--font-instrument-serif), serif" }}
              >
                <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                  {pillar.label}
                </span>
                <span
                  aria-hidden="true"
                  className="block italic transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
                >
                  {pillar.hoverLabel}
                </span>
              </div>

              <span className="relative z-10 mt-2 text-[10px] uppercase tracking-[0.1em] opacity-65 group-hover:opacity-100 transition-opacity">
                {pillar.detail}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default SectionFlipPillars;
