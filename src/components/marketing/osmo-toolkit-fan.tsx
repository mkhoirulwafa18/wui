"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Layers,
  Code2,
  Sliders,
  CheckCircle2,
} from "lucide-react";

interface FanCategoryData {
  id: string;
  label: string;
  count: number;
  leftCard: {
    title: string;
    categoryTag: string;
    description: string;
    video: string;
    poster: string;
    href: string;
    badge: string;
  };
  centerCard: {
    title: string;
    subtitle: string;
    description: string;
    video: string;
    poster: string;
    href: string;
    propsCount: number;
    engine: string;
  };
  rightCard: {
    title: string;
    subtitle: string;
    description: string;
    recipePillars: string[];
    href: string;
    badge: string;
  };
}

const CATEGORIES_DATA: FanCategoryData[] = [
  {
    id: "all",
    label: "The Vault",
    count: 24,
    leftCard: {
      title: "Dual Roll-Up Magnetic",
      categoryTag: "Buttons & Links",
      description: "Physics-damped magnetic pull with zero-allocation quickTo pointer tracking.",
      video: "/previews/button-rollup/preview.webm",
      poster: "/previews/button-rollup/poster.webp",
      href: "/vault/button-rollup",
      badge: "Free Resource",
    },
    centerCard: {
      title: "Archival Disc Showcase",
      subtitle: "Flagship Composed Scene",
      description: "Interactive 3D carousel with PMREM studio reflection, dancing scribble ribbon & velocity physics.",
      video: "/previews/hero-vinyl-showcase/preview.webm",
      poster: "/previews/hero-vinyl-showcase/poster.webp",
      href: "/vault/hero-vinyl-showcase",
      propsCount: 6,
      engine: "Three.js + GSAP",
    },
    rightCard: {
      title: "Page Studio & Recipes",
      subtitle: "Multi-Scene Visual Builder",
      description: "Assemble full landing pages in /studio, toggle 5 curated palettes, and copy a single shadcn CLI command.",
      recipePillars: ["100% Decomposed Ingredients", "5 Semantic Color Themes", "Single-Command CLI Export"],
      href: "/studio",
      badge: "Pro All-Access",
    },
  },
  {
    id: "buttons",
    label: "Buttons & Links",
    count: 2,
    leftCard: {
      title: "Magnetic Button Pull",
      categoryTag: "Micro-Interaction",
      description: "Damped spring physics tracking pointer radius with elastic boundary snap-back.",
      video: "/previews/button-magnetic/preview.webm",
      poster: "/previews/button-magnetic/poster.webp",
      href: "/vault/button-magnetic",
      badge: "Free Primitive",
    },
    centerCard: {
      title: "Dual Roll-Up Button",
      subtitle: "Signature Hover Typography",
      description: "Masked character line roll with staggered momentum and high-contrast color shifting.",
      video: "/previews/button-rollup/preview.webm",
      poster: "/previews/button-rollup/poster.webp",
      href: "/vault/button-rollup",
      propsCount: 4,
      engine: "Motion Springs",
    },
    rightCard: {
      title: "Button Recipe Graph",
      subtitle: "Featured in 6 Production Scenes",
      description: "Used inside the A24 Hero, Sun Eater Archive, and Atelier North Pixel Footer.",
      recipePillars: ["Zero External CSS", "Spring Config Inlined", "TypeScript Ready"],
      href: "/vault?category=buttons",
      badge: "Production Tested",
    },
  },
  {
    id: "scroll-animations",
    label: "Scroll Animations",
    count: 2,
    leftCard: {
      title: "Pixel Mosaic Hover",
      categoryTag: "Interactive Grid",
      description: "150-cell SVG grid revealing high-contrast architectural imagery with inertia fade.",
      video: "/previews/hover-pixel-mosaic/preview.webm",
      poster: "/previews/hover-pixel-mosaic/poster.webp",
      href: "/vault/hover-pixel-mosaic",
      badge: "Pro Primitive",
    },
    centerCard: {
      title: "Aperture Image Zoom",
      subtitle: "Scroll & Cursor Physics",
      description: "Smooth focal aperture zoom triggered by scroll position and cursor proximity.",
      video: "/previews/cta-image-zoom/preview.webm",
      poster: "/previews/cta-image-zoom/poster.webp",
      href: "/vault/cta-image-zoom",
      propsCount: 5,
      engine: "GSAP quickTo",
    },
    rightCard: {
      title: "Scroll Recipes & Pinned Timelines",
      subtitle: "Zero-Lag Scrubbing",
      description: "Every scroll animation uses numeric lag damping to avoid abrupt mechanical stops.",
      recipePillars: ["ScrollTrigger Precision", "Lenis Compatible", "Mobile Safeguards"],
      href: "/vault?category=scroll-animations",
      badge: "Pro All-Access",
    },
  },
  {
    id: "sliders-marquees",
    label: "Sliders & Marquees",
    count: 2,
    leftCard: {
      title: "Velocity Marquee Ticker",
      categoryTag: "Ticker Loop",
      description: "Scroll velocity coupled infinite loop with dynamic skew and seamless loop wrap.",
      video: "/previews/marquee-velocity/preview.webm",
      poster: "/previews/marquee-velocity/poster.webp",
      href: "/vault/marquee-velocity",
      badge: "Free Primitive",
    },
    centerCard: {
      title: "Archival Vinyl Carousel",
      subtitle: "Velocity Drag Physics",
      description: "Continuous inertial rotation, sound reactive vinyl groove reflection & disc tilt physics.",
      video: "/previews/hero-vinyl-showcase/preview.webm",
      poster: "/previews/hero-vinyl-showcase/poster.webp",
      href: "/vault/hero-vinyl-showcase",
      propsCount: 7,
      engine: "Three.js WebGL",
    },
    rightCard: {
      title: "Continuous Velocity Physics",
      subtitle: "Seamless Infinite Wrapping",
      description: "Combines zero-allocation quickTo with GSAP ScrollTrigger velocity multipliers.",
      recipePillars: ["Touch & Drag Inertia", "60fps Fixed Loop", "Responsive Scaling"],
      href: "/vault?category=sliders-marquees",
      badge: "Awwwards SOTD",
    },
  },
  {
    id: "text-animations",
    label: "Text Animations",
    count: 2,
    leftCard: {
      title: "Masked Character Wipe",
      categoryTag: "Kinetic Type",
      description: "Staggered upward momentum with masked overflow-clip line boundaries.",
      video: "/previews/text-split-mask/preview.webm",
      poster: "/previews/text-split-mask/poster.webp",
      href: "/vault/text-split-mask",
      badge: "Free Primitive",
    },
    centerCard: {
      title: "SplitText Mask Reveal",
      subtitle: "High-Craft Typography",
      description: "Splits headers into words and lines without breaking accessibility or SSR text.",
      video: "/previews/text-split-mask/preview.webm",
      poster: "/previews/text-split-mask/poster.webp",
      href: "/vault/text-split-mask",
      propsCount: 4,
      engine: "GSAP 3",
    },
    rightCard: {
      title: "Accessible Stagger Math",
      subtitle: "Zero Hydration Mismatch",
      description: "Original accessible DOM text is preserved for screen readers and SEO crawlers.",
      recipePillars: ["Fluid clamp() Type", "A11y Compatible", "Masked Line Reveals"],
      href: "/vault?category=text-animations",
      badge: "Clean Semantic",
    },
  },
  {
    id: "cursor-animations",
    label: "Cursor & Hover",
    count: 2,
    leftCard: {
      title: "Pixel Mosaic Follower",
      categoryTag: "Pointer Interaction",
      description: "Dynamic hover matrix that tracks pointer coordinates with trailing pixel decay.",
      video: "/previews/hover-pixel-mosaic/preview.webm",
      poster: "/previews/hover-pixel-mosaic/poster.webp",
      href: "/vault/hover-pixel-mosaic",
      badge: "Pro Primitive",
    },
    centerCard: {
      title: "Magnetic Cards Cluster",
      subtitle: "Bouncy Spring Physics",
      description: "Spencer Gabor-inspired 2D Hooke's Law spring momentum with velocity-coupled repulsion.",
      video: "/previews/button-magnetic/preview.webm",
      poster: "/previews/button-magnetic/poster.webp",
      href: "/vault/button-magnetic",
      propsCount: 6,
      engine: "GSAP quickTo",
    },
    rightCard: {
      title: "Zero-Allocation quickTo",
      subtitle: "60fps Cursor Fluidity",
      description: "Avoids creating new tween instances on every mousemove event for maximum frame rate.",
      recipePillars: ["Zero Garbage Collection", "Hardware Accelerated", "Touch Auto-Hide"],
      href: "/vault?category=cursor-animations",
      badge: "60fps Guaranteed",
    },
  },
  {
    id: "loaders-intros",
    label: "Preloaders & Intros",
    count: 1,
    leftCard: {
      title: "Numeric Percentage Counter",
      categoryTag: "Curtain Wipe",
      description: "000% to 100% counter with exponential easing and staggered column collapse.",
      video: "/previews/preloader-curtain/preview.webm",
      poster: "/previews/preloader-curtain/poster.webp",
      href: "/vault/preloader-curtain",
      badge: "Pro Primitive",
    },
    centerCard: {
      title: "Curtain Preloader 01",
      subtitle: "Column Curtain Collapse",
      description: "Staggered 5-column curtain that collapses upward to reveal content underneath with high inertia.",
      video: "/previews/preloader-curtain/preview.webm",
      poster: "/previews/preloader-curtain/poster.webp",
      href: "/vault/preloader-curtain",
      propsCount: 3,
      engine: "GSAP 3",
    },
    rightCard: {
      title: "Intro Sequence Architecture",
      subtitle: "Synchronized Page Entry",
      description: "Connects smoothly with hero text reveals and 3D camera animations via GSAP timelines.",
      recipePillars: ["Fixed Viewport Fill", "Keyed Replay Support", "High-Inertia Easing"],
      href: "/vault?category=loaders-intros",
      badge: "Pro All-Access",
    },
  },
];

