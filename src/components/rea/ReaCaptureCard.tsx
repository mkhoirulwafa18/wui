"use client";

import React, { useState } from "react";
import {
  Activity,
  Camera,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Film,
  Layers,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReaCaptureItem, ReaMirrorSite } from "@/components/rea/types";

interface ReaCaptureCardProps {
  isDark: boolean;
  kind: "capture" | "mirror";
  capture?: ReaCaptureItem;
  mirror?: ReaMirrorSite;
  snapVersion?: number;
  targetNiche: string;
  onChangeTargetNiche: (val: string) => void;
  onInspect: (slug: string, isMirror: boolean) => void;
  onCopyPrompt: (
    slug: string,
    isMirror: boolean,
    stage: 1 | 2 | "decompose",
    meta: { category: string; itemType: string; theme: string; engineLock: string }
  ) => Promise<void>;
  onSnap?: (slug: string) => Promise<void>;
  onDeobfuscate: (slug: string, isMirror: boolean) => Promise<void>;
  onToggleReplay?: (slug: string, currentlyReplaying: boolean) => Promise<void>;
  isSnapping?: boolean;
  isDeobfuscating?: boolean;
  isTogglingReplay?: boolean;
  copiedKey?: string | null;
}

function formatBytes(bytes = 0): string {
  if (!bytes) return "0 KB";
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function getEngineLock(kind: "capture" | "mirror", capture?: ReaCaptureItem, mirror?: ReaMirrorSite): string {
  if (kind === "mirror") return (mirror?.engineLock || "css").toLowerCase();
  const recs = capture?.engineRecommendation || [];
  const hasThree = Boolean(capture?.hasWebGLCanvas) || recs.includes("three");
  const hasGsap = recs.includes("gsap") || Boolean(capture?.runtimeGsap?.gsapDetected);
  if (hasThree && hasGsap) return "three+gsap";
  if (hasThree) return "three";
  if (hasGsap) return "gsap";
  if (recs.includes("motion")) return "motion";
  return "css";
}

function engineBadgeTone(engine: string): string {
  if (engine.includes("three")) return "border-sky-500/40 bg-sky-500/10 text-sky-400";
  if (engine.includes("gsap")) return "border-emerald-500/40 bg-emerald-500/10 text-emerald-400";
  if (engine.includes("motion")) return "border-violet-500/40 bg-violet-500/10 text-violet-400";
  return "border-zinc-500/30 bg-zinc-500/10 text-zinc-400";
}

export function ReaCaptureCard({
  isDark,
  kind,
  capture,
  mirror,
  snapVersion = 0,
  targetNiche,
  onChangeTargetNiche,
  onInspect,
  onCopyPrompt,
  onSnap,
  onDeobfuscate,
  onToggleReplay,
  isSnapping = false,
  isDeobfuscating = false,
  isTogglingReplay = false,
  copiedKey = null,
}: ReaCaptureCardProps) {
  const isMirror = kind === "mirror";
  const slug = isMirror ? mirror!.slug : capture!.name;
  const engineLock = getEngineLock(kind, capture, mirror);
  const category = isMirror ? "templates" : String(capture?.category || "sections-layouts");
  const itemType = isMirror ? "template" : String(capture?.itemType || "section");
  const theme = isMirror ? "original" : String(capture?.defaultTheme || capture?.theme || "original");
  const sourceUrl = isMirror ? mirror?.sourceUrl : capture?.url;
  const hasAnalysis = isMirror ? Boolean(mirror?.hasAnalysis) : Boolean(capture?.hasBundleAnalysis);

  const hasStoryboard =
    !isMirror &&
    (capture?.mode === "video" ||
      capture?.savedMedia?.some((m) => m.name.includes("storyboard")));

  const [showStoryboard, setShowStoryboard] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const mediaBase = isMirror ? `/api/rea/media/_mirrors/${slug}` : `/api/rea/media/${slug}`;
  const previewSrc = showStoryboard
    ? `${mediaBase}/media/video-storyboard.png?v=${snapVersion}`
    : `${mediaBase}/element-crop.png?v=${snapVersion}`;

  const telemetry = isMirror ? mirror?.telemetry : capture?.runtimeTelemetry;
  const avgFps = telemetry?.performance?.avgFps;
  const shaderCount =
    telemetry?.shadersCount ?? telemetry?.webgl?.shadersCount ?? telemetry?.webgl?.shaders?.length ?? 0;

  const cardSurface = isDark
    ? "bg-zinc-950/90 border-zinc-800/80 hover:border-zinc-700 text-zinc-100"
    : "bg-white border-zinc-200 hover:border-zinc-300 text-zinc-900";
  const mutedCls = isDark ? "text-zinc-400" : "text-zinc-500";
  const metaPayload = { category, itemType, theme, engineLock };

  return (
    <article
      className={`group rounded-2xl border overflow-hidden flex flex-col transition-colors ${cardSurface}`}
    >
      {/* Visual Specimen Frame */}
      <div
        onClick={() => onInspect(slug, isMirror)}
        className={`relative aspect-[16/10] w-full overflow-hidden cursor-pointer border-b ${
          isDark ? "bg-zinc-900 border-zinc-800/80" : "bg-zinc-100 border-zinc-200"
        }`}
      >
        {!imgFailed ? (
          <img
            src={previewSrc}
            alt={slug}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
            <Cpu className={`w-6 h-6 mb-2 ${mutedCls}`} />
            <span className={`text-xs font-mono ${mutedCls}`}>{slug}</span>
            <span className={`text-[10px] mt-1 ${mutedCls}`}>
              Click Snap or Inspect to generate preview
            </span>
          </div>
        )}

        {/* Top-left badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider border backdrop-blur-md ${engineBadgeTone(
              engineLock
            )}`}
          >
            {engineLock}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-black/65 text-zinc-200 border border-white/10 backdrop-blur-md">
            {isMirror ? "FULL MIRROR" : itemType}
          </span>
        </div>

        {/* Top-right quick overlay controls */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {hasStoryboard && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setImgFailed(false);
                setShowStoryboard((s) => !s);
              }}
              className="px-2 py-1 rounded-lg bg-black/75 text-zinc-100 border border-white/15 text-[10px] font-mono inline-flex items-center gap-1 hover:bg-black"
            >
              <Film className="w-3 h-3" />
              {showStoryboard ? "Peak" : "4×3 Sheet"}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect(slug, isMirror);
            }}
            className="px-2.5 py-1 rounded-lg bg-black/75 text-white border border-white/15 text-[10px] font-medium inline-flex items-center gap-1 hover:bg-black"
          >
            <Activity className="w-3 h-3 text-sky-400" />
            Inspect
          </button>
        </div>

        {/* Bottom subtle telemetry ribbon */}
        {(isMirror || avgFps || shaderCount > 0 || hasAnalysis) && (
          <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center gap-1.5 flex-wrap">
              {isMirror && (
                <span className="px-2 py-0.5 rounded-md bg-black/70 text-zinc-200 text-[10px] font-mono backdrop-blur-md">
                  {mirror!.totalAssets} assets · {formatBytes(mirror!.totalBytes)}
                </span>
              )}
              {avgFps && (
                <span className="px-2 py-0.5 rounded-md bg-black/70 text-emerald-300 text-[10px] font-mono backdrop-blur-md">
                  {avgFps} FPS
                </span>
              )}
              {shaderCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-black/70 text-sky-300 text-[10px] font-mono backdrop-blur-md">
                  {shaderCount} GLSL
                </span>
              )}
            </div>
            {hasAnalysis && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-mono backdrop-blur-md">
                AST
              </span>
            )}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex-1 flex flex-col gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight truncate" title={slug}>
              {slug}
            </h3>
            {sourceUrl && (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={`p-1 rounded-md hover:bg-zinc-500/15 ${mutedCls}`}
                title={sourceUrl}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className={`mt-0.5 flex items-center gap-2 text-[11px] font-mono ${mutedCls}`}>
            <span>{category}</span>
            <span>·</span>
            <span>theme:{theme}</span>
          </div>
        </div>

        {/* Inline Target Niche for Stage 2 De-Clone */}
        <div>
          <input
            type="text"
            value={targetNiche}
            onChange={(e) => onChangeTargetNiche(e.target.value)}
            placeholder="Stage 2 Target Niche (e.g. Bespoke Watchmaking Studio)..."
            className={`w-full h-8 px-2.5 rounded-lg border text-xs outline-none ${
              isDark
                ? "bg-zinc-900/80 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600"
                : "bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500"
            }`}
          />
        </div>

        {/* Prompt Copy Row (Stage 1 / Stage 2 / Decompose) */}
        <div className="grid grid-cols-3 gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onCopyPrompt(slug, isMirror, 1, metaPayload)}
            className="h-8 px-2 text-[11px] font-medium gap-1 active:scale-[0.97]"
          >
            {copiedKey === `${slug}:1` ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            Stage 1
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => onCopyPrompt(slug, isMirror, 2, metaPayload)}
            className="h-8 px-2 text-[11px] font-medium gap-1 active:scale-[0.97]"
          >
            {copiedKey === `${slug}:2` ? (
              <Check className="w-3 h-3 text-emerald-300" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            Stage 2
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onCopyPrompt(slug, isMirror, "decompose", metaPayload)}
            className="h-8 px-2 text-[11px] font-medium gap-1 active:scale-[0.97]"
          >
            {copiedKey === `${slug}:decompose` ? (
              <Check className="w-3 h-3 text-emerald-400" />
            ) : (
              <Layers className="w-3 h-3" />
            )}
            Atoms
          </Button>
        </div>

        {/* Utility Footer Row */}
        <div
          className={`pt-2 mt-auto border-t flex items-center justify-between gap-1.5 ${
            isDark ? "border-zinc-800/70" : "border-zinc-200/80"
          }`}
        >
          <button
            type="button"
            onClick={() => onInspect(slug, isMirror)}
            className="text-[11px] font-medium text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Telemetry & Assets
          </button>

          <div className="flex items-center gap-1">
            {!isMirror && onSnap && (
              <button
                type="button"
                disabled={isSnapping}
                onClick={() => onSnap(slug)}
                title="Render fresh Retina snapshot"
                className={`px-2 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1 transition-colors ${
                  isDark
                    ? "border-zinc-800 hover:bg-zinc-900 text-zinc-300"
                    : "border-zinc-200 hover:bg-zinc-100 text-zinc-700"
                }`}
              >
                {isSnapping ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
                Snap
              </button>
            )}

            <button
              type="button"
              disabled={isDeobfuscating}
              onClick={() => onDeobfuscate(slug, isMirror)}
              title="Run AST-aware Three.js + GSAP deobfuscator"
              className={`px-2 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1 transition-colors ${
                isDark
                  ? "border-zinc-800 hover:bg-zinc-900 text-zinc-300"
                  : "border-zinc-200 hover:bg-zinc-100 text-zinc-700"
              }`}
            >
              {isDeobfuscating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wrench className="w-3 h-3" />}
              AST
            </button>

            {isMirror && onToggleReplay && (
              <button
                type="button"
                disabled={isTogglingReplay}
                onClick={() => onToggleReplay(slug, Boolean(mirror?.isReplaying))}
                className={`px-2 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  mirror?.isReplaying
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                }`}
              >
                {isTogglingReplay ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : mirror?.isReplaying ? (
                  <Square className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                {mirror?.isReplaying ? "Stop" : "Replay"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
