"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useVault } from "@/components/vault/vault-context";
import { SITE_CONFIG } from "@/config/site";
import { SectionViewport } from "@/components/shell/section-viewport";
import { VaultActionCapsule } from "@/components/vault/vault-action-capsule";
import { VaultInstallationSection } from "@/components/vault/vault-installation-section";
import { VaultPropsSection } from "@/components/vault/vault-props-section";
import { VaultProCommercial } from "@/components/vault/vault-pro-commercial";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";
import type { CodeViewerFile } from "@/components/shell/code-viewer";
import { getNormalizedItemType } from "@/registry/schema";
import type {
  SectionTier,
  AnimationEngine,
  SectionCategory,
  ComplexityLevel,
  WuiTheme,
  ItemType,
  VaultControlDef,
} from "@/registry/schema";

export interface SerializableVaultItem {
  name: string;
  title: string;
  description?: string;
  category: SectionCategory;
  tier: SectionTier;
  engines: AnimationEngine[];
  level?: ComplexityLevel;
  defaultTheme?: WuiTheme;
  itemType?: ItemType;
  defaultZoom?: 1 | 1.25 | 1.5;
  controls?: Record<string, VaultControlDef>;
  composedOf?: string[];
  usedInScenes?: string[];
}

export interface VaultDetailViewProps {
  item: SerializableVaultItem;
  files: CodeViewerFile[];
  usageCode?: string;
  composedResources: SerializableVaultItem[];
  usedInSceneItems: SerializableVaultItem[];
  categoryIndex: string;
  total: number;
  prevItem: { name: string; title: string };
  nextItem: { name: string; title: string };
  cliCommand: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
}

