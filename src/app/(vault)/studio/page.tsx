"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Monitor,
  Tablet,
  Smartphone,
  Copy,
  Check,
  RotateCcw,
  Palette,
  Layers,
  Sparkles,
  Terminal,
  ChevronDown,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  FileCode,
  Eye,
  Sliders,
  Search,
  PanelRightClose,
  PanelRightOpen,
  CheckCircle2,
  Lock,
  Unlock,
  Maximize2,
  CopyCheck,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useVault } from "@/components/vault/vault-context";
import { registry, getRegistryItem, getAllVaultCategories } from "@/registry";
import type { WuiTheme, WuiRegistryItem, NormalizedItemType } from "@/registry/schema";

interface StackItem {
  id: string; // unique instance id
  slug: string;
  themeOverride?: WuiTheme;
}

const PRESETS: Record<
  string,
  { label: string; description: string; blocks: string[]; theme: WuiTheme }
> = {
  "creative-studio": {
    label: "Creative Studio Flagship",
    description: "A24 WebGL 3D Disc, Sticky Cards, Testimonials & Pricing",
    blocks: [
      "hero-vinyl-showcase",
      "section-sticky-cards",
      "testimonials-editorial",
      "pricing-editorial",
      "footer-pixel-mosaic",
    ],
    theme: "obsidian",
  },
  "indie-vinyl": {
    label: "Indie Vinyl Launch",
    description: "Indie Vinyl Disc Arc Hero, Sticky Cards & Image Zoom CTA",
    blocks: [
      "hero-vinyl-showcase",
      "section-sticky-cards",
      "cta-image-zoom",
      "footer-pixel-mosaic",
    ],
    theme: "cream",
  },
  "minimal-saas": {
    label: "Minimal SaaS",
    description: "Horizontal Parallax Hero, Pricing Tier & Clean Test Footer",
    blocks: [
      "hero-orbital-intro",
      "pricing-editorial",
      "footer-pixel-mosaic",
    ],
    theme: "alabaster",
  },
  blank: {
    label: "Blank Canvas",
    description: "Start with an empty artboard and compose custom sections",
    blocks: [],
    theme: "obsidian",
  },
};

const THEMES: { id: WuiTheme; label: string; hex: string; desc: string }[] = [
  { id: "obsidian", label: "Obsidian", hex: "#09090b", desc: "Carbon Dark" },
  { id: "alabaster", label: "Alabaster", hex: "#ffffff", desc: "Crisp Swiss Light" },
  { id: "cream", label: "Cream", hex: "#f7f4ef", desc: "Editorial Warm Ivory" },
  { id: "stone", label: "Stone", hex: "#1c1917", desc: "Architectural Slate" },
  { id: "cobalt", label: "Cobalt", hex: "#071324", desc: "Technical Blueprint" },
];

