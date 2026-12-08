"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { motion, AnimatePresence } from "motion/react";
import {
  SlidersHorizontal,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Plus,
  Minus,
  X,
  Bookmark,
  Check,
  Sparkles,
} from "lucide-react";

// ============================================================================
// TYPES & DEFAULT CONFIGURATION (Exact 29-Parameter Codrops Spatial Engine)
// ============================================================================

export interface SpatialShoeConfig {
  // Grid & Camera
  gridCols: number;
  itemSize: number;
  gap: number;
  curvatureStrength: number;
  rotationStrength: number;
  focusScale: number;
  dimScale: number;
  dimOpacity: number;
  dragSpeed: number;
  dampFactor: number;
  tiltFactor: number;
  clickThreshold: number;
  dragResistance: number;
  zoomIn: number;
  zoomOut: number;
  zoomDamp: number;
  cullDistance: number;
  fogNear: number;
  fogFar: number;
  // Collection & Filter Transitions
  enterStartOpacity: number;
  enterStartZ: number;
  exitEndZ: number;
  transitionZDamp: number;
  enterOpacityDamp: number;
  exitOpacityDamp: number;
  enterStaggerDelay: number;
  exitStaggerDelay: number;
  cleanupTimeout: number;
  exitSpreadY: number;
  enterSpreadY: number;
  transitionYDamp: number;
  filterOpacityDamp: number;
  filterScaleTarget: number;
  // Topographic BG Shader
  bgColor: string;
  bgOpacity: number;
  bgSpeed: number;
  bgScale: number;
  bgLineThickness: number;
}

export interface SectionSpatialShoeFinderProps {
  /** Initial spherical dome curvature strength (0..0.2, default: 0.06) */
  curvatureStrength?: number;
  /** Initial 3D tilt rotation strength along the dome normal (0..5, default: 0) */
  rotationStrength?: number;
  /** Initial zoomed-out overview camera Z distance (default: 31) */
  zoomOut?: number;
  /** Topographic contour line opacity (0..1, default: 0.45) */
  bgOpacity?: number;
  /** Topographic contour scale (1..10, default: 3) */
  bgScale?: number;
  /** Open the 29-parameter Studio Tuner HUD by default */
  tunerOpenByDefault?: boolean;
  className?: string;
}

const DEFAULT_CONFIG: SpatialShoeConfig = {
  gridCols: 8,
  itemSize: 2.5,
  gap: 0.4,
  curvatureStrength: 0.06,
  rotationStrength: 0,
  focusScale: 1.5,
  dimScale: 0.5,
  dimOpacity: 0.15,
  dragSpeed: 2.2,
  dampFactor: 0.2,
  tiltFactor: 0.08,
  clickThreshold: 5,
  dragResistance: 0.25,
  zoomIn: 12,
  zoomOut: 31,
  zoomDamp: 0.25,
  cullDistance: 14,
  fogNear: 19,
  fogFar: 100,
  enterStartOpacity: 0,
  enterStartZ: -50,
  exitEndZ: 20,
  transitionZDamp: 0.25,
  enterOpacityDamp: 0.85,
  exitOpacityDamp: 0.15,
  enterStaggerDelay: 400,
  exitStaggerDelay: 300,
  cleanupTimeout: 700,
  exitSpreadY: 0.5,
  enterSpreadY: 1,
  transitionYDamp: 0.08,
  filterOpacityDamp: 0.06,
  filterScaleTarget: 0.5,
  bgColor: "#c9c9c9",
  bgOpacity: 0.45,
  bgSpeed: 0.05,
  bgScale: 3,
  bgLineThickness: 0.03,
};

type PresetKey = "classic" | "fisheye" | "flat" | "warp";

const TUNER_PRESETS: Record<PresetKey, { label: string; patch: Partial<SpatialShoeConfig> }> = {
  classic: {
    label: "Classic Dome",
    patch: { ...DEFAULT_CONFIG },
  },
  fisheye: {
    label: "Fish-Eye",
    patch: {
      curvatureStrength: 0.095,
      rotationStrength: 0.85,
      tiltFactor: 0.14,
      zoomOut: 34,
      bgScale: 4.5,
      bgOpacity: 0.6,
      bgLineThickness: 0.035,
    },
  },
  flat: {
    label: "Flat Editorial",
    patch: {
      curvatureStrength: 0,
      rotationStrength: 0,
      tiltFactor: 0.02,
      zoomOut: 26,
      bgOpacity: 0.25,
      bgScale: 2,
    },
  },
  warp: {
    label: "Hyper Warp",
    patch: {
      curvatureStrength: 0.085,
      rotationStrength: 1.4,
      enterStartZ: -50,
      exitEndZ: 42,
      enterSpreadY: 5.5,
      exitSpreadY: 4.0,
      enterStaggerDelay: 650,
      exitStaggerDelay: 250,
      transitionZDamp: 0.2,
      bgSpeed: 0.14,
    },
  },
};

// ============================================================================
// CURATED 56-PAIR ORIGINAL FOOTWEAR ARCHIVE (4 Silhouettes)
// ============================================================================

type ShoeFamily = "court" | "mid" | "runner" | "trail";

interface ShoeItemData {
  id: string;
  title: string;
  family: ShoeFamily;
  familyLabel: string;
  colorway: string;
  price: number;
  imageUrl: string;
}

const RAW_SHOE_CATALOG: Array<[string, ShoeFamily, string, number]> = [
  // Sheet A — Court Low (00..09)
  ["Court Low 'Panda Monochrome'", "court", "Obsidian / Chalk", 118],
  ["Court Low 'Tangerine Suede'", "court", "Tangerine / Sail", 142],
  ["Court Low 'Royal Cobalt'", "court", "Cobalt / White", 128],
  ["Court Low 'Bubblegum Sky'", "court", "Rose / Glacier", 165],
  ["Court Low 'Forest Chalk'", "court", "Pine / Limestone", 135],
  ["Court Low 'Glacier Pink'", "court", "Sky / Blush", 158],
  ["Court Low 'Burgundy Gum'", "court", "Oxblood / Gum", 148],
  ["Court Low 'Canary Volt'", "court", "Canary / Jet", 139],
  ["Court Low 'Sage Moss'", "court", "Dusty Sage / Gum", 145],
  ["Court Low 'Espresso Sail'", "court", "Espresso / Cream", 132],
  // Sheet B — Retro Mid (10..19)
  ["Retro Mid 'White Cement'", "mid", "Chalk / Speckle", 232],
  ["Retro Mid 'Triple Obsidian'", "mid", "Matte Black", 275],
  ["Retro Mid 'Brick Crimson'", "mid", "Crimson / Sail", 298],
  ["Retro Mid 'University Ice'", "mid", "Ice Blue / White", 340],
  ["Retro Mid 'Sail Gum'", "mid", "Bone / Translucent", 315],
  ["Retro Mid 'Military Navy'", "mid", "Navy / Chalk", 214],
  ["Retro Mid 'Olive Nubuck'", "mid", "Olive / Carbon", 262],
  ["Retro Mid 'Dusty Orchid'", "mid", "Orchid / Sand", 288],
  ["Retro Mid 'Storm Cement'", "mid", "White / Graphite", 244],
  ["Retro Mid 'Thunder Amber'", "mid", "Charcoal / Amber", 291],
  // Sheet C — Heritage Runner (20..28)
  ["Runner 990 'Castlerock'", "runner", "Silver / Suede", 185],
  ["Runner 990 'Deep Ocean'", "runner", "Titanium / Navy", 192],
  ["Runner 990 'Carbon Stealth'", "runner", "Triple Carbon", 178],
  ["Runner 990 'Mallard Sea Salt'", "runner", "Emerald / Cream", 168],
  ["Runner 990 'Arctic Slate'", "runner", "Slate / Mesh", 174],
  ["Runner 990 'Workwear Tan'", "runner", "Ochre / Charcoal", 146],
  ["Runner 990 'Sakura Overdye'", "runner", "Blush / Sandstone", 197],
  ["Runner 990 'Lapis Volt'", "runner", "Lapis / Acid", 215],
  ["Runner 990 'Sandstone Bone'", "runner", "Bone / Oat", 142],
  // Sheet D — Trail XT (29..37)
  ["Trail XT 'Solar Slate'", "trail", "Burnt Orange / Ash", 195],
  ["Trail XT 'Glacier White'", "trail", "Ice / Silver", 188],
  ["Trail XT 'Acid Obsidian'", "trail", "Obsidian / Volt", 210],
  ["Trail XT 'Terracotta Clay'", "trail", "Clay / Mocha", 184],
  ["Trail XT 'Plum Charcoal'", "trail", "Plum / Graphite", 176],
  ["Trail XT 'Limestone Steel'", "trail", "Chalk / Steel", 164],
  ["Trail XT 'Olive Desert'", "trail", "Olive Drab / Sand", 148],
  ["Trail XT 'Cobalt Pearl'", "trail", "Cobalt / Pearl", 192],
  ["Trail XT 'Ruby Graphite'", "trail", "Crimson / Slate", 205],
  // Curated Studio Colorway Editions (38..55)
  ["Court Low 'Lagoon Teal'", "court", "Cyan / Chalk", 136],
  ["Court Low 'Sienna Leather'", "court", "Sienna / White", 129],
  ["Court Low 'Mint Vapor'", "court", "Mint / Deep Navy", 144],
  ["Court Low 'Abyss Suede'", "court", "Petrol / Slate", 149],
  ["Court Low 'Hyper Magenta'", "court", "Magenta / Jet", 154],
  ["Retro Mid 'Emerald Pine'", "mid", "Forest / Bone", 268],
  ["Retro Mid 'Coral Blush'", "mid", "Coral / Cream", 252],
  ["Retro Mid 'Mulberry Suede'", "mid", "Mulberry / Chalk", 279],
  ["Retro Mid 'Worn Indigo'", "mid", "Denim / Graphite", 238],
  ["Retro Mid 'Glacier Mint'", "mid", "Spearmint / Slate", 264],
  ["Retro Mid 'Cyber Cyan'", "mid", "Charcoal / Cyan", 284],
  ["Runner 990 'Midnight Indigo'", "runner", "Indigo / Ice", 172],
  ["Runner 990 'Cerulean Ash'", "runner", "Cerulean / Slate", 166],
  ["Runner 990 'Seafoam Overdye'", "runner", "Seafoam / Mist", 189],
  ["Runner 990 'Rust Electric'", "runner", "Rust / Sky", 198],
  ["Trail XT 'Arctic Teal'", "trail", "Cyan / Ash", 186],
  ["Trail XT 'Spruce Moss'", "trail", "Spruce / Forest", 174],
  ["Trail XT 'Canyon Rust'", "trail", "Rust / Pearl", 149],
];

