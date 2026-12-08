"use client";

import React from "react";
import Link from "next/link";
import {
  Heart,
  ArrowRight,
  Layers,
  Activity,
  Terminal,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";
import { useVault } from "./vault-context";
import { registry } from "@/registry";
import { SITE_CONFIG } from "@/config/site";

export interface VaultProCommercialProps {
  isDark?: boolean;
  className?: string;
}

export function VaultProCommercial({
  isDark = true,
  className = "",
}: VaultProCommercialProps) {
  const { setSupportModalOpen } = useVault();
  const totalCount = registry.length;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* 01. Open Source Support & Sponsor Card */}
      <div
        className={`rounded-2xl border p-4.5 space-y-4 shadow-xl transition-all duration-300 ${
          isDark
            ? "bg-[#121214] border-white/10 hover:border-white/20"
            : "bg-white border-zinc-200 shadow-zinc-200/50 hover:border-zinc-300"
        }`}
      >
        {/* 3D Stacked Preview Mockup Banner */}
        <div className="relative h-44 w-full rounded-xl overflow-hidden bg-gradient-to-br from-zinc-950 via-[#18181d] to-black border border-white/10 p-3 flex flex-col justify-between group">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none group-hover:bg-emerald-500/30 transition-all duration-700" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-amber-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[10px] font-mono font-semibold tracking-wider text-white shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>OPEN SOURCE</span>
            </div>
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider font-medium">
              {totalCount} FREE BLOCKS
            </span>
          </div>

          <div className="relative z-0 h-28 w-full flex items-center justify-center [perspective:800px] select-none pointer-events-none overflow-hidden -my-2">
            <div className="absolute w-40 h-22 rounded-lg overflow-hidden border border-white/15 shadow-2xl bg-zinc-900 [transform:rotate(7deg)_translate(28px,-6px)_scale(0.88)] opacity-60 transition-transform duration-500 group-hover:[transform:rotate(9deg)_translate(34px,-8px)_scale(0.9)]">
              <img
                src="/previews/cta-image-zoom/poster.webp"
                alt="CTA Image Zoom"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="absolute w-40 h-22 rounded-lg overflow-hidden border border-white/15 shadow-2xl bg-zinc-900 [transform:rotate(-7deg)_translate(-28px,-6px)_scale(0.88)] opacity-60 transition-transform duration-500 group-hover:[transform:rotate(-9deg)_translate(-34px,-8px)_scale(0.9)]">
              <img
                src="/previews/footer-pixel-mosaic/poster.webp"
                alt="Pixel Mosaic Footer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="relative w-46 h-25 rounded-lg overflow-hidden border border-white/25 shadow-2xl bg-zinc-950 [transform:translateZ(16px)] transition-transform duration-500 group-hover:scale-105">
              <img
                src="/previews/hero-vinyl-showcase/poster.webp"
                alt="Hero Vinyl Showcase"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9px] font-mono text-white/90">
                <span className="truncate">All 51 Blocks Free</span>
                <span className="text-emerald-400 font-semibold">MIT + CC</span>
              </div>
            </div>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-1.5">
          <h3
            className={`text-sm font-semibold tracking-tight leading-snug ${
              isDark ? "text-white" : "text-zinc-900"
            }`}
          >
            100% free &amp; open-source motion vault.
          </h3>
          <p
            className={`text-xs leading-relaxed ${
              isDark ? "text-zinc-400" : "text-zinc-600"
            }`}
          >
            Every WebGL shader, GSAP choreography, and template is free to copy. Help cover hosting &amp; maintenance by sponsoring or starring on GitHub.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-medium transition-all duration-300 cursor-pointer shadow-md text-white bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 hover:brightness-110 active:scale-[0.98] shadow-orange-500/20"
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Donate / Sponsor WUI</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </button>

          <a
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs font-mono font-medium border transition-colors ${
              isDark
                ? "border-white/10 bg-white/[0.03] hover:bg-white/10 text-zinc-200"
                : "border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-900"
            }`}
          >
            <Github className="w-3.5 h-3.5" />
            <span>Star on GitHub</span>
          </a>
        </div>

        {/* Sponsor Slot Invitation */}
        <div
          className={`pt-3 border-t space-y-2 ${
            isDark ? "border-white/5" : "border-zinc-200"
          }`}
        >
          <Link
            href="/sponsors"
            className={`block rounded-xl border border-dashed p-3 text-center transition-colors ${
              isDark
                ? "border-white/15 hover:border-emerald-500/40 bg-white/[0.02]"
                : "border-zinc-300 hover:border-zinc-500 bg-zinc-50"
            }`}
          >
            <div className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>Sponsor Spot Available</span>
            </div>
            <p
              className={`mt-1 text-[11px] leading-snug ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              Feature your product on all {totalCount} Vault pages &amp; README →
            </p>
          </Link>
        </div>
      </div>

      {/* 02. Open-Source Tooling Card */}
      <div
        className={`rounded-2xl border p-4.5 space-y-3.5 transition-colors ${
          isDark ? "bg-[#121214] border-white/10" : "bg-white border-zinc-200"
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-[10px] font-mono uppercase tracking-wider font-semibold ${
              isDark ? "text-zinc-400" : "text-zinc-600"
            }`}
          >
            Studio Tooling
          </span>
          <span className="text-[10px] font-mono text-emerald-500 font-medium">
            Open Source
          </span>
        </div>

        <div className="space-y-2">
          <Link
            href="/vault/installation"
            className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all ${
              isDark
                ? "bg-white/[0.02] border-white/5 hover:bg-white/5 hover:border-white/15"
                : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground truncate group-hover:text-emerald-400 transition-colors">
                  Installation Guide
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  @wui/setup &amp; MCP Docs
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/studio"
            className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all ${
              isDark
                ? "bg-white/[0.02] border-white/5 hover:bg-white/5 hover:border-white/15"
                : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground truncate group-hover:text-orange-400 transition-colors">
                  Page Studio
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  Visual Scene Assembler
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/vault/easings"
            className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all ${
              isDark
                ? "bg-white/[0.02] border-white/5 hover:bg-white/5 hover:border-white/15"
                : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground truncate group-hover:text-sky-400 transition-colors">
                  Easings Lab
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  Spring &amp; Bezier Physics
                </div>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>

          {SITE_CONFIG.isReaEnabled && (
            <Link
              href="/rea-lab"
              className={`group flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                isDark
                  ? "bg-white/[0.02] border-white/5 hover:bg-white/5 hover:border-white/15"
                  : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Terminal className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-foreground truncate group-hover:text-emerald-400 transition-colors">
                    REA Reverse Lab
                  </div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    Local Dev Inspector
                  </div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
