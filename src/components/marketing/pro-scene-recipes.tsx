"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  Sliders,
  Code2,
  ExternalLink,
  Layers,
  CheckCircle2,
  Terminal,
  ShieldCheck,
  Check,
  Copy,
} from "lucide-react";

interface RecipeIngredient {
  name: string;
  category: string;
  href: string;
}

interface SceneRecipeRow {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  ingredients: RecipeIngredient[];
  livePreviewUrl: string;
  videoSrc: string;
  posterSrc: string;
  slidersPreview: {
    label: string;
    value: string;
    valNum: number;
    unit?: string;
  }[];
  codeSnippet: string;
  cliCommand: string;
  badge: string;
}

const RECIPE_ROWS: SceneRecipeRow[] = [
  {
    id: "a24-disc-scene",
    title: "A24 & Sun Eater 3D Disc Archive Scene",
    subtitle: "Awwwards SOTD Three.js 4-Light Studio Rig & Velocity Carousel",
    description: "Full-bleed hero composition engineered with physical PBR materials, PMREM studio reflections, procedural 10fps scribble ribbon, and velocity drag physics.",
    ingredients: [
      { name: "3D Disc Orbit Rig", category: "three-glsl", href: "/vault/hero-vinyl-showcase" },
      { name: "10fps Dancing Ribbon", category: "motion", href: "/vault/hero-vinyl-showcase" },
      { name: "Directional Kinetic Shutter", category: "hover-interactions", href: "/vault/hover-shutter-row" },
      { name: "SplitText Character Reveal", category: "text-animations", href: "/vault/text-split-mask" },
    ],
    livePreviewUrl: "/vault/hero-vinyl-showcase",
    videoSrc: "/previews/hero-vinyl-showcase/preview.webm",
    posterSrc: "/previews/hero-vinyl-showcase/poster.webp",
    slidersPreview: [
      { label: "Disc Horizontal Spacing", value: "3.2m", valNum: 75 },
      { label: "Arc Curvature Depth", value: "1.45", valNum: 60 },
      { label: "Tilt Damping Lag", value: "0.85s", valNum: 85 },
      { label: "Scribble Ribbon Speed", value: "10 fps", valNum: 45 },
    ],
    codeSnippet: `<HeroVinylShowcase
  hGap={3.2}
  depthGap={1.45}
  tiltStrength={1.2}
  scribbleEnabled={true}
  filmGrainOpacity={0.07}
/>`,
    cliCommand: "npx shadcn add @wui/hero-vinyl-showcase",
    badge: "Pro Scene Recipe",
  },
  {
    id: "atelier-footer-scene",
    title: "Atelier North Kinetic Pixel Footer Scene",
    subtitle: "Architectural Grid Stagger & Typography Momentum",
    description: "Production footer block featuring a 150-cell interactive pixel mosaic canvas, high-velocity contact links, dual roll-up typography, and localized status HUD reticles.",
    ingredients: [
      { name: "Dual Roll-Up Button", category: "buttons", href: "/vault/button-rollup" },
      { name: "150-Cell Pixel Mosaic", category: "cursor-animations", href: "/vault/hover-pixel-mosaic" },
      { name: "Scale-Y Font Reveal", category: "text-animations", href: "/vault/text-split-mask" },
    ],
    livePreviewUrl: "/vault/footer-pixel-mosaic",
    videoSrc: "/previews/hover-pixel-mosaic/preview.webm",
    posterSrc: "/previews/hover-pixel-mosaic/poster.webp",
    slidersPreview: [
      { label: "Grid Columns Matrix", value: "15 cols", valNum: 70 },
      { label: "Pixel Decay Time", value: "1.2s", valNum: 60 },
      { label: "Magnetic Strength", value: "0.65", valNum: 65 },
      { label: "Border Contrast", value: "0.15", valNum: 40 },
    ],
    codeSnippet: `<FooterPixelMosaic
  pixelGridSize={150}
  magneticRadius={120}
  dualRollup={true}
  theme="stone"
/>`,
    cliCommand: "npx shadcn add @wui/footer-pixel-mosaic",
    badge: "Pro Scene Recipe",
  },
  {
    id: "page-studio-builder",
    title: "WUI Interactive Page Studio & Multi-Scene Builder",
    subtitle: "Combine Scenes & Export Full Landing Pages via shadcn CLI",
    description: "Unlock the /studio workbench to assemble heroes, bentos, pricing tiers, and footers visually. Test across all 5 semantic palettes globally and generate a single CLI install script.",
    ingredients: [
      { name: "8 Stackable Layout Slots", category: "studio", href: "/studio" },
      { name: "5 Global Semantic Palettes", category: "theming", href: "/studio" },
      { name: "Single-Command CLI Generator", category: "cli", href: "/studio" },
    ],
    livePreviewUrl: "/studio",
    videoSrc: "/previews/hero-vinyl-showcase/preview.webm",
    posterSrc: "/previews/hero-vinyl-showcase/poster.webp",
    slidersPreview: [
      { label: "Active Block Slots", value: "8 / 8", valNum: 100 },
      { label: "Active Color Theme", value: "Cream", valNum: 60 },
      { label: "Viewport Scaling", value: "100%", valNum: 100 },
      { label: "Export Dependencies", value: "Single File", valNum: 90 },
    ],
    codeSnippet: `// Single-command install for entire studio layout:
npx shadcn add @wui/hero-vinyl-showcase \\
  @wui/cta-image-zoom \\
  @wui/pricing-editorial \\
  @wui/footer-pixel-mosaic`,
    cliCommand: "npx shadcn add @wui/studio-bundle",
    badge: "Pro All-Access Exclusive",
  },
];