const FAMILY_LABELS: Record<ShoeFamily, string> = {
  court: "Court Low",
  mid: "Retro Mid",
  runner: "Runner 990",
  trail: "Trail XT",
};

const SHOE_ARCHIVE: ShoeItemData[] = RAW_SHOE_CATALOG.map(
  ([title, family, colorway, price], idx) => ({
    id: `pair-${String(idx).padStart(2, "0")}`,
    title,
    family,
    familyLabel: FAMILY_LABELS[family],
    colorway,
    price,
    imageUrl: `/art/footwear/pair-${String(idx).padStart(2, "0")}.webp`,
  })
);

// ============================================================================
// GLSL SHADERS (Verbatim Topographic Simplex Isolines + Holo Sheen Card)
// ============================================================================

const TOPO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TOPO_FRAGMENT = /* glsl */ `
  precision highp float;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
     -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;

    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;

    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;

    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  uniform float uTime;
  uniform vec3 uColor;
  uniform vec2 uResolution;
  uniform float uOpacity;
  uniform float uLineOpacity;
  uniform float uScale;
  uniform float uLineThickness;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 noiseUv = uv;
    noiseUv.x *= aspect;

    // Circular radial contour mask
    vec2 centeredUv = uv - 0.5;
    centeredUv.x *= aspect;
    float dist = length(centeredUv);
    float radius = 0.6;
    float mask = 1.0 - smoothstep(radius - 0.015, radius + 0.015, dist);

    // 2D Simplex noise + crisp isoline rings
    float n = snoise(noiseUv * uScale + uTime * 0.05);
    float lines = fract(n * 5.0);
    float pattern = smoothstep(0.5 - uLineThickness, 0.5, lines)
                  - smoothstep(0.5, 0.5 + uLineThickness, lines);

    float grain = (fract(sin(dot(vUv, vec2(12.9898, 78.233) * 2.0)) * 43758.5453) - 0.5) * 0.12;
    vec3 finalColor = clamp(uColor + grain, 0.0, 1.0);

    gl_FragColor = vec4(finalColor, pattern * uLineOpacity * mask * uOpacity);
  }
`;

const HOLO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uActive;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float breath = sin(uTime * 2.0) * 0.015 * uActive;
    float scale = 1.0 + breath;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos * scale, 1.0);
  }
`;

const HOLO_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uActive;
  varying vec2 vUv;

  void main() {
    vec4 texColor = texture2D(uTexture, vUv);
    if (texColor.a < 0.02) discard;

    vec3 baseColor = texColor.rgb;

    if (uActive < 0.01) {
      gl_FragColor = vec4(baseColor, texColor.a * uOpacity);
      return;
    }

    // Diagonal light-band sheen sweep driven by uActive (0 -> 1)
    float diagonal = (vUv.x * 0.8) + vUv.y;
    float sheenPos = uActive * 2.5;
    float sheenWidth = 0.5;

    float dist = abs(diagonal - sheenPos);
    float intensity = 1.0 - smoothstep(0.0, sheenWidth, dist);
    intensity = pow(intensity, 3.0);

    float sheenFade = 1.0 - smoothstep(0.7, 1.0, uActive);
    vec3 sheenColor = vec3(0.85, 0.92, 1.0) * intensity * 0.9 * sheenFade;
    vec3 finalColor = baseColor + sheenColor * texColor.a;

    gl_FragColor = vec4(finalColor, texColor.a * uOpacity);
  }
`;

// ============================================================================
// MATH & THEME HELPERS
// ============================================================================

function damp(current: number, target: number, smoothTime: number, delta: number): number {
  const safeSmooth = Math.max(smoothTime, 0.0001);
  const t = 1 - Math.exp(-delta / safeSmooth);
  return current + (target - current) * t;
}

function cubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function computeGridDims(count: number, cfg: SpatialShoeConfig) {
  const rows = Math.max(1, Math.ceil(count / cfg.gridCols));
  const step = cfg.itemSize + cfg.gap;
  return {
    width: cfg.gridCols * step,
    height: rows * step,
    rows,
  };
}

interface ThemePalette {
  bg: string;
  fg: string;
  muted: string;
  topoDefault: string;
  dockBg: string;
  dockBorder: string;
  pillBg: string;
  chipActiveBg: string;
  chipActiveFg: string;
  chipIdleBg: string;
  chipIdleFg: string;
}

const THEME_PALETTES: Record<string, ThemePalette> = {
  original: {
    bg: "#f0f0f0",
    fg: "#111111",
    muted: "#737373",
    topoDefault: "#c9c9c9",
    dockBg: "rgba(255, 255, 255, 0.78)",
    dockBorder: "rgba(0, 0, 0, 0.08)",
    pillBg: "rgba(255, 255, 255, 0.96)",
    chipActiveBg: "#111111",
    chipActiveFg: "#ffffff",
    chipIdleBg: "rgba(0, 0, 0, 0.06)",
    chipIdleFg: "#525252",
  },
  alabaster: {
    bg: "#ffffff",
    fg: "#09090b",
    muted: "#71717a",
    topoDefault: "#d4d4d8",
    dockBg: "rgba(250, 250, 250, 0.84)",
    dockBorder: "rgba(9, 9, 11, 0.1)",
    pillBg: "#ffffff",
    chipActiveBg: "#09090b",
    chipActiveFg: "#ffffff",
    chipIdleBg: "rgba(9, 9, 11, 0.06)",
    chipIdleFg: "#52525b",
  },
  obsidian: {
    bg: "#09090b",
    fg: "#fafafa",
    muted: "#a1a1aa",
    topoDefault: "#3f3f46",
    dockBg: "rgba(24, 24, 27, 0.82)",
    dockBorder: "rgba(255, 255, 255, 0.12)",
    pillBg: "rgba(255, 255, 255, 0.14)",
    chipActiveBg: "#fafafa",
    chipActiveFg: "#09090b",
    chipIdleBg: "rgba(255, 255, 255, 0.07)",
    chipIdleFg: "#a1a1aa",
  },
  cream: {
    bg: "#f7f4ef",
    fg: "#1c1917",
    muted: "#78716c",
    topoDefault: "#d6cfc2",
    dockBg: "rgba(247, 244, 239, 0.86)",
    dockBorder: "rgba(28, 25, 23, 0.12)",
    pillBg: "#ffffff",
    chipActiveBg: "#9a3412",
    chipActiveFg: "#fafaf9",
    chipIdleBg: "rgba(28, 25, 23, 0.06)",
    chipIdleFg: "#57534e",
  },
  stone: {
    bg: "#1c1917",
    fg: "#f5f5f4",
    muted: "#a8a29e",
    topoDefault: "#44403c",
    dockBg: "rgba(41, 37, 36, 0.84)",
    dockBorder: "rgba(245, 245, 244, 0.12)",
    pillBg: "rgba(245, 245, 244, 0.14)",
    chipActiveBg: "#f5f5f4",
    chipActiveFg: "#1c1917",
    chipIdleBg: "rgba(245, 245, 244, 0.07)",
    chipIdleFg: "#a8a29e",
  },
  cobalt: {
    bg: "#071324",
    fg: "#f0f6fc",
    muted: "#93c5fd",
    topoDefault: "#1d467e",
    dockBg: "rgba(13, 33, 63, 0.84)",
    dockBorder: "rgba(59, 130, 246, 0.28)",
    pillBg: "rgba(59, 130, 246, 0.22)",
    chipActiveBg: "#3b82f6",
    chipActiveFg: "#ffffff",
    chipIdleBg: "rgba(59, 130, 246, 0.12)",
    chipIdleFg: "#bfdbfe",
  },
};

function getActiveThemeKey(root: HTMLElement | null): string {
  if (typeof document === "undefined") return "original";
  const el =
    root?.closest<HTMLElement>("[data-wui-theme]") ??
    document.querySelector<HTMLElement>("[data-wui-theme]");
  const attr = el?.getAttribute("data-wui-theme");
  return attr && THEME_PALETTES[attr] ? attr : "original";
}

