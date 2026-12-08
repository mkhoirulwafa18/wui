import type React from "react";
import categoriesJson from "./categories.json";

export type SectionTier = "free" | "pro";

export type WuiTheme = "original" | "obsidian" | "alabaster" | "cream" | "stone" | "cobalt";

/**
 * 23+ Standard Creative Developer Categories with dynamic string extensibility
 */
export type KnownCategorySlug =
  | "sliders-marquees"
  | "scroll-animations"
  | "utilities-scripts"
  | "buttons"
  | "gallery-images"
  | "cursor-animations"
  | "navigations-menus"
  | "page-transitions"
  | "text-animations"
  | "video-audio"
  | "sections-layouts"
  | "gimmicks"
  | "dropdowns-info"
  | "hover-interactions"
  | "loaders-intros"
  | "visual-effects"
  | "filter-sorting"
  | "forms"
  | "lists"
  | "backgrounds"
  | "3d-webgl"
  | "overlays-popovers"
  | "templates"
  | "scenes"
  // Legacy category slugs for routing backwards compatibility
  | "headers"
  | "heroes"
  | "about"
  | "contact"
  | "footers"
  | "pricing"
  | "cta"
  | "bento"
  | "testimonials";

/**
 * Dynamic Vault Category: supports any string slug with autocomplete for known categories
 */
export type VaultCategory = KnownCategorySlug | (string & {});

/**
 * Backward compatibility alias for legacy section categories
 */
export type SectionCategory = VaultCategory;

export type AnimationEngine = "css" | "motion" | "gsap" | "three";

export type ComplexityLevel = 0 | 1 | 2 | 3;

/**
 * 3-Tier Granularity Hierarchy with backward-compatible aliases
 * - "primitive" (components, buttons, cursors, utilities, loaders)
 * - "section" (composed 1920x1080 scenes, hero, bento, footer layouts)
 * - "template" (multi-section full-page templates)
 */
export type ItemType =
  | "primitive"
  | "section"
  | "template"
  | "resource" // legacy alias for "primitive"
  | "scene";    // legacy alias for "section"

export type NormalizedItemType = "primitive" | "section" | "template";

export function getNormalizedItemType(
  typeOrItem?: string | { itemType?: string }
): NormalizedItemType {
  const raw =
    typeof typeOrItem === "string"
      ? typeOrItem
      : typeOrItem?.itemType || "primitive";
  if (raw === "resource" || raw === "primitive") return "primitive";
  if (raw === "scene" || raw === "section") return "section";
  if (raw === "template") return "template";
  return "primitive";
}

export type PreviewChoreography =
  | "hover-orbit"
  | "drag-carousel"
  | "scroll-scrub"
  | "hover-cards";

export interface VaultCategoryMeta {
  id: string;
  slug: string;
  label: string;
  icon?: string;
  group?: "primitives" | "layouts" | "effects" | string;
  description?: string;
  badge?: string;
  count?: number;
  hasPro?: boolean;
}

export const VAULT_CATEGORIES: VaultCategoryMeta[] = (categoriesJson as any[]).map((c) => ({
  id: c.slug,
  slug: c.slug,
  label: c.label,
  icon: c.icon,
  group: c.group,
  description: c.description || "",
}));

export interface RegistryFile {
  path: string;
  content?: string;
  type: string;
  target?: string;
}

/**
 * React-Bits style declarative interactive parameter control definitions
 */
export interface SliderControl {
  type: "slider";
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  description?: string;
}

export interface TextControl {
  type: "text";
  label: string;
  defaultValue: string;
  placeholder?: string;
  description?: string;
}

export interface BooleanControl {
  type: "boolean";
  label: string;
  defaultValue: boolean;
  description?: string;
}

export interface SelectControl {
  type: "select";
  label: string;
  options: { label: string; value: string }[] | string[];
  defaultValue: string;
  description?: string;
}

export interface ColorControl {
  type: "color";
  label: string;
  defaultValue: string;
  description?: string;
}

export type VaultControlDef =
  | SliderControl
  | TextControl
  | BooleanControl
  | SelectControl
  | ColorControl;

export interface WuiRegistryItem {
  name: string;
  title: string;
  description?: string;
  type: "registry:block" | "registry:ui" | "registry:component" | "registry:lib";
  itemType: ItemType;
  category: VaultCategory | SectionCategory;
  /** Secondary category tags allowing multi-category discovery */
  categories?: string[];
  tier: SectionTier;
  engines: AnimationEngine[];
  level?: ComplexityLevel;
  defaultTheme?: WuiTheme;
  featuredSpan?: "full" | "half";
  previewChoreography?: PreviewChoreography;
  previewVideo?: string;
  previewPoster?: string;
  component: React.ComponentType<any>;
  file: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files?: RegistryFile[];
  /** Slugs of atomic resources/sections used inside this composed scene or template */
  composedOf?: string[];
  /** Slugs of composed scenes/templates that utilize this item */
  usedInScenes?: string[];
  /** React-Bits style interactive parameter controls exposed on detail pages */
  controls?: Record<string, VaultControlDef>;
  /** Zoom scale for preview / viewport framing: 1 for scenes/templates, 1.25 or 1.5 for atomic resources */
  defaultZoom?: 1 | 1.25 | 1.5;
}

export interface ShadcnRegistryItemPayload {
  $schema?: string;
  name: string;
  type: "registry:block" | "registry:ui" | "registry:component";
  itemType?: ItemType;
  title?: string;
  description?: string;
  dependencies: string[];
  devDependencies: string[];
  registryDependencies: string[];
  files: RegistryFile[];
  tier?: SectionTier;
  category?: VaultCategory | SectionCategory;
  categories?: string[];
  engines?: AnimationEngine[];
  level?: ComplexityLevel;
  defaultTheme?: WuiTheme;
  controls?: Record<string, VaultControlDef>;
  defaultZoom?: 1 | 1.25 | 1.5;
  featuredSpan?: "full" | "half";
  previewChoreography?: PreviewChoreography;
  previewVideo?: string;
  previewPoster?: string;
  composedOf?: string[];
  usedInScenes?: string[];
  cssVars?: {
    theme?: Record<string, string>;
    light?: Record<string, string>;
    dark?: Record<string, string>;
  };
  css?: Record<string, unknown>;
}