export function OsmoToolkitFan() {
  const [selectedCatId, setSelectedCatId] = useState("all");

  const currentCat =
    CATEGORIES_DATA.find((c) => c.id === selectedCatId) || CATEGORIES_DATA[0];

  return (
    <section className="relative py-20 sm:py-32 bg-[#F7F6F2] text-stone-900 border-b border-stone-200/80 overflow-hidden">
      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-stone-500 bg-stone-200/60 rounded-full px-3 py-1">
            <span>// 02 THE TOOLKIT</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
            A growing toolkit for creative developers.
          </h2>
          <p className="text-base sm:text-lg text-stone-600">
            Explore by interaction technique or unlock the full studio.
          </p>
        </div>

        {/* Interactive Category Filter Pills */}
        <div className="flex items-center justify-center gap-2 flex-wrap mb-14">
          {CATEGORIES_DATA.map((cat) => {
            const isSelected = cat.id === selectedCatId;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                className={`relative px-4 py-2 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer select-none flex items-center gap-2 ${
                  isSelected
                    ? "bg-stone-900 text-stone-50 shadow-md scale-103 font-semibold"
                    : "bg-white/80 hover:bg-white text-stone-700 hover:text-stone-950 border border-stone-200/80 shadow-xs"
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 3-Card Tilted Fan Showcase Stage */}
        <div className="relative py-6 sm:py-10 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-0 max-w-5xl mx-auto">
          <AnimatePresence mode="wait">
            {/* LEFT TILTED CARD (-6deg) */}
            <motion.div
              key={`left-${currentCat.id}`}
              initial={{ opacity: 0, x: -30, rotate: -4 }}
              animate={{ opacity: 1, x: 0, rotate: -6 }}
              exit={{ opacity: 0, x: -20, rotate: -4 }}
              transition={{ type: "spring", stiffness: 350, damping: 28 }}
              className="lg:-rotate-6 lg:translate-y-8 lg:-mr-8 z-10 bg-[#4F46E5] text-white rounded-3xl p-6 sm:p-7 w-full max-w-sm shadow-2xl flex flex-col justify-between min-h-[440px] border border-white/10"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                  <span className="uppercase text-indigo-200 tracking-wider">
                    {currentCat.leftCard.categoryTag}
                  </span>
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-bold">
                    {currentCat.leftCard.badge}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
                  {currentCat.leftCard.title}
                </h3>
                <p className="text-xs text-indigo-100 leading-relaxed mb-4">
                  {currentCat.leftCard.description}
                </p>

                {/* Video Preview */}
                <div className="relative aspect-16/10 rounded-2xl overflow-hidden bg-black/40 border border-white/20 shadow-inner">
                  <video
                    src={currentCat.leftCard.video}
                    poster={currentCat.leftCard.poster}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/15 mt-4">
                <Link
                  href={currentCat.leftCard.href}
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-white hover:text-indigo-200 transition-colors"
                >
                  <span>Browse Category</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>

            {/* CENTER DOMINANT CARD (0deg) */}
            <motion.div
              key={`center-${currentCat.id}`}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="z-20 bg-[#141414] text-white rounded-3xl p-7 sm:p-8 w-full max-w-md shadow-[0_30px_80px_-15px_rgba(0,0,0,0.5)] border border-white/15 flex flex-col justify-between min-h-[480px]"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <span className="text-base font-bold">✻</span>
                    <span className="uppercase tracking-wider font-semibold">THE VAULT CORE</span>
                  </div>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full text-[10px] font-bold">
                    {currentCat.centerCard.engine}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1">
                  {currentCat.centerCard.title}
                </h3>
                <span className="block text-xs font-mono text-zinc-400 mb-2">
                  {currentCat.centerCard.subtitle} • 🎛️ {currentCat.centerCard.propsCount} Props
                </span>
                <p className="text-xs text-zinc-300 leading-relaxed mb-4">
                  {currentCat.centerCard.description}
                </p>

                {/* Center Live Video Preview */}
                <div className="relative aspect-16/10 rounded-2xl overflow-hidden bg-black/60 border border-white/15 shadow-xl group">
                  <video
                    src={currentCat.centerCard.video}
                    poster={currentCat.centerCard.poster}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute top-2 right-2">
                    <span className="text-[9px] font-mono bg-black/70 backdrop-blur-md px-2 py-0.5 rounded text-zinc-300 border border-white/10">
                      LIVE SPECIMEN
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-white/10 mt-5 flex items-center justify-between">
                <Link
                  href="/vault"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-semibold px-5 py-2.5 text-xs transition-colors shadow-lg"
                >
                  <span>Enter the Vault</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <Link
                  href={currentCat.centerCard.href}
                  className="text-xs font-mono text-zinc-400 hover:text-white transition-colors"
                >
                  Direct Canvas ↗
                </Link>
              </div>
            </motion.div>

            {/* RIGHT TILTED CARD (+6deg) */}
            <motion.div
              key={`right-${currentCat.id}`}
              initial={{ opacity: 0, x: 30, rotate: 4 }}
              animate={{ opacity: 1, x: 0, rotate: 6 }}
              exit={{ opacity: 0, x: 20, rotate: 4 }}
              transition={{ type: "spring", stiffness: 350, damping: 28 }}
              className="lg:rotate-6 lg:translate-y-8 lg:-ml-8 z-10 bg-[#A3E635] text-stone-950 rounded-3xl p-6 sm:p-7 w-full max-w-sm shadow-2xl flex flex-col justify-between min-h-[440px] border border-stone-900/10"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                  <span className="uppercase text-stone-800 tracking-wider font-bold">
                    PAGE STUDIO & RECIPES
                  </span>
                  <span className="bg-stone-950 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">
                    {currentCat.rightCard.badge}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-950 mb-1">
                  {currentCat.rightCard.title}
                </h3>
                <span className="block text-xs font-mono text-stone-800 mb-2 font-medium">
                  {currentCat.rightCard.subtitle}
                </span>
                <p className="text-xs text-stone-800 leading-relaxed mb-4">
                  {currentCat.rightCard.description}
                </p>

                {/* Recipe Pillars List */}
                <div className="space-y-2 rounded-2xl bg-black/5 p-3.5 border border-black/10">
                  {currentCat.rightCard.recipePillars.map((pillar) => (
                    <div key={pillar} className="flex items-center gap-2 text-xs font-medium text-stone-900">
                      <CheckCircle2 className="h-3.5 w-3.5 text-stone-950 shrink-0" />
                      <span>{pillar}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-black/10 mt-4 flex items-center justify-between">
                <Link
                  href="/#all-access"
                  className="inline-flex items-center gap-2 rounded-full bg-stone-950 hover:bg-stone-800 text-white font-medium px-4 py-2 text-xs transition-colors"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Get All Access</span>
                </Link>

                <Link
                  href={currentCat.rightCard.href}
                  className="text-xs font-mono text-stone-800 hover:text-stone-950 underline font-semibold"
                >
                  Launch Studio ↗
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export default OsmoToolkitFan;