export default function PageStudio() {
  const { vaultTheme, isProUnlocked, setProModalOpen } = useVault();
  const isDark = vaultTheme === "dark";

  // Stack state
  const [stack, setStack] = useState<StackItem[]>([
        { id: "s-2", slug: "hero-vinyl-showcase" },
    { id: "s-3", slug: "section-sticky-cards" },
    { id: "s-4", slug: "pricing-editorial" },
    { id: "s-5", slug: "footer-pixel-mosaic" },
  ]);

  // Global Canvas Controls
  const [activeTheme, setActiveTheme] = useState<WuiTheme>("obsidian");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [showRightInspector, setShowRightInspector] = useState(true);
  const [showLeftPicker, setShowLeftPicker] = useState(true);
  const [activeViewMode, setActiveViewMode] = useState<"artboard" | "stack">("artboard");

  // Picker Filters
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerTier, setPickerTier] = useState<"all" | "section" | "template" | "primitive">("section");
  const [pickerCategory, setPickerCategory] = useState<string>("all");

  // Interaction feedback states
  const [copiedCli, setCopiedCli] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedTemplate, setSavedTemplate] = useState(false);
  const [presetDropdownOpen, setPresetDropdownOpen] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Sync theme changes with preview iframe
  const handleThemeChange = (newTheme: WuiTheme) => {
    setActiveTheme(newTheme);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_THEME", theme: newTheme },
        "*"
      );
    }
  };

  // Stack management helpers
  const handleAddSection = (slug: string) => {
    const newItem: StackItem = {
      id: `s-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      slug,
    };
    setStack((prev) => [...prev, newItem]);
  };

  const handleRemoveSection = (index: number) => {
    setStack((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    setStack((prev) => {
      const copy = [...prev];
      const temp = copy[index - 1];
      copy[index - 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === stack.length - 1) return;
    setStack((prev) => {
      const copy = [...prev];
      const temp = copy[index + 1];
      copy[index + 1] = copy[index];
      copy[index] = temp;
      return copy;
    });
  };

  const handleDuplicate = (index: number) => {
    const item = stack[index];
    const newItem: StackItem = {
      id: `s-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      slug: item.slug,
      themeOverride: item.themeOverride,
    };
    setStack((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, newItem);
      return copy;
    });
  };

  const handleSetSectionTheme = (index: number, theme?: WuiTheme) => {
    setStack((prev) =>
      prev.map((item, i) => (i === index ? { ...item, themeOverride: theme } : item))
    );
  };

  const handleLoadPreset = (presetKey: string) => {
    const preset = PRESETS[presetKey];
    if (!preset) return;
    setStack(
      preset.blocks.map((slug, idx) => ({
        id: `s-${Date.now()}-${idx}`,
        slug,
      }))
    );
    setActiveTheme(preset.theme);
    setPresetDropdownOpen(false);
  };

  // Aggregated Registry Items in Stack
  const stackedRegistryItems = useMemo(() => {
    return stack
      .map((s) => ({
        ...s,
        meta: getRegistryItem(s.slug),
      }))
      .filter((s) => Boolean(s.meta));
  }, [stack]);

  // Aggregated and deduplicated atomic primitives (composedOf)
  const aggregatedPrimitives = useMemo(() => {
    const primitiveSlugs = new Set<string>();
    stackedRegistryItems.forEach((s) => {
      if (s.meta?.composedOf) {
        s.meta.composedOf.forEach((primSlug) => primitiveSlugs.add(primSlug));
      }
    });

    return Array.from(primitiveSlugs)
      .map((slug) => getRegistryItem(slug))
      .filter(Boolean) as WuiRegistryItem[];
  }, [stackedRegistryItems]);

  // Combined CLI installation command
  const fullCliCommand = useMemo(() => {
    const allSlugs = new Set<string>();
    stack.forEach((s) => allSlugs.add(s.slug));
    aggregatedPrimitives.forEach((p) => allSlugs.add(p.name));
    return `npx shadcn@latest add ${Array.from(allSlugs)
      .map((s) => `@wui/${s}`)
      .join(" ")}`;
  }, [stack, aggregatedPrimitives]);

  const handleCopyCli = () => {
    if (!isProUnlocked) {
      setProModalOpen(true);
      return;
    }
    navigator.clipboard.writeText(fullCliCommand);
    setCopiedCli(true);
    setTimeout(() => setCopiedCli(false), 2500);
  };

  // Generate Page Code preview
  const generatedPageCode = useMemo(() => {
    const imports = stackedRegistryItems.map((s) => {
      const compName = s.slug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("");
      const cat = s.meta?.category || "sections";
      return `import { ${compName} } from "@/components/sections/${cat}/${s.slug}";`;
    });

    const jsx = stackedRegistryItems.map((s) => {
      const compName = s.slug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join("");
      return s.themeOverride
        ? `      <section data-wui-theme="${s.themeOverride}">\n        <${compName} />\n      </section>`
        : `      <${compName} />`;
    });

    return `// app/page.tsx — Composed in WUI Page Studio
import React from "react";
${Array.from(new Set(imports)).join("\n")}

export default function Page() {
  return (
    <main data-wui-theme="${activeTheme}" className="min-h-screen bg-background text-foreground">
${jsx.join("\n")}
    </main>
  );
}`;
  }, [stackedRegistryItems, activeTheme]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedPageCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleSaveTemplate = () => {
    try {
      const templateData = {
        name: `custom-template-${Date.now()}`,
        title: `Custom Page Template (${stack.length} Sections)`,
        theme: activeTheme,
        blocks: stack.map((s) => s.slug),
        savedAt: new Date().toISOString(),
      };
      const existing = JSON.parse(localStorage.getItem("wui_custom_templates") || "[]");
      existing.unshift(templateData);
      localStorage.setItem("wui_custom_templates", JSON.stringify(existing.slice(0, 10)));
      setSavedTemplate(true);
      setTimeout(() => setSavedTemplate(false), 2500);
    } catch {
      setSavedTemplate(true);
      setTimeout(() => setSavedTemplate(false), 2500);
    }
  };

  // Available Items for Left Picker
  const allCategories = useMemo(() => getAllVaultCategories(), []);

  const filteredPickerItems = useMemo(() => {
    let list = [...registry];

    // Filter by search
    if (pickerSearch.trim()) {
      const q = pickerSearch.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
      );
    }

    // Filter by tier tab
    if (pickerTier !== "all") {
      list = list.filter((item) => {
        const norm = item.itemType === "resource" ? "primitive" : item.itemType === "scene" ? "section" : (item.itemType || "section");
        return norm === pickerTier;
      });
    }

    // Filter by category
    if (pickerCategory !== "all") {
      list = list.filter(
        (item) =>
          item.category === pickerCategory ||
          (item.categories && item.categories.includes(pickerCategory))
      );
    }

    return list;
  }, [pickerSearch, pickerTier, pickerCategory]);

  const previewSrc = `/view/studio?blocks=${stack.map((s) => s.slug).join(",")}&theme=${activeTheme}`;

  return (
    <div className={`h-full flex flex-col select-none ${isDark ? "bg-[#0e0e0e]" : "bg-[#F7F6F2]"}`}>
      {/* ========================================================================= */}
      {/* 1. TOP STUDIO UTILITY HEADER */}
      {/* ========================================================================= */}
      <header
        className={`h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-3 sticky top-0 z-30 backdrop-blur-md shrink-0 transition-colors ${
          isDark
            ? "bg-[#161616]/90 border-white/[0.08] text-white"
            : "bg-[#F7F6F2]/90 border-stone-900/10 text-stone-900"
        }`}
      >
        {/* Left: Breadcrumb & Preset Loader */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-mono font-bold px-2 py-1 rounded-md ${
                isDark ? "bg-white/10 text-purple-300" : "bg-purple-100 text-purple-900"
              }`}
            >
              WUI STUDIO
            </span>
          </div>

          {/* Preset Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setPresetDropdownOpen(!presetDropdownOpen)}
              className={`h-8 px-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDark
                  ? "border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
                  : "border-stone-200 bg-white hover:bg-stone-50 text-stone-800"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">Presets:</span>
              <span className="font-semibold truncate max-w-[140px]">
                {stack.length === 0 ? "Blank Canvas" : `${stack.length} Sections`}
              </span>
              <ChevronDown className="w-3 h-3 text-zinc-400" />
            </button>

            {presetDropdownOpen && (
              <div
                className={`absolute left-0 top-10 w-72 rounded-xl border p-1.5 shadow-2xl z-50 text-xs font-mono space-y-1 ${
                  isDark
                    ? "bg-[#18181b] border-white/15 text-zinc-200"
                    : "bg-white border-stone-200 text-stone-800 shadow-stone-200/50"
                }`}
              >
                <div className="px-2 py-1 text-[10px] uppercase font-semibold text-zinc-500">
                  Select Starting Composition
                </div>
                {Object.entries(PRESETS).map(([key, p]) => (
                  <button
                    key={key}
                    onClick={() => handleLoadPreset(key)}
                    className={`w-full text-left p-2 rounded-lg transition-colors cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-stone-100"
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{p.label}</span>
                      <span className="text-[10px] text-zinc-400">
                        {p.blocks.length} blocks
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500 truncate mt-0.5">
                      {p.description}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center: Global Theme Switcher & Viewport Controls */}
        <div className="hidden lg:flex items-center gap-4">
          {/* Global 5 Themes */}
          <div
            className={`flex items-center gap-1 p-1 rounded-xl border ${
              isDark ? "border-white/10 bg-black/40" : "border-stone-200 bg-stone-100"
            }`}
          >
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => handleThemeChange(t.id)}
                title={`${t.label} Palette (${t.desc})`}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  activeTheme === t.id
                    ? isDark
                      ? "bg-white/20 text-white font-bold ring-1 ring-purple-400"
                      : "bg-white text-stone-900 font-bold shadow-xs ring-1 ring-stone-300"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: t.hex }}
                />
                <span className="capitalize">{t.id}</span>
              </button>
            ))}
          </div>

          {/* Viewport Width & Zoom */}
          <div
            className={`flex items-center gap-0.5 p-1 rounded-xl border ${
              isDark ? "border-white/10 bg-black/40" : "border-stone-200 bg-stone-100"
            }`}
          >
            <button
              onClick={() => setViewport("desktop")}
              title="Desktop Viewport (1920px)"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewport === "desktop"
                  ? isDark
                    ? "bg-white/20 text-white"
                    : "bg-white text-stone-900 shadow-xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewport("tablet")}
              title="Tablet Viewport (768px)"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewport === "tablet"
                  ? isDark
                    ? "bg-white/20 text-white"
                    : "bg-white text-stone-900 shadow-xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewport("mobile")}
              title="Mobile Viewport (390px)"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewport === "mobile"
                  ? isDark
                    ? "bg-white/20 text-white"
                    : "bg-white text-stone-900 shadow-xs"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>

            {/* Zoom selector */}
            <div className="h-4 w-px bg-white/10 mx-1" />
            {[
              { val: 0.5, label: "50%" },
              { val: 0.75, label: "75%" },
              { val: 1, label: "100%" },
            ].map((z) => (
              <button
                key={z.val}
                onClick={() => setZoomScale(z.val)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                  zoomScale === z.val
                    ? isDark
                      ? "bg-purple-600 text-white font-bold"
                      : "bg-purple-100 text-purple-900 font-bold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Actions (Clear, Save, Copy CLI) */}
        <div className="flex items-center gap-2">
          {/* Toggle View Mode (Artboard vs Stack Cards) */}
          <button
            onClick={() => setActiveViewMode(activeViewMode === "artboard" ? "stack" : "artboard")}
            title="Toggle between Artboard View and Stack Manager"
            className={`h-8 px-2.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeViewMode === "stack"
                ? "bg-purple-600 text-white border-purple-500 font-bold"
                : isDark
                ? "border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                : "border-stone-200 bg-white hover:bg-stone-100 text-stone-700"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {activeViewMode === "artboard" ? "Stack Layers" : "Live Artboard"}
            </span>
          </button>

          {/* Clear Stack */}
          <button
            onClick={() => setStack([])}
            disabled={stack.length === 0}
            title="Clear Canvas"
            className={`h-8 px-2 rounded-lg border text-xs font-mono transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isDark
                ? "border-white/10 text-zinc-400 hover:text-red-400 hover:border-red-500/40"
                : "border-stone-200 text-stone-500 hover:text-red-600 hover:border-red-300"
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Save as Template */}
          <button
            onClick={handleSaveTemplate}
            disabled={stack.length === 0}
            className={`h-8 px-3 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              savedTemplate
                ? "bg-emerald-600 text-white border-emerald-500"
                : isDark
                ? "border-white/10 bg-zinc-900 hover:bg-zinc-800 text-zinc-200"
                : "border-stone-200 bg-white hover:bg-stone-50 text-stone-800"
            }`}
          >
            {savedTemplate ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span className="hidden md:inline">Saved!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden md:inline">Save Template</span>
              </>
            )}
          </button>

          {/* Copy Full Page CLI Button */}
          <button
            onClick={handleCopyCli}
            disabled={stack.length === 0}
            className={`h-8 px-3 rounded-lg font-mono text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-lg disabled:opacity-40 disabled:cursor-not-allowed ${
              copiedCli
                ? "bg-emerald-600 text-white shadow-emerald-600/30"
                : isProUnlocked
                ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/20"
                : "bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 hover:brightness-105"
            }`}
          >
            {copiedCli ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>Copied CLI!</span>
              </>
            ) : isProUnlocked ? (
              <>
                <Terminal className="w-3.5 h-3.5 text-zinc-950" />
                <span>Copy CLI ({stack.length} Blocks)</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-zinc-950" />
                <span>Get All-Access Pro CLI</span>
              </>
            )}
          </button>

          {/* Right Inspector Toggle */}
          <button
            onClick={() => setShowRightInspector(!showRightInspector)}
            title={showRightInspector ? "Hide Inspector" : "Show Inspector"}
            className={`hidden xl:flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? "border-white/10 hover:bg-white/10 text-zinc-400"
                : "border-stone-200 hover:bg-stone-100 text-stone-600"
            }`}
          >
            {showRightInspector ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* MAIN STUDIO WORKSPACE (3 ZONES) */}
      {/* ========================================================================= */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* ======================================================================= */}
        {/* ZONE 1: LEFT COMPONENT & SECTION PICKER DRAWER */}
        {/* ======================================================================= */}
        {showLeftPicker && (
          <aside
            id="studio-picker-drawer"
            className={`w-72 shrink-0 border-r flex flex-col h-full transition-colors ${
              isDark ? "bg-[#141414] border-white/[0.08]" : "bg-[#F7F6F2] border-stone-900/10"
            }`}
          >
            {/* Search Input */}
            <div className="p-3 border-b border-inherit">
              <div
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                  isDark ? "bg-black/60 border-white/10 text-white" : "bg-white border-stone-200 text-stone-900"
                }`}
              >
                <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <input
                  type="text"
                  placeholder="Filter blocks or primitives..."
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  className="w-full bg-transparent outline-none placeholder:text-zinc-500 text-xs"
                />
              </div>
            </div>

            {/* 3-Tier Granularity Tabs */}
            <div className="px-3 pt-2 pb-1 border-b border-inherit flex gap-1">
              {[
                { id: "section", label: "📐 Sections" },
                { id: "template", label: "🖥️ Templates" },
                { id: "primitive", label: "⚡ Primitives" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setPickerTier(tab.id as any)}
                  className={`flex-1 py-1 text-[10px] font-mono rounded cursor-pointer transition-colors ${
                    pickerTier === tab.id
                      ? isDark
                        ? "bg-purple-600 text-white font-bold"
                        : "bg-purple-100 text-purple-900 font-bold"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Category horizontal pills */}
            <div className="px-3 py-2 border-b border-inherit overflow-x-auto flex gap-1.5 no-scrollbar">
              <button
                onClick={() => setPickerCategory("all")}
                className={`px-2 py-0.5 rounded text-[10px] font-mono shrink-0 cursor-pointer transition-colors ${
                  pickerCategory === "all"
                    ? isDark
                      ? "bg-white/20 text-white font-bold"
                      : "bg-stone-300 text-stone-900 font-bold"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                All
              </button>
              {allCategories.slice(0, 8).map((cat) => (
                <button
                  key={cat.slug}
                  onClick={() => setPickerCategory(cat.slug)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono shrink-0 cursor-pointer transition-colors ${
                    pickerCategory === cat.slug
                      ? isDark
                        ? "bg-white/20 text-white font-bold"
                        : "bg-stone-300 text-stone-900 font-bold"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Component Cards List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              <div className="text-[10px] font-mono uppercase text-zinc-500 font-semibold px-1">
                {filteredPickerItems.length} Available Blocks
              </div>

              {filteredPickerItems.map((item) => (
                <div
                  key={item.name}
                  className={`group relative rounded-xl border p-2 flex flex-col justify-between transition-all ${
                    isDark
                      ? "border-white/10 bg-zinc-900/60 hover:border-purple-500/50 hover:bg-zinc-900"
                      : "border-stone-200 bg-white hover:border-purple-400 hover:shadow-xs"
                  }`}
                >
                  <div className="space-y-1.5">
                    {/* Thumbnail preview */}
                    <div className="aspect-16/9 w-full rounded-lg bg-black overflow-hidden relative border border-white/5">
                      <img
                        src={`/previews/${item.name}/poster.webp`}
                        alt={item.title}
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute top-1.5 left-1.5 flex gap-1">
                        <span className="font-mono text-[8px] uppercase px-1 py-0.2 rounded bg-black/70 text-purple-300 font-bold">
                          {item.engines[0]}
                        </span>
                        {item.tier === "pro" && (
                          <span className="font-mono text-[8px] uppercase px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            PRO
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="px-1">
                      <div className="text-xs font-mono font-bold truncate text-foreground">
                        {item.title}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 truncate">
                        {item.category}
                      </div>
                    </div>
                  </div>

                  {/* Add button */}
                  <button
                    onClick={() => handleAddSection(item.name)}
                    className="mt-2 w-full h-7 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add to Canvas</span>
                  </button>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* ======================================================================= */}
        {/* ZONE 2: CENTER INTERACTIVE ARTBOARD STAGE */}
        {/* ======================================================================= */}
        <main
          className={`flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center ${
            isDark ? "bg-[#09090b]" : "bg-[#edeae2]"
          }`}
          style={{
            backgroundImage: isDark
              ? "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)"
              : "radial-gradient(rgba(0, 0, 0, 0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          {stack.length === 0 ? (
            /* Empty Canvas State */
            <div className="my-auto max-w-md w-full text-center space-y-4 p-8 rounded-2xl border border-dashed border-zinc-700 bg-zinc-950/40 backdrop-blur-sm">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-mono font-bold text-white">Your Canvas is Empty</h3>
                <p className="text-xs font-mono text-zinc-400">
                  Select blocks from the left drawer, or click a pre-built starter stack below:
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  onClick={() => handleLoadPreset("creative-studio")}
                  className="w-full text-xs font-mono font-bold bg-purple-600 hover:bg-purple-500 text-white cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Load Creative Studio Flagship (6 Blocks)
                </Button>
                <Button
                  onClick={() => handleLoadPreset("indie-vinyl")}
                  variant="outline"
                  className="w-full text-xs font-mono border-white/10 hover:bg-white/10 text-zinc-300 cursor-pointer"
                >
                  Load Indie Vinyl Launch (5 Blocks)
                </Button>
              </div>
            </div>
          ) : activeViewMode === "stack" ? (
            /* Stack Layer Inspector View */
            <div className="w-full max-w-2xl space-y-3 my-auto">
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs font-mono">
                <span className="font-bold text-white">
                  Active Page Stack ({stack.length} Sections)
                </span>
                <span className="text-zinc-500">Drag or use arrows to reorder layout</span>
              </div>

              {stack.map((item, index) => {
                const reg = getRegistryItem(item.slug);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-4 transition-all ${
                      isDark
                        ? "bg-[#18181b] border-white/10 hover:border-white/20"
                        : "bg-white border-stone-200 shadow-sm"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-purple-400 font-bold">
                        [{String(index + 1).padStart(2, "0")}]
                      </span>
                      <div className="w-16 h-10 rounded-md bg-black overflow-hidden border border-white/10 shrink-0">
                        <img
                          src={`/previews/${item.slug}/poster.webp`}
                          alt={reg?.title || item.slug}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <div className="text-xs font-mono font-bold text-foreground truncate max-w-[200px]">
                          {reg?.title || item.slug}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500 flex items-center gap-2">
                          <span>{reg?.category}</span>
                          {item.themeOverride && (
                            <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold uppercase">
                              theme: {item.themeOverride}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* HUD Controls */}
                    <div className="flex items-center gap-1.5">
                      {/* Theme override selector */}
                      <select
                        value={item.themeOverride || ""}
                        onChange={(e) =>
                          handleSetSectionTheme(
                            index,
                            (e.target.value as WuiTheme) || undefined
                          )
                        }
                        className="text-[10px] font-mono bg-zinc-900 border border-white/15 rounded px-1.5 py-1 text-white focus:outline-none"
                      >
                        <option value="">Default ({activeTheme})</option>
                        {THEMES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        title="Move Up"
                        className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveDown(index)}
                        disabled={index === stack.length - 1}
                        title="Move Down"
                        className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDuplicate(index)}
                        title="Duplicate Section"
                        className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        href={`/vault/${item.slug}`}
                        target="_blank"
                        title="Inspect in Vault"
                        className="p-1.5 rounded hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => handleRemoveSection(index)}
                        title="Remove from Stack"
                        className="p-1.5 rounded hover:bg-red-500/20 text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Live Framed Browser Artboard */
            <div
              className="w-full transition-all duration-300 flex flex-col items-center"
              style={{
                maxWidth:
                  viewport === "mobile"
                    ? "390px"
                    : viewport === "tablet"
                    ? "768px"
                    : "1380px",
                transform: `scale(${zoomScale})`,
                transformOrigin: "top center",
              }}
            >
              {/* Browser Chrome Bar */}
              <div
                className={`w-full h-9 rounded-t-2xl border border-b-0 px-4 flex items-center justify-between transition-colors ${
                  isDark
                    ? "bg-[#18181b] border-white/15 text-zinc-400"
                    : "bg-[#e5e2da] border-stone-300 text-stone-600"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>

                <div
                  className={`text-[10px] font-mono px-3 py-0.5 rounded-full border truncate max-w-[280px] ${
                    isDark
                      ? "bg-black/60 border-white/10 text-zinc-300"
                      : "bg-white border-stone-200 text-stone-700"
                  }`}
                >
                  https://wui-studio.dev/{activeTheme} ({viewport})
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold">
                    {stack.length} Sections Active
                  </span>
                </div>
              </div>

              {/* Framed Preview Iframe Container */}
              <div
                className={`w-full rounded-b-2xl border border-t-0 shadow-2xl overflow-hidden relative transition-colors ${
                  isDark ? "bg-[#09090b] border-white/15" : "bg-white border-stone-300"
                }`}
              >
                <iframe
                  ref={iframeRef}
                  src={previewSrc}
                  className="w-full border-0 block"
                  style={{
                    height: "88vh",
                  }}
                  title="WUI Studio Live Artboard"
                />

                {/* Floating Per-Section HUD Mini-Bar on Canvas */}
                <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/80 backdrop-blur-md border border-white/15 rounded-xl p-1.5 shadow-xl text-xs font-mono text-white">
                  <span className="text-[10px] text-zinc-400 px-2">
                    {stack.length} Sections
                  </span>
                  <div className="h-3 w-px bg-white/20" />
                  <button
                    onClick={() => setActiveViewMode("stack")}
                    className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer text-[10px]"
                  >
                    Manage Stack
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ======================================================================= */}
        {/* ZONE 3: RIGHT "PAGE RECIPE & INGREDIENTS" INSPECTOR */}
        {/* ======================================================================= */}
        {showRightInspector && (
          <aside
            id="studio-recipe-inspector"
            className={`w-80 shrink-0 border-l p-4 overflow-y-auto hidden xl:flex flex-col justify-between transition-colors ${
              isDark ? "bg-[#141414] border-white/[0.08]" : "bg-[#F7F6F2] border-stone-900/10"
            }`}
          >
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-inherit">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    Page Recipe & Stack
                  </span>
                </div>
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[9px] font-mono">
                  {stack.length} Sections
                </Badge>
              </div>

              {/* 1. Composed Sections Breakdown */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                  Composed Sections ({stack.length})
                </span>
                <div className="space-y-1.5">
                  {stack.map((s, idx) => {
                    const item = getRegistryItem(s.slug);
                    return (
                      <div
                        key={s.id}
                        className={`p-2 rounded-lg border text-xs font-mono flex items-center justify-between ${
                          isDark ? "bg-black/40 border-white/10" : "bg-white border-stone-200"
                        }`}
                      >
                        <div className="truncate pr-2">
                          <span className="text-zinc-500 mr-1.5">0{idx + 1}</span>
                          <span className="font-bold text-foreground">
                            {item?.title || s.slug}
                          </span>
                        </div>
                        <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 font-bold uppercase shrink-0">
                          {item?.engines[0] || "CSS"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Deduplicated Atomic Primitives (composedOf) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                    Underlying Primitives ({aggregatedPrimitives.length})
                  </span>
                  <span className="text-[9px] font-mono text-emerald-400">
                    Decomposed
                  </span>
                </div>

                {aggregatedPrimitives.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {aggregatedPrimitives.map((prim) => (
                      <span
                        key={prim.name}
                        className="inline-flex items-center gap-1 rounded bg-zinc-900 border border-white/10 px-2 py-1 text-[10px] font-mono text-zinc-300"
                      >
                        <Zap className="w-2.5 h-2.5 text-amber-400" />
                        <span>{prim.title}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-mono text-zinc-500 italic">
                    Add complex scenes (like A24 3D Disc) to auto-extract atomic primitives.
                  </p>
                )}
              </div>

              {/* 3. Generated app/page.tsx Next.js Preview */}
              <div className="space-y-2 pt-2 border-t border-inherit">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                    app/page.tsx Code
                  </span>
                  <button
                    onClick={handleCopyCode}
                    className="text-[10px] font-mono text-purple-400 hover:text-purple-300 cursor-pointer flex items-center gap-1"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-bold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy TSX</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="relative rounded-lg border border-white/10 bg-black/80 p-2.5 max-h-48 overflow-y-auto">
                  <pre className="text-[10px] font-mono text-zinc-300 leading-relaxed">
                    {generatedPageCode}
                  </pre>
                </div>
              </div>
            </div>

            {/* Bottom 1-Click Action */}
            <div className="pt-4 border-t border-inherit space-y-2">
              <Button
                onClick={handleCopyCli}
                className="w-full text-xs font-mono font-bold bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 mr-1.5" />
                {copiedCli ? "Copied!" : `Copy shadcn CLI (${stack.length} Blocks)`}
              </Button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
