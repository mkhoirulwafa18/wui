"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { registry, getAllVaultCategories } from "@/registry";
import {
  type VaultCategory,
  type ItemType,
  getNormalizedItemType,
} from "@/registry/schema";
import { useVault } from "@/components/vault/vault-context";
import { VaultCard, type VaultCardItem } from "@/components/vault/vault-card";
import {
  Search,
  Bookmark,
  ChevronDown,
  Sparkles,
  Layers,
  Zap,
  FilterX,
  Monitor,
  Gift,
} from "lucide-react";

type SortOption = "newest" | "popular" | "free-first" | "complexity";

export function VaultView() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const {
    vaultTheme,
    bookmarkedSlugs,
    isMounted,
  } = useVault();

  const isDark = vaultTheme === "dark";

  // URL Query Parameters
  const categoryParam = searchParams.get("category");
  const typeParam = searchParams.get("type");
  const tierParam = searchParams.get("tier");
  const bookmarksParam = searchParams.get("bookmarks") === "true";

  // Local State
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("newest");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Persist active catalog URL for smart back navigation from detail pages
  useEffect(() => {
    if (typeof window !== "undefined") {
      const fullPath = window.location.pathname + window.location.search;
      sessionStorage.setItem("wui_last_vault_url", fullPath);
    }
  }, [categoryParam, typeParam, tierParam, bookmarksParam, searchQuery]);

  // Keyboard shortcut: ⌘K or / focuses search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "/" && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Map registry items to VaultCardItem format
  const allItems: VaultCardItem[] = useMemo(() => {
    return registry.map((item) => ({
      slug: item.name,
      title: item.title,
      description: item.description || "",
      itemType: item.itemType,
      category: item.category,
      categories: item.categories,
      tier: item.tier,
      engines: item.engines,
      level: item.level,
      previewVideo: `/previews/${item.name}/preview.webm`,
      previewPoster: `/previews/${item.name}/poster.webp`,
      composedOf: item.composedOf,
      usedInScenes: item.usedInScenes,
    }));
  }, []);

  const totalCount = allItems.length;
  const freeCount = allItems.filter((i) => i.tier === "free").length;
  const primitiveCount = allItems.filter(
    (i) => i.itemType === "primitive" || i.itemType === "resource"
  ).length;
  const sectionCount = allItems.filter(
    (i) => i.itemType === "section" || i.itemType === "scene"
  ).length;
  const templateCount = allItems.filter((i) => i.itemType === "template").length;

  // Active Category Meta
  const allCategories = useMemo(() => getAllVaultCategories(), []);
  const activeCategoryMeta = useMemo(() => {
    if (!categoryParam) return null;
    return allCategories.find((c) => c.slug === categoryParam) || null;
  }, [categoryParam, allCategories]);

  // Normalized active type
  const activeNormalizedType = typeParam ? getNormalizedItemType(typeParam) : null;

  // Filter Logic
  const filteredItems = useMemo(() => {
    let result = [...allItems];

    // Filter by category (matches primary or secondary categories)
    if (categoryParam) {
      result = result.filter(
        (item) =>
          item.category === categoryParam ||
          (item.categories && item.categories.includes(categoryParam))
      );
    }

    // Filter by 3-tier granularity
    if (typeParam) {
      const normalizedTarget = getNormalizedItemType(typeParam);
      result = result.filter(
        (item) => getNormalizedItemType(item.itemType) === normalizedTarget
      );
    }

    // Filter by tier
    if (tierParam === "free") {
      result = result.filter((item) => item.tier === "free");
    } else if (tierParam === "pro") {
      result = result.filter((item) => item.tier === "pro");
    }

    // Filter by bookmarks
    if (bookmarksParam) {
      result = result.filter((item) => bookmarkedSlugs.includes(item.slug));
    }

    // Filter by text search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.description ? item.description.toLowerCase().includes(q) : false) ||
          item.category.toLowerCase().includes(q) ||
          (item.categories && item.categories.some((c) => c.toLowerCase().includes(q))) ||
          item.engines.some((e) => e.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (sortOption === "free-first") {
      result.sort((a, b) => (a.tier === "free" ? -1 : 1));
    } else if (sortOption === "complexity") {
      result.sort((a, b) => (b.level ?? 0) - (a.level ?? 0));
    } else if (sortOption === "popular") {
      // Prioritize templates & flagship scenes
      result.sort((a, b) => (b.composedOf?.length ?? 0) - (a.composedOf?.length ?? 0));
    }

    return result;
  }, [
    allItems,
    categoryParam,
    typeParam,
    tierParam,
    bookmarksParam,
    searchQuery,
    sortOption,
    bookmarkedSlugs,
  ]);

  const clearAllFilters = () => {
    setSearchQuery("");
    router.push("/vault");
  };

  const toggleBookmarksFilter = () => {
    if (bookmarksParam) {
      router.push("/vault");
    } else {
      router.push("/vault?bookmarks=true");
    }
  };

  const toggleFreeFilter = () => {
    if (tierParam === "free") {
      router.push("/vault");
    } else {
      router.push("/vault?tier=free");
    }
  };

  const isFiltered =
    Boolean(categoryParam) ||
    Boolean(typeParam) ||
    Boolean(tierParam) ||
    bookmarksParam ||
    Boolean(searchQuery.trim());

  return (
    <div className="flex-1 flex flex-col min-h-full">
      {/* ========================================================= */}
      {/* 1. TOP UTILITY STRIP */}
      {/* ========================================================= */}
      <header
        className={`px-6 py-3.5 flex items-center justify-between border-b ${
          isDark
            ? "border-white/[0.08] bg-[#0e0e0e]/80"
            : "border-[#DCD6C8] bg-[#F6F3EC]/80"
        } backdrop-blur-md sticky top-0 z-20`}
      >
        {/* Left: Compact Status Pill / Breadcrumb */}
        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-xs font-semibold px-2.5 py-1 rounded-full ${
              isDark
                ? "bg-white/10 text-zinc-300 border border-white/10"
                : "bg-[#EAE5DA] text-[#524E48] border border-[#D5CFC2]"
            }`}
          >
            WUI VAULT
          </span>

          {activeCategoryMeta && (
            <>
              <span className="text-zinc-500 font-mono text-xs">/</span>
              <span className="text-xs font-medium text-emerald-400">
                {activeCategoryMeta.label}
              </span>
            </>
          )}

          {activeNormalizedType && (
            <>
              <span className="text-zinc-500 font-mono text-xs">/</span>
              <span className="text-xs font-medium text-amber-400 capitalize">
                {activeNormalizedType === "primitive"
                  ? "Primitives & Components"
                  : activeNormalizedType === "section"
                  ? "Sections & Layouts"
                  : "Full-Page Templates"}
              </span>
            </>
          )}

          {bookmarksParam && (
            <>
              <span className="text-zinc-500 font-mono text-xs">/</span>
              <span className="text-xs font-medium text-amber-400">
                Saved Bookmarks
              </span>
            </>
          )}
        </div>

        {/* Right: Search Pill + Saved Bookmarks Toggle */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => searchInputRef.current?.focus()}
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono border transition-colors ${
              isDark
                ? "bg-[#181818] border-white/10 text-zinc-400 hover:text-white hover:border-white/20"
                : "bg-white border-[#D5CFC2] text-[#524E48] hover:text-[#141311]"
            }`}
          >
            <Search className="w-3.5 h-3.5 text-zinc-400" />
            <span>Search</span>
            <kbd className="px-1.5 py-0.5 rounded text-[10px] bg-white/10 text-zinc-400">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={toggleBookmarksFilter}
            title={bookmarksParam ? "Show all items" : "Show saved bookmarks"}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border transition-colors ${
              bookmarksParam
                ? "bg-amber-400/20 border-amber-400/40 text-amber-300 font-semibold"
                : isDark
                ? "bg-[#181818] border-white/10 text-zinc-400 hover:text-white"
                : "bg-white border-[#D5CFC2] text-[#524E48] hover:text-[#141311]"
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${
                bookmarksParam || (isMounted && bookmarkedSlugs.length > 0)
                  ? "fill-current text-amber-400"
                  : ""
              }`}
            />
            <span>
              Bookmarks
              {isMounted && bookmarkedSlugs.length > 0
                ? ` (${bookmarkedSlugs.length})`
                : ""}
            </span>
          </button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. CENTERED VAULT WELCOME HEADER (OSMO DEMO REPLICA) */}
      {/* ========================================================= */}
      <div className="py-10 sm:py-14 text-center max-w-xl mx-auto px-4 w-full">
        {/* Eyebrow / Greeting */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono mb-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span>{activeCategoryMeta ? activeCategoryMeta.label : "Hello 👋"}</span>
        </div>

        {/* Large Tight Headline */}
        <h1
          className={`font-clash text-4xl sm:text-5xl font-light sm:font-normal tracking-tight ${
            isDark ? "text-white" : "text-[#141311]"
          }`}
        >
          {activeCategoryMeta
            ? activeCategoryMeta.label
            : activeNormalizedType === "template"
            ? "Full-Page Templates"
            : activeNormalizedType === "section"
            ? "Sections & Layouts"
            : activeNormalizedType === "primitive"
            ? "Primitives & Components"
            : bookmarksParam
            ? "Saved Bookmarks"
            : "Welcome to the WUI Vault"}
        </h1>

        <p
          className={`mt-2.5 text-xs sm:text-sm max-w-md mx-auto ${
            isDark ? "text-zinc-400" : "text-[#524E48]"
          }`}
        >
          {activeCategoryMeta
            ? activeCategoryMeta.description
            : "Creative development primitives, micro-interactions, utilities, and Awwwards-grade composed blueprints."}
        </p>

        {/* Unified Pill Search & Sort Bar */}
        <div
          className={`mt-7 flex items-center rounded-full p-1.5 pl-4 sm:pl-5 shadow-inner border transition-all ${
            isDark
              ? "bg-[#181818] border-white/10 focus-within:border-emerald-500/50"
              : "bg-white border-[#D5CFC2] focus-within:border-[#141311]"
          }`}
        >
          <Search className="w-4 h-4 text-zinc-400 shrink-0 mr-2.5" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={`Search ${totalCount} primitives, sections & templates...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full bg-transparent text-sm outline-none ${
              isDark ? "text-white placeholder:text-zinc-500" : "text-[#141311] placeholder:text-zinc-400"
            }`}
          />

          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="px-2 text-xs text-zinc-500 hover:text-zinc-300 font-mono"
            >
              Clear
            </button>
          )}

          {/* Right-Aligned Sort Dropdown Pill */}
          <div className="relative shrink-0 ml-1">
            <button
              onClick={() => setSortMenuOpen(!sortMenuOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono border transition-colors ${
                isDark
                  ? "bg-[#202020] border-white/10 text-zinc-300 hover:text-white"
                  : "bg-[#EAE5DA] border-[#D5CFC2] text-[#141311] hover:bg-[#DCD6C8]"
              }`}
            >
              <span className="capitalize">
                {sortOption === "newest"
                  ? "Newest"
                  : sortOption === "popular"
                  ? "Popular"
                  : sortOption === "free-first"
                  ? "Free First"
                  : "Level 0–3"}
              </span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            {sortMenuOpen && (
              <div
                className={`absolute right-0 top-full mt-2 w-36 rounded-xl border p-1 shadow-2xl z-30 font-mono text-xs ${
                  isDark
                    ? "bg-[#1f1f1f] border-white/10 text-zinc-300"
                    : "bg-white border-[#D5CFC2] text-[#141311]"
                }`}
              >
                {[
                  { id: "newest", label: "Newest" },
                  { id: "popular", label: "Popular" },
                  { id: "free-first", label: "Free First" },
                  { id: "complexity", label: "Level 0–3" },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSortOption(s.id as SortOption);
                      setSortMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                      sortOption === s.id
                        ? "bg-emerald-500 text-black font-semibold"
                        : isDark
                        ? "hover:bg-white/10 text-zinc-300"
                        : "hover:bg-black/5 text-[#141311]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Curved SVG Arrow + Handwritten "Try N for free" Callout */}
        <div className="mt-3.5 flex items-center justify-center gap-2.5">
          <svg
            className="w-6 h-6 text-emerald-400 -rotate-12 transform"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 19c-5-1-8-5-8-12" />
            <path d="M15 11l-4-4-4 4" />
          </svg>

          <button
            onClick={toggleFreeFilter}
            className={`font-serif italic text-lg tracking-wide transition-all ${
              tierParam === "free"
                ? "text-emerald-300 underline font-semibold scale-105"
                : "text-emerald-400 hover:text-emerald-300 hover:underline cursor-pointer"
            }`}
          >
            Try {freeCount} for free
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. 3-TIER GRANULARITY FILTER TABS */}
      {/* ========================================================= */}
      <div className="px-6 pb-6 flex flex-wrap items-center justify-between gap-3 w-full border-b border-border/40">
        <div className="flex flex-wrap items-center gap-2">
          {/* All */}
          <button
            onClick={() => router.push("/vault")}
            className={`px-3 py-1 rounded-full text-xs font-mono transition-colors ${
              !typeParam && !categoryParam && !tierParam && !bookmarksParam
                ? isDark
                  ? "bg-white text-black font-bold"
                  : "bg-[#141311] text-[#F6F3EC] font-bold"
                : isDark
                ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
            }`}
          >
            All Vault ({totalCount})
          </button>

          {/* 1. Primitives & Components */}
          <button
            onClick={() => router.push("/vault?type=primitive")}
            className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors ${
              activeNormalizedType === "primitive"
                ? "bg-emerald-500 text-black font-bold shadow-md"
                : isDark
                ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
            }`}
          >
            <Zap className="w-3 h-3 text-emerald-400" />
            <span>Primitives & Components ({primitiveCount})</span>
          </button>

          {/* 2. Sections & Layouts */}
          <button
            onClick={() => router.push("/vault?type=section")}
            className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors ${
              activeNormalizedType === "section"
                ? "bg-[#C84B31] text-white font-bold shadow-md"
                : isDark
                ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
            }`}
          >
            <Layers className="w-3 h-3 text-[#C84B31]" />
            <span>Sections & Layouts ({sectionCount})</span>
          </button>

          {/* 3. Full-Page Templates */}
          <button
            onClick={() => router.push("/vault?type=template")}
            className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors ${
              activeNormalizedType === "template"
                ? "bg-purple-600 text-white font-bold shadow-md"
                : isDark
                ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
            }`}
          >
            <Monitor className="w-3 h-3 text-purple-400" />
            <span>Full Templates ({templateCount})</span>
          </button>

          {/* Free Tier */}
          <button
            onClick={toggleFreeFilter}
            className={`px-3 py-1 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors ${
              tierParam === "free"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold"
                : isDark
                ? "bg-[#181818] text-zinc-400 border border-white/10 hover:text-white"
                : "bg-white text-[#524E48] border border-[#D5CFC2] hover:text-[#141311]"
            }`}
          >
            <Gift className="w-3 h-3 text-emerald-400" />
            <span>Free ({freeCount})</span>
          </button>
        </div>

        {/* Filter Reset / Matches Count */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className={isDark ? "text-zinc-500" : "text-[#524E48]"}>
            Showing {filteredItems.length} of {totalCount}
          </span>
          {isFiltered && (
            <button
              onClick={clearAllFilters}
              className="text-[#C84B31] hover:underline flex items-center gap-1 font-semibold"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. MAX 3-COLUMN OSMO CARD GRID */}
      {/* ========================================================= */}
      <div className="px-6 py-8 w-full flex-1">
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <VaultCard key={item.slug} item={item} />
            ))}
          </div>
        ) : (
          <div
            className={`py-20 text-center rounded-2xl border p-8 space-y-4 ${
              isDark
                ? "bg-[#141414] border-white/10 text-zinc-400"
                : "bg-white border-[#DCD6C8] text-[#524E48]"
            }`}
          >
            <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center bg-white/5 border border-white/10">
              <Search className="w-6 h-6 text-zinc-500" />
            </div>
            <div className="space-y-1">
              <h3
                className={`text-base font-semibold ${
                  isDark ? "text-white" : "text-[#141311]"
                }`}
              >
                No Vault items match your criteria
              </h3>
              <p className="text-xs max-w-md mx-auto">
                Try adjusting your search query, clearing category or tier filters, or browsing all
                primitives and templates.
              </p>
            </div>
            <button
              onClick={clearAllFilters}
              className="px-4 py-2 rounded-xl text-xs font-mono font-medium bg-emerald-500 text-black hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VaultView;