function parseHexToColor(hex: string): THREE.Color {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num) || full.length !== 6) {
    return new THREE.Color(0.8, 0.8, 0.8);
  }
  return new THREE.Color(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

// ============================================================================
// RUNTIME SCENE TYPES
// ============================================================================

interface ShoeMeshInstance {
  shoe: ShoeItemData;
  index: number;
  group: THREE.Group;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  baseX: number;
  baseY: number;
  curX: number;
  curY: number;
  curZ: number;
  curHoverZ: number;
  curTransZ: number;
  curTransY: number;
  curRotX: number;
  curRotY: number;
  filterOpacity: number;
  filterScale: number;
  matchesFilter: boolean;
  wasDimmed: boolean;
  exited: boolean;
  randomDelay: number;
  width: number;
  height: number;
}

interface GridLayerRuntime {
  id: string;
  mode: "enter" | "exit";
  startTime: number;
  gridHeight: number;
  items: ShoeMeshInstance[];
  rootGroup: THREE.Group;
}

const SPRING_DOCK = { type: "spring" as const, stiffness: 500, damping: 30, mass: 1 };

// ============================================================================
// STUDIO TUNER SLIDER ROW
// ============================================================================

function TunerSlider({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (val: number) => void;
}) {
  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return (
    <label className="flex items-center justify-between gap-2 py-1 text-[10px] font-mono select-none">
      <span className="text-zinc-400 truncate flex-1" title={label}>
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number.parseFloat(e.target.value))}
        className="w-24 h-1 accent-amber-400 cursor-pointer bg-zinc-800 rounded-full"
      />
      <span className="w-12 text-right tabular-nums text-zinc-200 shrink-0">
        {value.toFixed(decimals)}
        {suffix}
      </span>
    </label>
  );
}

// ============================================================================
// MAIN COMPONENT: SectionSpatialShoeFinder
// ============================================================================

