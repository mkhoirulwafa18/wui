import type { AssetManifest, LocalStudioPack } from "@/lib/rea-assets";
import type { LummiAsset } from "@/lib/lummi";
import type { ItemType, SectionTier, VaultCategory, WuiTheme } from "@/registry/schema";

export type ReaDockTab = "url" | "code" | "video" | "vision" | "clipper";

export interface ReaThemeOption {
  id: WuiTheme;
  label: string;
  swatch: string;
  ring?: string;
}

export const REA_THEME_OPTIONS: ReaThemeOption[] = [
  { id: "original", label: "Original / Bespoke", swatch: "linear-gradient(135deg,#f59e0b,#ec4899,#6366f1)" },
  { id: "obsidian", label: "Obsidian Dark", swatch: "#09090b" },
  { id: "alabaster", label: "Swiss Alabaster", swatch: "#ffffff" },
  { id: "cream", label: "Editorial Cream", swatch: "#f7f4ef" },
  { id: "stone", label: "Architectural Stone", swatch: "#1c1917" },
  { id: "cobalt", label: "Blueprint Cobalt", swatch: "#071324" },
];

export interface ReaCategoryOption {
  slug: string;
  label: string;
  group?: string;
}

export interface ReaStatusMessage {
  kind: "info" | "success" | "error";
  text: string;
}

export interface ReaCaptureItem {
  name: string;
  url?: string;
  mode?: string;
  itemType?: ItemType | string;
  category?: VaultCategory | string;
  tier?: SectionTier | string;
  theme?: WuiTheme | string;
  defaultTheme?: WuiTheme | string;
  timestamp?: string;
  recommendedLevel?: number;
  engineRecommendation?: string[];
  hasBundleAnalysis?: boolean;
  hasWebGLCanvas?: boolean;
  savedMedia?: { name: string; path: string; size?: number; type?: string }[];
  runtimeTelemetry?: any;
  runtimeGsap?: any;
  motionTelemetry?: any;
  visionBrief?: any;
}

export interface ReaMirrorSite {
  slug: string;
  sourceUrl: string;
  mirroredAt: string;
  totalAssets: number;
  totalBytes: number;
  primaryHost: string;
  engineLock: string;
  techStack: string[];
  telemetry?: any;
  hasAnalysis: boolean;
  isReplaying: boolean;
  replayPort: number | null;
}

export interface ReaActiveReplay {
  slug: string;
  port: number;
  url: string;
}

export interface ReaDeepInspectionData {
  slug: string;
  isMirror: boolean;
  telemetry: any;
  videoMotion: any;
  phases: { name: string; url: string }[];
  shaders: { name: string; source: string }[];
  manifest: AssetManifest;
  bundleAnalysis: string;
  localPacks: LocalStudioPack[];
  lummiCatalog: LummiAsset[];
}
