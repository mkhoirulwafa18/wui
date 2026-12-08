"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  ExternalLink,
  Monitor,
  Tablet,
  Smartphone,
  RotateCcw,
  Palette,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SerializableVaultItem } from "@/components/vault/vault-detail-view";
import { DeviceMockupFrame, type ViewportDevice } from "@/components/shell/device-mockup-frame";
import type { WuiTheme } from "@/registry/schema";

export interface VaultPropsSectionProps {
  item: SerializableVaultItem;
  isDark: boolean;
}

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

export function VaultPropsSection({ item, isDark }: VaultPropsSectionProps) {
  const [recipeDevice, setRecipeDevice] = useState<ViewportDevice>("desktop");
  const [recipeTheme, setRecipeTheme] = useState<WuiTheme>(
    isDark ? "obsidian" : (item.defaultTheme || "cream")
  );
  const [recipeRemountKey, setRecipeRemountKey] = useState<number>(0);
  const [recipeLenis, setRecipeLenis] = useState<boolean>(true);
  const [containerWidth, setContainerWidth] = useState<number>(1200);

  const recipeStageRef = useRef<HTMLDivElement | null>(null);
  const recipeIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const el = recipeStageRef.current;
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
  }, [recipeDevice]);

  const componentName = toPascalCase(item.name);
  const isResource = item.itemType === "resource" || item.itemType === "primitive";

  // Compile full props list from controls and standard interfaces matching Aceternity UI order
  const propsList = React.useMemo(() => {
    const list: {
      name: string;
      type: string;
      defaultValue: string;
      description: string;
    }[] = [];

    // 1. className (standard in all components)
    list.push({
      name: "className",
      type: "string",
      defaultValue: "-",
      description: "Extra classes for the outer container.",
    });

    // 2. children (standard)
    list.push({
      name: "children",
      type: "React.ReactNode",
      defaultValue: "-",
      description: "Content drawn inside the component.",
    });

    // 3. Custom controls / component-specific props
    if (item.controls) {
      for (const [key, def] of Object.entries(item.controls)) {
        let typeStr = "string";
        let defaultValStr = "-";

        if (def.type === "slider") {
          typeStr = "number";
          if (def.defaultValue !== undefined && def.defaultValue !== null) {
            defaultValStr = String(def.defaultValue);
          }
        } else if (def.type === "boolean") {
          typeStr = "boolean";
          if (def.defaultValue !== undefined && def.defaultValue !== null) {
            defaultValStr = String(def.defaultValue);
          }
        } else if (def.type === "select") {
          if (def.options && def.options.length > 0) {
            typeStr = def.options
              .map((o) => (typeof o === "string" ? `"${o}"` : `"${o.value}"`))
              .join(" | ");
          } else {
            typeStr = "string";
          }
          if (def.defaultValue !== undefined && def.defaultValue !== "") {
            defaultValStr = `"${def.defaultValue}"`;
          }
        } else if (def.type === "color") {
          typeStr = "string";
          if (def.defaultValue !== undefined && def.defaultValue !== "") {
            defaultValStr = `"${def.defaultValue}"`;
          }
        } else if (def.type === "text") {
          typeStr = "string";
          if (def.defaultValue !== undefined && def.defaultValue !== "") {
            defaultValStr = `"${def.defaultValue}"`;
          }
        }

        // Clean, readable description
        let desc = def.description;
        if (!desc) {
          if (def.type === "slider" && def.min !== undefined && def.max !== undefined) {
            desc = `${def.label} (${def.min}-${def.max}${def.unit ? ` ${def.unit}` : ""}).`;
          } else {
            desc = `${def.label}.`;
          }
        } else if (!desc.endsWith(".")) {
          desc += ".";
        }

        list.push({
          name: key,
          type: typeStr,
          defaultValue: defaultValStr,
          description: desc,
        });
      }
    }

    // 4. Standard interactive props for resources
    if (isResource) {
      list.push({
        name: "displayMode",
        type: `"primitive" | "applied"`,
        defaultValue: `"primitive"`,
        description: "Renders clean isolated component rig or full specimen showcase card.",
      });
      list.push({
        name: "onClick",
        type: "() => void",
        defaultValue: "-",
        description: "Click or interaction callback handler.",
      });
      list.push({
        name: "href",
        type: "string",
        defaultValue: "-",
        description: "When provided, wraps the element in a Next.js Link.",
      });
    }

    return list;
  }, [item.controls, isResource]);

  return (
    <div className="space-y-12">
      {/* 02. Props Reference Section */}
      <section id="props-api" className="scroll-mt-24 space-y-5">
        <h2
          className={`text-2xl font-bold tracking-tight ${
            isDark ? "text-white" : "text-zinc-900"
          }`}
        >
          Props
        </h2>

        {/* Props Table */}
        <div
          className={`rounded-xl border overflow-hidden ${
            isDark
              ? "border-zinc-800 bg-black"
              : "border-zinc-200 bg-white"
          }`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b ${
                    isDark
                      ? "border-zinc-800 bg-black text-white"
                      : "border-zinc-200 bg-white text-zinc-900"
                  }`}
                >
                  <th
                    className={`px-6 py-4 text-xs sm:text-sm font-semibold border-r ${
                      isDark ? "border-zinc-800 text-zinc-100" : "border-zinc-200 text-zinc-900"
                    }`}
                    style={{ width: "20%" }}
                  >
                    Prop
                  </th>
                  <th
                    className={`px-6 py-4 text-xs sm:text-sm font-semibold border-r ${
                      isDark ? "border-zinc-800 text-zinc-100" : "border-zinc-200 text-zinc-900"
                    }`}
                    style={{ width: "22%" }}
                  >
                    Type
                  </th>
                  <th
                    className={`px-6 py-4 text-xs sm:text-sm font-semibold border-r ${
                      isDark ? "border-zinc-800 text-zinc-100" : "border-zinc-200 text-zinc-900"
                    }`}
                    style={{ width: "18%" }}
                  >
                    Default
                  </th>
                  <th
                    className={`px-6 py-4 text-xs sm:text-sm font-semibold ${
                      isDark ? "text-zinc-100" : "text-zinc-900"
                    }`}
                    style={{ width: "40%" }}
                  >
                    Description
                  </th>
                </tr>
              </thead>
              <tbody>
                {propsList.map((p, idx) => {
                  const isEven = idx % 2 === 0;
                  const rowBg = isDark
                    ? isEven
                      ? "bg-black"
                      : "bg-[#0e0e11]"
                    : isEven
                    ? "bg-white"
                    : "bg-zinc-50/70";

                  return (
                    <tr
                      key={p.name}
                      className={`border-b transition-colors ${rowBg} ${
                        isDark ? "border-zinc-800" : "border-zinc-200"
                      }`}
                    >
                      {/* Prop Name */}
                      <td
                        className={`px-6 py-3.5 border-r align-middle whitespace-nowrap ${
                          isDark ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md font-mono text-xs font-normal ${
                            isDark
                              ? "bg-zinc-800/80 border border-zinc-700/60 text-zinc-200"
                              : "bg-zinc-100 border border-zinc-200/80 text-zinc-800"
                          }`}
                        >
                          {p.name}
                        </span>
                      </td>

                      {/* Type */}
                      <td
                        className={`px-6 py-3.5 border-r align-middle ${
                          isDark ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md font-mono text-xs font-normal break-words ${
                            isDark
                              ? "bg-zinc-800/80 border border-zinc-700/60 text-zinc-200"
                              : "bg-zinc-100 border border-zinc-200/80 text-zinc-700"
                          }`}
                        >
                          {p.type}
                        </span>
                      </td>

                      {/* Default */}
                      <td
                        className={`px-6 py-3.5 border-r align-middle whitespace-nowrap ${
                          isDark ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        {p.defaultValue === "-" ? (
                          <span
                            className={`font-mono text-xs ${
                              isDark ? "text-zinc-500" : "text-zinc-400"
                            }`}
                          >
                            -
                          </span>
                        ) : (
                          <span
                            className={`inline-block px-2.5 py-1 rounded-md font-mono text-xs font-normal ${
                              isDark
                                ? "bg-zinc-800/80 border border-zinc-700/60 text-zinc-200"
                                : "bg-zinc-100 border border-zinc-200/80 text-zinc-800"
                            }`}
                          >
                            {p.defaultValue}
                          </span>
                        )}
                      </td>

                      {/* Description */}
                      <td
                        className={`px-6 py-3.5 align-middle text-sm leading-relaxed font-sans ${
                          isDark ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {p.description}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 03. Usage Examples Section (Exclusively for Atomic Primitives) */}
      {isResource && (
        <section id="usage-examples" className="scroll-mt-24 space-y-5">
          <div className="space-y-1.5">
            <h2
              className={`text-2xl font-bold tracking-tight ${
                isDark ? "text-white" : "text-zinc-900"
              }`}
            >
              Usage Examples
            </h2>
            <p
              className={`text-sm max-w-2xl leading-relaxed ${
                isDark ? "text-zinc-400" : "text-zinc-600"
              }`}
            >
              Live demonstration of <code className="font-mono font-semibold text-foreground">{`<${componentName} />`}</code> applied in a real-world layout across responsive device viewports.
            </p>
          </div>

          {/* Real-World Concept Live Iframe Preview Card */}
          <div
            className={`rounded-2xl border overflow-hidden shadow-2xl transition-all duration-200 ${
              isDark
                ? "border-white/15 bg-zinc-950"
                : "border-zinc-200 bg-white"
            }`}
          >
            {/* Simulated Browser Chrome Strip */}
            <div
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b text-xs font-mono select-none ${
                isDark
                  ? "border-white/10 bg-zinc-900/95 text-zinc-400"
                  : "border-zinc-200 bg-zinc-50 text-zinc-600"
              }`}
            >
              {/* Left: Window Dots & Title */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <span className="ml-2 font-mono text-[11px] font-semibold text-foreground truncate max-w-[200px] sm:max-w-none">
                  Applied Real-World Specimen
                </span>
              </div>

              {/* Right: Controls (Lenis, Theme, Device, Replay, External Link) */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {/* Lenis Smooth Scroll Live Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setRecipeLenis((prev) => {
                      const next = !prev;
                      recipeIframeRef.current?.contentWindow?.postMessage(
                        { type: "WUI_SET_LENIS", enabled: next },
                        "*"
                      );
                      return next;
                    });
                  }}
                  title={
                    recipeLenis
                      ? "Lenis Smooth Scroll: ON — click to switch to native scroll"
                      : "Lenis Smooth Scroll: OFF — click to enable Lenis inertia scroll"
                  }
                  className={`flex items-center gap-1.5 h-7 px-2.5 text-[10px] font-mono rounded-lg border cursor-pointer transition-colors ${
                    recipeLenis
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 font-bold"
                      : "border-white/15 bg-zinc-950/80 text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                  }`}
                >
                  <Waves className="h-3 w-3" />
                  <span>Lenis</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      recipeLenis ? "bg-emerald-400" : "bg-zinc-600"
                    }`}
                  />
                </button>

                {/* Live Theme Swatches */}
                <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950/80 px-2 py-1 transition-colors">
                  <Palette className="h-3 w-3 mr-0.5 text-zinc-400" />
                  <div className="flex items-center gap-1">
                    {THEMES.map((theme) => {
                      const isSelected = recipeTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => {
                            setRecipeTheme(theme.id);
                            recipeIframeRef.current?.contentWindow?.postMessage(
                              { type: "WUI_SET_THEME", theme: theme.id },
                              "*"
                            );
                          }}
                          title={`Switch theme: ${theme.label}`}
                          className={`group relative h-4 w-4 rounded-full border ${theme.border} ${theme.bg} transition-transform hover:scale-110 cursor-pointer ${
                            isSelected
                              ? `ring-2 ${theme.ring} ring-offset-1 ring-offset-zinc-950 scale-110`
                              : "opacity-75 hover:opacity-100"
                          }`}
                        >
                          <span className="sr-only">{theme.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Responsive Device Preset Switchers (Desktop, Tablet, Mobile) */}
                <div className="flex items-center rounded-lg border border-white/15 bg-zinc-950/80 p-0.5 transition-colors">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRecipeDevice("desktop")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      recipeDevice === "desktop"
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
                    onClick={() => setRecipeDevice("tablet")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      recipeDevice === "tablet"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                    title="Tablet View (iPad Mockup)"
                  >
                    <Tablet className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRecipeDevice("mobile")}
                    className={`h-7 w-7 rounded-sm cursor-pointer transition-all duration-200 ${
                      recipeDevice === "mobile"
                        ? "bg-zinc-800 text-white shadow-xs font-semibold"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                    }`}
                    title="Mobile View (iPhone 18 Pro Mockup)"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {/* Replay Button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRecipeRemountKey((k) => k + 1)}
                  className="h-8 gap-1.5 px-2.5 text-xs font-mono rounded-lg cursor-pointer transition-colors border border-white/15 bg-zinc-950/80 text-zinc-300 hover:text-white hover:bg-zinc-800"
                  title="Remount section to replay Motion & GSAP animations"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Replay</span>
                </Button>

                {/* Direct View Link */}
                <Button
                  variant="ghost"
                  size="icon"
                  asChild
                  className="h-8 w-8 cursor-pointer transition-colors text-zinc-400 hover:text-white hover:bg-zinc-800"
                  title="Open isolated full-bleed page"
                >
                  <a
                    href={`/view/${item.name}?displayMode=applied&trigger=view&theme=${recipeTheme}&lenis=${recipeLenis ? "1" : "0"}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </div>

            {/* Live Embedded Stage with Device Mockup */}
            <div
              ref={recipeStageRef}
              className={`relative w-full flex flex-col items-center justify-center transition-colors duration-300 ${
                recipeDevice === "desktop"
                  ? "bg-background"
                  : "bg-zinc-950/70 [background-image:radial-gradient(ellipse_at_center,rgba(255,255,255,0.04),transparent_70%)]"
              }`}
            >
              <DeviceMockupFrame
                device={recipeDevice}
                theme={recipeTheme}
                containerWidth={containerWidth}
                calculatedHeight="680px"
              >
                <iframe
                  ref={recipeIframeRef}
                  key={`recipe-iframe-${item.name}-${recipeRemountKey}`}
                  src={`/view/${item.name}?displayMode=applied&trigger=view&theme=${recipeTheme}`}
                  title={`${item.title} - Live Applied Example`}
                  className="w-full h-full border-0 block"
                  loading="lazy"
                  onLoad={() => {
                    if (recipeIframeRef.current?.contentWindow) {
                      recipeIframeRef.current.contentWindow.postMessage(
                        { type: "WUI_SET_THEME", theme: recipeTheme },
                        "*"
                      );
                      recipeIframeRef.current.contentWindow.postMessage(
                        { type: "WUI_SET_DISPLAY_MODE", mode: "applied" },
                        "*"
                      );
                      recipeIframeRef.current.contentWindow.postMessage(
                        { type: "WUI_UPDATE_PROPS", props: { trigger: "view" } },
                        "*"
                      );
                      recipeIframeRef.current.contentWindow.postMessage(
                        { type: "WUI_SET_LENIS", enabled: recipeLenis },
                        "*"
                      );
                    }
                  }}
                />
              </DeviceMockupFrame>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
