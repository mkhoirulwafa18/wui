"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "motion/react";
import {
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  Compass,
  SlidersHorizontal,
  Code2,
  Layers,
  Terminal,
  Search,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

const MINI_PILLARS = [
  {
    icon: "⚡",
    title: "Atomic Vault",
    desc: "Focused GSAP & Motion primitives ready to drop into any React project.",
    href: "/vault",
    badge: "Free & Pro",
  },
  {
    icon: "🧩",
    title: "Scene Recipes",
    desc: "Full-bleed Awwwards compositions with every ingredient linked.",
    href: "#recipes",
    badge: "Pro",
  },
  {
    icon: "📐",
    title: "Page Studio",
    desc: "Combine scenes visually, switch themes & copy full-page CLI.",
    href: "/studio",
    badge: "Pro All-Access",
  },
];

const PREVIEW_CARDS = [
  {
    slug: "button-rollup",
    title: "Dual Roll-Up Magnetic",
    category: "Buttons & Links",
    video: "/previews/button-rollup/preview.webm",
    poster: "/previews/button-rollup/poster.webp",
    tier: "free",
  },
  {
    slug: "hover-pixel-mosaic",
    title: "Interactive Pixel Mosaic",
    category: "Cursor & Hover",
    video: "/previews/hover-pixel-mosaic/preview.webm",
    poster: "/previews/hover-pixel-mosaic/poster.webp",
    tier: "pro",
  },
  {
    slug: "text-split-mask",
    title: "SplitText Mask Reveal",
    category: "Text Animations",
    video: "/previews/text-split-mask/preview.webm",
    poster: "/previews/text-split-mask/poster.webp",
    tier: "free",
  },
  {
    slug: "preloader-curtain",
    title: "Curtain Preloader Counter",
    category: "Loaders & Intros",
    video: "/previews/preloader-curtain/preview.webm",
    poster: "/previews/preloader-curtain/poster.webp",
    tier: "pro",
  },
];

export function HorizonHero() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cloudLeftRef = useRef<HTMLDivElement | null>(null);
  const cloudRightRef = useRef<HTMLDivElement | null>(null);
  const foregroundRef = useRef<HTMLDivElement | null>(null);
  const vaultWindowRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "free" | "pro">("all");

  useGSAP(
    () => {
      // 1. Initial entrance timeline for typography & pillars (Strict fromTo to prevent 0-opacity trap)
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(
        ".hero-badge",
        { opacity: 0, y: -15 },
        { opacity: 1, y: 0, duration: 0.8, delay: 0.2 }
      )
        .fromTo(
          ".hero-headline-line",
          { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: "power4.out" },
          "-=0.5"
        )
        .fromTo(
          ".hero-subhead",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.8 },
          "-=0.6"
        )
        .fromTo(
          ".hero-pillar-card",
          { opacity: 0, y: 24 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 },
          "-=0.5"
        )
        .fromTo(
          ".hero-cta-btn",
          { opacity: 0, scale: 0.94, y: 16 },
          { opacity: 1, scale: 1, y: 0, duration: 0.6, stagger: 0.08 },
          "-=0.4"
        );

      // 2. Subtle continuous cloud drift
      if (cloudLeftRef.current) {
        gsap.to(cloudLeftRef.current, {
          x: "+=28",
          y: "-=6",
          duration: 9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      if (cloudRightRef.current) {
        gsap.to(cloudRightRef.current, {
          x: "-=32",
          y: "+=8",
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // 3. Mouse pointer parallax over clouds and landscape layers
      const quickCloudLX = gsap.quickTo(cloudLeftRef.current, "x", { duration: 0.8, ease: "power3.out" });
      const quickCloudLY = gsap.quickTo(cloudLeftRef.current, "y", { duration: 0.8, ease: "power3.out" });
      const quickCloudRX = gsap.quickTo(cloudRightRef.current, "x", { duration: 0.8, ease: "power3.out" });
      const quickCloudRY = gsap.quickTo(cloudRightRef.current, "y", { duration: 0.8, ease: "power3.out" });
      const quickFgX = gsap.quickTo(foregroundRef.current, "x", { duration: 0.6, ease: "power3.out" });

      const handleMouseMove = (e: MouseEvent) => {
        const { innerWidth, innerHeight } = window;
        const normX = (e.clientX / innerWidth - 0.5) * 2;
        const normY = (e.clientY / innerHeight - 0.5) * 2;

        quickCloudLX(normX * 18);
        quickCloudLY(normY * 10);
        quickCloudRX(-normX * 22);
        quickCloudRY(-normY * 12);
        quickFgX(-normX * 8);
      };

      window.addEventListener("mousemove", handleMouseMove);

      // 4. GSAP ScrollTrigger Elevation for the Dark Vault Preview Window
      if (vaultWindowRef.current) {
        gsap.fromTo(
          vaultWindowRef.current,
          {
            scale: 0.93,
            y: 50,
            opacity: 0.88,
          },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: vaultWindowRef.current,
              start: "top 85%",
              end: "top 45%",
              scrub: 1.2,
            },
          }
        );
      }

      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
      };
    },
    { scope: containerRef }
  );

  return (
    <section
      ref={containerRef}
      className="relative min-h-[110vh] pt-32 pb-24 overflow-hidden flex flex-col items-center justify-between bg-[#F8F6F0]"
    >
      {/* ========================================================= */}
      {/* 1. PAINTERLY HORIZON MULTI-LAYER BACKDROP */}
      {/* ========================================================= */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        {/* Base Landscape Painting (Top sky, mid mountains, bottom green meadows & lake) */}
        <div className="absolute inset-0">
          <Image
            src="/art/hero-horizon/landscape-bg.webp"
            alt="Serene Painterly Pastoral Horizon"
            fill
            priority
            className="object-cover object-bottom"
            sizes="100vw"
          />
        </div>

        {/* Floating Drifting Clouds - Left */}
        <div
          ref={cloudLeftRef}
          className="absolute inset-0 pointer-events-none opacity-85 will-change-transform mix-blend-screen"
        >
          <Image
            src="/art/hero-horizon/cloud-layer-left.webp"
            alt=""
            fill
            className="object-cover object-bottom"
            sizes="100vw"
          />
        </div>

        {/* Floating Drifting Clouds - Right */}
        <div
          ref={cloudRightRef}
          className="absolute inset-0 pointer-events-none opacity-90 will-change-transform mix-blend-screen"
        >
          <Image
            src="/art/hero-horizon/cloud-layer-right.webp"
            alt=""
            fill
            className="object-cover object-bottom"
            sizes="100vw"
          />
        </div>

        {/* Foreground Pine & Hill Silhouette Depth Layer */}
        <div
          ref={foregroundRef}
          className="absolute inset-0 pointer-events-none opacity-75 will-change-transform"
        >
          <Image
            src="/art/hero-horizon/foreground-trees.webp"
            alt=""
            fill
            className="object-cover object-bottom"
            sizes="100vw"
          />
        </div>

        {/* Top Vignette Gradient for Seamless Navigation Blend */}
        <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-b from-[#F8F6F0]/80 via-[#F8F6F0]/20 to-transparent pointer-events-none" />
      </div>

      {/* ========================================================= */}
      {/* 2. CENTERED EDITORIAL STACK (CLEAR SKY CONVEX) */}
      {/* ========================================================= */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center mt-4 sm:mt-8 flex flex-col items-center">
        {/* Top Pill Badge */}
        <div className="hero-badge inline-flex items-center gap-2 rounded-full border border-stone-900/10 bg-white/85 px-4 py-1.5 text-xs font-medium text-stone-800 shadow-sm backdrop-blur-md mb-6">
          <span className="flex h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>🌱 Curated Creative Dev Vault — GSAP, Motion & Three.js</span>
        </div>

        {/* Expressive Headline: Crisp Neo-Grotesque + Instrument Serif Italic */}
        <h1
          ref={headlineRef}
          className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-stone-900 leading-[1.12] max-w-2xl"
        >
          <span className="hero-headline-line block">
            Where Calm Craft Meets
          </span>
          <span className="hero-headline-line block mt-1">
            <span className="font-serif italic font-normal text-[#1B4D3E] text-4xl sm:text-6xl lg:text-7xl">
              Unreasonably Good
            </span>{" "}
            Web Motion.
          </span>
        </h1>

        {/* Subheadline */}
        <p className="hero-subhead mt-5 text-base sm:text-lg text-stone-700 max-w-2xl mx-auto leading-relaxed font-normal">
          Explore a growing sanctuary of copy-pasteable buttons, cursors, scroll animations, decomposed Awwwards scenes, and a Pro Page Studio engineered for Next.js.
        </p>

        {/* 3 Mini Feature Pillars (Quiet Place / Pastoral Style) */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl mx-auto w-full text-left">
          {MINI_PILLARS.map((p) => (
            <Link
              key={p.title}
              href={p.href}
              className="hero-pillar-card group rounded-2xl border border-stone-900/10 bg-white/75 p-3.5 shadow-sm backdrop-blur-md transition-all hover:bg-white hover:shadow-md hover:border-stone-900/20"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-lg">{p.icon}</span>
                <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded-full bg-stone-100 text-stone-600 font-semibold group-hover:bg-[#1B4D3E]/10 group-hover:text-[#1B4D3E] transition-colors">
                  {p.badge}
                </span>
              </div>
              <h3 className="text-xs font-semibold text-stone-900 group-hover:text-[#1B4D3E] transition-colors">
                {p.title}
              </h3>
              <p className="text-[11px] text-stone-600 mt-1 leading-snug">
                {p.desc}
              </p>
            </Link>
          ))}
        </div>

        {/* Primary Dual Button Row */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          {/* Button 1: Enter the Vault (Forest Emerald with Dual Roll-up + Shoot-through Arrow) */}
          <Link
            href="/vault"
            className="hero-cta-btn group relative inline-flex h-12 items-center justify-center overflow-hidden rounded-full bg-[#1B4D3E] px-8 text-sm font-medium text-white shadow-lg transition-all duration-300 hover:bg-[#143B2F] hover:shadow-xl hover:scale-102"
          >
            <span className="flex items-center gap-2 transition-transform duration-300 ease-out group-hover:-translate-y-8">
              <span>Enter the Vault</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="absolute flex items-center gap-2 translate-y-8 transition-transform duration-300 ease-out group-hover:translate-y-0 text-emerald-200">
              <span>Browse 24 Primitives</span>
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          {/* Button 2: Get All Access (Warm Tactile Ivory with Sparkles) */}
          <Link
            href="/#all-access"
            className="hero-cta-btn inline-flex h-12 items-center justify-center gap-2 rounded-full border border-stone-900/15 bg-white/90 px-8 text-sm font-medium text-stone-900 shadow-md backdrop-blur-md transition-all duration-200 hover:bg-white hover:shadow-lg hover:border-stone-900/30"
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Get All Access</span>
            <span className="rounded-full bg-amber-500/15 text-amber-800 text-[10px] font-mono px-1.5 py-0.2 font-bold">
              PRO
            </span>
          </Link>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. FLOATING DARK VAULT PREVIEW WINDOW (Hollara / Osmo Style) */}
      {/* ========================================================= */}
      <div
        ref={vaultWindowRef}
        className="relative z-20 mt-14 sm:mt-18 w-full max-w-6xl mx-auto px-4 sm:px-6"
      >
        <div className="rounded-2xl sm:rounded-3xl bg-[#0F0F10] border border-white/15 shadow-[0_30px_90px_-15px_rgba(0,0,0,0.55)] overflow-hidden text-white backdrop-blur-2xl">
          {/* Mockup Browser Window Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#161617] px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-500/80" />
              <span className="h-3 w-3 rounded-full bg-yellow-500/80" />
              <span className="h-3 w-3 rounded-full bg-green-500/80" />
              <span className="ml-2 font-mono text-[11px] text-zinc-400 hidden sm:inline">
                wui.supply / vault / creative-developer-workspace
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Filter Tabs inside Window Header */}
              <div className="flex items-center rounded-lg bg-black/40 border border-white/10 p-0.5 text-[11px] font-mono">
                <button
                  onClick={() => setActiveTab("all")}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    activeTab === "all" ? "bg-white/15 text-white font-semibold" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  All (24)
                </button>
                <button
                  onClick={() => setActiveTab("free")}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    activeTab === "free" ? "bg-white/15 text-white font-semibold" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Free (12)
                </button>
                <button
                  onClick={() => setActiveTab("pro")}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    activeTab === "pro" ? "bg-amber-500/20 text-amber-300 font-semibold" : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Pro (12)
                </button>
              </div>

              <Link
                href="/vault"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 hover:underline"
              >
                <span>Launch Workspace</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Window Body: Mini 4-Card Resource Showcase */}
          <div className="p-4 sm:p-6 lg:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  FEATURED ATOMIC PRIMITIVES
                </span>
                <h4 className="text-sm sm:text-base font-semibold text-zinc-100">
                  Ready-to-Ship Micro-Interactions & Choreographed Primitives
                </h4>
              </div>
              <span className="font-mono text-xs text-zinc-400">
                100% Copy-Pasteable TypeScript
              </span>
            </div>

            {/* 4 Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PREVIEW_CARDS.filter((c) => {
                if (activeTab === "free") return c.tier === "free";
                if (activeTab === "pro") return c.tier === "pro";
                return true;
              }).map((card) => (
                <Link
                  key={card.slug}
                  href={`/vault/${card.slug}`}
                  className="group relative flex flex-col rounded-xl border border-white/10 bg-[#141415] overflow-hidden hover:border-white/25 transition-all shadow-md"
                >
                  {/* Video Stage */}
                  <div className="relative aspect-16/10 w-full overflow-hidden bg-black/60">
                    <video
                      src={card.video}
                      poster={card.poster}
                      muted
                      loop
                      playsInline
                      autoPlay
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90 group-hover:opacity-100"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded ${
                          card.tier === "pro"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        }`}
                      >
                        {card.tier}
                      </span>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="p-3 flex items-center justify-between">
                    <div>
                      <span className="block font-mono text-[9px] text-zinc-500 uppercase">
                        {card.category}
                      </span>
                      <span className="block text-xs font-semibold text-zinc-200 group-hover:text-emerald-400 transition-colors">
                        {card.title}
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-zinc-500 group-hover:text-white transition-colors" />
                  </div>
                </Link>
              ))}
            </div>

            {/* Bottom Bar inside window */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-zinc-400 border-t border-white/[0.08]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Next.js 16 App Router</span>
                </span>
                <span>•</span>
                <span>Tailwind CSS v4</span>
                <span>•</span>
                <span>shadcn CLI Portability</span>
              </div>

              <Link
                href="/vault"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <span>Enter The Vault</span>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HorizonHero;
