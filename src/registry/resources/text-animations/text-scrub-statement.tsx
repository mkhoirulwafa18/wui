"use client";

import React, { useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface TextScrubStatementProps {
  /** Small serif eyebrow above the display statement */
  eyebrow?: string;
  /** First italic accent sentence */
  leadSentence?: string;
  /** Main body sentence revealed word-by-word on scroll */
  revealSentence?: string;
  /** Optional supporting caption underneath */
  caption?: string;
  /** Accent color for eyebrow and lead sentence */
  accentColor?: string;
  /** Initial word opacity before scroll reveal (0.05 - 0.5) */
  baseOpacity?: number;
  className?: string;
}

export function TextScrubStatement({
  eyebrow = "Why Wafastarz",
  leadSentence = "Beyond static screens.",
  revealSentence = "We shape optical light, weighted motion, and digital craft built to endure.",
  caption = "Unifying real-time shaders, inertial scroll choreography, and disciplined editorial typography.",
  accentColor = "#C84B24",
  baseOpacity = 0.15,
  className = "",
}: TextScrubStatementProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => revealSentence.trim().split(/\s+/), [revealSentence]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const wordNodes = containerRef.current?.querySelectorAll(".wui-scrub-word");
        if (!wordNodes?.length) return;
        gsap.fromTo(
          wordNodes,
          { opacity: baseOpacity },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 82%",
              end: "bottom 48%",
              scrub: 1.1,
            },
          }
        );
      });
    },
    { scope: containerRef, dependencies: [baseOpacity, revealSentence] }
  );

  return (
    <div ref={containerRef} className={`text-center max-w-4xl mx-auto px-6 ${className}`}>
      {eyebrow && (
        <p
          className="text-sm sm:text-base uppercase tracking-[0.06em] mb-6"
          style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
        >
          {eyebrow}
        </p>
      )}

      <h2
        aria-label={`${leadSentence} ${revealSentence}`}
        className="text-[clamp(2.2rem,5vw,4.5rem)] leading-[1.06] tracking-[-0.03em] font-normal text-foreground"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        <span aria-hidden="true" className="block italic" style={{ color: accentColor }}>
          {leadSentence}
        </span>
        <span aria-hidden="true" className="inline">
          {words.map((word, idx) => (
            <React.Fragment key={`${word}-${idx}`}>
              <span className="wui-scrub-word inline-block will-change-[opacity]">
                {word}
              </span>
              {idx < words.length - 1 ? " " : ""}
            </React.Fragment>
          ))}
        </span>
      </h2>

      {caption && (
        <p className="mt-8 mx-auto max-w-[38ch] text-xs uppercase tracking-[0.09em] leading-[1.6] text-muted-foreground font-medium">
          {caption}
        </p>
      )}
    </div>
  );
}

export default TextScrubStatement;

/**
 * Interactive Specimen Viewport
 */
export function TextScrubStatementDemo(props: TextScrubStatementProps) {
  return (
    <div className="w-full py-20">
      <TextScrubStatement {...props} />
    </div>
  );
}
