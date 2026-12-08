"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy } from "lucide-react";

interface SceneRecipeConfig {
  id: string;
  tabLabel: string;
  title: string;
  summary: string;
  slug: string;
  componentName: string;
  video: string;
  poster: string;
  ingredients: { label: string; href: string }[];
  defaultSpacing: number;
  defaultDamping: number;
  defaultLenis: boolean;
  spacingLabel: string;
  dampingLabel: string;
}

const SCENE_RECIPES: SceneRecipeConfig[] = [
  {
    id: "vinyl",
    tabLabel: "3D Disc Archive",
    title: "A24 3D Disc Showcase",
    summary:
      "Four-light Three.js PBR studio rig with PMREM reflections, raycast hover selection, and damped scroll velocity tilt.",
    slug: "hero-vinyl-showcase",
    componentName: "HeroVinylShowcase",
    video: "/previews/hero-vinyl-showcase/preview.webm",
    poster: "/previews/hero-vinyl-showcase/poster.webp",
    ingredients: [
      { label: "3D Disc Orbit", href: "/vault/hero-vinyl-showcase" },
      { label: "Shutter Hover Row", href: "/vault/hover-shutter-row" },
      { label: "SplitText Mask", href: "/vault/text-split-mask" },
    ],
    defaultSpacing: 3.2,
    defaultDamping: 0.85,
    defaultLenis: true,
    spacingLabel: "Disc spacing",
    dampingLabel: "Tilt damping",
  },
  {
    id: "perspective",
    tabLabel: "Perspective Scroll",
    title: "Perspective Showcase",
    summary:
      "Pinned GSAP ScrollTrigger depth deck with perspective tilt, synchronized counter index, and smooth Lenis scrubbing.",
    slug: "section-perspective-showcase",
    componentName: "SectionPerspectiveShowcase",
    video: "/previews/section-perspective-showcase/preview.webm",
    poster: "/previews/section-perspective-showcase/poster.webp",
    ingredients: [
      { label: "Split Scroll Tilt", href: "/vault/scroll-split-tilt" },
      { label: "Image Curtain Reveal", href: "/vault/image-curtain-reveal" },
      { label: "Liquid Pill CTA", href: "/vault/button-liquid-pill" },
    ],
    defaultSpacing: 1.4,
    defaultDamping: 1.1,
    defaultLenis: true,
    spacingLabel: "Depth ratio",
    dampingLabel: "Scrub inertia",
  },
  {
    id: "footer",
    tabLabel: "Kinetic Footer",
    title: "Kinetic Agency Footer",
    summary:
      "Editorial closing architecture with doubled vertical roll-up typography, crisp grid discipline, and magnetic link states.",
    slug: "footer-kinetic-agency",
    componentName: "FooterKineticAgency",
    video: "/previews/footer-kinetic-agency/preview.webm",
    poster: "/previews/footer-kinetic-agency/poster.webp",
    ingredients: [
      { label: "Dual Roll-Up Button", href: "/vault/button-rollup" },
      { label: "Side Sheet Menu", href: "/vault/menu-side-sheet" },
      { label: "Copy Reveal", href: "/vault/text-copy-reveal" },
    ],
    defaultSpacing: 2.0,
    defaultDamping: 0.6,
    defaultLenis: true,
    spacingLabel: "Type scale",
    dampingLabel: "Roll duration",
  },
];

