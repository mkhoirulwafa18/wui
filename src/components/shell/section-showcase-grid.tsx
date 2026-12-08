"use client";

import React, { useState, useMemo } from "react";
import { Search, X, SlidersHorizontal, Sparkles, Filter, Check, Layers, Box } from "lucide-react";
import { motion } from "motion/react";
import { SectionPreviewCard } from "@/components/shell/section-preview-card";
import { Button } from "@/components/ui/button";
import {
  type SectionCategory,
  type VaultCategory,
  type SectionTier,
  type AnimationEngine,
  type ComplexityLevel,
  type WuiTheme,
  type ItemType,
  VAULT_CATEGORIES,
} from "@/registry/schema";

export interface ShowcaseItem {
  name: string;
  title: string;
  description?: string;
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
}

interface SectionShowcaseGridProps {
  items: ShowcaseItem[];
  initialCategory?: string;
  title?: string;
  description?: string;
}

type ViewMode = "all" | "resource" | "scene" | "free";

const ENGINES: { id: string; label: string }[] = [
  { id: "all", label: "All Stack" },
  { id: "three", label: "Three.js 3D" },
  { id: "gsap", label: "GSAP" },
  { id: "motion", label: "Motion" },
  { id: "css", label: "CSS" },
];

const TIERS: { id: string; label: string }[] = [
  { id: "all", label: "All Tiers" },
  { id: "free", label: "Free" },
  { id: "pro", label: "Pro" },
];

