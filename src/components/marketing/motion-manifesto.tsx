"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Play } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

interface CurvePreset {
  id: string;
  name: string;
  ease: string;
  duration: number;
  note: string;
  svgPath: string;
}

const CURVE_PRESETS: CurvePreset[] = [
  {
    id: "expo",
    name: "Expo Out",
    ease: "expo.out",
    duration: 0.95,
    note: "Immediate departure, long silky deceleration for mask reveals.",
    svgPath: "M 16 144 C 42 144, 54 16, 264 16",
  },
  {
    id: "quart",
    name: "Quart Snap",
    ease: "power4.inOut",
    duration: 0.85,
    note: "Symmetric acceleration for page curtains and layout morphs.",
    svgPath: "M 16 144 C 138 144, 142 16, 264 16",
  },
  {
    id: "overshoot",
    name: "Back Spring",
    ease: "back.out(1.6)",
    duration: 0.8,
    note: "Tactile overshoot built for drawers, pills, and card launches.",
    svgPath: "M 16 144 C 66 144, 118 -8, 264 16",
  },
  {
    id: "lenis",
    name: "Lenis Inertia",
    ease: "power2.out",
    duration: 1.15,
    note: "Damped momentum curve matching our Lenis smooth scroll engine.",
    svgPath: "M 16 144 C 60 88, 134 26, 264 16",
  },
];

const STATEMENT_WORDS =
  "Motion should feel physical, never ornamental. Every WUI block ships with tuned curves and clean teardown.".split(
    " "
  );

interface MotionManifestoProps {
  totalCount: number;
  freeCount: number;
  sectionCount: number;
}

export function MotionManifesto({
  totalCount,
  freeCount,
  sectionCount,
}: MotionManifestoProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const puckRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);
  const [selectedId, setSelectedId] = useState(CURVE_PRESETS[0].id);

  const activePreset =
    CURVE_PRESETS.find((c) => c.id === selectedId) || CURVE_PRESETS[0];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".manifesto-word",
          { opacity: 0.3 },
          {
            opacity: 1,
            stagger: 0.06,
            ease: "none",
            scrollTrigger: {
              trigger: ".manifesto-statement",
              start: "top 82%",
              end: "bottom 52%",
              scrub: 0.6,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const playCurve = (preset: CurvePreset) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    if (puckRef.current) {
      gsap.killTweensOf(puckRef.current);
      gsap.fromTo(
        puckRef.current,
        { xPercent: 0 },
        {
          xPercent: 420,
          duration: preset.duration,
          ease: preset.ease,
        }
      );
    }

    if (dotRef.current) {
      gsap.killTweensOf(dotRef.current);
      gsap.fromTo(
        dotRef.current,
        { attr: { cx: 16, cy: 144 } },
        {
          attr: { cx: 264, cy: 16 },
          duration: preset.duration,
          ease: preset.ease,
        }
      );
    }
  };

  const handleSelectCurve = (preset: CurvePreset) => {
    setSelectedId(preset.id);
    playCurve(preset);
  };

  return (
    <section
      ref={containerRef}
      className="bg-[#0B0B0C] text-[#F4F2ED] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left: Scroll-scrubbed editorial statement + clean metrics */}
          <div className="lg:col-span-6 space-y-12">
            <p className="manifesto-statement text-[22px] sm:text-[26px] font-medium tracking-[-0.02em] leading-[1.38] text-[#F2F2F0] max-w-[36ch]">
              {STATEMENT_WORDS.map((word, idx) => (
                <React.Fragment key={idx}>
                  <span className="manifesto-word inline-block">{word}</span>
                  {idx < STATEMENT_WORDS.length - 1 ? " " : ""}
                </React.Fragment>
              ))}
            </p>

            <div className="grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <p className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.04em] text-[#F2F2F0]">
                  {totalCount}
                </p>
                <p className="mt-1 text-sm text-[#B8B7B3]">Live blocks</p>
              </div>
              <div>
                <p className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.04em] text-[#F2F2F0]">
                  {sectionCount}
                </p>
                <p className="mt-1 text-sm text-[#B8B7B3]">Full scenes</p>
              </div>
              <div>
                <p className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.04em] text-[#F2F2F0]">
                  {freeCount}
                </p>
                <p className="mt-1 text-sm text-[#B8B7B3]">Free forever</p>
              </div>
            </div>
          </div>

          {/* Right: Live Interactive GSAP Easing Instrument */}
          <div className="lg:col-span-6 rounded-2xl bg-[#141416] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#F4F2ED]">
                  Live motion curve lab
                </h2>
                <p className="text-sm text-[#B5B0A6] mt-0.5">
                  Click any curve to fire GSAP physics in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => playCurve(activePreset)}
                className="inline-flex items-center gap-2 rounded-full bg-[#222227] hover:bg-[#2C2C33] px-4 py-2 text-sm font-medium text-[#F4F2ED] transition-[background-color,transform] duration-150 active:scale-[0.97] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Replay</span>
              </button>
            </div>

            {/* Curve Preset Switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CURVE_PRESETS.map((preset) => {
                const isActive = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectCurve(preset)}
                    className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer ${
                      isActive
                        ? "bg-[#F4F2ED] text-[#0B0B0C]"
                        : "bg-[#1C1C20] text-[#CFCBC2] hover:bg-[#25252B] hover:text-white"
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            {/* SVG Graph + Animated GSAP Track */}
            <div className="rounded-xl bg-[#0D0D0F] p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <svg
                  viewBox="0 0 280 160"
                  className="w-full sm:w-56 h-32 shrink-0 overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d="M 16 144 L 264 144"
                    stroke="#242429"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M 16 144 L 16 16"
                    stroke="#242429"
                    strokeWidth="1.5"
                  />
                  <path
                    d={activePreset.svgPath}
                    fill="none"
                    stroke="#E8664A"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <circle
                    ref={dotRef}
                    cx="264"
                    cy="16"
                    r="5.5"
                    fill="#F4F2ED"
                  />
                </svg>

                <div className="space-y-2.5 flex-1">
                  <p className="text-sm text-[#D6D2C9] leading-relaxed">
                    {activePreset.note}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <code className="rounded-lg bg-[#1A1A1E] px-2.5 py-1 font-mono text-sm text-[#F4F2ED]">
                      ease: &quot;{activePreset.ease}&quot;
                    </code>
                    <code className="rounded-lg bg-[#1A1A1E] px-2.5 py-1 font-mono text-sm text-[#CFCBC2]">
                      {activePreset.duration}s
                    </code>
                  </div>
                </div>
              </div>

              {/* Live Motion Shuttle Track */}
              <div className="relative h-12 rounded-full bg-[#17171B] p-1.5 overflow-hidden">
                <div
                  ref={puckRef}
                  className="h-9 w-[19%] rounded-full bg-[#E8664A]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm text-[#A8A39A]">
                All curves sync cleanly with Lenis smooth scroll
              </span>
              <Link
                href="/vault/easings"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F4F2ED] hover:text-[#E8664A] transition-colors"
              >
                <span>Open full lab</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MotionManifesto;