export function ArchitectureSpotlight() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [activeId, setActiveId] = useState(SCENE_RECIPES[0].id);
  const active =
    SCENE_RECIPES.find((r) => r.id === activeId) || SCENE_RECIPES[0];

  const [spacing, setSpacing] = useState(active.defaultSpacing);
  const [damping, setDamping] = useState(active.defaultDamping);
  const [lenisSync, setLenisSync] = useState(active.defaultLenis);
  const [copied, setCopied] = useState(false);

  const handleSwitchRecipe = (recipe: SceneRecipeConfig) => {
    setActiveId(recipe.id);
    setSpacing(recipe.defaultSpacing);
    setDamping(recipe.defaultDamping);
    setLenisSync(recipe.defaultLenis);
  };

  // Play video strictly when in viewport and motion is allowed
  useEffect(() => {
    const el = stageRef.current;
    const vid = videoRef.current;
    if (!el || !vid) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      vid.pause();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [active.slug]);

  const cliCommand = `npx shadcn add @wui/${active.slug}`;

  const generatedSnippet = `<${active.componentName}
  depthFactor={${spacing.toFixed(1)}}
  scrubDamping={${damping.toFixed(2)}}
  lenisSmooth={${String(lenisSync)}}
  theme="original"
/>`;

  const handleCopyCli = () => {
    navigator.clipboard.writeText(cliCommand).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="architecture"
      className="bg-[#111113] text-[#F4F2ED] py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 space-y-12">
        {/* Top Row: Heading + Recipe Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <h2 className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.035em] leading-[1.05] text-[#F2F2F0]">
              Decomposed down to the prop.
            </h2>
            <p className="text-base leading-[1.6] text-[#D0CFCB] max-w-[54ch]">
              Inspect every scene with live controls, trace its atomic ingredients, or assemble entire pages inside Page Studio.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Select composed scene"
            className="flex flex-wrap items-center gap-2"
          >
            {SCENE_RECIPES.map((recipe) => {
              const isSelected = recipe.id === active.id;
              return (
                <button
                  key={recipe.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSwitchRecipe(recipe)}
                  className={`rounded-full px-5 py-2.5 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer ${
                    isSelected
                      ? "bg-[#F4F2ED] text-[#0B0B0C]"
                      : "bg-[#1C1C20] text-[#CFCBC2] hover:bg-[#25252B] hover:text-white"
                  }`}
                >
                  {recipe.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Split Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Live Specimen Stage */}
          <div
            ref={stageRef}
            className="lg:col-span-7 flex flex-col justify-between rounded-2xl bg-[#18181B] p-5 sm:p-6 space-y-6"
          >
            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#0B0B0C]">
              <video
                key={active.slug}
                ref={videoRef}
                src={active.video}
                poster={active.poster}
                muted
                loop
                playsInline
                preload="metadata"
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#F4F2ED]">
                  {active.title}
                </h3>
                <p className="text-sm text-[#CFCBC2] max-w-[52ch] leading-relaxed">
                  {active.summary}
                </p>
              </div>

              <Link
                href={`/vault/${active.slug}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F4F2ED] hover:bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-[background-color,transform] duration-150 active:scale-[0.97]"
              >
                <span>Open live stage</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right: Working Live Props Tuner + Code Output */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#18181B] p-5 sm:p-6 space-y-6">
            <div className="space-y-5">
              <h3 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#F4F2ED]">
                Interactive props tuner
              </h3>

              {/* Working Slider 1 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="wui-spacing" className="text-[#CFCBC2]">
                    {active.spacingLabel}
                  </label>
                  <span className="font-semibold text-[#F4F2ED]">
                    {spacing.toFixed(1)}
                  </span>
                </div>
                <input
                  id="wui-spacing"
                  type="range"
                  min={0.5}
                  max={4.5}
                  step={0.1}
                  value={spacing}
                  onChange={(e) => setSpacing(parseFloat(e.target.value))}
                  className="w-full accent-[#E8664A] cursor-pointer"
                />
              </div>

              {/* Working Slider 2 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="wui-damping" className="text-[#CFCBC2]">
                    {active.dampingLabel}
                  </label>
                  <span className="font-semibold text-[#F4F2ED]">
                    {damping.toFixed(2)}s
                  </span>
                </div>
                <input
                  id="wui-damping"
                  type="range"
                  min={0.2}
                  max={1.8}
                  step={0.05}
                  value={damping}
                  onChange={(e) => setDamping(parseFloat(e.target.value))}
                  className="w-full accent-[#E8664A] cursor-pointer"
                />
              </div>

              {/* Working Lenis Toggle */}
              <div className="flex items-center justify-between rounded-xl bg-[#111113] px-4 py-3">
                <span className="text-sm text-[#CFCBC2]">
                  Lenis smooth scroll sync
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lenisSync}
                  onClick={() => setLenisSync((prev) => !prev)}
                  className={`inline-flex h-7 w-12 items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                    lenisSync ? "bg-[#C84B31]" : "bg-[#2C2C33]"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-[#F4F2ED] transition-transform duration-200 ease-out-expo ${
                      lenisSync ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Dynamic Live Code Block */}
              <pre className="rounded-xl bg-[#0B0B0C] p-4 overflow-x-auto text-sm leading-relaxed text-[#E4E0D8]">
                <code className="font-mono">{generatedSnippet}</code>
              </pre>
            </div>

            {/* Ingredients & CLI Copy */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {active.ingredients.map((ing) => (
                  <Link
                    key={ing.label}
                    href={ing.href}
                    className="inline-flex items-center gap-1 rounded-full bg-[#242429] hover:bg-[#2F2F36] px-3.5 py-1.5 text-sm text-[#E4E0D8] transition-colors"
                  >
                    <span>{ing.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#A8A39A]" />
                  </Link>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyCli}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#0B0B0C] hover:bg-[#141417] px-4 py-3 text-left transition-colors cursor-pointer"
              >
                <code className="font-mono text-sm text-[#F4F2ED] truncate">
                  {cliCommand}
                </code>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#E8664A]">
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-[#58D68D]" />
                      <span className="text-[#58D68D]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ArchitectureSpotlight;