export function SectionShowcaseGrid({
  items,
  initialCategory = "all",
  title,
  description,
}: SectionShowcaseGridProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("all");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedEngine, setSelectedEngine] = useState("all");
  const [selectedTier, setSelectedTier] = useState("all");

  // Filter items based on viewMode first for category counts
  const itemsByViewMode = useMemo(() => {
    return items.filter((item) => {
      if (viewMode === "resource") return item.itemType === "resource";
      if (viewMode === "scene") return item.itemType === "scene";
      if (viewMode === "free") return item.tier === "free";
      return true;
    });
  }, [items, viewMode]);

  // Dynamic category list combining "All" with Osmo Vault categories
  const categoryFilters = useMemo(() => {
    const list = [
      { id: "all", label: "All Categories", count: itemsByViewMode.length },
      ...VAULT_CATEGORIES.map((cat) => {
        const count = itemsByViewMode.filter((it) => it.category === cat.id).length;
        return { id: cat.id, label: cat.label, count };
      }),
    ];
    return list;
  }, [itemsByViewMode]);

  // Master filtered items based on all active criteria
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // 1. View Mode match
      if (viewMode === "resource" && item.itemType !== "resource") return false;
      if (viewMode === "scene" && item.itemType !== "scene") return false;
      if (viewMode === "free" && item.tier !== "free") return false;

      // 2. Category match
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }

      // 3. Engine match
      if (selectedEngine !== "all" && !item.engines.includes(selectedEngine as AnimationEngine)) {
        return false;
      }

      // 4. Tier match (explicit override)
      if (selectedTier !== "all" && item.tier !== selectedTier) {
        return false;
      }

      // 5. Search match
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesTitle = item.title.toLowerCase().includes(query);
        const matchesDesc = (item.description || "").toLowerCase().includes(query);
        const matchesCategory = String(item.category).toLowerCase().includes(query);
        if (!matchesName && !matchesTitle && !matchesDesc && !matchesCategory) {
          return false;
        }
      }

      return true;
    });
  }, [items, viewMode, selectedCategory, selectedEngine, selectedTier, searchQuery]);

  const viewModeCounts = useMemo(() => ({
    all: items.length,
    resource: items.filter((it) => it.itemType === "resource").length,
    scene: items.filter((it) => it.itemType === "scene").length,
    free: items.filter((it) => it.tier === "free").length,
  }), [items]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    viewMode !== "all" ||
    selectedCategory !== initialCategory ||
    selectedEngine !== "all" ||
    selectedTier !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setViewMode("all");
    setSelectedCategory(initialCategory);
    setSelectedEngine("all");
    setSelectedTier("all");
  };

  return (
    <div className="space-y-10 w-full text-[#141311]">
      {/* Title & Description Header if provided */}
      {(title || description) && (
        <div className="border-b border-[#DCD6C8] pb-6">
          {title && (
            <h2 className="text-2xl font-bold tracking-tight text-[#141311] font-mono uppercase">
              {title}
            </h2>
          )}
          {description && (
            <p className="text-xs text-[#524E48] mt-1">{description}</p>
          )}
        </div>
      )}

      {/* C1: Warm Editorial Sticky Control Bar */}
      <div className="sticky top-14 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3.5 bg-[#F6F3EC]/90 backdrop-blur-xl border-y border-[#DCD6C8] shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col gap-3.5">
          {/* Row 1: Primary View Mode Switcher + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* View Mode Switcher: All Vault | ⚡ Atomic Resources | 🎬 Composed Scenes | 🎁 Free */}
            <div className="inline-flex items-center p-1 rounded-full border border-[#D5CFC2] bg-[#EAE5DA] shadow-xs overflow-x-auto scrollbar-none">
              <button
                onClick={() => {
                  setViewMode("all");
                  setSelectedCategory("all");
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors cursor-pointer select-none flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === "all" ? "text-[#F6F3EC] font-semibold" : "text-[#524E48] hover:text-[#141311]"
                }`}
              >
                {viewMode === "all" && (
                  <motion.div
                    layoutId="activeViewModeIndicator"
                    className="absolute inset-0 bg-[#141311] rounded-full shadow-xs"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">All Vault</span>
                <span
                  className={`relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    viewMode === "all"
                      ? "bg-white/20 text-[#F6F3EC]"
                      : "bg-[#DCD6C8] text-[#524E48]"
                  }`}
                >
                  {viewModeCounts.all}
                </span>
              </button>

              <button
                onClick={() => {
                  setViewMode("resource");
                  setSelectedCategory("all");
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors cursor-pointer select-none flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === "resource" ? "text-[#F6F3EC] font-semibold" : "text-[#524E48] hover:text-[#141311]"
                }`}
              >
                {viewMode === "resource" && (
                  <motion.div
                    layoutId="activeViewModeIndicator"
                    className="absolute inset-0 bg-[#141311] rounded-full shadow-xs"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">⚡ Atomic Resources</span>
                <span
                  className={`relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    viewMode === "resource"
                      ? "bg-white/20 text-[#F6F3EC]"
                      : "bg-[#DCD6C8] text-[#524E48]"
                  }`}
                >
                  {viewModeCounts.resource}
                </span>
              </button>

              <button
                onClick={() => {
                  setViewMode("scene");
                  setSelectedCategory("all");
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors cursor-pointer select-none flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === "scene" ? "text-[#F6F3EC] font-semibold" : "text-[#524E48] hover:text-[#141311]"
                }`}
              >
                {viewMode === "scene" && (
                  <motion.div
                    layoutId="activeViewModeIndicator"
                    className="absolute inset-0 bg-[#141311] rounded-full shadow-xs"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">🎬 Composed Scenes</span>
                <span
                  className={`relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    viewMode === "scene"
                      ? "bg-white/20 text-[#F6F3EC]"
                      : "bg-[#DCD6C8] text-[#524E48]"
                  }`}
                >
                  {viewModeCounts.scene}
                </span>
              </button>

              <button
                onClick={() => {
                  setViewMode("free");
                  setSelectedCategory("all");
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition-colors cursor-pointer select-none flex items-center gap-1.5 whitespace-nowrap ${
                  viewMode === "free" ? "text-[#F6F3EC] font-semibold" : "text-[#524E48] hover:text-[#141311]"
                }`}
              >
                {viewMode === "free" && (
                  <motion.div
                    layoutId="activeViewModeIndicator"
                    className="absolute inset-0 bg-[#141311] rounded-full shadow-xs"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="relative z-10">🎁 Free</span>
                <span
                  className={`relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    viewMode === "free"
                      ? "bg-white/20 text-[#F6F3EC]"
                      : "bg-[#DCD6C8] text-[#524E48]"
                  }`}
                >
                  {viewModeCounts.free}
                </span>
              </button>
            </div>

            {/* Quick Search Input */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#524E48]" />
              <input
                type="text"
                placeholder="Search resources, scenes, tags (⌘K)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 h-8 text-xs rounded-full bg-[#FCFBF9] border border-[#D5CFC2] text-[#141311] placeholder:text-[#524E48] focus:outline-none focus:ring-1 focus:ring-[#141311] font-mono shadow-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#524E48] hover:text-[#141311] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Horizontal Scrollable Osmo Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {categoryFilters.map((cat) => {
              if (cat.count === 0 && cat.id !== "all") return null;
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="relative px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 group select-none text-[#524E48] hover:text-[#141311]"
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeCategoryPill"
                      className="absolute inset-0 bg-[#141311] rounded-full shadow-xs"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className={`relative z-10 ${isSelected ? "text-[#F6F3EC] font-semibold" : ""}`}>
                    {cat.label}
                  </span>
                  <span
                    className={`relative z-10 text-[10px] font-mono px-1.5 py-0.2 rounded-full transition-colors ${
                      isSelected
                        ? "bg-white/20 text-[#F6F3EC]"
                        : "bg-[#EAE5DA] text-[#524E48] group-hover:bg-[#E0DBD0]"
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Row 3: Segmented Engine & Tier Selectors */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#DCD6C8]/60 text-xs">
            {/* Engines */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[10px] text-[#524E48] mr-1 uppercase font-semibold">
                ENGINE:
              </span>
              <div className="inline-flex items-center p-0.5 rounded-full border border-[#D5CFC2] bg-[#EAE5DA]">
                {ENGINES.map((eng) => {
                  const isSelected = selectedEngine === eng.id;
                  return (
                    <button
                      key={eng.id}
                      onClick={() => setSelectedEngine(eng.id)}
                      className={`relative px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#141311] text-[#F6F3EC] font-semibold shadow-xs"
                          : "text-[#524E48] hover:text-[#141311]"
                      }`}
                    >
                      {eng.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tiers & Reset */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] text-[#524E48] mr-1 uppercase font-semibold">
                  TIER:
                </span>
                <div className="inline-flex items-center p-0.5 rounded-full border border-[#D5CFC2] bg-[#EAE5DA]">
                  {TIERS.map((tier) => {
                    const isSelected = selectedTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        onClick={() => setSelectedTier(tier.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono uppercase transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#141311] text-[#F6F3EC] font-semibold shadow-xs"
                            : "text-[#524E48] hover:text-[#141311]"
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-7 px-2.5 rounded-full text-[11px] font-mono text-[#524E48] hover:text-[#141311] hover:bg-[#EAE5DA] gap-1"
                >
                  <X className="h-3 w-3" />
                  <span>Reset</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Results Header Count */}
      <div className="flex items-center justify-between text-xs text-[#524E48] font-mono px-1">
        <span>
          SHOWING {filteredItems.length} OF {items.length} VAULT ITEMS
        </span>
        <span className="hidden sm:inline">ZERO IFRAMES • VIEWPORT AUTO-LOOP PREVIEWS</span>
      </div>

      {/* B1: Asymmetric Editorial Bento Grid (Max 3 Columns) */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredItems.map((item, index) => {
            const isFullSpan = item.featuredSpan === "full";
            return (
              <div
                key={item.name}
                className={isFullSpan ? "md:col-span-2 lg:col-span-3" : "col-span-1"}
              >
                <SectionPreviewCard
                  item={item}
                  categoryIndex={String(index + 1).padStart(2, "0")}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-[#D5CFC2] bg-[#EFECE4]/70 p-12 text-center space-y-4">
          <Filter className="h-8 w-8 text-[#524E48] mx-auto" />
          <h3 className="text-base font-semibold text-[#141311]">
            No vault items match your active filters
          </h3>
          <p className="text-xs text-[#524E48] max-w-sm mx-auto">
            Try adjusting your search query, switching View Modes, or resetting your filters.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={resetFilters}
            className="text-xs font-mono rounded-full border-[#D5CFC2] bg-white text-[#141311]"
          >
            Reset Filters
          </Button>
        </div>
      )}
    </div>
  );
}

export default SectionShowcaseGrid;
