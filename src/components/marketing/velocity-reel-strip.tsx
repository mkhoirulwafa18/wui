"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface ReelStripItem {
  slug: string;
  title: string;
  categoryLabel: string;
  poster: string;
}

interface VelocityReelStripProps {
  items: ReelStripItem[];
}

export function VelocityReelStrip({ items }: VelocityReelStripProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackTopRef = useRef<HTMLDivElement | null>(null);
  const trackBottomRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<ReelStripItem | null>(null);

  const half = Math.ceil(items.length / 2);
  const topRow = items.slice(0, half);
  const bottomRow = items.slice(half);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (!sectionRef.current || !trackTopRef.current || !trackBottomRef.current) {
          return;
        }

        const skewTop = gsap.quickTo(trackTopRef.current, "skewX", {
          duration: 0.45,
          ease: "power3.out",
        });
        const skewBottom = gsap.quickTo(trackBottomRef.current, "skewX", {
          duration: 0.45,
          ease: "power3.out",
        });

        gsap.to(trackTopRef.current, {
          xPercent: -14,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.9,
            onUpdate: (self) => {
              const v = gsap.utils.clamp(-4, 4, self.getVelocity() / 460);
              skewTop(-v);
              skewBottom(v);
            },
          },
        });

        gsap.fromTo(
          trackBottomRef.current,
          { xPercent: -14 },
          {
            xPercent: 0,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.9,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="bg-[#0B0B0C] text-[#F2F2F0] py-20 lg:py-28 overflow-hidden"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <h2 className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.035em] leading-[1.05] text-[#F2F2F0]">
            Built for editorial range.
          </h2>
          <p className="text-base leading-[1.6] text-[#D0CFCB] max-w-[52ch]">
            Keep a block in its bespoke original art direction or switch cleanly across five curated palettes.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <span className="text-sm text-[#B8B7B3]">
            {hovered
              ? `${hovered.title} — ${hovered.categoryLabel}`
              : "Hover any frame to inspect"}
          </span>
          <Link
            href="/vault"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2F2F0] hover:text-[#E8664A] transition-colors"
          >
            <span>Open archive</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Pure visual velocity-coupled filmstrips (zero edge-clipped text) */}
      <div className="space-y-5">
        <div
          ref={trackTopRef}
          className="flex gap-5 pl-6 lg:pl-10 w-max will-change-transform"
        >
          {topRow.map((item) => (
            <Link
              key={item.slug}
              href={`/vault/${item.slug}`}
              aria-label={`Inspect ${item.title}`}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              className="group relative w-[280px] sm:w-[350px] lg:w-[400px] shrink-0 overflow-hidden rounded-2xl bg-[#141416] p-2.5 transition-colors duration-200 hover:bg-[#1E1E22]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#0D0D0F]">
                <img
                  src={item.poster}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-out-expo group-hover:scale-[1.04]"
                />
              </div>
            </Link>
          ))}
        </div>

        <div
          ref={trackBottomRef}
          className="flex gap-5 pl-6 lg:pl-10 w-max will-change-transform"
        >
          {bottomRow.map((item) => (
            <Link
              key={item.slug}
              href={`/vault/${item.slug}`}
              aria-label={`Inspect ${item.title}`}
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              className="group relative w-[280px] sm:w-[350px] lg:w-[400px] shrink-0 overflow-hidden rounded-2xl bg-[#141416] p-2.5 transition-colors duration-200 hover:bg-[#1E1E22]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#0D0D0F]">
                <img
                  src={item.poster}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-out-expo group-hover:scale-[1.04]"
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default VelocityReelStrip;