export function ProSceneRecipes() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCli = (id: string, cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section id="recipes" className="relative py-20 sm:py-32 bg-[#F7F6F2] text-stone-900 border-b border-stone-200/80">
      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-amber-800 bg-amber-500/15 border border-amber-500/30 rounded-full px-3 py-1">
            <Sparkles className="h-3 w-3 text-amber-600" />
            <span>// 04 PRO SCENE RECIPES & PAGE STUDIO</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
            Full-Bleed Scenes, Recipes & Page Studio.
          </h2>
          <p className="text-base sm:text-lg text-stone-600 max-w-2xl mx-auto">
            Included with All-Access Pro: Complete Awwwards layouts decomposed into modular ingredient graphs, plus our visual Page Studio builder.
          </p>
        </div>

        {/* 3 Horizontal Showcase Blocks */}
        <div className="space-y-12">
          {RECIPE_ROWS.map((row, index) => (
            <div
              key={row.id}
              className="rounded-3xl border border-stone-300/80 bg-white/95 p-6 sm:p-8 lg:p-10 shadow-lg backdrop-blur-xl space-y-7"
            >
              {/* Header Row: Title, Ingredients Strip & CTA Buttons */}
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-stone-200/80">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-stone-400 font-bold uppercase">
                      [{String(index + 1).padStart(2, "0")} // RECIPE]
                    </span>
                    <span className="rounded-full bg-amber-500/15 text-amber-800 text-[10px] font-mono px-2 py-0.5 font-bold border border-amber-500/30">
                      {row.badge}
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
                    {row.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {row.description}
                  </p>

                  {/* Decomposed Ingredients Pill Strip */}
                  <div className="pt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-mono text-stone-400 font-semibold mr-1">
                      🧩 Built with:
                    </span>
                    {row.ingredients.map((ing) => (
                      <Link
                        key={ing.name}
                        href={ing.href}
                        className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-[#1B4D3E]/10 hover:text-[#1B4D3E] text-stone-700 transition-colors border border-stone-200/80"
                      >
                        <span>{ing.name}</span>
                        <ArrowUpRight className="h-3 w-3 text-stone-400" />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Dual Buttons */}
                <div className="flex flex-wrap items-center gap-3 shrink-0 self-start">
                  <Link
                    href={row.livePreviewUrl}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-900/15 bg-white hover:bg-stone-50 px-5 py-2.5 text-xs font-mono font-semibold text-stone-900 shadow-xs transition-colors"
                  >
                    <span>Live Preview</span>
                    <ExternalLink className="h-3.5 w-3.5 text-stone-500" />
                  </Link>

                  <Link
                    href="/#all-access"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4D3E] hover:bg-[#143B2F] px-5 py-2.5 text-xs font-medium text-white shadow-sm transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Get All Access</span>
                  </Link>
                </div>
              </div>

              {/* 3-Panel Visual Strip: Panel 1 (Video) | Panel 2 (Controls Sliders) | Panel 3 (Decomposed Graph / Code) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Panel 1: Main Video Loop (5 cols) */}
                <div className="lg:col-span-5 rounded-2xl overflow-hidden bg-stone-950 border border-stone-200 relative aspect-16/10 lg:aspect-auto min-h-[260px] shadow-inner group">
                  <video
                    src={row.videoSrc}
                    poster={row.posterSrc}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="h-full w-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="font-mono text-[9px] bg-black/70 backdrop-blur-md text-white px-2 py-0.5 rounded border border-white/10 uppercase tracking-wider">
                      PANEL 1 • 60FPS SPECIMEN
                    </span>
                  </div>
                </div>

                {/* Panel 2: Live Parameter Playground Preview (3 cols) */}
                <div className="lg:col-span-3 rounded-2xl border border-stone-200 bg-[#FCFBF9] p-4 flex flex-col justify-between space-y-3 shadow-xs">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-stone-400 mb-2 border-b border-stone-200/80 pb-1.5">
                      <span className="uppercase font-semibold">PANEL 2 • PROPS TUNER</span>
                      <Sliders className="h-3 w-3 text-stone-500" />
                    </div>

                    <div className="space-y-3 pt-1">
                      {row.slidersPreview.map((s) => (
                        <div key={s.label} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono text-stone-700">
                            <span className="truncate pr-1">{s.label}</span>
                            <span className="font-bold text-stone-900">{s.value}</span>
                          </div>
                          {/* Visual slider progress bar */}
                          <div className="h-1.5 w-full bg-stone-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1B4D3E] rounded-full"
                              style={{ width: `${s.valNum}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <span className="font-mono text-[10px] text-stone-400 text-center block pt-2 border-t border-stone-100">
                    Interactive in /vault/[slug]
                  </span>
                </div>

                {/* Panel 3: Decomposed Recipe & Code Preview (4 cols) */}
                <div className="lg:col-span-4 rounded-2xl border border-stone-900/10 bg-[#161617] text-stone-100 p-4 flex flex-col justify-between space-y-3 shadow-inner">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mb-2 border-b border-white/10 pb-1.5">
                      <span className="uppercase font-semibold">PANEL 3 • SHADCN EXPORT</span>
                      <Code2 className="h-3.5 w-3.5 text-zinc-400" />
                    </div>

                    <pre className="font-mono text-[11px] text-zinc-300 leading-relaxed overflow-x-auto p-2 rounded-xl bg-black/40 border border-white/5">
                      <code>{row.codeSnippet}</code>
                    </pre>
                  </div>

                  {/* Copy CLI Bar */}
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-zinc-400 truncate">
                      {row.cliCommand}
                    </span>
                    <button
                      onClick={() => handleCopyCli(row.id, row.cliCommand)}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                      title="Copy install command"
                    >
                      {copiedId === row.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-zinc-300" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ProSceneRecipes;
