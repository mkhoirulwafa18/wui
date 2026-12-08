"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useVault } from "@/components/vault/vault-context";
import {
  ArrowLeft,
  Copy,
  Check,
  Play,
  RotateCcw,
  Sparkles,
  Activity,
  Layers,
  Code2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface EaseItem {
  id: string;
  name: string;
  type: "gsap" | "css" | "motion";
  codeSnippet: string;
  cssBezier: string;
  durationMs: number;
  description: string;
  formulaNote?: string;
}

const EASING_ITEMS: EaseItem[] = [
  // GSAP Presets
  {
    id: "gsap-expo-out",
    name: "expo.out",
    type: "gsap",
    codeSnippet: `ease: "expo.out"`,
    cssBezier: "cubic-bezier(0.16, 1, 0.3, 1)",
    durationMs: 900,
    description: "Explosive snappy entrance with an ultra-smooth long landing tail.",
    formulaNote: "Standard for headline character reveals and modal popups.",
  },
  {
    id: "gsap-power4-out",
    name: "power4.out",
    type: "gsap",
    codeSnippet: `ease: "power4.out"`,
    cssBezier: "cubic-bezier(0.25, 1, 0.5, 1)",
    durationMs: 800,
    description: "Strong initial thrust with rapid deceleration.",
    formulaNote: "Ideal for slide-in drawer menus and accordion panels.",
  },
  {
    id: "gsap-power3-in-out",
    name: "power3.inOut",
    type: "gsap",
    codeSnippet: `ease: "power3.inOut"`,
    cssBezier: "cubic-bezier(0.77, 0, 0.175, 1)",
    durationMs: 1100,
    description: "Symmetrical cinematic glide with graceful acceleration and landing.",
    formulaNote: "Standard for full-page transitions and carousel tracks.",
  },
  {
    id: "gsap-back-out",
    name: "back.out(1.7)",
    type: "gsap",
    codeSnippet: `ease: "back.out(1.7)"`,
    cssBezier: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    durationMs: 750,
    description: "Snappy forward overshoot that pulls back into final position.",
    formulaNote: "Adds physical tactile weight to tags and badges.",
  },

  // CSS cubic-bezier Presets
  {
    id: "css-snappy-reveal",
    name: "Snappy Reveal",
    type: "css",
    codeSnippet: `transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);`,
    cssBezier: "cubic-bezier(0.22, 1, 0.36, 1)",
    durationMs: 500,
    description: "High-craft fast-settling UI transition for interactive buttons.",
    formulaNote: "Used in Atelier dual rollup button and pill tabs.",
  },
  {
    id: "css-editorial-drift",
    name: "Editorial Drift",
    type: "css",
    codeSnippet: `transition-timing-function: cubic-bezier(0.19, 1, 0.22, 1);`,
    cssBezier: "cubic-bezier(0.19, 1, 0.22, 1)",
    durationMs: 1000,
    description: "Ultra-luxurious slow editorial glide.",
    formulaNote: "Replicates high-end gallery image zooms and typography parallax.",
  },
  {
    id: "css-spring-overshoot",
    name: "CSS Spring Overshoot",
    type: "css",
    codeSnippet: `transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);`,
    cssBezier: "cubic-bezier(0.34, 1.56, 0.64, 1)",
    durationMs: 600,
    description: "CSS-only elastic pop with 156% overshoot peak.",
    formulaNote: "Pure CSS alternative to JS spring physics.",
  },

  // Motion Springs
  {
    id: "motion-snappy",
    name: "Snappy Spring",
    type: "motion",
    codeSnippet: `transition={{ type: "spring", stiffness: 380, damping: 30 }}`,
    cssBezier: "cubic-bezier(0.2, 1.4, 0.4, 1)",
    durationMs: 550,
    description: "High stiffness zero-slop spring for tactile clicks and tab morphs.",
    formulaNote: "Stiffness 380, Damping 30. Zero bounce slop.",
  },
  {
    id: "motion-smooth",
    name: "Smooth Glide Spring",
    type: "motion",
    codeSnippet: `transition={{ type: "spring", stiffness: 200, damping: 25 }}`,
    cssBezier: "cubic-bezier(0.25, 1, 0.5, 1)",
    durationMs: 750,
    description: "Balanced natural spring with damped inertia.",
    formulaNote: "Stiffness 200, Damping 25. Perfect for floating panels.",
  },
  {
    id: "motion-editorial",
    name: "Editorial Heavy Spring",
    type: "motion",
    codeSnippet: `transition={{ type: "spring", stiffness: 120, damping: 20, mass: 1.2 }}`,
    cssBezier: "cubic-bezier(0.16, 1, 0.3, 1)",
    durationMs: 1100,
    description: "Weighted museum glide with deliberate inertia.",
    formulaNote: "Mass 1.2, Stiffness 120, Damping 20.",
  },
];

function EasingsContent() {
  const { vaultTheme } = useVault();
  const isDark = vaultTheme === "dark";

  const [activeFilter, setActiveFilter] = useState<"all" | "gsap" | "css" | "motion">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playStates, setPlayStates] = useState<Record<string, boolean>>({});

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handlePlay = (id: string) => {
    setPlayStates((prev) => ({ ...prev, [id]: false }));
    requestAnimationFrame(() => {
      setPlayStates((prev) => ({ ...prev, [id]: true }));
    });
  };

  const handleReplayAll = () => {
    setPlayStates({});
    setTimeout(() => {
      const allActive: Record<string, boolean> = {};
      EASING_ITEMS.forEach((it) => {
        allActive[it.id] = true;
      });
      setPlayStates(allActive);
    }, 50);
  };

  const filtered =
    activeFilter === "all"
      ? EASING_ITEMS
      : EASING_ITEMS.filter((i) => i.type === activeFilter);

  return (
    <div className="flex-1 flex flex-col min-h-full pb-20">
      {/* Top Breadcrumb Strip */}
      <header
        className={`px-6 py-3.5 flex items-center justify-between border-b ${
          isDark
            ? "border-white/[0.08] bg-[#0e0e0e]/80"
            : "border-[#DCD6C8] bg-[#F6F3EC]/80"
        } backdrop-blur-md sticky top-0 z-20`}
      >
        <div className="flex items-center gap-2 text-xs font-mono">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 gap-1.5"
            asChild
          >
            <Link href="/vault">
              <ArrowLeft className="h-3 w-3" />
              <span>The Vault</span>
            </Link>
          </Button>
          <span className="text-zinc-600">/</span>
          <span className="text-emerald-400 font-semibold">Easings & Springs</span>
        </div>

        <button
          onClick={handleReplayAll}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-medium transition-colors ${
            isDark
              ? "bg-white/10 hover:bg-white/20 text-white"
              : "bg-[#141311] hover:bg-[#292724] text-[#F6F3EC]"
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Replay All Physics</span>
        </button>
      </header>

      {/* Hero Welcome Header */}
      <div className="py-10 sm:py-12 text-center max-w-xl mx-auto px-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono mb-3 bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <Activity className="w-3.5 h-3.5" />
          <span>CURVE LAB // 60FPS PHYSICS</span>
        </div>

        <h1
          className={`text-4xl sm:text-5xl font-semibold tracking-tight ${
            isDark ? "text-white" : "text-[#141311]"
          }`}
        >
          Easings & Springs Vault
        </h1>

        <p
          className={`mt-2.5 text-xs sm:text-sm max-w-md mx-auto ${
            isDark ? "text-zinc-400" : "text-[#524E48]"
          }`}
        >
          WUI's signature GSAP eases, CSS cubic-beziers, and calibrated motion/react spring
          configs extracted from award-winning productions.
        </p>

        {/* Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {[
            { id: "all", label: "All Physics" },
            { id: "gsap", label: "GSAP Eases" },
            { id: "css", label: "CSS Beziers" },
            { id: "motion", label: "Motion Springs" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id as any)}
              className={`px-3 py-1 rounded-full text-xs font-mono transition-colors ${
                activeFilter === f.id
                  ? "bg-emerald-500 text-black font-bold"
                  : isDark
                  ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                  : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="px-6 w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((item) => {
          const isPlaying = playStates[item.id] ?? false;
          const isCopied = copiedId === item.id;

          return (
            <div
              key={item.id}
              className={`rounded-2xl p-4 sm:p-5 flex flex-col justify-between border transition-all shadow-md ${
                isDark
                  ? "bg-[#161616] border-white/10 hover:border-white/20"
                  : "bg-white border-[#DCD6C8] hover:border-[#141311]"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                      item.type === "gsap"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : item.type === "css"
                        ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                        : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    }`}
                  >
                    {item.type.toUpperCase()}
                  </span>

                  <button
                    onClick={() => handlePlay(item.id)}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 ${
                      isDark
                        ? "bg-white/10 text-zinc-300 hover:text-white"
                        : "bg-black/5 text-[#141311]"
                    }`}
                    title="Play animation"
                  >
                    <Play className="w-3 h-3 fill-current ml-0.5" />
                  </button>
                </div>

                <div>
                  <h3
                    className={`text-base font-semibold ${
                      isDark ? "text-white" : "text-[#141311]"
                    }`}
                  >
                    {item.name}
                  </h3>
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      isDark ? "text-zinc-400" : "text-[#524E48]"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                {/* Interactive Physics Track */}
                <div
                  className={`relative h-12 w-full rounded-xl overflow-hidden flex items-center px-3 border ${
                    isDark
                      ? "bg-[#0f0f0f] border-white/10"
                      : "bg-[#F6F3EC] border-[#DCD6C8]"
                  }`}
                >
                  {/* Hairline track guideline */}
                  <div className="absolute inset-x-3 h-0.5 bg-current opacity-10" />

                  {/* Animated Ball */}
                  <div
                    className="relative w-4 h-4 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)] z-10"
                    style={{
                      transform: isPlaying ? "translateX(calc(100% * 12))" : "translateX(0)",
                      transition: isPlaying
                        ? `transform ${item.durationMs}ms ${item.cssBezier}`
                        : "none",
                    }}
                  />
                </div>

                {item.formulaNote && (
                  <p className="text-[10px] font-mono text-zinc-500">
                    💡 {item.formulaNote}
                  </p>
                )}
              </div>

              {/* Code Snippet Box + 1-Click Copy */}
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                <code
                  className={`font-mono text-[11px] truncate px-2 py-1 rounded-md border flex-1 ${
                    isDark
                      ? "bg-white/5 border-white/10 text-zinc-300"
                      : "bg-[#EAE5DA] border-[#D5CFC2] text-[#141311]"
                  }`}
                >
                  {item.codeSnippet}
                </code>

                <button
                  onClick={() => handleCopy(item.id, item.codeSnippet)}
                  className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-mono flex items-center gap-1 transition-colors ${
                    isCopied
                      ? "bg-emerald-500 text-black font-bold"
                      : isDark
                      ? "bg-white/10 hover:bg-white/20 text-white"
                      : "bg-[#141311] hover:bg-[#292724] text-[#F6F3EC]"
                  }`}
                  title="Copy Code"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EasingsPage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center p-12 text-xs font-mono text-zinc-500">Loading Easings Vault...</div>}>
      <EasingsContent />
    </Suspense>
  );
}
