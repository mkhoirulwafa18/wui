"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Copy, Check, ExternalLink, SlidersHorizontal, Play, Sparkles, Layers, Box } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { registry } from "@/registry";
import type {
  SectionCategory,
  VaultCategory,
  SectionTier,
  AnimationEngine,
  ComplexityLevel,
  WuiTheme,
  ItemType,
  VaultControlDef,
} from "@/registry/schema";

export interface SectionPreviewCardProps {
  item: {
    name: string;
    title: string;
    itemType?: ItemType;
    category: VaultCategory | SectionCategory | string;
    tier: SectionTier;
    engines: AnimationEngine[];
    level?: ComplexityLevel;
    defaultTheme?: WuiTheme;
    previewVideo?: string;
    previewPoster?: string;
    featuredSpan?: "full" | "half";
    composedOf?: string[];
    usedInScenes?: string[];
    controls?: Record<string, VaultControlDef>;
  };
  categoryIndex?: string;
}

const ENGINE_LABELS: Record<AnimationEngine, string> = {
  css: "CSS",
  motion: "MOTION",
  gsap: "GSAP",
  three: "THREE.JS",
};

const THEME_SWATCHES: Record<WuiTheme, { label: string; dotClass: string }> = {
  original: { label: "Original", dotClass: "bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-500 border-white/40" },
  obsidian: { label: "Obsidian", dotClass: "bg-[#09090b] border-zinc-700" },
  alabaster: { label: "Alabaster", dotClass: "bg-white border-zinc-300" },
  cream: { label: "Cream", dotClass: "bg-[#F7F4EF] border-[#D5CFC2]" },
  stone: { label: "Stone", dotClass: "bg-[#292524] border-stone-600" },
  cobalt: { label: "Cobalt", dotClass: "bg-[#1D4ED8] border-blue-400" },
};

