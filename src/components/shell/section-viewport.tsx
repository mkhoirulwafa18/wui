"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  Code2,
  Eye,
  ExternalLink,
  Palette,
  Box,
  LayoutTemplate,
  ChevronDown,
  Zap,
  Waves,
  Lock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeViewer, type CodeViewerFile } from "@/components/shell/code-viewer";
import { VaultControlsPanel } from "@/components/shell/vault-controls-panel";
import { DeviceMockupFrame } from "@/components/shell/device-mockup-frame";
import {
  getNormalizedItemType,
  type SectionTier,
  type AnimationEngine,
  type SectionCategory,
  type ComplexityLevel,
  type WuiTheme,
  type ItemType,
  type VaultControlDef,
} from "@/registry/schema";

export interface SectionViewportProps {
  slug: string;
  title: string;
  category: SectionCategory;
  categoryIndex?: string;
  tier: SectionTier;
  engines: AnimationEngine[];
  level?: ComplexityLevel;
  defaultTheme?: WuiTheme;
  controlsTheme?: WuiTheme;
  files: CodeViewerFile[];
  cliCommand?: string;
  defaultHeight?: string;
  priority?: boolean;
  itemType?: ItemType;
  defaultZoom?: 1 | 1.25 | 1.5;
  controls?: Record<string, VaultControlDef>;
  usedInScenes?: { slug: string; title: string }[];
  hideViewModeToggle?: boolean;
  isCodeLocked?: boolean;
  isLoadingCode?: boolean;
  onUnlockClick?: () => void;
}

const ENGINE_LABELS: Record<AnimationEngine, string> = {
  css: "TAILWIND ONLY",
  motion: "MOTION",
  gsap: "GSAP",
  three: "THREE / GLSL",
};

const THEMES: { id: WuiTheme; label: string; bg: string; border: string; ring: string }[] = [
  { id: "original", label: "Original / Bespoke", bg: "bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-500", border: "border-white/30", ring: "ring-rose-400" },
  { id: "obsidian", label: "Obsidian Dark", bg: "bg-[#09090b]", border: "border-zinc-700", ring: "ring-zinc-400" },
  { id: "alabaster", label: "Swiss Alabaster (Light)", bg: "bg-[#ffffff]", border: "border-zinc-300", ring: "ring-zinc-900" },
  { id: "cream", label: "Editorial Luxury (Cream)", bg: "bg-[#f7f4ef]", border: "border-[#d6cfc2]", ring: "ring-[#9a3412]" },
  { id: "stone", label: "Architectural Slate (Stone)", bg: "bg-[#1c1917]", border: "border-[#44403c]", ring: "ring-stone-400" },
  { id: "cobalt", label: "Technical Blueprint (Cobalt)", bg: "bg-[#071324]", border: "border-[#1d467e]", ring: "ring-blue-500" },
];

function toPascalCase(str: string): string {
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => word.toUpperCase())
    .replace(/[\s\-_]+/g, "");
}