export function VaultDetailView({
  item,
  files,
  composedResources,
  usedInSceneItems,
  categoryIndex,
  total,
  prevItem,
  nextItem,
  cliCommand,
  dependencies = [],
  devDependencies = [],
  registryDependencies = [],
}: VaultDetailViewProps) {
  const router = useRouter();
  const { vaultTheme } = useVault();
  const isDark = vaultTheme === "dark";
  const normalizedType = getNormalizedItemType(item.itemType);
  const isPrimitive = normalizedType === "primitive";
  const isSection = normalizedType === "section";
  const isTemplate = normalizedType === "template";

  const handleBackToVault = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      const lastVaultUrl = sessionStorage.getItem("wui_last_vault_url");
      if (lastVaultUrl && lastVaultUrl.startsWith("/vault")) {
        router.push(lastVaultUrl);
        return;
      }
      if (
        document.referrer &&
        document.referrer.includes(window.location.host) &&
        window.history.length > 1
      ) {
        router.back();
        return;
      }
    }
    router.push("/vault");
  };

  return (
    <div className={`relative flex-1 flex flex-col min-h-screen pb-24 transition-colors duration-200 ${
      isDark ? "bg-[#0e0e0e] text-[#f4f4f5]" : "bg-[#F6F3EC] text-[#141311]"
    }`}>
      {/* Precision hairline grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: isDark
            ? "linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(20,19,17,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,19,17,0.035) 1px, transparent 1px)",
          backgroundSize: "4rem 4rem",
        }}
      />

      {/* Top Breadcrumb & Navigation Bar */}
      <header
        className={`relative z-10 border-b backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 transition-colors ${
          isDark
            ? "border-white/[0.08] bg-[#0e0e0e]/85"
            : "border-[#DCD6C8] bg-[#F6F3EC]/90"
        }`}
      >
        <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackToVault}
              className={`h-8 px-2.5 rounded-full text-xs font-mono gap-1.5 transition-colors cursor-pointer ${
                isDark
                  ? "text-zinc-400 hover:text-white hover:bg-white/10"
                  : "text-[#524E48] hover:text-[#141311] hover:bg-black/5"
              }`}
              asChild
            >
              <Link href="/vault" onClick={handleBackToVault}>
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>The Vault</span>
              </Link>
            </Button>
            <span className={isDark ? "text-zinc-600" : "text-[#A8A29E]"}>/</span>
            <Link
              href={`/vault?category=${item.category}`}
              className={`text-xs font-mono uppercase transition-colors ${
                isDark ? "text-zinc-400 hover:text-emerald-400" : "text-[#524E48] hover:text-[#141311]"
              }`}
            >
              {item.category}
            </Link>
            <span className={isDark ? "text-zinc-600" : "text-[#A8A29E]"}>/</span>
            <span className={`font-clash text-xs font-normal truncate max-w-[200px] sm:max-w-none ${
              isDark ? "text-white" : "text-[#141311]"
            }`}>
              {item.title}
            </span>
          </div>

          {/* Quick Actions & Prev/Next Switcher */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              variant="outline"
              size="sm"
              className={`h-8 px-3 text-xs font-mono rounded-full gap-1.5 transition-colors ${
                isDark
                  ? "border-white/10 bg-[#161616] text-zinc-300 hover:bg-white/10 hover:text-white"
                  : "border-[#DCD6C8] bg-white text-[#141311] hover:bg-[#EAE5DA] shadow-sm"
              }`}
              asChild
            >
              <a
                href={`${SITE_CONFIG.githubIssuesUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Report an issue or suggest improvements on GitHub"
              >
                <Github className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Report Issue</span>
              </a>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className={`h-8 px-3.5 text-xs font-mono rounded-full gap-1.5 transition-colors ${
                isDark
                  ? "border-white/10 bg-[#161616] text-zinc-200 hover:bg-white/10 hover:text-white"
                  : "border-[#DCD6C8] bg-white text-[#141311] hover:bg-[#EAE5DA] shadow-sm"
              }`}
              asChild
            >
              <Link href={`/studio?block=${item.name}`}>
                <Sliders className="h-3.5 w-3.5 text-[#C84B31]" />
                <span>Page Studio</span>
              </Link>
            </Button>

            <div className={`flex items-center rounded-full overflow-hidden transition-colors ${
              isDark
                ? "border border-white/10 bg-[#161616]"
                : "border border-[#DCD6C8] bg-white shadow-sm"
            }`}>
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 rounded-none border-r ${
                  isDark
                    ? "border-white/10 hover:bg-white/10 text-zinc-200"
                    : "border-[#DCD6C8] hover:bg-[#EAE5DA] text-[#141311]"
                }`}
                asChild
                title={`Previous: ${prevItem.title}`}
              >
                <Link href={`/vault/${prevItem.name}`}>
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              </Button>
              <span className={`px-2.5 font-mono text-[11px] select-none font-medium ${
                isDark ? "text-zinc-400" : "text-[#524E48]"
              }`}>
                {categoryIndex} / {String(total).padStart(2, "0")}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 rounded-none border-l ${
                  isDark
                    ? "border-white/10 hover:bg-white/10 text-zinc-200"
                    : "border-[#DCD6C8] hover:bg-[#EAE5DA] text-[#141311]"
                }`}
                asChild
                title={`Next: ${nextItem.title}`}
              >
                <Link href={`/vault/${nextItem.name}`}>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 w-full px-4 sm:px-6 lg:px-8 pt-8 pb-32 space-y-12">
        {/* Title & Description Strip */}
        <div className={`flex flex-col md:flex-row md:items-end justify-between gap-6 border-b pb-6 transition-colors ${
          isDark ? "border-white/[0.08]" : "border-[#DCD6C8]"
        }`}>
          <div className="space-y-2">
            {/* Main Title: Crisp Dark in Light Theme, Clean White in Dark Theme */}
            <h1 className={`font-clash text-3xl sm:text-5xl font-light sm:font-normal tracking-tight leading-[1.08] transition-colors ${
              isDark ? "text-white" : "text-[#141311]"
            }`}>
              {item.title}
            </h1>
            <p className={`text-sm sm:text-base max-w-3xl leading-relaxed transition-colors ${
              isDark ? "text-zinc-400" : "text-[#524E48]"
            }`}>
              {item.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <VaultActionCapsule
              slug={item.name}
              title={item.title}
              category={item.category}
              tier="free"
              defaultTheme={item.defaultTheme}
              files={files}
              dependencies={dependencies}
              devDependencies={devDependencies}
              registryDependencies={registryDependencies}
              isDark={isDark}
            />
          </div>
        </div>

        {/* 2-Column Responsive Layout: Left Main Column + Right Sticky Promo Rail on xl+ */}
        <div className="flex flex-col xl:flex-row items-start gap-8 lg:gap-10">
          {/* Primary Column */}
          <div className="flex-1 min-w-0 w-full space-y-12">
            {/* Live Interactive Viewport Stage */}
            <div id="stage" className="scroll-mt-24">
          <SectionViewport
            hideViewModeToggle={false}
          usedInScenes={usedInSceneItems.map((s) => ({ slug: s.name, title: s.title }))}
            slug={item.name}
            title={item.title}
            category={item.category}
            categoryIndex={categoryIndex}
            tier={item.tier}
            engines={item.engines}
            level={item.level}
            defaultTheme={item.defaultTheme}
            controlsTheme={isDark ? "obsidian" : "cream"}
            itemType={item.itemType}
            defaultZoom={item.defaultZoom}
            controls={item.controls}
            files={files}
            cliCommand={cliCommand}
            defaultHeight={
              isPrimitive
                ? "640px"
                : item.engines.includes("three")
                ? "760px"
                : "680px"
            }
            priority={true}
        />

                </div>

        {/* Osmo-Grade Installation & Code Section */}
        <VaultInstallationSection
          slug={item.name}
          title={item.title}
          engines={item.engines}
          tier="free"
          cliCommand={cliCommand}
          files={files}
          dependencies={dependencies}
          devDependencies={devDependencies}
          registryDependencies={registryDependencies}
          isDark={isDark}
        />

        {/* Props API Reference & Usage Recipes Section */}
        <VaultPropsSection item={item} isDark={isDark} />

        <div id="composed-scenes" className="scroll-mt-24 space-y-12">
        {/* RECIPE GRAPH: Built With Resources (for Scenes) */}
        {(isSection || isTemplate) && composedResources.length > 0 && (
          <div className={`rounded-2xl border p-6 sm:p-8 space-y-6 shadow-sm transition-colors ${
            isDark
              ? "border-white/10 bg-[#141414]"
              : "border-[#DCD6C8] bg-[#FCFBF9]"
          }`}>
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${
              isDark ? "border-white/10" : "border-[#DCD6C8]"
            }`}>
              <div className="space-y-1">
                <h2 className={`text-2xl font-bold tracking-tight ${
                  isDark ? "text-white" : "text-[#141311]"
                }`}>
                  Built with {composedResources.length} {isTemplate ? "Included Sections & Primitives" : "Atomic Primitives"}
                </h2>
                <p className={`text-xs sm:text-sm ${
                  isDark ? "text-zinc-400" : "text-[#524E48]"
                }`}>
                  This composed scene integrates multiple standalone creative primitives from The Vault. Install the entire scene or copy individual primitives below:
                </p>
              </div>
              <div className={`text-xs font-mono ${isDark ? "text-zinc-500" : "text-[#78716C]"}`}>
                RECIPE GRAPH // 100% MODULAR
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {composedResources.map((res) => (
                <div
                  key={res.name}
                  className={`group relative rounded-xl border p-3 sm:p-3.5 flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5 ${
                    isDark
                      ? "border-white/10 bg-[#161616] hover:border-emerald-500/50"
                      : "border-[#DCD6C8] bg-[#FCFBF9] hover:border-[#141311]"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Visual Showcase Thumbnail (16:10 Aspect Ratio) */}
                    <Link
                      href={`/vault/${res.name}`}
                      className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-[#0a0a0a] block border border-white/5 group-hover:border-emerald-500/30 transition-colors"
                    >
                      <img
                        src={`/previews/${res.name}/poster.webp`}
                        alt={res.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <video
                        src={`/previews/${res.name}/preview.webm`}
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                        onMouseLeave={(e) => {
                          e.currentTarget.pause();
                          e.currentTarget.currentTime = 0;
                        }}
                      />
                    </Link>
                    <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                        <span>⚡ RESOURCE</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {res.engines.map((eng) => (
                          <span
                            key={eng}
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                              isDark
                                ? "bg-white/5 text-zinc-400 border-white/10"
                                : "bg-black/5 text-[#524E48] border-[#D5CFC2]"
                            }`}
                          >
                            {eng}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Link
                      href={`/vault/${res.name}`}
                      className={`block font-clash font-normal text-sm sm:text-base transition-colors leading-snug ${
                        isDark
                          ? "text-zinc-200 group-hover:text-emerald-400"
                          : "text-[#141311] group-hover:text-[#C84B31]"
                      }`}
                    >
                      {res.title} ↗
                    </Link>
                    <p className={`text-xs line-clamp-2 leading-relaxed ${
                      isDark ? "text-zinc-400" : "text-[#524E48]"
                    }`}>
                      {res.description}
                    </p>
                    </div>
                  </div>

                  <div className={`pt-3 mt-3 border-t flex items-center justify-between gap-2 ${
                    isDark ? "border-white/10" : "border-[#DCD6C8]"
                  }`}>
                    <Link
                      href={`/vault/${res.name}`}
                      className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
                    >
                      Inspect Primitive →
                    </Link>
                    <div
                      className={`font-mono text-[10px] px-2 py-1 rounded-md border truncate max-w-[140px] ${
                        isDark
                          ? "bg-white/5 border-white/10 text-zinc-400"
                          : "bg-[#F6F3EC] border-[#DCD6C8] text-[#524E48]"
                      }`}
                      title={`npx shadcn@latest add @wui/${res.name}`}
                    >
                      npx shadcn add @wui/{res.name}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RECIPE GRAPH: Featured in Scenes (for Resources) */}
        {isPrimitive && usedInSceneItems.length > 0 && (
          <div className={`rounded-2xl border p-6 sm:p-8 space-y-6 shadow-sm transition-colors ${
            isDark
              ? "border-white/10 bg-[#141414]"
              : "border-[#DCD6C8] bg-[#FCFBF9]"
          }`}>
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${
              isDark ? "border-white/10" : "border-[#DCD6C8]"
            }`}>
              <div className="space-y-1">
                <h2 className={`text-2xl font-bold tracking-tight ${
                  isDark ? "text-white" : "text-[#141311]"
                }`}>
                  Featured in {usedInSceneItems.length} Composed Sections & Templates
                </h2>
                <p className={`text-xs sm:text-sm ${
                  isDark ? "text-zinc-400" : "text-[#524E48]"
                }`}>
                  This atomic primitive is active inside full production layouts. Explore how it is composed in real Awwwards scenes:
                </p>
              </div>
              <div className={`text-xs font-mono ${isDark ? "text-zinc-500" : "text-[#78716C]"}`}>
                SCENE IMPLEMENTATIONS
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {usedInSceneItems.map((scene) => (
                <div
                  key={scene.name}
                  className={`group relative rounded-xl border p-3 sm:p-3.5 flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-lg hover:-translate-y-0.5 ${
                    isDark
                      ? "border-white/10 bg-[#161616] hover:border-[#C84B31]/50"
                      : "border-[#DCD6C8] bg-[#FCFBF9] hover:border-[#141311]"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Visual Showcase Thumbnail (16:10 Aspect Ratio) */}
                    <Link
                      href={`/vault/${scene.name}`}
                      className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-[#0a0a0a] block border border-white/5 group-hover:border-[#C84B31]/40 transition-colors"
                    >
                      <img
                        src={`/previews/${scene.name}/poster.webp`}
                        alt={scene.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                      />
                      <video
                        src={`/previews/${scene.name}/preview.webm`}
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                        onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                        onMouseLeave={(e) => {
                          e.currentTarget.pause();
                          e.currentTarget.currentTime = 0;
                        }}
                      />
                    </Link>
                    <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#C84B31]/10 text-[#C84B31] font-semibold border border-[#C84B31]/20">
                        <span>🎬 SCENE</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {scene.engines.map((eng) => (
                          <span
                            key={eng}
                            className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border ${
                              isDark
                                ? "bg-white/5 text-zinc-400 border-white/10"
                                : "bg-black/5 text-[#524E48] border-[#D5CFC2]"
                            }`}
                          >
                            {eng}
                          </span>
                        ))}
                      </div>
                    </div>
                    <Link
                      href={`/vault/${scene.name}`}
                      className={`block font-clash font-normal text-sm sm:text-base transition-colors leading-snug ${
                        isDark
                          ? "text-zinc-200 group-hover:text-[#C84B31]"
                          : "text-[#141311] group-hover:text-[#C84B31]"
                      }`}
                    >
                      {scene.title} ↗
                    </Link>
                    <p className={`text-xs line-clamp-2 leading-relaxed ${
                      isDark ? "text-zinc-400" : "text-[#524E48]"
                    }`}>
                      {scene.description}
                    </p>
                    </div>
                  </div>

                  <div className={`pt-3 mt-3 border-t flex items-center justify-between gap-2 ${
                    isDark ? "border-white/10" : "border-[#DCD6C8]"
                  }`}>
                    <Link
                      href={`/vault/${scene.name}`}
                      className="text-xs font-mono text-[#C84B31] hover:underline font-semibold"
                    >
                      Open Composed Scene →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

                </div>

      </div>

      {/* Right Sticky Commercial / Pro Promotion Rail */}
      <aside className="w-full xl:w-[290px] 2xl:w-[320px] shrink-0 xl:sticky xl:top-8">
        <VaultProCommercial isDark={isDark} />
      </aside>
    </div>
  </main>
    </div>
  );
}

export default VaultDetailView;
