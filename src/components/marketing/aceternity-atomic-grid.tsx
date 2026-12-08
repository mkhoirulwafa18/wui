"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ArrowRight, Sliders, Sparkles, ExternalLink, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface AtomicPrimitiveItem {
  slug: string;
  title: string;
  category: string;
  description: string;
  video: string;
  poster: string;
  tier: "free" | "pro";
  engine: string;
  propsCount: number;
  highlightProps: string[];
}

const ATOMIC_PRIMITIVES: AtomicPrimitiveItem[] = [
  {
    slug: "button-rollup",
    title: "Dual Roll-Up Magnetic Button",
    category: "Buttons & Links",
    description: "Signature typography roll-up with physics-damped magnetic pointer attraction.",
    video: "/previews/button-rollup/preview.webm",
    poster: "/previews/button-rollup/poster.webp",
    tier: "free",
    engine: "Motion",
    propsCount: 4,
    highlightProps: ["text", "hoverText", "magneticStrength", "speed"],
  },
  {
    slug: "hover-pixel-mosaic",
    title: "Interactive Pixel Mosaic",
    category: "Cursor & Hover",
    description: "High-density micro-cell illumination trail mosaic with neon decay states and reactive color themes.",
    video: "/previews/hover-pixel-mosaic/preview.webm",
    poster: "/previews/hover-pixel-mosaic/poster.webp",
    tier: "pro",
    engine: "React State",
    propsCount: 6,
    highlightProps: ["rows", "cols", "decayMs", "colorScheme"],
  },
  {
    slug: "hover-pixel-mosaic",
    title: "Pixel Mosaic Reveal Matrix",
    category: "Cursor & Hover",
    description: "150-cell SVG grid revealing high-contrast architectural imagery with inertia fade.",
    video: "/previews/hover-pixel-mosaic/preview.webm",
    poster: "/previews/hover-pixel-mosaic/poster.webp",
    tier: "pro",
    engine: "GSAP 3",
    propsCount: 5,
    highlightProps: ["columns", "rows", "decayTime", "glowColor"],
  },
  {
    slug: "text-split-mask",
    title: "SplitText Masked Headline Reveal",
    category: "Text Animations",
    description: "Masked character line roll with staggered momentum and high-contrast color shifting.",
    video: "/previews/text-split-mask/preview.webm",
    poster: "/previews/text-split-mask/poster.webp",
    tier: "free",
    engine: "GSAP 3",
    propsCount: 4,
    highlightProps: ["stagger", "ease", "autoSplit", "maskLines"],
  },
  {
    slug: "marquee-velocity",
    title: "Scroll Velocity Marquee Ticker",
    category: "Sliders & Marquees",
    description: "Scroll velocity coupled infinite loop with dynamic skew and seamless loop wrap.",
    video: "/previews/marquee-velocity/preview.webm",
    poster: "/previews/marquee-velocity/poster.webp",
    tier: "free",
    engine: "GSAP ScrollTrigger",
    propsCount: 4,
    highlightProps: ["baseSpeed", "velocityMultiplier", "skewMax"],
  },
  {
    slug: "preloader-curtain",
    title: "Curtain Preloader 000% to 100%",
    category: "Loaders & Intros",
    description: "Numeric counter with exponential easing followed by a staggered 5-column curtain collapse.",
    video: "/previews/preloader-curtain/preview.webm",
    poster: "/previews/preloader-curtain/poster.webp",
    tier: "pro",
    engine: "GSAP 3",
    propsCount: 3,
    highlightProps: ["duration", "columns", "exitEase"],
  },
];

export function AceternityAtomicGrid() {
  return (
    <section className="relative py-20 sm:py-28 bg-[#F8F6F0] text-stone-900 border-b border-stone-200/80">
      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-stone-500 bg-stone-200/60 rounded-full px-3 py-1">
              <span>// 03 ATOMIC PRIMITIVES</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
              Copy, Paste, Ship. Atomic Resources.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 max-w-xl">
              Clean, single-file TypeScript primitives. Drop directly into your Next.js project with zero configuration hell.
            </p>
          </div>

          <Link
            href="/vault"
            className="group inline-flex items-center gap-2 text-xs font-mono font-semibold text-stone-900 hover:text-[#1B4D3E] transition-colors"
          >
            <span>View all in The Vault</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* 3-Column Aceternity-Style Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ATOMIC_PRIMITIVES.map((item) => (
            <div
              key={item.slug}
              className="group relative flex flex-col rounded-3xl border border-stone-200/80 bg-white/90 p-4 shadow-sm hover:shadow-xl hover:border-stone-900/25 transition-all duration-300 backdrop-blur-md"
            >
              {/* Media Stage */}
              <div className="relative aspect-16/10 w-full rounded-2xl overflow-hidden bg-stone-950 mb-4">
                <video
                  src={item.video}
                  poster={item.poster}
                  muted
                  loop
                  playsInline
                  autoPlay
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-104 opacity-90 group-hover:opacity-100"
                />

                {/* Badges on Video */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
                  <span
                    className={`font-mono text-[9px] uppercase px-2 py-0.5 rounded-full font-bold shadow-xs ${
                      item.tier === "pro"
                        ? "bg-amber-500/90 text-stone-950"
                        : "bg-emerald-600 text-white"
                    }`}
                  >
                    {item.tier === "pro" ? "PRO" : "FREE"}
                  </span>

                  <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-stone-200 border border-white/10">
                    {item.engine}
                  </span>
                </div>

                {/* Props Pill bottom overlay */}
                <div className="absolute bottom-3 left-3 pointer-events-none">
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] px-2 py-0.5 rounded-full bg-stone-900/80 text-stone-200 backdrop-blur-md border border-white/10">
                    <span>🎛️ {item.propsCount} Props</span>
                  </span>
                </div>
              </div>

              {/* Card Meta Content */}
              <div className="flex-1 flex flex-col justify-between space-y-3 px-1">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-400 mb-1">
                    <span>{item.category}</span>
                    <span>1 file • TSX</span>
                  </div>
                  <h3 className="text-base font-bold text-stone-900 group-hover:text-[#1B4D3E] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Parameter Tag Strip */}
                <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-1">
                  {item.highlightProps.map((p) => (
                    <span
                      key={p}
                      className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600"
                    >
                      {p}
                    </span>
                  ))}
                </div>

                {/* Footer Link Button */}
                <div className="pt-2 flex items-center justify-between">
                  <Link
                    href={`/vault/${item.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-stone-900 group-hover:text-[#1B4D3E] transition-colors"
                  >
                    <span>View in Vault</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>

                  <Link
                    href={`/view/${item.slug}`}
                    target="_blank"
                    className="p-1 text-stone-400 hover:text-stone-900 transition-colors"
                    title="Open Isolated Stage"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default AceternityAtomicGrid;
