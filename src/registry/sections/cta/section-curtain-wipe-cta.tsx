"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface SectionCurtainWipeCtaProps {
  /** Primary portrait before the curtain wipe */
  primaryImage?: string;
  /** Secondary portrait revealed underneath after the curtain wipe */
  secondaryImage?: string;
  /** Subtitle line between portrait and headline */
  eyebrow?: string;
  /** First line of giant italic display headline */
  headlineTop?: string;
  /** Second line of giant italic display headline */
  headlineBottom?: string;
  /** Color of the vertical wiping curtain */
  curtainColor?: string;
  className?: string;
}

const SATELLITE_PLATES = [
  { src: "/art/hero-01.webp", pos: "left-[6%] top-[34%] w-28 lg:w-36" },
  { src: "/art/hero-05.webp", pos: "right-[7%] top-[22%] w-28 lg:w-36" },
  { src: "/art/hero-02.webp", pos: "left-[12%] top-[68%] w-24 lg:w-32" },
  { src: "/art/hero-04.webp", pos: "right-[10%] top-[62%] w-24 lg:w-32" },
];

export function SectionCurtainWipeCta({
  primaryImage = "/art/wonjyou/slide-1.jpg",
  secondaryImage = "/art/wonjyou/slide-2.jpg",
  eyebrow = "Jakarta · Tokyo · Zurich",
  headlineTop = "BUILD WHAT",
  headlineBottom = "ENDURES",
  curtainColor = "#C84B24",
  className = "",
}: SectionCurtainWipeCtaProps) {
  const wrapRef = useRef<HTMLElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const secondRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });

        tl.fromTo(
          wipeRef.current,
          { yPercent: 105 },
          { yPercent: -105, duration: 1, ease: "power2.inOut" },
          0.1
        ).fromTo(
          secondRef.current,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.65, ease: "power2.inOut" },
          0.26
        );

        const satellites = wrapRef.current?.querySelectorAll(".wui-curtain-sat");
        satellites?.forEach((sat, idx) => {
          gsap.fromTo(
            sat,
            { yPercent: 85 + idx * 30 },
            {
              yPercent: -135 - idx * 20,
              ease: "none",
              scrollTrigger: {
                trigger: wrapRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );
        });
      });
    },
    { scope: wrapRef }
  );

  return (
    <section
      ref={wrapRef}
      className={`relative w-full h-[200svh] bg-background text-foreground ${className}`}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto"
        >
          {SATELLITE_PLATES.map((sat, idx) => (
            <div
              key={idx}
              className={`wui-curtain-sat absolute aspect-[4/5] overflow-hidden shadow-xl ${sat.pos}`}
            >
              <img src={sat.src} alt="" className="w-full h-full object-cover" loading="lazy" />
            </div>
          ))}
        </div>

        <div className="relative z-10 w-[210px] sm:w-[250px] lg:w-[280px] aspect-[4/5] overflow-hidden shadow-2xl bg-[#141413]">
          <img
            src={primaryImage}
            alt="Primary editorial plate"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div
            ref={secondRef}
            className="absolute inset-0"
            style={{ clipPath: "inset(100% 0% 0% 0%)" }}
          >
            <img
              src={secondaryImage}
              alt="Revealed editorial plate"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div
            ref={wipeRef}
            aria-hidden="true"
            style={{ backgroundColor: curtainColor }}
            className="absolute inset-0 will-change-transform"
          />
        </div>

        <p
          className="relative z-10 mt-5 text-xs sm:text-sm uppercase tracking-[0.08em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif", color: curtainColor }}
        >
          {eyebrow}
        </p>

        <h2
          className="relative z-10 mt-2 italic uppercase text-center text-[clamp(2.8rem,7vw,6.2rem)] leading-[0.88] tracking-[-0.04em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">{headlineTop}</span>
          <span className="block">{headlineBottom}</span>
        </h2>
      </div>
    </section>
  );
}

export default SectionCurtainWipeCta;