export function SectionPreviewCard({
  item,
  categoryIndex = "01",
}: SectionPreviewCardProps) {
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isResource = item.itemType === "resource";
  const videoSrc = item.previewVideo || `/previews/${item.name}/preview.webm`;
  const posterSrc = item.previewPoster || `/previews/${item.name}/poster.webp`;
  const cliCommand = `npx shadcn@latest add @wui/${item.name}`;

  const themeMeta = THEME_SWATCHES[item.defaultTheme || "obsidian"] || THEME_SWATCHES.obsidian;

  // Resolve composed resources metadata for scenes
  const composedResourceItems = !isResource && item.composedOf?.length
    ? item.composedOf
        .map((slug) => registry.find((r) => r.name === slug))
        .filter((r): r is (typeof registry)[number] => Boolean(r))
    : [];

  // Video playback is STRICTLY hover-only (no auto-play on scroll)
  const handleMouseEnter = () => {
    const video = videoRef.current;
    if (video && !videoError) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    const video = videoRef.current;
    if (video && !videoError) {
      video.pause();
      video.currentTime = 0;
      setIsPlaying(false);
    }
  };

  const copyToClipboard = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(cliCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative flex flex-col rounded-3xl border border-[#DCD6C8] bg-[#EFECE4] hover:border-[#141311]/40 transition-all duration-300 shadow-[0_10px_30px_-15px_rgba(20,19,17,0.08)] hover:shadow-[0_24px_50px_-15px_rgba(20,19,17,0.16)] overflow-hidden"
    >
      {/* Top Spec Header (E2 Warm Studio Frame) */}
      <div className="px-4 sm:px-5 py-3 bg-[#FCFBF9] border-b border-[#DCD6C8] flex items-center justify-between text-xs">
        {/* Left: Type Pill + Title + Theme Dot */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          {/* Item Type Badge */}
          <span
            className={`font-mono text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 ${
              isResource
                ? "bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700"
                : "bg-blue-100 text-blue-900 border border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700"
            }`}
          >
            {isResource ? "⚡ RESOURCE" : "🎬 SCENE"}
          </span>

          <span className="font-mono text-[10px] text-[#524E48] shrink-0 font-medium">
            [{categoryIndex} // {String(item.category).toUpperCase()}]
          </span>

          <Link
            href={`/blocks/${item.name}`}
            className="font-semibold text-[#141311] hover:text-[#C84B31] transition-colors truncate text-[13px]"
          >
            {item.title}
          </Link>

          <div
            className="flex items-center gap-1 shrink-0 ml-0.5"
            title={`Default Theme: ${themeMeta.label}`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full border shadow-xs ${themeMeta.dotClass}`}
            />
          </div>
        </div>

        {/* Right: Complexity + Engines + Tier */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isResource && item.usedInScenes && item.usedInScenes.length > 0 && (
            <Link
              href={`/blocks/${item.name}`}
              className="hidden sm:inline-flex items-center gap-1 font-mono text-[9px] px-2 py-0.5 rounded-full bg-[#EAE5DA] text-[#141311] border border-[#D5CFC2] hover:bg-[#E0DBD0] transition-colors"
              title={`Used in ${item.usedInScenes.length} composed scenes`}
            >
              <span>Used in {item.usedInScenes.length} Scenes ↗</span>
            </Link>
          )}

          {item.controls && Object.keys(item.controls).length > 0 && (
            <span
              className="hidden sm:inline-flex items-center gap-1 font-mono text-[9px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 uppercase font-semibold"
              title="Interactive Parameter Playground Available"
            >
              <span>🎛️ {Object.keys(item.controls).length} Props</span>
            </span>
          )}

          {item.level !== undefined && (
            <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-md bg-[#EAE5DA] text-[#141311] border border-[#D5CFC2] uppercase font-semibold">
              LVL {item.level}
            </span>
          )}

          {item.engines.map((eng) => (
            <Badge
              key={eng}
              variant="outline"
              className="text-[9px] font-mono px-1.5 py-0 border-[#D5CFC2] text-[#524E48] uppercase bg-[#EAE5DA]/50"
            >
              {ENGINE_LABELS[eng] || eng}
            </Badge>
          ))}

          <Badge
            variant="secondary"
            className={`text-[9px] font-mono px-2 py-0 uppercase ${
              item.tier === "pro"
                ? "bg-[#C84B31]/15 text-[#C84B31] border border-[#C84B31]/30 hover:bg-[#C84B31]/25 font-bold"
                : "bg-[#EAE5DA] text-[#524E48] border border-[#D5CFC2]"
            }`}
          >
            {item.tier === "pro" ? "FLAGSHIP" : "OSS"}
          </Badge>
        </div>
      </div>

      {/* Recessed Studio Well with Dot-Matrix Mesh */}
      <div className="p-3 sm:p-4 bg-[#EAE5DA] [background-image:radial-gradient(rgba(20,19,17,0.12)_1px,transparent_1px)] [background-size:16px_16px]">
        {/* Inner Artboard Bezel: 16/10 for atomic resources, 16/9 for composed scenes */}
        <div className={`relative ${isResource ? "aspect-16/10" : "aspect-16/9"} w-full rounded-2xl border border-[#141311]/15 overflow-hidden bg-zinc-950 shadow-xl`}>
          <Link
            href={`/blocks/${item.name}`}
            className="block w-full h-full cursor-pointer relative"
            aria-label={`Inspect ${item.title}`}
          >
            {/* Video preview strictly on hover with Retina Poster Base */}
            {!videoError ? (
              <video
                ref={videoRef}
                src={videoSrc}
                poster={posterSrc}
                muted
                loop
                playsInline
                preload="metadata"
                onPlaying={() => setIsPlaying(true)}
                onError={() => setVideoError(true)}
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.015]"
              />
            ) : (
              <img
                src={posterSrc}
                alt={item.title}
                className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.015]"
              />
            )}

            {/* Subtle Studio Vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15 pointer-events-none opacity-60 group-hover:opacity-40 transition-opacity" />
          </Link>

          {/* Top-Right Telemetry Status Pill */}
          <div className="absolute top-2.5 right-2.5 pointer-events-none z-10 transition-all duration-200">
            {isPlaying ? (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/80 backdrop-blur-md border border-[#C84B31]/50 font-mono text-[9px] text-[#F6F3EC] shadow-lg">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C84B31] animate-pulse" />
                <span>60 FPS LOOP</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 font-mono text-[9px] text-zinc-300">
                <Play className="h-2 w-2 fill-current opacity-70" />
                <span>IN VIEWPORT</span>
              </div>
            )}
          </div>

          {/* Dual Hover Action Dock (D3) */}
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-20 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
            {/* Left: CLI Button */}
            <button
              onClick={copyToClipboard}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/85 hover:bg-zinc-800 border border-white/20 text-[11px] font-mono text-[#F6F3EC] transition-all shadow-lg active:scale-95 cursor-pointer backdrop-blur-md"
              title="Copy shadcn add command"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400 font-sans text-[11px]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-zinc-400" />
                  <span>Copy CLI</span>
                </>
              )}
            </button>

            {/* Right: Studio + Live Canvas Buttons */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <Link
                href={`/studio?block=${item.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-white/20 text-[11px] font-mono text-[#F6F3EC] shadow-md backdrop-blur-md transition-colors"
                title="Open in Page Studio"
              >
                <SlidersHorizontal className="h-3 w-3 text-[#C84B31]" />
                <span>Studio</span>
              </Link>
              <Link
                href={`/blocks/${item.name}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#141311] hover:bg-[#292724] text-[#F6F3EC] text-[11px] font-medium shadow-md transition-all active:scale-95 border border-white/10"
              >
                <span>Live Canvas & Code</span>
                <ExternalLink className="h-3 w-3 ml-0.5 opacity-80" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Recipe Strip for Composed Scenes */}
      {composedResourceItems.length > 0 && (
        <div className="px-4 py-2.5 bg-[#FCFBF9] border-t border-[#DCD6C8] flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[10px] text-[#524E48] font-semibold uppercase flex items-center gap-1">
            <span>🧩 Built with {composedResourceItems.length} Resources:</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {composedResourceItems.map((res) => (
              <Link
                key={res.name}
                href={`/blocks/${res.name}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAE5DA] hover:bg-[#E0DBD0] border border-[#D5CFC2] text-[10px] font-mono text-[#141311] transition-colors"
                title={`Inspect atomic resource: ${res.title}`}
              >
                <span>{res.title}</span>
                <span className="text-[#C84B31]">↗</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default SectionPreviewCard;

