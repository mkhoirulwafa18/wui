"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface HeroSpecimen {
  slug: string;
  label: string;
  title: string;
  engineLabel: string;
  video: string;
  poster: string;
}

interface AwwwardsHeroProps {
  totalCount: number;
  specimens: HeroSpecimen[];
}

export function AwwwardsHero({ totalCount, specimens }: AwwwardsHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageFrameRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const magneticBtnRef = useRef<HTMLAnchorElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const active = specimens[activeIndex] || specimens[0];
  const cliCommand = `npx shadcn add @wui/${active.slug}`;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // GSAP Entrance, Scroll Parallax, and Magnetic CTA (strictly motion-safe)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

        tl.from(".hero-line-inner", {
          yPercent: 108,
          duration: 1.05,
          stagger: 0.1,
        })
          .from(
            ".hero-fade-up",
            {
              y: 22,
              opacity: 0,
              duration: 0.85,
              stagger: 0.08,
            },
            "-=0.72"
          )
          .from(
            stageFrameRef.current,
            {
              y: 28,
              opacity: 0,
              scale: 0.97,
              duration: 1.0,
            },
            "-=0.78"
          );

        if (stageFrameRef.current && sectionRef.current) {
          gsap.to(stageFrameRef.current, {
            yPercent: -5,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.9,
            },
          });
        }

        // 60fps zero-allocation magnetic pull on primary CTA
        const btn = magneticBtnRef.current;
        if (btn && window.matchMedia("(pointer: fine)").matches) {
          const xTo = gsap.quickTo(btn, "x", {
            duration: 0.45,
            ease: "power3.out",
          });
          const yTo = gsap.quickTo(btn, "y", {
            duration: 0.45,
            ease: "power3.out",
          });

          const onMove = (e: MouseEvent) => {
            const rect = btn.getBoundingClientRect();
            const relX = e.clientX - (rect.left + rect.width / 2);
            const relY = e.clientY - (rect.top + rect.height / 2);
            xTo(relX * 0.18);
            yTo(relY * 0.22);
          };

          const onLeave = () => {
            xTo(0);
            yTo(0);
          };

          btn.addEventListener("mousemove", onMove);
          btn.addEventListener("mouseleave", onLeave);

          return () => {
            btn.removeEventListener("mousemove", onMove);
            btn.removeEventListener("mouseleave", onLeave);
          };
        }
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Smooth GSAP clip-path curtain reveal when switching specimens
  const handleSelectSpecimen = (idx: number) => {
    if (idx === activeIndex) return;
    setActiveIndex(idx);
    if (!reducedMotion && curtainRef.current) {
      gsap.fromTo(
        curtainRef.current,
        { clipPath: "inset(0% 0% 100% 0%)", scale: 1.04 },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          scale: 1,
          duration: 0.65,
          ease: "power3.out",
          overwrite: "auto",
        }
      );
    }
  };

  const handleCopyCli = () => {
    navigator.clipboard.writeText(cliCommand).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#0B0B0C] text-[#F2F2F0] pt-24 sm:pt-28 pb-16 lg:pb-24"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 space-y-8 lg:space-y-10">
        {/* Monumental Display Headline leading the first viewport */}
        <h1 className="font-display-sans text-[clamp(2.65rem,6.2vw,5.65rem)] font-bold tracking-[-0.045em] leading-[0.96] text-[#F2F2F0]">
          <span className="block overflow-hidden pb-1.5">
            <span className="hero-line-inner block">
              Motion built for creative devs.
            </span>
          </span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT EDITORIAL COLUMN */}
          <div className="lg:col-span-4 space-y-6 lg:pt-2">
            <p className="hero-fade-up text-base leading-[1.6] text-[#D0CFCB] max-w-[38ch]">
              Single-file React blocks powered by GSAP, Three.js, and Lenis.
              Drop straight into Next.js and Tailwind with zero runtime lock-in.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="hero-fade-up flex flex-wrap items-center gap-3 pt-1">
              <Link
                ref={magneticBtnRef}
                href="/vault"
                className="group relative inline-flex h-12 items-center justify-center overflow-hidden rounded-full bg-[#C84B31] px-7 text-sm font-semibold text-white transition-[background-color,transform] duration-200 ease-out-expo hover:bg-[#B23F27] active:scale-[0.97]"
              >
                <span className="flex items-center gap-2 transition-transform duration-300 ease-out-expo group-hover:-translate-y-9">
                  <span>Explore {totalCount} blocks</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
                <span
                  aria-hidden="true"
                  className="absolute flex items-center gap-2 translate-y-9 transition-transform duration-300 ease-out-expo group-hover:translate-y-0"
                >
                  <span>Enter the vault</span>
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/studio"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#18181B] px-6 text-sm font-medium text-[#F2F2F0] transition-[background-color,transform] duration-200 ease-out-expo hover:bg-[#232328] active:scale-[0.97]"
              >
                <span>Page Studio</span>
                <ArrowUpRight className="h-4 w-4 text-[#B5B4B0]" />
              </Link>
            </div>

            {/* Live Copyable CLI Snippet */}
            <div className="hero-fade-up pt-1">
              <button
                type="button"
                onClick={handleCopyCli}
                aria-label={`Copy install command for ${active.title}`}
                className="group inline-flex max-w-full items-center gap-3 rounded-xl bg-[#141416] hover:bg-[#1B1B1F] px-4 py-3 text-left transition-[background-color,transform] duration-200 ease-out-expo active:scale-[0.98] cursor-pointer"
              >
                <code className="font-mono text-sm text-[#E4E3DF] truncate">
                  {cliCommand}
                </code>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#222227] text-[#F2F2F0]">
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#58D68D]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#B5B4B0] group-hover:text-white transition-colors" />
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* RIGHT EXPANSIVE CINEMA SPECIMEN STAGE */}
          <div ref={stageFrameRef} className="lg:col-span-8 space-y-3.5">
            <div className="overflow-hidden rounded-2xl bg-[#141416]">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0D0D0F]">
                <div ref={curtainRef} className="relative h-full w-full">
                  {reducedMotion ? (
                    <img
                      src={active.poster}
                      alt={active.title}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <video
                      key={active.slug}
                      src={active.video}
                      poster={active.poster}
                      muted
                      loop
                      playsInline
                      autoPlay
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </div>
              </div>

              {/* Dedicated non-overlapping stage metadata bar */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 bg-[#141416]">
                <div className="min-w-0">
                  <p className="text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F0] truncate">
                    {active.title}
                  </p>
                  <p className="text-sm text-[#B8B7B3]">{active.engineLabel}</p>
                </div>

                <Link
                  href={`/vault/${active.slug}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F2F2F0] px-4 py-2 text-sm font-semibold text-[#0B0B0C] transition-[background-color,transform] duration-200 ease-out-expo hover:bg-white active:scale-[0.97]"
                >
                  <span>Inspect</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Interactive 4-Specimen Selector Rail */}
            <div
              role="tablist"
              aria-label="Featured motion specimens"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
            >
              {specimens.map((spec, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={spec.slug}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectSpecimen(idx)}
                    className={`relative rounded-xl px-4 py-3 text-left transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.98] cursor-pointer ${
                      isActive
                        ? "bg-[#1C1C20] text-[#F4F2ED]"
                        : "bg-[#131315] text-[#A8A39A] hover:bg-[#19191D] hover:text-[#F4F2ED]"
                    }`}
                  >
                    <span className="block text-sm font-medium truncate">
                      {spec.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mt-2 block h-[2px] rounded-full transition-all duration-300 ease-out-expo ${
                        isActive ? "w-full bg-[#E8664A]" : "w-6 bg-[#2A2A30]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AwwwardsHero;