export function SectionSpatialShoeFinder({
  curvatureStrength = DEFAULT_CONFIG.curvatureStrength,
  rotationStrength = DEFAULT_CONFIG.rotationStrength,
  zoomOut = DEFAULT_CONFIG.zoomOut,
  bgOpacity = DEFAULT_CONFIG.bgOpacity,
  bgScale = DEFAULT_CONFIG.bgScale,
  tunerOpenByDefault = false,
  className = "",
}: SectionSpatialShoeFinderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const minimapWrapRef = useRef<HTMLDivElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  // Live 29-parameter configuration (synced via ref for zero-allocation 60fps Three.js loop)
  const [config, setConfig] = useState<SpatialShoeConfig>(() => ({
    ...DEFAULT_CONFIG,
    curvatureStrength,
    rotationStrength,
    zoomOut,
    bgOpacity,
    bgScale,
  }));
  const configRef = useRef<SpatialShoeConfig>(config);
  configRef.current = config;

  // Track whether user manually picked a custom BG line color
  const customBgColorRef = useRef(false);

  // Sync external Vault control props into live config
  useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      curvatureStrength,
      rotationStrength,
      zoomOut,
      bgOpacity,
      bgScale,
    }));
  }, [curvatureStrength, rotationStrength, zoomOut, bgOpacity, bgScale]);

  // Active WUI theme palette
  const [themeKey, setThemeKey] = useState<string>("original");
  const themeRef = useRef<ThemePalette>(THEME_PALETTES.original);
  const palette = THEME_PALETTES[themeKey] ?? THEME_PALETTES.original;
  themeRef.current = palette;

  // Collection & Sub-filter State
  const [collectionIdx, setCollectionIdx] = useState<0 | 1 | 2>(0);
  const [familyFilter, setFamilyFilter] = useState<"all" | ShoeFamily>("all");
  const [isZoomedIn, setIsZoomedIn] = useState(false);

  // Focused Shoe + Screen-Projected HUD Coordinates
  const [focusedShoe, setFocusedShoe] = useState<ShoeItemData | null>(null);
  const [focusedHudPos, setFocusedHudPos] = useState<{
    cx: number;
    cy: number;
    halfW: number;
    halfH: number;
  } | null>(null);

  // Saved Collection Shelf (02 COLLECT)
  const [savedIds, setSavedIds] = useState<string[]>(["pair-00", "pair-10", "pair-20"]);
  const [collectDrawerOpen, setCollectDrawerOpen] = useState(false);

  // Collapsible 29-Parameter Studio Tuner HUD
  const [tunerOpen, setTunerOpen] = useState(tunerOpenByDefault);
  const [openFolders, setOpenFolders] = useState({
    grid: true,
    transition: false,
    shader: false,
  });
  const [activePreset, setActivePreset] = useState<PresetKey | null>("classic");

  // Collections (3 distinct archive cuts triggering the 3D Z-depth transition!)
  const collections = useMemo(() => {
    const allStudio = SHOE_ARCHIVE; // 56 pairs (8x7 spherical dome)
    const runnersAndTrail = SHOE_ARCHIVE.filter(
      (s) => s.family === "runner" || s.family === "trail"
    ); // 25 pairs
    const under150 = SHOE_ARCHIVE.filter((s) => s.price <= 150); // 16 pairs
    return [
      { id: 0 as const, label: "Studio Archive", items: allStudio },
      { id: 1 as const, label: "Runners & Trail", items: runnersAndTrail },
      { id: 2 as const, label: "Under $150", items: under150 },
    ];
  }, []);

  // Three.js Mutable Engine State
  const rigRef = useRef({
    target: new THREE.Vector3(0, 1.2, 0),
    current: new THREE.Vector3(0, 1.2, 0),
    prevCurrent: new THREE.Vector3(0, 1.2, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    zoom: zoomOut,
    isDragging: false,
    activeId: null as string | null,
    activeIndex: -1,
    hoveredId: null as string | null,
    gridWidth: computeGridDims(SHOE_ARCHIVE.length, DEFAULT_CONFIG).width,
    gridHeight: computeGridDims(SHOE_ARCHIVE.length, DEFAULT_CONFIG).height,
    visibleCount: SHOE_ARCHIVE.length,
  });

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    fog: THREE.Fog;
    topoMat: THREE.ShaderMaterial;
    textureCache: Map<string, THREE.Texture>;
    loader: THREE.TextureLoader;
    layers: GridLayerRuntime[];
    minimapOpacity: number;
    minimapZoom: number;
    minimapPan: { x: number; y: number };
    pendingCleanups: number[];
  } | null>(null);

  const updateParam = useCallback(
    <K extends keyof SpatialShoeConfig>(key: K, value: SpatialShoeConfig[K]) => {
      if (key === "bgColor") customBgColorRef.current = true;
      setActivePreset(null);
      setConfig((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "zoomOut" && rigRef.current.zoom > next.zoomIn + 2) {
          rigRef.current.zoom = value as number;
        }
        if (key === "zoomIn" && rigRef.current.zoom <= prev.zoomIn + 2) {
          rigRef.current.zoom = value as number;
        }
        return next;
      });
    },
    []
  );

  const applyPreset = useCallback((presetKey: PresetKey) => {
    const preset = TUNER_PRESETS[presetKey];
    customBgColorRef.current = false;
    setActivePreset(presetKey);
    setConfig((prev) => {
      const next = { ...prev, ...preset.patch };
      if (rigRef.current.zoom > next.zoomIn + 2) {
        rigRef.current.zoom = next.zoomOut;
      }
      return next;
    });
  }, []);

  const toggleSaved = useCallback((shoeId: string) => {
    setSavedIds((prev) =>
      prev.includes(shoeId) ? prev.filter((id) => id !== shoeId) : [...prev, shoeId]
    );
  }, []);

  // Build or rebuild a WebGL Grid Layer for a collection
  const spawnLayer = useCallback(
    (items: ShoeItemData[], activeFilter: "all" | ShoeFamily, isInitial: boolean) => {
      const engine = threeRef.current;
      if (!engine) return;
      const cfg = configRef.current;
      const now = performance.now();

      // Transition any existing "enter" layers to "exit"
      for (const layer of engine.layers) {
        if (layer.mode === "enter") {
          layer.mode = "exit";
          layer.startTime = now;
          for (const inst of layer.items) {
            inst.randomDelay = Math.random() * cfg.exitStaggerDelay;
          }
        }
      }

      const matchingCount = items.filter(
        (s) => activeFilter === "all" || s.family === activeFilter
      ).length;
      const dims = computeGridDims(Math.max(1, matchingCount), cfg);
      const fullDims = computeGridDims(items.length, cfg);
      const step = cfg.itemSize + cfg.gap;

      rigRef.current.gridWidth = dims.width;
      rigRef.current.gridHeight = dims.height;
      rigRef.current.visibleCount = Math.max(1, matchingCount);

      const rootGroup = new THREE.Group();
      const instances: ShoeMeshInstance[] = [];

      let matchIdx = 0;
      const itemW = cfg.itemSize * 0.92;
      const itemH = itemW * (256 / 384); // Matches 384x256 cutouts cleanly

      items.forEach((shoe, idx) => {
        const matches = activeFilter === "all" || shoe.family === activeFilter;
        let bx: number;
        let by: number;

        if (matches) {
          const col = matchIdx % cfg.gridCols;
          const row = Math.floor(matchIdx / cfg.gridCols);
          bx = col * step - dims.width / 2 + step / 2;
          by = -(row * step) + dims.height / 2 - step / 2;
          matchIdx++;
        } else {
          const col = idx % cfg.gridCols;
          const row = Math.floor(idx / cfg.gridCols);
          bx = col * step - fullDims.width / 2 + step / 2;
          by = -(row * step) + fullDims.height / 2 - step / 2;
        }

        // Reuse cached texture across collection switches for instant zero-hitch transitions
        let tex = engine.textureCache.get(shoe.imageUrl);
        if (!tex) {
          tex = engine.loader.load(shoe.imageUrl);
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          engine.textureCache.set(shoe.imageUrl, tex);
        }

        const mat = new THREE.ShaderMaterial({
          vertexShader: HOLO_VERTEX,
          fragmentShader: HOLO_FRAGMENT,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: { value: 0 },
            uTexture: { value: tex },
            uOpacity: { value: isInitial ? 1 : cfg.enterStartOpacity },
            uActive: { value: 0 },
          },
        });

        const planeGeo = new THREE.PlaneGeometry(itemW, itemH, 8, 8);
        const mesh = new THREE.Mesh(planeGeo, mat);

        const hitGeo = new THREE.PlaneGeometry(itemW * 1.08, itemH * 1.18);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.userData = { shoeId: shoe.id, index: idx };

        const group = new THREE.Group();
        group.add(mesh);
        group.add(hitMesh);

        const yNorm = dims.height > 0 ? by / (dims.height / 2) : 0;
        const startTransZ = isInitial ? 0 : cfg.enterStartZ;
        const startTransY = isInitial ? 0 : yNorm * cfg.enterSpreadY;

        group.position.set(
          bx + rigRef.current.current.x,
          by + rigRef.current.current.y + startTransY,
          startTransZ
        );

        rootGroup.add(group);
        instances.push({
          shoe,
          index: idx,
          group,
          mesh,
          hitMesh,
          material: mat,
          baseX: bx,
          baseY: by,
          curX: bx,
          curY: by,
          curZ: 0,
          curHoverZ: 0,
          curTransZ: startTransZ,
          curTransY: startTransY,
          curRotX: 0,
          curRotY: 0,
          filterOpacity: matches ? 1 : 0,
          filterScale: matches ? 1 : cfg.filterScaleTarget,
          matchesFilter: matches,
          wasDimmed: false,
          exited: false,
          randomDelay: isInitial ? 0 : Math.random() * cfg.enterStaggerDelay,
          width: itemW,
          height: itemH,
        });
      });

      engine.scene.add(rootGroup);
      const newLayer: GridLayerRuntime = {
        id: `layer-${now}-${Math.random().toString(36).slice(2, 6)}`,
        mode: "enter",
        startTime: isInitial ? 0 : now,
        gridHeight: dims.height,
        items: instances,
        rootGroup,
      };
      engine.layers.push(newLayer);

      // Schedule cleanup of exiting layers after cleanupTimeout + exitStaggerDelay
      if (!isInitial) {
        const tid = window.setTimeout(() => {
          const eng = threeRef.current;
          if (!eng) return;
          const remaining: GridLayerRuntime[] = [];
          for (const l of eng.layers) {
            if (l.mode === "exit") {
              eng.scene.remove(l.rootGroup);
              for (const inst of l.items) {
                inst.mesh.geometry.dispose();
                inst.hitMesh.geometry.dispose();
                (inst.hitMesh.material as THREE.Material).dispose();
                inst.material.dispose();
              }
            } else {
              remaining.push(l);
            }
          }
          eng.layers = remaining;
        }, cfg.cleanupTimeout + cfg.exitStaggerDelay + 400);
        engine.pendingCleanups.push(tid);
      }
    },
    []
  );

  // Reflow active layer cleanly when sub-filter changes (All / Court / Mid / Runner / Trail)
  const applySubFilter = useCallback((nextFilter: "all" | ShoeFamily) => {
    setFamilyFilter(nextFilter);
    rigRef.current.activeId = null;
    rigRef.current.activeIndex = -1;
    setFocusedShoe(null);
    setFocusedHudPos(null);

    const engine = threeRef.current;
    if (!engine) return;
    const enterLayer = engine.layers.find((l) => l.mode === "enter");
    if (!enterLayer) return;

    const cfg = configRef.current;
    const step = cfg.itemSize + cfg.gap;
    const matchingCount = enterLayer.items.filter(
      (inst) => nextFilter === "all" || inst.shoe.family === nextFilter
    ).length;
    const dims = computeGridDims(Math.max(1, matchingCount), cfg);
    const fullDims = computeGridDims(enterLayer.items.length, cfg);

    rigRef.current.gridWidth = dims.width;
    rigRef.current.gridHeight = dims.height;
    rigRef.current.visibleCount = Math.max(1, matchingCount);
    enterLayer.gridHeight = dims.height;

    let matchIdx = 0;
    enterLayer.items.forEach((inst, idx) => {
      const matches = nextFilter === "all" || inst.shoe.family === nextFilter;
      inst.matchesFilter = matches;
      if (matches) {
        const col = matchIdx % cfg.gridCols;
        const row = Math.floor(matchIdx / cfg.gridCols);
        inst.baseX = col * step - dims.width / 2 + step / 2;
        inst.baseY = -(row * step) + dims.height / 2 - step / 2;
        matchIdx++;
      } else {
        const col = idx % cfg.gridCols;
        const row = Math.floor(idx / cfg.gridCols);
        inst.baseX = col * step - fullDims.width / 2 + step / 2;
        inst.baseY = -(row * step) + fullDims.height / 2 - step / 2;
      }
    });
  }, []);

  // Switch active collection with full 3D Z-depth + Y-spread staggered choreography
  const switchCollection = useCallback(
    (nextIdx: 0 | 1 | 2) => {
      if (nextIdx === collectionIdx) return;
      setCollectionIdx(nextIdx);
      setFamilyFilter("all");
      rigRef.current.activeId = null;
      rigRef.current.activeIndex = -1;
      rigRef.current.target.set(0, 1.2, 0);
      setFocusedShoe(null);
      setFocusedHudPos(null);
      spawnLayer(collections[nextIdx].items, "all", false);
    },
    [collectionIdx, collections, spawnLayer]
  );

  // Fly camera to focus a specific shoe (used by raycast click & Collect drawer)
  const focusShoeById = useCallback((shoeId: string) => {
    const engine = threeRef.current;
    if (!engine) return;
    const enterLayer = engine.layers.find((l) => l.mode === "enter");
    if (!enterLayer) return;
    const inst = enterLayer.items.find((it) => it.shoe.id === shoeId && it.matchesFilter);
    if (!inst) return;

    const cfg = configRef.current;
    rigRef.current.target.set(-inst.baseX, -inst.baseY, 0);
    rigRef.current.zoom = cfg.zoomIn;
    rigRef.current.activeId = inst.shoe.id;
    rigRef.current.activeIndex = inst.index;
    setFocusedShoe(inst.shoe);
    setIsZoomedIn(true);
    setCollectDrawerOpen(false);
  }, []);

  const clearFocus = useCallback(() => {
    rigRef.current.activeId = null;
    rigRef.current.activeIndex = -1;
    setFocusedShoe(null);
    setFocusedHudPos(null);
  }, []);

  const toggleZoom = useCallback(() => {
    const cfg = configRef.current;
    if (rigRef.current.zoom <= cfg.zoomIn + 1.5) {
      rigRef.current.zoom = cfg.zoomOut;
      rigRef.current.target.set(0, 1.2, 0);
      rigRef.current.activeId = null;
      rigRef.current.activeIndex = -1;
      setFocusedShoe(null);
      setFocusedHudPos(null);
      setIsZoomedIn(false);
    } else {
      rigRef.current.zoom = cfg.zoomIn;
      setIsZoomedIn(true);
    }
  }, []);

  // Watch active WUI theme attribute for seamless multi-theme switching
  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncTheme = () => {
      const next = getActiveThemeKey(rootRef.current);
      setThemeKey(next);
    };
    syncTheme();
    const target =
      rootRef.current?.closest<HTMLElement>("[data-wui-theme]") ?? document.documentElement;
    const mo = new MutationObserver(syncTheme);
    mo.observe(target, { attributes: true, attributeFilter: ["data-wui-theme"] });
    return () => mo.disconnect();
  }, []);

  // Main Three.js Scene + Pointer Drag/Raycast + 60fps Render & Minimap Loop
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || typeof window === "undefined") return;

    const rect = host.getBoundingClientRect();
    const initW = Math.max(1, rect.width);
    const initH = Math.max(1, rect.height);

    // Responsive initial zoomOut matching reference breakpoints
    const responsiveZoom =
      initW < 480 ? 48 : initW < 768 ? 38 : configRef.current.zoomOut;
    rigRef.current.zoom = responsiveZoom;

    const scene = new THREE.Scene();
    const initPalette = themeRef.current;
    const bgThree = new THREE.Color(initPalette.bg);
    scene.background = bgThree;
    const fog = new THREE.Fog(
      bgThree.clone(),
      configRef.current.fogNear,
      configRef.current.fogFar
    );
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 200);
    camera.position.set(0, 0, responsiveZoom);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    // Topographic Contour Background Shader Plane
    const topoMat = new THREE.ShaderMaterial({
      vertexShader: TOPO_VERTEX,
      fragmentShader: TOPO_FRAGMENT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: parseHexToColor(initPalette.topoDefault) },
        uResolution: { value: new THREE.Vector2(90, 40) },
        uOpacity: { value: 1.0 },
        uLineOpacity: { value: configRef.current.bgOpacity },
        uScale: { value: configRef.current.bgScale },
        uLineThickness: { value: configRef.current.bgLineThickness },
      },
    });
    const topoGeo = new THREE.PlaneGeometry(90, 40);
    const topoMesh = new THREE.Mesh(topoGeo, topoMat);
    topoMesh.position.set(0, 0, -15);
    topoMesh.renderOrder = -10;
    scene.add(topoMesh);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const textureCache = new Map<string, THREE.Texture>();

    threeRef.current = {
      scene,
      camera,
      renderer,
      fog,
      topoMat,
      textureCache,
      loader,
      layers: [],
      minimapOpacity: 0,
      minimapZoom: 1,
      minimapPan: { x: 0.5, y: 0.5 },
      pendingCleanups: [],
    };

    // Mount initial collection (56-pair Studio Archive spherical dome)
    spawnLayer(SHOE_ARCHIVE, "all", true);

    // Raycaster & Pointer Drag Physics
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const projVec = new THREE.Vector3();

    let isDown = false;
    let startX = 0;
    let startY = 0;
    let startTargetX = 0;
    let startTargetY = 0;
    let dragDist = 0;

    const getDragBounds = () => {
      const z = camera.position.z;
      const visibleH = 2 * Math.tan((camera.fov * Math.PI) / 180 / 2) * z;
      const visibleW = visibleH * camera.aspect;
      return {
        x: Math.max(0, (rigRef.current.gridWidth - visibleW) / 2 + 2),
        y: Math.max(0, (rigRef.current.gridHeight - visibleH) / 2 + 2),
        visibleH,
      };
    };

    const hitTest = (clientX: number, clientY: number): ShoeMeshInstance | null => {
      const eng = threeRef.current;
      if (!eng) return null;
      const domRect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - domRect.left) / domRect.width) * 2 - 1;
      pointerNdc.y = -((clientY - domRect.top) / domRect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const enterLayer = eng.layers.find((l) => l.mode === "enter");
      if (!enterLayer) return null;
      const hitMeshes = enterLayer.items
        .filter((it) => it.matchesFilter && it.group.visible)
        .map((it) => it.hitMesh);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const hitId = hits[0].object.userData?.shoeId;
      return enterLayer.items.find((it) => it.shoe.id === hitId) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDown = true;
      startX = e.clientX;
      startY = e.clientY;
      startTargetX = rigRef.current.target.x;
      startTargetY = rigRef.current.target.y;
      dragDist = 0;
      rigRef.current.isDragging = false;
      renderer.domElement.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDown) {
        const hit = hitTest(e.clientX, e.clientY);
        rigRef.current.hoveredId = hit ? hit.shoe.id : null;
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
        return;
      }
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      dragDist = Math.max(dragDist, Math.hypot(dx, dy));

      const cfg = configRef.current;
      const threshold = "ontouchstart" in window ? 15 : cfg.clickThreshold;
      if (dragDist > threshold) {
        rigRef.current.isDragging = true;
        if (rigRef.current.activeId !== null) {
          rigRef.current.activeId = null;
          rigRef.current.activeIndex = -1;
          setFocusedShoe(null);
          setFocusedHudPos(null);
        }
      }

      const { x: bx, y: by, visibleH } = getDragBounds();
      const domH = Math.max(1, renderer.domElement.clientHeight);
      const scale = (visibleH / domH) * cfg.dragSpeed;
      let tx = startTargetX + dx * scale;
      let ty = startTargetY - dy * scale;

      if (tx > bx) tx = bx + (tx - bx) * cfg.dragResistance;
      if (tx < -bx) tx = -bx + (tx + bx) * cfg.dragResistance;
      if (ty > by) ty = by + (ty - by) * cfg.dragResistance;
      if (ty < -by) ty = -by + (ty + by) * cfg.dragResistance;

      tx = Math.max(-bx - 3, Math.min(bx + 3, tx));
      ty = Math.max(-by - 3, Math.min(by + 3, ty));
      rigRef.current.target.set(tx, ty, 0);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDown) return;
      isDown = false;
      const wasDragging = rigRef.current.isDragging;
      rigRef.current.isDragging = false;
      renderer.domElement.style.cursor = "grab";

      const cfg = configRef.current;
      if (!wasDragging) {
        const hit = hitTest(e.clientX, e.clientY);
        if (hit) {
          if (rigRef.current.activeId === hit.shoe.id) {
            rigRef.current.activeId = null;
            rigRef.current.activeIndex = -1;
            setFocusedShoe(null);
            setFocusedHudPos(null);
          } else {
            rigRef.current.target.set(-hit.baseX, -hit.baseY, 0);
            rigRef.current.activeId = hit.shoe.id;
            rigRef.current.activeIndex = hit.index;
            if (rigRef.current.zoom > cfg.zoomIn + 2) {
              rigRef.current.zoom = cfg.zoomIn;
              setIsZoomedIn(true);
            }
            setFocusedShoe(hit.shoe);
          }
          return;
        } else if (rigRef.current.activeId !== null) {
          rigRef.current.activeId = null;
          rigRef.current.activeIndex = -1;
          setFocusedShoe(null);
          setFocusedHudPos(null);
        }
      }

      if (rigRef.current.activeId !== null) return;
      const { x: bx, y: by } = getDragBounds();
      const zoomedOut = camera.position.z > cfg.zoomIn + 2;
      const snapX = zoomedOut ? 0 : Math.max(-bx, Math.min(bx, rigRef.current.target.x));
      const snapY = zoomedOut ? 1.2 : Math.max(-by, Math.min(by, rigRef.current.target.y));
      rigRef.current.target.set(snapX, snapY, 0);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && rigRef.current.activeId !== null) {
        rigRef.current.activeId = null;
        rigRef.current.activeIndex = -1;
        setFocusedShoe(null);
        setFocusedHudPos(null);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keydown", onKeyDown);

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver(() => {
      const r = host.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    });
    ro.observe(host);

    // Main 60fps Animation Loop
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudSyncCounter = 0;
    let lastZoomFlag = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const eng = threeRef.current;
      if (!eng) return;

      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += delta;

      const cfg = configRef.current;
      const pal = themeRef.current;
      const rig = rigRef.current;

      // Sync Scene Background + Fog to active WUI Theme
      const targetBg = new THREE.Color(pal.bg);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBg, Math.min(1, delta * 8));
        fog.color.copy(scene.background);
      }
      fog.near = cfg.fogNear;
      fog.far = cfg.fogFar;

      // 1. Camera Pan, Zoom & Velocity Banking
      rig.current.x = damp(rig.current.x, rig.target.x, cfg.dampFactor, delta);
      rig.current.y = damp(rig.current.y, rig.target.y, cfg.dampFactor, delta);
      camera.position.z = damp(camera.position.z, rig.zoom, cfg.zoomDamp, delta);

      rig.velocity.copy(rig.current).sub(rig.prevCurrent);
      rig.prevCurrent.copy(rig.current);

      const zoomRatio = Math.min(1, cfg.zoomIn / Math.max(1, rig.zoom));
      const tiltX = rig.velocity.y * cfg.tiltFactor * zoomRatio;
      const tiltY = -rig.velocity.x * cfg.tiltFactor * zoomRatio;
      camera.rotation.x = damp(camera.rotation.x, tiltX, 0.2, delta);
      camera.rotation.y = damp(camera.rotation.y, tiltY, 0.2, delta);

      const zoomedInNow = camera.position.z <= cfg.zoomIn + 0.8;
      if (zoomedInNow !== lastZoomFlag) {
        lastZoomFlag = zoomedInNow;
        setIsZoomedIn(zoomedInNow);
      }

      // 2. Topographic Contour Background Shader Update
      topoMat.uniforms.uTime.value += (cfg.bgSpeed / 0.05) * delta;
      topoMat.uniforms.uLineOpacity.value = cfg.bgOpacity;
      topoMat.uniforms.uScale.value = cfg.bgScale;
      topoMat.uniforms.uLineThickness.value = cfg.bgLineThickness;
      const topoHex = customBgColorRef.current ? cfg.bgColor : pal.topoDefault;
      topoMat.uniforms.uColor.value.copy(parseHexToColor(topoHex));
      topoMat.uniforms.uOpacity.value = damp(
        topoMat.uniforms.uOpacity.value,
        zoomedInNow ? 0.25 : 1.0,
        0.3,
        delta
      );

      // 3. Update All Active & Exiting Shoe Layers
      const wNorm = zoomedInNow
        ? 0
        : Math.max(0, Math.min(1, (rig.zoom - cfg.zoomIn) / Math.max(0.01, cfg.zoomOut - cfg.zoomIn)));
      const curveFactor = cubicInOut(wNorm);
      const hasActive = rig.activeId !== null;
      const cullDist = cfg.cullDistance * (rig.zoom / 8);

      let activeInstanceForHud: ShoeMeshInstance | null = null;

      for (const layer of eng.layers) {
        const isEntering = layer.mode === "enter";

        for (const inst of layer.items) {
          if (inst.exited) continue;

          // Smoothly reflow X/Y on sub-filter toggle
          inst.curX = damp(inst.curX, inst.baseX, 0.2, delta);
          inst.curY = damp(inst.curY, inst.baseY, 0.2, delta);

          const targetFilterOpacity = inst.matchesFilter ? 1 : 0;
          const targetFilterScale = inst.matchesFilter ? 1 : cfg.filterScaleTarget;
          inst.filterOpacity = damp(
            inst.filterOpacity,
            targetFilterOpacity,
            cfg.filterOpacityDamp,
            delta
          );
          inst.filterScale = damp(
            inst.filterScale,
            targetFilterScale,
            cfg.filterOpacityDamp,
            delta
          );

          if (inst.material.uniforms.uOpacity.value < 0.01 && !inst.matchesFilter) {
            inst.group.visible = false;
            continue;
          }

          const delayPassed = now - layer.startTime > inst.randomDelay;
          const yNorm = layer.gridHeight > 0 ? inst.baseY / (layer.gridHeight / 2) : 0;

          let transOpacity = 1;
          let targetTransZ = 0;
          let targetTransY = 0;

          if (isEntering) {
            if (!delayPassed) {
              transOpacity = cfg.enterStartOpacity;
              targetTransZ = cfg.enterStartZ;
              targetTransY = yNorm * cfg.enterSpreadY;
            }
          } else {
            if (delayPassed) {
              transOpacity = 0;
              targetTransZ = cfg.exitEndZ;
              targetTransY = yNorm * cfg.exitSpreadY;
            }
          }

          const worldX = inst.curX + rig.current.x;
          const worldY = inst.curY + rig.current.y;
          const inBounds = Math.abs(worldX) < cullDist && Math.abs(worldY) < cullDist;

          if (!isEntering && transOpacity < 0.01 && inst.material.uniforms.uOpacity.value < 0.01) {
            inst.group.visible = false;
            inst.exited = true;
            continue;
          }
          if ((!inBounds && !(!isEntering && delayPassed)) || (inst.material.uniforms.uOpacity.value < 0.01 && transOpacity < 0.01)) {
            inst.group.visible = false;
            continue;
          }
          inst.group.visible = true;

          // Parabolic Spherical Dome Curvature & Surface Normal Tilt
          const r2 = worldX * worldX + worldY * worldY;
          const rDist = Math.sqrt(r2);
          const targetCurveZ = -r2 * cfg.curvatureStrength * curveFactor;
          let targetRotX = 0;
          let targetRotY = 0;
          if (transOpacity > 0.1) {
            const rotMult = Math.min(0.4 * rDist, 2) * curveFactor;
            targetRotX = worldY * cfg.curvatureStrength * cfg.rotationStrength * rotMult;
            targetRotY = -worldX * cfg.curvatureStrength * cfg.rotationStrength * rotMult;
          }

          // Focus / Dim / Hover State
          const isThisActive = isEntering && rig.activeId === inst.shoe.id;
          const isHovered = isEntering && inst.matchesFilter && rig.hoveredId === inst.shoe.id;

          let stateScale = 1;
          let stateOpacity = 1;
          let stateHoverZ = 0;

          if (hasActive && isEntering) {
            if (isThisActive) {
              stateScale = cfg.focusScale;
              stateOpacity = 1;
              stateHoverZ = 2.0;
              activeInstanceForHud = inst;
            } else {
              stateScale = cfg.dimScale;
              stateOpacity = cfg.dimOpacity;
              stateHoverZ = -0.5;
              inst.wasDimmed = true;
            }
          } else {
            stateScale = isHovered && !rig.isDragging ? 1.07 : 1;
            stateHoverZ = isHovered && !rig.isDragging ? 0.55 : 0;
          }

          const finalOpacity = stateOpacity * transOpacity * inst.filterOpacity;
          const finalScale = stateScale * inst.filterScale;

          inst.group.scale.x = damp(inst.group.scale.x, finalScale, 0.15, delta);
          inst.group.scale.y = damp(inst.group.scale.y, finalScale, 0.15, delta);
          inst.curHoverZ = damp(inst.curHoverZ, stateHoverZ, 0.2, delta);
          inst.curZ = damp(inst.curZ, targetCurveZ, 0.2, delta);
          inst.curTransZ = damp(inst.curTransZ, targetTransZ, cfg.transitionZDamp, delta);
          inst.curTransY = damp(inst.curTransY, targetTransY, cfg.transitionYDamp, delta);

          inst.group.position.set(
            worldX,
            worldY + inst.curTransY,
            inst.curZ + inst.curHoverZ + inst.curTransZ
          );

          inst.curRotX = damp(inst.curRotX, targetRotX, 0.2, delta);
          inst.curRotY = damp(inst.curRotY, targetRotY, 0.2, delta);
          inst.group.rotation.set(inst.curRotX, inst.curRotY, 0);

          // Update HoloCardMaterial Shader Uniforms
          inst.material.uniforms.uTime.value = elapsed;
          inst.material.uniforms.uActive.value = damp(
            inst.material.uniforms.uActive.value,
            isThisActive ? 1 : 0,
            isThisActive ? 0.6 : 0.15,
            delta
          );

          let opDamp: number;
          if ((!inst.matchesFilter || inst.filterOpacity < 0.99) && isEntering) {
            opDamp = cfg.filterOpacityDamp;
          } else if (!hasActive && inst.wasDimmed && isEntering) {
            opDamp = cfg.filterOpacityDamp;
            if (inst.material.uniforms.uOpacity.value > 0.95) inst.wasDimmed = false;
          } else {
            opDamp = isEntering ? cfg.enterOpacityDamp : cfg.exitOpacityDamp;
          }
          inst.material.uniforms.uOpacity.value = damp(
            inst.material.uniforms.uOpacity.value,
            finalOpacity,
            opDamp,
            delta
          );
        }
      }

      renderer.render(scene, camera);

      // 4. Sync Screen-Projected Coordinates for Focused Shoe Title/Price/Close Overlay
      hudSyncCounter++;
      if (activeInstanceForHud && hudSyncCounter % 2 === 0) {
        const w = renderer.domElement.clientWidth;
        const h = renderer.domElement.clientHeight;
        projVec.copy(activeInstanceForHud.group.position).project(camera);
        const cx = (projVec.x * 0.5 + 0.5) * w;
        const cy = (-projVec.y * 0.5 + 0.5) * h;

        const corner = activeInstanceForHud.group.position
          .clone()
          .add(
            new THREE.Vector3(
              (activeInstanceForHud.width * activeInstanceForHud.group.scale.x) / 2,
              (activeInstanceForHud.height * activeInstanceForHud.group.scale.y) / 2,
              0
            )
          )
          .project(camera);
        const halfW = Math.abs((corner.x * 0.5 + 0.5) * w - cx);
        const halfH = Math.abs((-corner.y * 0.5 + 0.5) * h - cy);
        setFocusedHudPos({ cx, cy, halfW, halfH });
      }

      // 5. Render Live 2D Canvas Dot-Grid Minimap (Bottom-Right)
      const mapWrap = minimapWrapRef.current;
      const mapCanvas = minimapCanvasRef.current;
      if (mapWrap && mapCanvas) {
        const shouldShow = rig.isDragging || rig.activeId !== null;
        eng.minimapOpacity += ((shouldShow ? 1 : 0) - eng.minimapOpacity) * 0.1;
        mapWrap.style.opacity = String(eng.minimapOpacity);

        if (eng.minimapOpacity > 0.02) {
          const cols = cfg.gridCols;
          const total = rig.visibleCount;
          const rows = Math.max(1, Math.ceil(total / cols));
          const hasFocus = rig.activeId !== null && rig.activeIndex >= 0;

          let targetPanX = 0.5;
          let targetPanY = 0.5;
          if (hasFocus) {
            const col = rig.activeIndex % cols;
            const row = Math.floor(rig.activeIndex / cols);
            targetPanX = (col + 0.5) / cols;
            targetPanY = (row + 0.5) / rows;
          }

          eng.minimapZoom += ((hasFocus ? 2.5 : 1) - eng.minimapZoom) * 0.08;
          eng.minimapPan.x += (targetPanX - eng.minimapPan.x) * 0.08;
          eng.minimapPan.y += (targetPanY - eng.minimapPan.y) * 0.08;

          const ctx = mapCanvas.getContext("2d");
          if (ctx) {
            const mw = mapCanvas.width;
            const mh = mapCanvas.height;
            ctx.clearRect(0, 0, mw, mh);
            ctx.save();
            ctx.translate(mw / 2, mh / 2);
            ctx.scale(eng.minimapZoom, eng.minimapZoom);
            ctx.translate(-eng.minimapPan.x * mw, -eng.minimapPan.y * mh);

            const dotR = 0.017 * Math.max(mw, mh);
            for (let i = 0; i < total; i++) {
              const col = i % cols;
              const row = Math.floor(i / cols);
              const px = ((col + 0.5) / cols) * mw;
              const py = ((row + 0.5) / rows) * mh;
              const isAct = hasFocus && rig.activeIndex === i;
              ctx.beginPath();
              ctx.arc(px, py, isAct ? dotR * 2.1 : dotR, 0, Math.PI * 2);
              ctx.fillStyle = isAct ? "#FFB000" : "rgba(255, 255, 255, 0.45)";
              ctx.fill();
            }

            if (!hasFocus && rig.gridWidth > 0 && rig.gridHeight > 0) {
              const ox = -rig.current.x / rig.gridWidth;
              const oy = rig.current.y / rig.gridHeight;
              const visH = 2 * Math.tan((45 * Math.PI) / 180 / 2) * 10;
              const rw = Math.min((visH * camera.aspect) / rig.gridWidth, 1) * mw;
              const rh = Math.min(visH / rig.gridHeight, 1) * mh;
              ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
              ctx.lineWidth = 1.5 / eng.minimapZoom;
              ctx.strokeRect((0.5 + ox) * mw - rw / 2, (0.5 + oy) * mh - rh / 2, rw, rh);
            }
            ctx.restore();
          }
        }
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);

      const eng = threeRef.current;
      if (eng) {
        eng.pendingCleanups.forEach((id) => clearTimeout(id));
        for (const l of eng.layers) {
          for (const inst of l.items) {
            inst.mesh.geometry.dispose();
            inst.hitMesh.geometry.dispose();
            (inst.hitMesh.material as THREE.Material).dispose();
            inst.material.dispose();
          }
        }
        eng.textureCache.forEach((t) => t.dispose());
        eng.textureCache.clear();
      }
      topoGeo.dispose();
      topoMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      threeRef.current = null;
    };
  }, [spawnLayer]);

  const savedShoes = useMemo(
    () => SHOE_ARCHIVE.filter((s) => savedIds.includes(s.id)),
    [savedIds]
  );

  return (
    <section
      ref={rootRef}
      className={`relative w-full h-screen min-h-[680px] overflow-hidden select-none touch-none transition-colors duration-300 ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      {/* Full-Bleed Three.js Spatial WebGL Canvas */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Minimalist Editorial Top Header */}
      <header className="pointer-events-none absolute top-0 inset-x-0 z-30 flex items-center justify-between px-6 sm:px-8 py-5">
        <div className="pointer-events-auto flex flex-col">
          <div className="flex items-center gap-1.5 text-[15px] tracking-[0.14em] uppercase leading-none">
            <span className="font-bold">PERFECT</span>
            <span className="font-light opacity-85">PAIR</span>
          </div>
          <span
            className="mt-1 text-[8px] font-mono tracking-[0.22em] uppercase"
            style={{ color: palette.muted }}
          >
            EST. 2026 // 56 ARCHIVE PAIRS
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => {
              setCollectDrawerOpen(false);
              clearFocus();
            }}
            className="hidden sm:flex items-baseline gap-1.5 cursor-pointer transition-opacity hover:opacity-100"
            style={{ opacity: collectDrawerOpen ? 0.5 : 0.9 }}
          >
            <span className="text-[9px] font-mono" style={{ color: palette.muted }}>
              01
            </span>
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">BROWSE</span>
          </button>

          <button
            type="button"
            onClick={() => setCollectDrawerOpen((v) => !v)}
            className="flex items-baseline gap-1.5 cursor-pointer transition-opacity hover:opacity-100"
            style={{ opacity: collectDrawerOpen ? 1 : 0.65 }}
          >
            <span className="text-[9px] font-mono" style={{ color: palette.muted }}>
              02
            </span>
            <span className="text-[11px] font-medium tracking-[0.1em] uppercase">
              COLLECT ({savedIds.length})
            </span>
          </button>

          <div
            className="hidden md:block w-px h-3"
            style={{ backgroundColor: palette.dockBorder }}
          />

          <span
            className="hidden md:inline text-[11px] tracking-[0.06em] opacity-40"
            aria-hidden="true"
          >
            &ldquo;FOOTWEAR&rdquo;
          </span>

          {/* Studio 29-Parameter Tuner Trigger Pill */}
          <button
            type="button"
            data-tuner-toggle
            onClick={() => setTunerOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] bg-zinc-950/90 text-zinc-100 border border-white/15 shadow-lg backdrop-blur-md hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3 text-amber-400" />
            <span>Tuner</span>
            <span className="text-[9px] text-zinc-400">29</span>
          </button>
        </div>
      </header>

      {/* Focused Shoe Editorial Caption, Close Button & Collect Pill */}
      <AnimatePresence>
        {focusedShoe && focusedHudPos && (
          <motion.div
            key={focusedShoe.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 z-20"
          >
            {/* Breathing Square Hairline Close Button (Top-Right of Focused Pair) */}
            <button
              type="button"
              aria-label="Close focused shoe"
              onClick={clearFocus}
              className="pointer-events-auto absolute w-8 h-8 flex items-center justify-center border transition-opacity hover:opacity-100 cursor-pointer"
              style={{
                left: Math.min(
                  (canvasHostRef.current?.clientWidth ?? 1200) - 52,
                  focusedHudPos.cx + focusedHudPos.halfW + 12
                ),
                top: Math.max(76, focusedHudPos.cy - focusedHudPos.halfH - 12),
                borderColor: palette.fg,
                color: palette.fg,
                opacity: 0.72,
              }}
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Title, Colorway, Price & Collect Action (Centered Below Focused Pair) */}
            <div
              className="pointer-events-auto absolute -translate-x-1/2 flex flex-col items-center text-center gap-1.5 px-4"
              style={{
                left: focusedHudPos.cx,
                top: Math.min(
                  (canvasHostRef.current?.clientHeight ?? 800) - 175,
                  focusedHudPos.cy + focusedHudPos.halfH + 18
                ),
              }}
            >
              <span
                className="text-[10px] font-mono uppercase tracking-[0.16em]"
                style={{ color: palette.muted }}
              >
                {focusedShoe.familyLabel} · {focusedShoe.colorway}
              </span>
              <h3 className="text-sm sm:text-base font-semibold tracking-tight">
                {focusedShoe.title}
              </h3>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-xs font-mono font-medium" style={{ color: palette.muted }}>
                  ${focusedShoe.price}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSaved(focusedShoe.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.1em] transition-colors cursor-pointer"
                  style={{
                    backgroundColor: savedIds.includes(focusedShoe.id)
                      ? palette.chipActiveBg
                      : palette.chipIdleBg,
                    color: savedIds.includes(focusedShoe.id)
                      ? palette.chipActiveFg
                      : palette.fg,
                  }}
                >
                  {savedIds.includes(focusedShoe.id) ? (
                    <>
                      <Check className="w-3 h-3" /> Collected
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-3 h-3" /> Collect
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsible 29-Parameter Codrops Studio Tuner Panel (Top-Right Below Header) */}
      <AnimatePresence>
        {tunerOpen && (
          <motion.aside
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="absolute top-16 right-6 sm:right-8 z-40 w-[300px] max-h-[calc(100vh-140px)] flex flex-col rounded-xl bg-zinc-950/92 text-zinc-100 border border-white/12 shadow-2xl backdrop-blur-xl overflow-hidden"
          >
            {/* Panel Header + Presets */}
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] font-semibold">
                  Spatial Shader Tuner
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => applyPreset("classic")}
                  title="Reset all 29 parameters"
                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setTunerOpen(false)}
                  title="Close tuner"
                  className="p-1 rounded hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 1-Click Presets */}
            <div className="px-3 py-2 border-b border-white/10 grid grid-cols-2 gap-1.5">
              {(Object.keys(TUNER_PRESETS) as PresetKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className={`px-2 py-1 rounded-md text-[10px] font-mono transition-colors cursor-pointer ${
                    activePreset === key
                      ? "bg-amber-400 text-zinc-950 font-semibold"
                      : "bg-white/6 text-zinc-300 hover:bg-white/12"
                  }`}
                >
                  {TUNER_PRESETS[key].label}
                </button>
              ))}
            </div>

            {/* Scrollable 3-Folder Parameter Stack */}
            <div className="overflow-y-auto px-3 py-2 space-y-2">
              {/* Folder 01: Shoe Grid (11 controls) */}
              <div className="border border-white/8 rounded-lg overflow-hidden bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setOpenFolders((f) => ({ ...f, grid: !f.grid }))}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-200 hover:bg-white/5 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    {openFolders.grid ? (
                      <ChevronDown className="w-3 h-3 text-amber-400" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-zinc-500" />
                    )}
                    Shoe Grid
                  </span>
                  <span className="text-[9px] text-zinc-500">11</span>
                </button>
                {openFolders.grid && (
                  <div className="px-2.5 pb-2 pt-1 border-t border-white/8 space-y-0.5">
                    <TunerSlider
                      label="Curvature"
                      value={config.curvatureStrength}
                      min={0}
                      max={0.2}
                      step={0.002}
                      onChange={(v) => updateParam("curvatureStrength", v)}
                    />
                    <TunerSlider
                      label="Rotation"
                      value={config.rotationStrength}
                      min={0}
                      max={5}
                      step={0.1}
                      onChange={(v) => updateParam("rotationStrength", v)}
                    />
                    <TunerSlider
                      label="Focus Scale"
                      value={config.focusScale}
                      min={1}
                      max={2.6}
                      step={0.1}
                      onChange={(v) => updateParam("focusScale", v)}
                    />
                    <TunerSlider
                      label="Dim Scale"
                      value={config.dimScale}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("dimScale", v)}
                    />
                    <TunerSlider
                      label="Dim Opacity"
                      value={config.dimOpacity}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("dimOpacity", v)}
                    />
                    <TunerSlider
                      label="Drag Speed"
                      value={config.dragSpeed}
                      min={0.2}
                      max={3.5}
                      step={0.1}
                      onChange={(v) => updateParam("dragSpeed", v)}
                    />
                    <TunerSlider
                      label="Damp Factor"
                      value={config.dampFactor}
                      min={0.05}
                      max={0.5}
                      step={0.05}
                      onChange={(v) => updateParam("dampFactor", v)}
                    />
                    <TunerSlider
                      label="Tilt Factor"
                      value={config.tiltFactor}
                      min={0}
                      max={0.2}
                      step={0.01}
                      onChange={(v) => updateParam("tiltFactor", v)}
                    />
                    <TunerSlider
                      label="Zoom In"
                      value={config.zoomIn}
                      min={6}
                      max={22}
                      step={1}
                      onChange={(v) => updateParam("zoomIn", v)}
                    />
                    <TunerSlider
                      label="Zoom Out"
                      value={config.zoomOut}
                      min={16}
                      max={65}
                      step={1}
                      onChange={(v) => updateParam("zoomOut", v)}
                    />
                    <TunerSlider
                      label="Zoom Damp"
                      value={config.zoomDamp}
                      min={0.05}
                      max={0.5}
                      step={0.05}
                      onChange={(v) => updateParam("zoomDamp", v)}
                    />
                  </div>
                )}
              </div>

              {/* Folder 02: Transition (13 controls) */}
              <div className="border border-white/8 rounded-lg overflow-hidden bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() =>
                    setOpenFolders((f) => ({ ...f, transition: !f.transition }))
                  }
                  className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-200 hover:bg-white/5 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    {openFolders.transition ? (
                      <ChevronDown className="w-3 h-3 text-amber-400" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-zinc-500" />
                    )}
                    Transition
                  </span>
                  <span className="text-[9px] text-zinc-500">13</span>
                </button>
                {openFolders.transition && (
                  <div className="px-2.5 pb-2 pt-1 border-t border-white/8 space-y-0.5">
                    <TunerSlider
                      label="Enter Opacity"
                      value={config.enterStartOpacity}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("enterStartOpacity", v)}
                    />
                    <TunerSlider
                      label="Enter Start Z"
                      value={config.enterStartZ}
                      min={-50}
                      max={0}
                      step={1}
                      onChange={(v) => updateParam("enterStartZ", v)}
                    />
                    <TunerSlider
                      label="Exit End Z"
                      value={config.exitEndZ}
                      min={0}
                      max={50}
                      step={1}
                      onChange={(v) => updateParam("exitEndZ", v)}
                    />
                    <TunerSlider
                      label="Trans Z Damp"
                      value={config.transitionZDamp}
                      min={0.05}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("transitionZDamp", v)}
                    />
                    <TunerSlider
                      label="Enter Op Damp"
                      value={config.enterOpacityDamp}
                      min={0.05}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("enterOpacityDamp", v)}
                    />
                    <TunerSlider
                      label="Exit Op Damp"
                      value={config.exitOpacityDamp}
                      min={0.05}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("exitOpacityDamp", v)}
                    />
                    <TunerSlider
                      label="Enter Stagger"
                      value={config.enterStaggerDelay}
                      min={0}
                      max={2000}
                      step={50}
                      suffix="ms"
                      onChange={(v) => updateParam("enterStaggerDelay", v)}
                    />
                    <TunerSlider
                      label="Exit Stagger"
                      value={config.exitStaggerDelay}
                      min={0}
                      max={1000}
                      step={50}
                      suffix="ms"
                      onChange={(v) => updateParam("exitStaggerDelay", v)}
                    />
                    <TunerSlider
                      label="Cleanup TTL"
                      value={config.cleanupTimeout}
                      min={500}
                      max={3000}
                      step={100}
                      suffix="ms"
                      onChange={(v) => updateParam("cleanupTimeout", v)}
                    />
                    <TunerSlider
                      label="Enter Spread Y"
                      value={config.enterSpreadY}
                      min={0}
                      max={10}
                      step={0.5}
                      onChange={(v) => updateParam("enterSpreadY", v)}
                    />
                    <TunerSlider
                      label="Exit Spread Y"
                      value={config.exitSpreadY}
                      min={0}
                      max={10}
                      step={0.5}
                      onChange={(v) => updateParam("exitSpreadY", v)}
                    />
                    <TunerSlider
                      label="Y Damp"
                      value={config.transitionYDamp}
                      min={0.01}
                      max={0.5}
                      step={0.01}
                      onChange={(v) => updateParam("transitionYDamp", v)}
                    />
                    <TunerSlider
                      label="Filter Op Damp"
                      value={config.filterOpacityDamp}
                      min={0.01}
                      max={0.3}
                      step={0.01}
                      onChange={(v) => updateParam("filterOpacityDamp", v)}
                    />
                  </div>
                )}
              </div>

              {/* Folder 03: BG Topography Shader (5 controls) */}
              <div className="border border-white/8 rounded-lg overflow-hidden bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setOpenFolders((f) => ({ ...f, shader: !f.shader }))}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-200 hover:bg-white/5 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    {openFolders.shader ? (
                      <ChevronDown className="w-3 h-3 text-amber-400" />
                    ) : (
                      <ChevronRight className="w-3 h-3 text-zinc-500" />
                    )}
                    BG Shader
                  </span>
                  <span className="text-[9px] text-zinc-500">5</span>
                </button>
                {openFolders.shader && (
                  <div className="px-2.5 pb-2 pt-1 border-t border-white/8 space-y-0.5">
                    <label className="flex items-center justify-between gap-2 py-1 text-[10px] font-mono select-none">
                      <span className="text-zinc-400">Line Color</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={
                            customBgColorRef.current ? config.bgColor : palette.topoDefault
                          }
                          onChange={(e) => updateParam("bgColor", e.target.value)}
                          className="w-6 h-4 rounded border border-white/20 bg-transparent cursor-pointer"
                        />
                        <span className="text-zinc-200 uppercase">
                          {customBgColorRef.current ? config.bgColor : palette.topoDefault}
                        </span>
                      </div>
                    </label>
                    <TunerSlider
                      label="Opacity"
                      value={config.bgOpacity}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateParam("bgOpacity", v)}
                    />
                    <TunerSlider
                      label="Flow Speed"
                      value={config.bgSpeed}
                      min={0}
                      max={0.2}
                      step={0.01}
                      onChange={(v) => updateParam("bgSpeed", v)}
                    />
                    <TunerSlider
                      label="Noise Scale"
                      value={config.bgScale}
                      min={1}
                      max={10}
                      step={0.5}
                      onChange={(v) => updateParam("bgScale", v)}
                    />
                    <TunerSlider
                      label="Thickness"
                      value={config.bgLineThickness}
                      min={0.01}
                      max={0.1}
                      step={0.005}
                      onChange={(v) => updateParam("bgLineThickness", v)}
                    />
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Saved Collection Side Shelf (02 COLLECT) */}
      <AnimatePresence>
        {collectDrawerOpen && (
          <motion.aside
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="absolute top-16 left-6 sm:left-8 z-40 w-[290px] max-h-[calc(100vh-160px)] flex flex-col rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden"
            style={{
              backgroundColor: palette.dockBg,
              borderColor: palette.dockBorder,
            }}
          >
            <div
              className="px-4 py-3 border-b flex items-center justify-between"
              style={{ borderColor: palette.dockBorder }}
            >
              <span className="text-[11px] font-mono uppercase tracking-[0.16em] font-semibold">
                Saved Pairs ({savedShoes.length})
              </span>
              <button
                type="button"
                onClick={() => setCollectDrawerOpen(false)}
                className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-y-auto p-2.5 space-y-1.5">
              {savedShoes.length === 0 ? (
                <p
                  className="p-4 text-center text-xs font-mono"
                  style={{ color: palette.muted }}
                >
                  Click any sneaker on the dome to inspect &amp; collect it.
                </p>
              ) : (
                savedShoes.map((shoe) => (
                  <div
                    key={shoe.id}
                    className="flex items-center gap-3 p-2 rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (collectionIdx !== 0) switchCollection(0);
                        setTimeout(() => focusShoeById(shoe.id), 60);
                      }}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <img
                        src={shoe.imageUrl}
                        alt={shoe.title}
                        className="w-12 h-8 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{shoe.title}</p>
                        <p
                          className="text-[10px] font-mono"
                          style={{ color: palette.muted }}
                        >
                          ${shoe.price} · {shoe.familyLabel}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${shoe.title}`}
                      onClick={() => toggleSaved(shoe.id)}
                      className="p-1 opacity-45 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Live 2D Canvas Dot-Grid Minimap (Fades In While Dragging or Focused) */}
      <div
        ref={minimapWrapRef}
        className="pointer-events-none fixed sm:absolute bottom-5 right-5 z-30 w-[112px] aspect-[8/7] bg-black/45 backdrop-blur-md border border-white/20 overflow-hidden"
        style={{ opacity: 0 }}
      >
        <canvas
          ref={minimapCanvasRef}
          width={224}
          height={196}
          className="w-full h-full block"
        />
      </div>

      {/* Floating Glassmorphic Bottom Control Island (Zoom + Collections + Sub-Filters) */}
      <div className="pointer-events-none absolute bottom-7 inset-x-0 z-30 flex justify-center px-4">
        <motion.div
          layout
          transition={SPRING_DOCK}
          className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-full border shadow-[0_12px_36px_rgba(0,0,0,0.08)] backdrop-blur-xl max-w-full overflow-x-auto"
          style={{
            backgroundColor: palette.dockBg,
            borderColor: palette.dockBorder,
          }}
        >
          {/* Zoom In / Out Toggle */}
          <motion.button
            layout="position"
            type="button"
            onClick={toggleZoom}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            aria-label={isZoomedIn ? "Zoom out to spherical dome" : "Zoom in to flat grid"}
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-black/5"
            style={{ color: palette.fg }}
          >
            {isZoomedIn ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </motion.button>

          <div
            className="w-px h-5 mx-1 shrink-0"
            style={{ backgroundColor: palette.dockBorder }}
          />

          {/* Collection Switcher Tabs */}
          {collections.map((col) => {
            const isActive = collectionIdx === col.id;
            return (
              <motion.button
                key={col.id}
                layout
                type="button"
                onClick={() => switchCollection(col.id)}
                className="relative px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap cursor-pointer z-10 transition-colors"
                style={{ color: isActive ? palette.fg : palette.muted }}
              >
                {col.label}
                {isActive && (
                  <motion.div
                    layoutId="sf-active-collection"
                    transition={SPRING_DOCK}
                    className="absolute inset-0 rounded-full -z-10 shadow-sm border"
                    style={{
                      backgroundColor: palette.pillBg,
                      borderColor: palette.dockBorder,
                    }}
                  />
                )}
              </motion.button>
            );
          })}

          {/* Sub-Filter Silhouette Chips (visible on Studio Archive) */}
          <AnimatePresence initial={false}>
            {collectionIdx === 0 && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.22 }}
                className="hidden md:flex items-center gap-1 pl-1.5 overflow-hidden"
              >
                <div
                  className="w-px h-5 mr-1 shrink-0"
                  style={{ backgroundColor: palette.dockBorder }}
                />
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "court", label: "Court" },
                    { id: "mid", label: "Mid" },
                    { id: "runner", label: "Runner" },
                    { id: "trail", label: "Trail" },
                  ] as const
                ).map((chip) => {
                  const active = familyFilter === chip.id;
                  return (
                    <motion.button
                      key={chip.id}
                      layout
                      type="button"
                      onClick={() => applySubFilter(chip.id)}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.95 }}
                      className="relative px-3 py-1.5 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer z-10"
                      style={{
                        color: active ? palette.chipActiveFg : palette.chipIdleFg,
                      }}
                    >
                      {active ? (
                        <motion.div
                          layoutId="sf-active-subfilter"
                          transition={SPRING_DOCK}
                          className="absolute inset-0 rounded-full -z-10"
                          style={{ backgroundColor: palette.chipActiveBg }}
                        />
                      ) : (
                        <div
                          className="absolute inset-0 rounded-full -z-10"
                          style={{ backgroundColor: palette.chipIdleBg }}
                        />
                      )}
                      {chip.label}
                    </motion.button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

export default SectionSpatialShoeFinder;
