"use client";

import React from "react";
import Link from "next/link";
import { useVault } from "./vault-context";
import { SITE_CONFIG } from "@/config/site";
import { registry } from "@/registry";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Heart, Coffee, Sparkles, ArrowUpRight, ArrowRight } from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";

export function ProUnlockModal() {
  const { supportModalOpen, setSupportModalOpen, vaultTheme } = useVault();
  const isDark = vaultTheme === "dark";
  const totalCount = registry.length;

  return (
    <Dialog open={supportModalOpen} onOpenChange={setSupportModalOpen}>
      <DialogContent
        className={`max-w-md ${
          isDark
            ? "bg-[#141414] border-white/10 text-white"
            : "bg-[#FCFBF9] border-[#D5CFC2] text-[#141311]"
        } p-6 space-y-5 rounded-2xl shadow-2xl`}
      >
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
              100% Free &amp; Open Source
            </span>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight">
            Support WUI Open Source
          </DialogTitle>
          <DialogDescription
            className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"} leading-relaxed`}
          >
            All {totalCount} primitives, Three.js shaders, GSAP scenes, and full templates are free under{" "}
            {SITE_CONFIG.licenseName}. Community donations and sponsors keep the registry, previews, and updates alive.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5">
          <a
            href={SITE_CONFIG.funding.githubSponsors}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-medium transition-all bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white hover:brightness-110 shadow-md shadow-orange-500/20"
          >
            <span className="flex items-center gap-2.5 font-semibold">
              <Sparkles className="h-4 w-4" />
              <span>Studio / Founding Sponsor (GitHub Sponsors)</span>
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </a>

          <a
            href={SITE_CONFIG.funding.kofi}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-medium transition-colors ${
              isDark
                ? "border-white/10 bg-[#1c1c1c] hover:bg-white/10 text-zinc-100"
                : "border-[#D5CFC2] bg-white hover:bg-[#EAE5DA] text-[#141311]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Coffee className="h-4 w-4 text-amber-400" />
              <span>One-Time Coffee / Tip (Ko-fi, 0% fee)</span>
            </span>
            <ArrowUpRight className="h-4 w-4 opacity-60" />
          </a>

          <a
            href={SITE_CONFIG.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-mono transition-colors ${
              isDark
                ? "border-white/10 bg-transparent hover:bg-white/5 text-zinc-300"
                : "border-[#D5CFC2] bg-transparent hover:bg-black/5 text-[#524E48]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Github className="h-4 w-4" />
              <span>Star {SITE_CONFIG.githubRepo} on GitHub</span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
          </a>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
          <Link
            href="/sponsors"
            onClick={() => setSupportModalOpen(false)}
            className="text-emerald-400 hover:underline inline-flex items-center gap-1 font-semibold"
          >
            <span>View Sponsor Tiers</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
          <span className="text-zinc-500">{SITE_CONFIG.licenseShort}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const SupportWuiModal = ProUnlockModal;
