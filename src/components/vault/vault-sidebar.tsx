"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { registry, getAllVaultCategories } from "@/registry";
import { type VaultCategory, type VaultCategoryMeta } from "@/registry/schema";
import { useVault } from "./vault-context";
import { WuiLogo } from "@/components/shell/wui-logo";
import { SITE_CONFIG } from "@/config/site";
import {
  ChevronDown,
  Sun,
  Moon,
  Layers,
  Code2,
  Activity,
  Sliders,
  Terminal,
  Compass,
  Zap,
  Monitor,
  Plus,
  Search,
  BookOpen,
  Heart,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";

export function VaultSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const {
    isCollapsed,
    toggleSidebar,
    vaultTheme,
    toggleTheme,
    setSupportModalOpen,
  } = useVault();

  const [vaultAccordionOpen, setVaultAccordionOpen] = useState(true);
  const [categorySearch, setCategorySearch] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState("");
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);
  const [categoriesList, setCategoriesList] = useState<VaultCategoryMeta[]>(() =>
    getAllVaultCategories()
  );

  const isDark = vaultTheme === "dark";
  const activeCategory = searchParams.get("category");
  const activeType = searchParams.get("type");
  const activeTier = searchParams.get("tier");

  const totalCount = registry.length;
  const templateCount = registry.filter((item) => item.itemType === "template").length;

  // Filter categories by search input
  const filteredCategories = useMemo(() => {
    let list = [...categoriesList];
    if (categorySearch.trim()) {
      const q = categorySearch.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.label.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q)
      );
    }
    // Sort: categories with count > 0 first, then alphabetically
    return list.sort((a, b) => {
      const countA = a.count || 0;
      const countB = b.count || 0;
      if (countA > 0 && countB === 0) return -1;
      if (countA === 0 && countB > 0) return 1;
      return a.label.localeCompare(b.label);
    });
  }, [categoriesList, categorySearch]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatLabel.trim() || isSubmittingCat) return;

    setIsSubmittingCat(true);
    try {
      const res = await fetch("/api/rea/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newCatLabel.trim() }),
      });
      const data = await res.json();
      if (data.success && data.categories) {
        setCategoriesList(data.categories);
        setNewCatLabel("");
        setShowAddCategory(false);
        if (data.category?.slug) {
          router.push(`/vault?category=${data.category.slug}`);
        }
      }
    } catch (err) {
      console.error("Failed to add category:", err);
    } finally {
      setIsSubmittingCat(false);
    }
  };

  return (
    <aside
      className={`relative z-30 shrink-0 h-screen flex flex-col justify-between border-r select-none transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isCollapsed ? "w-[64px]" : "w-[260px]"
      } ${
        isDark
          ? "bg-[#141414] border-white/[0.08] text-zinc-300"
          : "bg-[#EFECE4] border-[#DCD6C8] text-[#141311]"
      }`}
    >
      {/* ========================================================= */}
      {/* TOP BRAND & COLLAPSE HEADER */}
      {/* ========================================================= */}
      <div>
        <div
          className={`h-16 px-4 flex items-center border-b ${
            isDark ? "border-white/[0.08]" : "border-[#DCD6C8]"
          } ${isCollapsed ? "justify-center" : "justify-between"}`}
        >
          {!isCollapsed ? (
            <div className="flex flex-col gap-1 py-1">
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="group flex items-center gap-2 hover:opacity-85 transition-opacity"
                  title="WUI Marketing Home (/)"
                >
                  <WuiLogo
                    variant="slabs"
                    wordmarkStyle="serif"
                    size={22}
                    theme={isDark ? "dark" : "light"}
                  />
                </Link>
                <Link
                  href="/vault"
                  className={`font-mono text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider transition-colors ${
                    pathname === "/vault"
                      ? "bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold"
                      : isDark
                      ? "bg-white/10 text-zinc-300 hover:text-white border border-white/10"
                      : "bg-[#EAE5DA] text-[#524E48] hover:text-[#141311] border border-[#D5CFC2]"
                  }`}
                  title="Open The Vault (/vault)"
                >
                  VAULT
                </Link>
              </div>
              <Link
                href="/"
                className={`text-[10px] font-mono flex items-center gap-1 transition-colors ${
                  isDark ? "text-zinc-500 hover:text-zinc-300" : "text-stone-500 hover:text-stone-800"
                }`}
              >
                <span>← Back to Marketing Home</span>
              </Link>
            </div>
          ) : null}

          {/* Asterisk / Sparkle toggle button */}
          <button
            onClick={toggleSidebar}
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 hover:scale-105 cursor-pointer ${
              isDark
                ? "text-zinc-400 hover:text-white hover:bg-white/10"
                : "text-[#524E48] hover:text-[#141311] hover:bg-black/5"
            }`}
          >
            <span className="text-lg leading-none font-bold hover:rotate-90 transition-transform duration-300">
              ✻
            </span>
          </button>
        </div>

        {/* ========================================================= */}
        {/* SCROLLABLE NAVIGATION CONTENT */}
        {/* ========================================================= */}
        <div className="p-3 space-y-4 max-h-[calc(100vh-14rem)] overflow-y-auto overflow-x-hidden">
          {/* PRIMARY SECTION — THE VAULT ACCORDION */}
          <div className="space-y-1">
            {!isCollapsed ? (
              <div className="flex items-center justify-between px-2 py-1.5">
                <button
                  onClick={() => setVaultAccordionOpen(!vaultAccordionOpen)}
                  className={`flex items-center gap-2 text-xs font-semibold tracking-tight transition-colors cursor-pointer ${
                    isDark
                      ? "text-zinc-400 hover:text-white"
                      : "text-[#524E48] hover:text-[#141311]"
                  }`}
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="font-mono uppercase text-[10px] tracking-wider">
                    The Vault ({categoriesList.length})
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      vaultAccordionOpen ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>

                {/* + New Category mini toggle */}
                <button
                  onClick={() => setShowAddCategory(!showAddCategory)}
                  title="Add new category"
                  className="w-5 h-5 rounded flex items-center justify-center text-zinc-400 hover:text-emerald-400 hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex justify-center py-1">
                <Link
                  href="/vault"
                  title="The Vault"
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                    pathname === "/vault" && !activeCategory
                      ? "bg-emerald-500 text-black font-bold"
                      : isDark
                      ? "hover:bg-white/10 text-zinc-300"
                      : "hover:bg-black/5 text-[#141311]"
                  }`}
                >
                  <Compass className="w-4 h-4" />
                </Link>
              </div>
            )}

            {vaultAccordionOpen && !isCollapsed && (
              <div className="space-y-1 pt-1">
                {/* Inline Add Category Form */}
                {showAddCategory && (
                  <form
                    onSubmit={handleCreateCategory}
                    className="p-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 mb-2 space-y-1.5"
                  >
                    <div className="text-[10px] font-mono uppercase text-emerald-400 font-semibold">
                      + Add New Category
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="e.g. Audio Reactive"
                        value={newCatLabel}
                        onChange={(e) => setNewCatLabel(e.target.value)}
                        autoFocus
                        className="w-full h-7 px-2 rounded bg-black/40 border border-white/20 text-xs text-white font-mono placeholder:text-zinc-600 focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingCat || !newCatLabel.trim()}
                        className="h-7 px-2.5 rounded bg-emerald-500 text-black text-[11px] font-mono font-bold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                )}

                {/* Compact Category Search Filter */}
                {categoriesList.length > 8 && (
                  <div className="relative px-1 mb-1">
                    <Search className="absolute left-3 top-2 w-3 h-3 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Filter categories..."
                      value={categorySearch}
                      onChange={(e) => setCategorySearch(e.target.value)}
                      className={`w-full pl-7 pr-2 py-1 rounded-md text-[11px] font-mono outline-none border transition-colors ${
                        isDark
                          ? "bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-emerald-500/50"
                          : "bg-black/5 border-[#DCD6C8] text-[#141311] placeholder:text-zinc-400 focus:border-[#141311]"
                      }`}
                    />
                  </div>
                )}

                {/* Special Highlight Row: All Open Source! */}
                <button
                  onClick={() => router.push("/vault")}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                    !activeCategory && !activeType && !activeTier
                      ? isDark
                        ? "bg-emerald-500/20 text-emerald-300 font-medium"
                        : "bg-emerald-100 text-emerald-900 font-medium"
                      : isDark
                      ? "hover:bg-white/5 text-zinc-300"
                      : "hover:bg-black/5 text-[#141311]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-emerald-400">
                      {String(totalCount).padStart(2, "0")} Open
                    </span>
                    <span className="font-serif italic text-emerald-400 text-sm tracking-wide">
                      all free!
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">↗</span>
                </button>

                {/* Dynamic Category List */}
                <div className="space-y-0.5 max-h-56 overflow-y-auto pr-1">
                  {filteredCategories.map((cat) => {
                    const count = cat.count || 0;
                    const hasPro = cat.hasPro;
                    const isActive = activeCategory === cat.slug;

                    return (
                      <button
                        key={cat.slug}
                        onClick={() => router.push(`/vault?category=${cat.slug}`)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all group cursor-pointer ${
                          isActive
                            ? isDark
                              ? "bg-white/10 text-white font-medium"
                              : "bg-black/10 text-[#141311] font-semibold"
                            : isDark
                            ? "hover:bg-white/5 text-zinc-400 hover:text-zinc-200"
                            : "hover:bg-black/5 text-[#524E48] hover:text-[#141311]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-1">
                          <span
                            className={`font-mono text-[10px] tabular-nums shrink-0 ${
                              count > 0 ? "text-zinc-400 font-bold" : "text-zinc-600"
                            }`}
                          >
                            {String(count).padStart(2, "0")}
                          </span>
                          <span
                            className={`truncate transition-colors ${
                              count > 0 ? "group-hover:text-emerald-400" : "opacity-60"
                            }`}
                          >
                            {cat.label}
                          </span>
                        </div>

                        {hasPro && (
                          <span className="shrink-0 ml-1 text-[9px] font-mono uppercase text-emerald-400/70">
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* SECONDARY WORKSPACE & 3-TIER LINKS (Below Divider) */}
          {/* ========================================================= */}
          <div
            className={`pt-3 border-t ${
              isDark ? "border-white/[0.08]" : "border-[#DCD6C8]"
            } space-y-1`}
          >
            {!isCollapsed ? (
              <div className="px-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Granularity Tiers
              </div>
            ) : null}

            {/* 1. Primitives & Components */}
            <Link
              href="/vault?type=primitive"
              title="Primitives & Components (1:1 Zoom)"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                activeType === "primitive"
                  ? isDark
                    ? "bg-white/10 text-white font-semibold"
                    : "bg-black/10 text-[#141311] font-semibold"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
                {!isCollapsed && <span>Primitives</span>}
              </div>
            </Link>

            {/* 2. Sections & Scenes */}
            <Link
              href="/vault?type=section"
              title="Sections & Layouts (1920x1080 Blueprints)"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                activeType === "section" || activeType === "scene"
                  ? isDark
                    ? "bg-white/10 text-white font-semibold"
                    : "bg-black/10 text-[#141311] font-semibold"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#C84B31] shrink-0" />
                {!isCollapsed && <span>Sections</span>}
              </div>
            </Link>

            {/* 3. Full Templates */}
            <Link
              href="/vault?type=template"
              title="Full-Page Templates"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                activeType === "template"
                  ? isDark
                    ? "bg-white/10 text-white font-semibold"
                    : "bg-black/10 text-[#141311] font-semibold"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-purple-400 shrink-0" />
                {!isCollapsed && <span>Templates</span>}
              </div>
              {!isCollapsed && (
                <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 font-bold">
                  {templateCount} New
                </span>
              )}
            </Link>

            {/* Workspace divider */}
            {!isCollapsed && (
              <div className="px-2 pt-2 pb-0.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Studio Tools
              </div>
            )}

            {/* Installation & Setup Guide */}
            <Link
              href="/vault/installation"
              title="Installation & Setup Guide"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                pathname === "/vault/installation"
                  ? isDark
                    ? "bg-emerald-500/20 text-emerald-200 font-bold border border-emerald-500/30 shadow-sm"
                    : "bg-emerald-100 text-emerald-900 font-bold border border-emerald-200"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                {!isCollapsed && <span>Installation</span>}
              </div>
            </Link>

            {/* Snippets / Utilities */}
            <Link
              href="/vault?category=utilities-scripts"
              title="Snippets & Utilities"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                activeCategory === "utilities-scripts"
                  ? isDark
                    ? "bg-white/10 text-white"
                    : "bg-black/10 text-[#141311]"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-sky-400 shrink-0" />
                {!isCollapsed && <span>Snippets</span>}
              </div>
            </Link>

            {/* Easings Cheat-sheet Playground */}
            <Link
              href="/vault/easings"
              title="Easings & Springs Playground"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                pathname === "/vault/easings"
                  ? isDark
                    ? "bg-amber-500/20 text-amber-200 font-bold border border-amber-500/30 shadow-sm"
                    : "bg-amber-100 text-amber-900 font-bold border border-amber-200"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400 shrink-0" />
                {!isCollapsed && <span>Easings</span>}
              </div>
            </Link>

            {/* Page Studio */}
            <Link
              href="/studio"
              title="Page Studio"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                pathname === "/studio"
                  ? isDark
                    ? "bg-purple-500/20 text-purple-200 font-bold border border-purple-500/30 shadow-sm"
                    : "bg-purple-100 text-purple-900 font-bold border border-purple-200"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-400 shrink-0" />
                {!isCollapsed && <span>Page Studio</span>}
              </div>
            </Link>

            {/* Sponsors & Donations */}
            <Link
              href="/sponsors"
              title="Sponsors & Support"
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
              } rounded-lg text-xs transition-colors ${
                pathname === "/sponsors"
                  ? isDark
                    ? "bg-rose-500/20 text-rose-200 font-bold border border-rose-500/30 shadow-sm"
                    : "bg-rose-100 text-rose-900 font-bold border border-rose-200"
                  : isDark
                  ? "hover:bg-white/5 text-zinc-300"
                  : "hover:bg-black/5 text-[#141311]"
              }`}
            >
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                {!isCollapsed && <span>Sponsors</span>}
              </div>
            </Link>

            {/* REA Lab (Local Dev Only) */}
            {SITE_CONFIG.isReaEnabled && (
              <Link
                href="/rea-lab"
                title="REA Lab"
                className={`w-full flex items-center ${
                  isCollapsed ? "justify-center h-9" : "justify-between px-2.5 py-1.5"
                } rounded-lg text-xs transition-colors ${
                  pathname === "/rea-lab"
                    ? isDark
                      ? "bg-emerald-500/20 text-emerald-200 font-bold border border-emerald-500/30 shadow-sm"
                      : "bg-emerald-100 text-emerald-900 font-bold border border-emerald-200"
                    : isDark
                    ? "hover:bg-white/5 text-zinc-300"
                    : "hover:bg-black/5 text-[#141311]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
                  {!isCollapsed && <span>REA Lab</span>}
                </div>
                {!isCollapsed && (
                  <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 font-bold">
                    Dev
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* PINNED SIDEBAR FOOTER (THEME TOGGLE & UNLOCK CTA) */}
      {/* ========================================================= */}
      <div
        className={`p-3 border-t space-y-2.5 ${
          isDark ? "border-white/[0.08]" : "border-[#DCD6C8]"
        }`}
      >
        {/* Dark / Light Mode Toggle Row */}
        <div
          className={`flex items-center justify-between rounded-xl px-2.5 py-2 ${
            isDark ? "bg-[#1c1c1c]" : "bg-[#EAE5DA]"
          }`}
        >
          <div className="flex items-center gap-2">
            {isDark ? (
              <Moon className="w-4 h-4 text-zinc-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-600" />
            )}
            {!isCollapsed && (
              <span className="text-xs font-medium">
                {isDark ? "Dark mode" : "Light mode"}
              </span>
            )}
          </div>

          <button
            onClick={toggleTheme}
            title={isDark ? "Switch to Light mode" : "Switch to Dark mode"}
            className={`relative w-8 h-4 rounded-full transition-colors cursor-pointer ${
              isDark ? "bg-emerald-500" : "bg-zinc-400"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                isDark ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Open Source Support & GitHub CTA */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSupportModalOpen(true)}
            title="Donate or Sponsor WUI Open Source"
            className={`flex-1 rounded-xl transition-all duration-200 flex items-center justify-center font-medium cursor-pointer ${
              isCollapsed ? "h-10 px-0" : "py-2.5 px-3 text-xs gap-2"
            } ${
              isDark
                ? "bg-zinc-950 hover:bg-zinc-900 border border-white/10 text-white shadow-lg"
                : "bg-[#141311] hover:bg-[#292724] border border-[#141311] text-[#F6F3EC] shadow-md"
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            {!isCollapsed && <span>Sponsor WUI</span>}
          </button>

          {!isCollapsed && (
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Star WUI on GitHub"
              className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                isDark
                  ? "border-white/10 bg-zinc-950 hover:bg-zinc-900 text-zinc-300 hover:text-white"
                  : "border-[#D5CFC2] bg-white hover:bg-[#EAE5DA] text-[#141311]"
              }`}
            >
              <Github className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}

export default VaultSidebar;
