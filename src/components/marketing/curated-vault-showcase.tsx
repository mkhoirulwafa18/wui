"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface CuratedVaultCard {
  slug: string;
  title: string;
  description: string;
  kind: "primitive" | "section" | "template";
  tier: "free" | "pro";
  engines: string[];
  video: string;
  poster: string;
}

interface CuratedVaultShowcaseProps {
  items: CuratedVaultCard[];
  totalCount: number;
}

type FilterKey = "featured" | "primitive" | "section" | "gsap" | "three";

const FILTERS: { id: FilterKey; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "primitive", label: "Primitives" },
  { id: "section", label: "Full scenes" },
  { id: "gsap", label: "GSAP" },
  { id: "three", label: "Three.js" },
];

function SpecimenCard({
  item,
  featuredWide,
}: {
  item: CuratedVaultCard;
  featuredWide: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleEnter = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;
    const vid = videoRef.current;
    if (vid) {
      vid.play().catch(() => {});
    }
  };

  const handleLeave = () => {
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
      vid.currentTime = 0;
    }
  };

  return (
    <Link
      href={`/vault/${item.slug}`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`vault-card group flex flex-col justify-between rounded-2xl bg-[#DCDAD7] p-4 sm:p-5 transition-[background-color,transform] duration-200 ease-out-expo hover:bg-[#D2CFCA] active:scale-[0.99] ${
        featuredWide ? "md:col-span-2 lg:col-span-2" : "col-span-1"
      }`}
    >
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-[#111113] ${
          featuredWide ? "aspect-[16/9]" : "aspect-[16/10]"
        }`}
      >
        <video
          ref={videoRef}
          src={item.video}
          poster={item.poster}
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover object-top transition-transform duration-500 ease-out-expo group-hover:scale-[1.03]"
        />
      </div>

      <div className="pt-5 space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#121211] group-hover:text-[#9E3520] transition-colors truncate">
            {item.title}
          </h3>
          <span className="shrink-0 text-sm font-medium text-[#4A4946]">
            {item.tier === "pro" ? "Flagship" : "Open Source"}
          </span>
        </div>

        <p className="text-base leading-[1.55] text-[#2F2E2B] line-clamp-2 max-w-[54ch]">
          {item.description}
        </p>
      </div>
    </Link>
  );
}

export function CuratedVaultShowcase({
  items,
  totalCount,
}: CuratedVaultShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("featured");

  const filtered = items.filter((item) => {
    if (activeFilter === "featured") return true;
    if (activeFilter === "primitive") return item.kind === "primitive";
    if (activeFilter === "section")
      return item.kind === "section" || item.kind === "template";
    if (activeFilter === "gsap") return item.engines.includes("gsap");
    if (activeFilter === "three") return item.engines.includes("three");
    return true;
  });

  const visibleItems = filtered.slice(0, activeFilter === "featured" ? 5 : 6);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".vault-card", {
          y: 22,
          duration: 0.65,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 92%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      className="bg-[#E7E6E4] text-[#121211] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 space-y-10">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h2 className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.035em] leading-[1.05] text-[#121211]">
              Curated blocks, ready to ship.
            </h2>
            <p className="text-base leading-[1.6] text-[#2F2E2B] max-w-[52ch]">
              Hover any specimen to preview its loop. Every component installs as a clean single TypeScript file via shadcn CLI.
            </p>
          </div>

          <Link
            href="/vault"
            className="group inline-flex self-start lg:self-auto items-center gap-2 rounded-full bg-[#121211] hover:bg-[#272624] px-6 py-3 text-sm font-semibold text-[#F2F2F0] transition-[background-color,transform] duration-200 ease-out-expo active:scale-[0.97]"
          >
            <span>View all {totalCount} blocks</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter curated blocks"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTERS.map((f) => {
            const isSelected = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveFilter(f.id)}
                className={`rounded-full px-5 py-2.5 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer ${
                  isSelected
                    ? "bg-[#121211] text-[#F2F2F0]"
                    : "bg-[#DCDAD7] text-[#2F2E2B] hover:bg-[#D2CFCA] hover:text-[#121211]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Asymmetric Editorial Gallery Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item, idx) => (
            <SpecimenCard
              key={item.slug}
              item={item}
              featuredWide={activeFilter === "featured" && idx === 0}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default CuratedVaultShowcase;