export function SectionViewport({
  slug,
  title,
  category,
  categoryIndex = "01",
  tier,
  engines,
  level,
  defaultTheme = "obsidian",
  controlsTheme,
  files,
  cliCommand = `npx shadcn add @wui/${slug}`,
  defaultHeight,
  priority = false,
  itemType = "scene",
  defaultZoom = (itemType === "resource" || itemType === "primitive") ? 1.25 : 1,
  controls,
  usedInScenes,
  hideViewModeToggle = false,
  isCodeLocked = false,
  isLoadingCode = false,
  onUnlockClick,
}: SectionViewportProps) {
  const normalizedType = getNormalizedItemType(itemType);
  const isPrimitive = normalizedType === "primitive";
  const isTemplate = normalizedType === "template";
  const isSection = normalizedType === "section";
  const isResource = isPrimitive;

  const [viewportPreset, setViewportPreset] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeZoom, setActiveZoom] = useState<number>(defaultZoom);
  const [viewMode, setViewMode] = useState<"preview" | "code">("preview");
  const [displayMode, setDisplayMode] = useState<"primitive" | "applied">("primitive");
  const [activeSceneSlug, setActiveSceneSlug] = useState<string | null>(null);
  const [sceneDropdownOpen, setSceneDropdownOpen] = useState(false);
  const sceneDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sceneDropdownRef.current && !sceneDropdownRef.current.contains(e.target as Node)) {
        setSceneDropdownOpen(false);
      }
    };
    if (sceneDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [sceneDropdownOpen]);
  const [activeTheme, setActiveTheme] = useState<WuiTheme>(defaultTheme);
  const [lenisEnabled, setLenisEnabled] = useState<boolean>(true);
  const [remountKey, setRemountKey] = useState<number>(0);
  const [isMounted, setIsMounted] = useState<boolean>(priority);
  const [forceMounted, setForceMounted] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(priority);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [containerWidth, setContainerWidth] = useState<number>(1200);

  // Initialize control values from schema defaults
  const [controlValues, setControlValues] = useState<Record<string, unknown>>(() => {
    if (!controls) return {};
    const init: Record<string, unknown> = {};
    for (const [k, def] of Object.entries(controls)) {
      init[k] = def.defaultValue;
    }
    return init;
  });

  // Listen for playground updates initiated by component presets inside the iframe
  useEffect(() => {
    const handleChildMessage = (e: MessageEvent) => {
      if (!e.data || typeof e.data !== "object") return;
      if (e.data.type === "WUI_SET_PLAYGROUND_VALUES" && e.data.values) {
        setControlValues((prev) => ({
          ...prev,
          ...e.data.values,
        }));
      }
    };
    window.addEventListener("message", handleChildMessage);
    return () => window.removeEventListener("message", handleChildMessage);
  }, []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const artboardRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // ResizeObserver to measure available width for proportional scaling
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(Math.floor(entry.contentRect.width));
        }
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode]);

  // Strict Mount On Demand via IntersectionObserver
  useEffect(() => {
    if (priority || forceMounted) {
      setIsMounted(true);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsMounted(true);
        } else {
          setIsMounted(false);
        }
      },
      { rootMargin: "300px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, forceMounted]);

  // Focus-Based Ticker Suspension (Cap to 1 Active WebGL/GSAP Ticker)
  useEffect(() => {
    if (forceMounted) {
      setIsFocused(true);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        setIsFocused(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [forceMounted]);

  const isEngineActive = isFocused || isHovered || forceMounted;

  // PostMessage State Synchronization to Iframe
  useEffect(() => {
    if (!isMounted) return;
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: "WUI_ENGINE_STATE", paused: !isEngineActive },
        "*"
      );
    } catch {
      // Ignore cross-origin frame errors if any
    }
  }, [isMounted, isEngineActive]);

  const handleIframeLoad = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_THEME", theme: activeTheme },
        "*"
      );
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_ZOOM", zoom: activeZoom },
        "*"
      );
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_DISPLAY_MODE", mode: displayMode },
        "*"
      );
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_LENIS", enabled: lenisEnabled },
        "*"
      );
      if (Object.keys(controlValues).length > 0 || !isPrimitive) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: "WUI_UPDATE_PROPS",
            props: {
              ...controlValues,
              ...(!isPrimitive ? { trigger: "view" } : {}),
            },
          },
          "*"
        );
      }
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_ENGINE_STATE", paused: !isEngineActive },
        "*"
      );
    }
  };

  const handleReplay = () => {
    setRemountKey((prev) => prev + 1);
  };

  const handleThemeChange = (newTheme: WuiTheme) => {
    setActiveTheme(newTheme);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_THEME", theme: newTheme },
        "*"
      );
    }
  };

  const handleLenisToggle = () => {
    setLenisEnabled((prev) => {
      const next = !prev;
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: "WUI_SET_LENIS", enabled: next },
          "*"
        );
      }
      return next;
    });
  };

  const handleZoomChange = (newZoom: number) => {
    setActiveZoom(newZoom);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_SET_ZOOM", zoom: newZoom },
        "*"
      );
    }
  };

  const handleControlChange = (key: string, value: unknown) => {
    const updated = { ...controlValues, [key]: value };
    setControlValues(updated);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_UPDATE_PROPS", props: updated },
        "*"
      );
    }
  };

  const handleControlReset = () => {
    if (!controls) return;
    const resetValues: Record<string, unknown> = {};
    for (const [k, def] of Object.entries(controls)) {
      resetValues[k] = def.defaultValue;
    }
    setControlValues(resetValues);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: "WUI_UPDATE_PROPS", props: resetValues },
        "*"
      );
    }
  };

  // Adaptive Height Calculation
  const calculatedHeight = defaultHeight || (isPrimitive ? "640px" : isTemplate ? "780px" : "680px");
  const componentPascalName = toPascalCase(slug);
  const hasControls = Boolean(controls && Object.keys(controls).length > 0);
  const hasTriggerControl = isPrimitive && Boolean(controls && "trigger" in controls);

  return (
    <div className="w-full space-y-6">
      <div
        ref={containerRef}
        id={slug}
        className="group flex flex-col rounded-2xl border border-white/15 bg-zinc-950 shadow-2xl transition-all duration-200 w-full min-w-0"
      >
        {/* Clean React Bits-Style Control Bar */}
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-zinc-900/95 px-4 py-2.5 rounded-t-2xl backdrop-blur-md transition-colors duration-200">
          {/* Left: View Mode Switcher (Preview vs Code) */}
          <div className="flex items-center gap-2">
            {!hideViewModeToggle && (
              <div className="flex items-center rounded-lg border border-white/15 bg-zinc-950/80 p-0.5 transition-colors">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("preview")}
                  className={`h-7 gap-1.5 px-3 text-xs font-mono rounded-md cursor-pointer transition-colors ${
                    viewMode === "preview"
                      ? "bg-zinc-800 text-white font-semibold shadow-xs"
                      : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("code")}
                  className={`h-7 gap-1.5 px-3 text-xs font-mono rounded-md cursor-pointer transition-colors ${
                    viewMode === "code"
                      ? "bg-zinc-800 text-white font-semibold shadow-xs"
                      : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Code</span>
                </Button>
              </div>
            )}
          </div>

          {/* Right: Controls & Viewport Switchers */}
          <div className="flex items-center gap-2 sm:gap-3">
            {viewMode === "preview" && (
              <>
                {/* Trigger Mode Switcher (On Load vs On View) */}
                {hasTriggerControl && (
                  <div className="flex items-center rounded-lg border border-white/15 bg-zinc-950/80 p-0.5 transition-colors">
                    <button
                      type="button"
                      onClick={() => handleControlChange("trigger", "load")}
                      className={`flex items-center gap-1.5 h-6 px-2.5 text-[10px] font-mono rounded-sm cursor-pointer transition-colors ${
                        (controlValues.trigger ?? "load") === "load"
                          ? "bg-zinc-800 text-white font-bold shadow-xs"
                          : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                      }`}
                      title="Animate on mount (Load mode)"
                    >
                      <Zap className="h-3 w-3 text-amber-400" />
                      <span>On Load</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleControlChange("trigger", "view")}
                      className={`flex items-center gap-1.5 h-6 px-2.5 text-[10px] font-mono rounded-sm cursor-pointer transition-colors ${
                        controlValues.trigger === "view"
                          ? "bg-zinc-800 text-white font-bold shadow-xs"
                          : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                      }`}
                      title="Animate when scrolled into view (Viewport Simulator)"
                    >
                      <Eye className="h-3 w-3 text-emerald-400" />
                      <span>On View</span>
                    </button>
                  </div>
                )}

                {/* Lenis Smooth Scroll Live Toggle (for all scrollable vaults) */}
                {(!isResource ||
                  Boolean(activeSceneSlug) ||
                  displayMode === "applied" ||
                  category === "scroll-animations" ||
                  controlValues.trigger === "view") && (
                  <button
                    type="button"
                    onClick={handleLenisToggle}
                    title={
                      lenisEnabled
                        ? "Lenis Smooth Scroll: ON — click to switch to native scroll"
                        : "Lenis Smooth Scroll: OFF — click to enable Lenis inertia scroll"
                    }
                    className={`flex items-center gap-1.5 h-7 px-2.5 text-[10px] font-mono rounded-lg border cursor-pointer transition-colors ${
                      lenisEnabled
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-bold"
                        : "border-white/15 bg-zinc-950/80 text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                    }`}
                  >
                    <Waves className="h-3 w-3" />
                    <span>Lenis</span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        lenisEnabled ? "bg-emerald-400" : "bg-zinc-600"
                      }`}
                    />
                  </button>
                )}

                {/* Live Theme Swatch Selector */}
                <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950/80 px-2 py-1 transition-colors">
                  <Palette className="h-3 w-3 mr-0.5 text-zinc-400" />
                  <div className="flex items-center gap-1">
                    {THEMES.map((theme) => {
                      const isSelected = activeTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => handleThemeChange(theme.id)}
                          title={`Switch theme: ${theme.label}`}
                          className={`group relative h-4 w-4 rounded-full border ${theme.border} ${theme.bg} transition-transform hover:scale-110 cursor-pointer ${
                            isSelected ? `ring-2 ${theme.ring} ring-offset-1 ring-offset-zinc-950 scale-110` : "opacity-75 hover:opacity-100"
                          }`}
                        >
                          <span className="sr-only">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* React Bits-Style Primitive vs In Context Toggle */}
                {isResource && (
                  <div ref={sceneDropdownRef} className="relative z-40">
                    <div className="flex items-center rounded-lg border border-white/15 bg-zinc-950/80 p-0.5 transition-colors">
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayMode("primitive");
                          setActiveSceneSlug(null);
                          setSceneDropdownOpen(false);
                          if (iframeRef.current?.contentWindow) {
                            iframeRef.current.contentWindow.postMessage(
                              { type: "WUI_SET_DISPLAY_MODE", mode: "primitive" },
                              "*"
                            );
                          }
                        }}
                        className={`flex items-center gap-1.5 h-6 px-2.5 text-[10px] font-mono rounded-sm cursor-pointer transition-colors ${
                          displayMode === "primitive" && !activeSceneSlug
                            ? "bg-zinc-800 text-white font-bold"
                            : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                        }`}
                        title="View clean isolated primitive and component variations"
                      >
                        <Box className="h-3 w-3" />
                        <span>Primitive</span>
                      </button>

                      {/* In Context Button / Dropdown Trigger */}
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayMode("applied");
                          if (usedInScenes && usedInScenes.length > 0) {
                            setSceneDropdownOpen(!sceneDropdownOpen);
                          } else {
                            setActiveSceneSlug(null);
                          }
                          if (iframeRef.current?.contentWindow) {
                            iframeRef.current.contentWindow.postMessage(
                              { type: "WUI_SET_DISPLAY_MODE", mode: "applied" },
                              "*"
                            );
                          }
                        }}
                        className={`flex items-center gap-1.5 h-6 px-2.5 text-[10px] font-mono rounded-sm cursor-pointer transition-colors ${
                          displayMode === "applied" || activeSceneSlug
                            ? "bg-zinc-800 text-white font-bold"
                            : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                        }`}
                        title="View in context / specimen or applied scene block"
                      >
                        <LayoutTemplate className="h-3 w-3" />
                        <span>In Context</span>
                        {usedInScenes && usedInScenes.length > 0 && (
                          <ChevronDown className="h-2.5 w-2.5 opacity-60 ml-0.5" />
                        )}
                      </button>
                    </div>

                    {/* Context Dropdown Menu when scenes exist */}
                    {sceneDropdownOpen && usedInScenes && usedInScenes.length > 0 && (
                      <>
                        {/* Fixed backdrop to prevent clicks through to iframe & close on outside click */}
                        <div
                          className="fixed inset-0 z-40 cursor-default"
                          onClick={() => setSceneDropdownOpen(false)}
                        />
                        <div className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-white/20 bg-[#181818] text-zinc-200 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 font-mono text-xs">
                          <div className="px-2 py-1 text-[9px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/40">
                            Applied View Modes
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDisplayMode("applied");
                              setActiveSceneSlug(null);
                              setSceneDropdownOpen(false);
                              if (iframeRef.current?.contentWindow) {
                                iframeRef.current.contentWindow.postMessage(
                                  { type: "WUI_SET_DISPLAY_MODE", mode: "applied" },
                                  "*"
                                );
                              }
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                              displayMode === "applied" && !activeSceneSlug
                                ? "bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30"
                                : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
                            }`}
                          >
                            <span>Specimen Section</span>
                            <span className="text-[9px] opacity-70">Default</span>
                          </button>

                          <div className="px-2 pt-2.5 pb-1 text-[9px] uppercase tracking-wider text-muted-foreground font-semibold border-t border-border/40 mt-1">
                            Composed Scenes ({usedInScenes.length})
                          </div>
                          <div className="space-y-0.5 max-h-48 overflow-y-auto">
                            {usedInScenes.map((scene) => (
                              <button
                                key={scene.slug}
                                type="button"
                                onClick={() => {
                                  setActiveSceneSlug(scene.slug);
                                  setDisplayMode("applied");
                                  setSceneDropdownOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                                  activeSceneSlug === scene.slug
                                    ? "bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30"
                                    : "hover:bg-zinc-800 text-zinc-300 hover:text-white"
                                }`}
                              >
                                <span className="truncate pr-2">{scene.title}</span>
                                <span className="text-[9px] opacity-60 shrink-0">Scene ↗</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Responsive Device Preset Switchers (Desktop, Tablet, Mobile) */}
                <div className="flex items-center rounded-lg border border-white/15 bg-zinc-950/80 p-0.5 transition-colors">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setViewportPreset("desktop")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      viewportPreset === "desktop"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                    title="Desktop View (100% Widescreen, No Mockup)"
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setViewportPreset("tablet")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      viewportPreset === "tablet"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                    title="Tablet View (iPad / Galaxy Tab Mockup)"
                  >
                    <Tablet className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setViewportPreset("mobile")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      viewportPreset === "mobile"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                    title="Mobile View (iPhone 18 Pro Mockup)"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Replay Motion Button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReplay}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono rounded-lg cursor-pointer transition-colors border border-white/15 bg-zinc-950/80 text-zinc-300 hover:text-white hover:bg-zinc-800"
                  title="Remount section to replay Motion & GSAP animations"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Replay</span>
                </Button>
              </>
            )}

            {/* Direct View Link */}
            <Button
              variant="ghost"
              size="icon"
              asChild
              className="h-8 w-8 cursor-pointer transition-colors text-zinc-400 hover:text-white hover:bg-zinc-800"
              title="Open isolated full-bleed page"
            >
              <a
                href={
                  activeSceneSlug
                    ? `/view/${activeSceneSlug}?theme=${activeTheme}&lenis=${lenisEnabled ? "1" : "0"}`
                    : `/view/${slug}?theme=${activeTheme}&lenis=${lenisEnabled ? "1" : "0"}${
                        isResource
                          ? `&zoom=${activeZoom}&display=${displayMode}${controlValues.trigger ? `&trigger=${controlValues.trigger}` : ""}`
                          : "&trigger=view"
                      }`
                }
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>

        {/* View Mode: Preview */}
        <div className={`w-full rounded-b-2xl overflow-hidden bg-background ${viewMode === "preview" ? "block" : "hidden"}`}>
          <div
            ref={stageRef}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            data-wui-theme={activeTheme}
            className={`relative w-full flex flex-col items-center justify-center transition-colors duration-300 ${
              viewportPreset === "desktop"
                ? "bg-background"
                : "bg-zinc-950/70 [background-image:radial-gradient(ellipse_at_center,rgba(255,255,255,0.04),transparent_70%)]"
            }`}
          >
            <DeviceMockupFrame
              device={viewportPreset}
              theme={activeTheme}
              containerWidth={containerWidth}
              calculatedHeight={calculatedHeight}
            >
              {isMounted ? (
                <iframe
                  ref={iframeRef}
                  key={`${remountKey}-${activeSceneSlug || slug}`}
                  onLoad={handleIframeLoad}
                  src={
                    activeSceneSlug
                      ? `/view/${activeSceneSlug}?theme=${activeTheme}`
                      : `/view/${slug}?theme=${activeTheme}${
                          isResource && !activeSceneSlug
                            ? `&zoom=${activeZoom}&display=${displayMode}${controlValues.trigger ? `&trigger=${controlValues.trigger}` : ""}`
                            : "&trigger=view"
                        }`
                  }
                  className="w-full h-full border-0 block"
                  title={`${title} Preview`}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-background relative overflow-hidden font-mono select-none">
                  <div className="relative z-10 flex flex-col items-center gap-2 text-center">
                    <span className="text-xs text-muted-foreground uppercase">
                      [ Viewport Hibernated ]
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setForceMounted(true);
                        setIsMounted(true);
                      }}
                      className="h-7 text-[10px] font-mono cursor-pointer"
                    >
                      Wake Stage
                    </Button>
                  </div>
                </div>
              )}
            </DeviceMockupFrame>
          </div>
        </div>

        {/* View Mode: Code */}
        <div className={`rounded-b-2xl overflow-hidden ${viewMode === "code" ? "block p-4 bg-zinc-950" : "hidden"}`}>
          {isCodeLocked ? (
            <div className="flex flex-col items-center justify-center text-center py-20 px-6 rounded-xl border border-white/10 bg-[#0d0d10] space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center">
                <Lock className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="font-clash text-xl text-white">
                  WUI Pro Source Code
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Unlock the Pro Vault with your license token (or click 1-Click Activate with the developer preview token) to inspect and copy full source code.
                </p>
              </div>
              <Button
                onClick={onUnlockClick}
                className="rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white font-mono text-xs px-5 h-9 gap-2 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Unlock Pro Source</span>
              </Button>
            </div>
          ) : isLoadingCode ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-white/10 bg-[#0d0d10] text-xs font-mono text-zinc-400">
              Loading Pro source from registry...
            </div>
          ) : (
            <CodeViewer files={files} cliCommand={cliCommand} />
          )}
        </div>
      </div>

      {/* 2. LIVE PARAMETER PLAYGROUND (FULL-WIDTH ARCHITECTURAL STUDIO CONSOLE DECK) */}
      {viewMode === "preview" && hasControls && (
        <div className="w-full min-w-0">
          <VaultControlsPanel
            controls={controls!}
            values={controlValues}
            onChange={handleControlChange}
            onReset={handleControlReset}
            componentName={componentPascalName}
            theme={controlsTheme ?? "obsidian"}
          />
        </div>
      )}
    </div>
  );
}

export default SectionViewport;
