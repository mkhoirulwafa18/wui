"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type KoiRenderMode = "water" | "ascii" | "sumi-ink" | "dither" | "blueprint";
export type KoiOverlayMode = "wordmark" | "clock" | "none";
export type KoiClickAction = "cat-paw" | "ripple" | "feed";

export interface HeroKoiSanctuaryProps {
  /** Active visual rendering style (switchable live with a radial ripple wipe) */
  renderMode?: KoiRenderMode;
  /** Center floating typography overlay mode */
  overlayMode?: KoiOverlayMode;
  /** Custom hero display headline when overlayMode is "wordmark" */
  title?: string;
  /** Editorial subtitle / tagline beneath the headline */
  subtitle?: string;
  /** Number of autonomous spine-chain koi fish (4–16) */
  koiCount?: number;
  /** Left-click pointer action on the pond surface */
  clickAction?: KoiClickAction;
  /** Render floating lily pads, lotus blossoms, and drifting sakura petals */
  lilyPads?: boolean;
  /** Enable gentle ambient raindrops triggering water wave ripples */
  rain?: boolean;
  /** Cell size multiplier for ASCII Mosaic & Bayer Dither modes (0.7–1.6) */
  cellScale?: number;
  /** Enable procedural Web Audio water plops & pentatonic feeding chimes */
  enableAudio?: boolean;
  /** Show editorial HUD bars and live style/control dock */
  showOverlay?: boolean;
  /** Optional wrapper class name */
  className?: string;
}

// ============================================================================
// 1. DETERMINISTIC MATH, NOISE & PALETTE HELPERS
// ============================================================================

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

function hash2(a: number, b: number): number {
  let x = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1);
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = sstep(0, 1, x - xi);
  const v = sstep(0, 1, y - yi);
  const a = hash2(xi + seed * 131, yi);
  const b = hash2(xi + 1 + seed * 131, yi);
  const c = hash2(xi + seed * 131, yi + 1);
  const d = hash2(xi + 1 + seed * 131, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

function seededRng(str: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function angleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ============================================================================
// 2. REAL-TIME 2D WAVE-EQUATION HEIGHTFIELD SIMULATION (CPU -> GPU TEXTURE)
// ============================================================================

class WaveField2D {
  readonly cols: number;
  readonly rows: number;
  private hPrev: Float32Array;
  private hCurr: Float32Array;
  private hNext: Float32Array;
  private wake: Float32Array;
  readonly rgba: Uint8Array;
  readonly texture: THREE.DataTexture;

  constructor(cols = 192, rows = 108) {
    this.cols = cols;
    this.rows = rows;
    const n = cols * rows;
    this.hPrev = new Float32Array(n);
    this.hCurr = new Float32Array(n);
    this.hNext = new Float32Array(n);
    this.wake = new Float32Array(n);
    this.rgba = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      this.rgba[i * 4] = 128;
      this.rgba[i * 4 + 1] = 128;
      this.rgba[i * 4 + 2] = 128;
      this.rgba[i * 4 + 3] = 0;
    }
    this.texture = new THREE.DataTexture(this.rgba, cols, rows, THREE.RGBAFormat);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.flipY = true;
    this.texture.needsUpdate = true;
  }

  /** Inject a radial wave disturbance in normalized pond coordinates (u, v in [0,1], top-left origin) */
  drop(u: number, v: number, radiusCells: number, strength: number, wakeBoost = 0): void {
    const cx = Math.round(u * (this.cols - 1));
    const cy = Math.round(v * (this.rows - 1));
    const r = Math.max(1, Math.ceil(radiusCells));
    const r2 = radiusCells * radiusCells;
    for (let dy = -r; dy <= r; dy++) {
      const y = cy + dy;
      if (y <= 1 || y >= this.rows - 2) continue;
      for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx;
        if (x <= 1 || x >= this.cols - 2) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const w = Math.cos((Math.sqrt(d2) / radiusCells) * Math.PI * 0.5);
        const idx = y * this.cols + x;
        this.hCurr[idx] = clamp(this.hCurr[idx] + strength * w * w, -1.8, 1.8);
        if (wakeBoost > 0) {
          this.wake[idx] = clamp(this.wake[idx] + wakeBoost * w, 0, 1);
        }
      }
    }
  }

  /** Sample current height at normalized (u, v) for lily pad / petal wave-bobbing */
  sampleHeight(u: number, v: number): number {
    const x = clamp(Math.round(u * (this.cols - 1)), 0, this.cols - 1);
    const y = clamp(Math.round(v * (this.rows - 1)), 0, this.rows - 1);
    return this.hCurr[y * this.cols + x];
  }

  step(): void {
    const cols = this.cols;
    const rows = this.rows;
    const prev = this.hPrev;
    const curr = this.hCurr;
    const next = this.hNext;
    const wake = this.wake;
    const damping = 0.982;

    for (let y = 1; y < rows - 1; y++) {
      const row = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = row + x;
        const avg = (curr[i - 1] + curr[i + 1] + curr[i - cols] + curr[i + cols]) * 0.5;
        let val = (avg - prev[i]) * damping;
        if (Math.abs(val) < 1e-5) val = 0;
        next[i] = clamp(val, -1.8, 1.8);
        wake[i] *= 0.965;
      }
    }

    // Soft reflective boundaries
    for (let x = 0; x < cols; x++) {
      next[x] = next[cols + x] * 0.65;
      next[(rows - 1) * cols + x] = next[(rows - 2) * cols + x] * 0.65;
    }
    for (let y = 0; y < rows; y++) {
      next[y * cols] = next[y * cols + 1] * 0.65;
      next[y * cols + cols - 1] = next[y * cols + cols - 2] * 0.65;
    }

    // Rotate buffers
    this.hPrev = curr;
    this.hCurr = next;
    this.hNext = prev;

    // Pack normal.x (R), normal.y (G), height (B), foam/wake (A) into DataTexture
    const out = this.rgba;
    const c = this.hCurr;
    for (let y = 1; y < rows - 1; y++) {
      const row = y * cols;
      for (let x = 1; x < cols - 1; x++) {
        const i = row + x;
        const nx = (c[i - 1] - c[i + 1]) * 2.4;
        const ny = (c[i - cols] - c[i + cols]) * 2.4;
        const h = c[i];
        const o4 = i * 4;
        out[o4] = clamp(Math.round((nx * 0.5 + 0.5) * 255), 0, 255);
        out[o4 + 1] = clamp(Math.round((ny * 0.5 + 0.5) * 255), 0, 255);
        out[o4 + 2] = clamp(Math.round((h * 0.38 + 0.5) * 255), 0, 255);
        out[o4 + 3] = clamp(Math.round(Math.min(1, wake[i] + Math.abs(h) * 0.45) * 255), 0, 255);
      }
    }
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

// ============================================================================
// 3. 10-NODE SPINE-CHAIN KOI SIMULATION, CAT PAW, LILY PADS, PETALS & PELLETS
// ============================================================================

type KoiVariety = "kohaku" | "sanke" | "tancho" | "yamabuki" | "sakura";

interface KoiPatch {
  s: number;
  v: number;
  rs: number;
  rv: number;
}

interface KoiFish {
  id: number;
  variety: KoiVariety;
  baseHex: string;
  accentHex: string;
  sumiHex: string;
  seed: number;
  marks: { red: KoiPatch[]; black: KoiPatch[] };
  nodesX: Float32Array;
  nodesY: Float32Array;
  nodeCount: number;
  segLen: number;
  length: number;
  angle: number;
  speed: number;
  cruise: number;
  depth: number; // 0.35 deep .. 1.0 surface
  rise: number; // 0..1 hungry rise toward surface
  phase: number;
  beat: number;
  turnRate: number;
  wanderTimer: number;
  targetAngle: number;
  boldness: number; // 0 shy .. 1 curious
  fleeTimer: number;
  fleeAngle: number;
  flare: number;
  fullUntil: number;
  wakeTick: number;
}

interface FoodPellet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  eaten: boolean;
}

interface LilyPad {
  nx: number;
  ny: number;
  radius: number;
  angle: number;
  notch: number;
  hueShift: number;
  hasLotus: boolean;
  lotusTint: string;
  driftPhase: number;
}

interface SakuraPetal {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  tint: string;
}

interface CatPawEvent {
  x: number;
  y: number;
  edgeAngle: number; // direction from nearest edge toward click point
  age: number;
  duration: number;
  dipped: boolean;
  tug1: boolean;
  tug2: boolean;
  flicked: boolean;
}

interface Pebble {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  rot: number;
  shade: number;
}

const KOI_VARIETIES: KoiVariety[] = [
  "kohaku",
  "sanke",
  "yamabuki",
  "kohaku",
  "sakura",
  "tancho",
  "sanke",
  "kohaku",
  "yamabuki",
  "sakura",
  "sanke",
  "kohaku",
  "tancho",
  "yamabuki",
  "sanke",
  "sakura",
];

function koiBodyHalfWidth(s: number): number {
  if (s < 0.12) return 0.126 * Math.pow(Math.sin((s / 0.12) * Math.PI * 0.5), 0.58);
  if (s < 0.32) return 0.126 + 0.022 * sstep(0.12, 0.32, s);
  return 0.026 + 0.122 * (1 - sstep(0.32, 0.82, s));
}

function generateKoiMarkings(variety: KoiVariety, seed: number): { red: KoiPatch[]; black: KoiPatch[] } {
  const r = (j: number) => hash2(seed, j);
  if (variety === "tancho") {
    return { red: [{ s: 0.13, v: 0, rs: 0.068, rv: 0.072 }], black: [] };
  }
  if (variety === "yamabuki") {
    return { red: [], black: [] };
  }
  const red: KoiPatch[] = [];
  if (r(1) < 0.88) {
    red.push({ s: 0.13, v: (r(2) - 0.5) * 0.04, rs: 0.07 + r(3) * 0.035, rv: 0.11 });
  }
  const n = r(4) < 0.35 ? 3 : 2;
  let at = 0.27;
  for (let j = 0; j < n; j++) {
    const rs = 0.085 + r(30 + j) * 0.055;
    red.push({
      s: at + rs * 0.6,
      v: (j % 2 ? 1 : -1) * (0.02 + r(20 + j) * 0.03),
      rs,
      rv: 0.095 + r(40 + j) * 0.04,
    });
    at += rs * 1.85 + 0.04;
  }
  const black: KoiPatch[] = [];
  if (variety === "sanke") {
    const bn = 4 + Math.floor(r(50) * 4);
    for (let j = 0; j < bn; j++) {
      black.push({
        s: 0.22 + r(60 + j) * 0.48,
        v: (r(70 + j) - 0.5) * 0.14,
        rs: 0.032 + r(80 + j) * 0.02,
        rv: 0.038 + r(90 + j) * 0.02,
      });
    }
  }
  return { red, black };
}

function createKoiSchool(count: number, vw: number, vh: number): KoiFish[] {
  const N = 10;
  const result: KoiFish[] = [];
  const scaleBase = clamp(Math.min(vw, vh) / 780, 0.72, 1.18);

  for (let i = 0; i < count; i++) {
    const rng = seededRng(`wui-koi-${i}`);
    const variety = KOI_VARIETIES[i % KOI_VARIETIES.length];
    let baseHex = "#f5efe6";
    let accentHex = "#e2472b";
    const sumiHex = "#1a1b1f";
    if (variety === "yamabuki") {
      baseHex = "#f3be49";
      accentHex = "#e89828";
    } else if (variety === "sakura") {
      baseHex = "#faf4f1";
      accentHex = "#ee7c8e";
    } else if (variety === "tancho") {
      baseHex = "#faf8f4";
      accentHex = "#dc2f2f";
    } else if (variety === "sanke") {
      baseHex = "#f6f2eb";
      accentHex = "#e03e28";
    } else {
      accentHex = rng() > 0.45 ? "#e54c2a" : "#ee6a2d";
    }

    const length = (132 + rng() * 54) * scaleBase;
    const segLen = length / (N - 1);
    const orbitAng = (i / Math.max(1, count)) * Math.PI * 2 + 0.4;
    const ringR = i % 3 === 0 ? 0.16 : 0.34 + rng() * 0.08;
    const hx = vw * clamp(0.5 + Math.cos(orbitAng) * ringR * 1.12, 0.14, 0.86);
    const hy = vh * clamp(0.5 + Math.sin(orbitAng) * ringR * 0.92, 0.16, 0.84);
    const angle = orbitAng + Math.PI * 0.5 + (rng() - 0.5) * 0.45;
    const nodesX = new Float32Array(N);
    const nodesY = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      nodesX[j] = hx - Math.cos(angle) * segLen * j;
      nodesY[j] = hy - Math.sin(angle) * segLen * j;
    }

    const seed = i * 97 + 17;
    result.push({
      id: i,
      variety,
      baseHex,
      accentHex,
      sumiHex,
      seed,
      marks: generateKoiMarkings(variety, seed),
      nodesX,
      nodesY,
      nodeCount: N,
      segLen,
      length,
      angle,
      speed: 44 + rng() * 20,
      cruise: 44 + rng() * 20,
      depth: 0.42 + rng() * 0.52,
      rise: 0,
      phase: rng() * Math.PI * 2,
      beat: 0.55 + rng() * 0.25,
      turnRate: 0,
      wanderTimer: 0.8 + rng() * 2.6,
      targetAngle: angle,
      boldness: rng(),
      fleeTimer: 0,
      fleeAngle: angle,
      flare: 1,
      fullUntil: 0,
      wakeTick: 0,
    });
  }
  return result;
}

function createPondAtmosphere(): { pads: LilyPad[]; petals: SakuraPetal[]; pebbles: Pebble[] } {
  const rng = seededRng("wui-sanctuary-atmo");
  // Curated perimeter clusters of lily pads so the central wordmark stays airy & unobstructed
  const padAnchors: [number, number, number, boolean][] = [
    [0.11, 0.22, 66, true],
    [0.17, 0.16, 44, false],
    [0.08, 0.31, 38, false],
    [0.88, 0.24, 62, false],
    [0.92, 0.33, 46, true],
    [0.83, 0.18, 36, false],
    [0.14, 0.78, 58, false],
    [0.21, 0.84, 40, false],
    [0.85, 0.77, 68, true],
    [0.79, 0.84, 42, false],
  ];
  const pads: LilyPad[] = padAnchors.map(([nx, ny, radius, hasLotus], idx) => ({
    nx,
    ny,
    radius,
    angle: rng() * Math.PI * 2,
    notch: 0.34 + rng() * 0.14,
    hueShift: (rng() - 0.5) * 14,
    hasLotus,
    lotusTint: idx % 2 === 0 ? "#fde7ec" : "#fff7f2",
    driftPhase: rng() * Math.PI * 2,
  }));

  const petals: SakuraPetal[] = Array.from({ length: 16 }, () => ({
    nx: rng(),
    ny: rng(),
    vx: 0.004 + rng() * 0.008,
    vy: 0.002 + rng() * 0.006,
    angle: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 0.8,
    size: 4.5 + rng() * 4.5,
    tint: rng() > 0.4 ? "#f9cdd6" : "#fde5ea",
  }));

  const pebbles: Pebble[] = Array.from({ length: 42 }, () => ({
    nx: rng(),
    ny: rng(),
    rx: 12 + rng() * 30,
    ry: 8 + rng() * 20,
    rot: rng() * Math.PI,
    shade: rng(),
  }));

  return { pads, petals, pebbles };
}

// ============================================================================
// 4. PROCEDURAL WEB AUDIO SYNTHESIZER (WATER PLOPS & PENTATONIC CHIMES)
// ============================================================================

const POND_SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

function createPondAudio(enabledRef: React.MutableRefObject<boolean>) {
  let ctx: AudioContext | null = null;
  let bus: GainNode | null = null;

  function unlock() {
    if (!enabledRef.current) return;
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.52;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 3;
      master.connect(comp);
      comp.connect(ctx.destination);
      bus = master;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }

  function plop(intensity = 0.55, pitchBias = 1) {
    if (!enabledRef.current || !ctx || !bus) return;
    const t0 = ctx.currentTime;
    const s = clamp(intensity, 0.1, 1);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const f0 = (230 + Math.random() * 140) * pitchBias;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(f0 * 2.15, t0 + 0.085);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(0.14 * s, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + 0.14);
    osc.connect(g);
    g.connect(bus);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }

  function chime(noteIdx = 0, intensity = 0.45) {
    if (!enabledRef.current || !ctx || !bus) return;
    const t0 = ctx.currentTime;
    const freq = POND_SCALE[Math.abs(noteIdx) % POND_SCALE.length];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(0.08 * clamp(intensity, 0.1, 1), t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + 0.48);
    osc.connect(g);
    g.connect(bus);
    osc.start(t0);
    osc.stop(t0 + 0.52);
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      bus = null;
    }
  }

  return { unlock, plop, chime, dispose };
}

// ============================================================================
// 5. DUAL-THEME STUDIO PALETTES (ORIGINAL + 5 WUI SEMANTIC PALETTES)
// ============================================================================

interface KoiThemeSpec {
  isDark: boolean;
  waterDeep: [number, number, number];
  waterShallow: [number, number, number];
  causticRgb: [number, number, number];
  inkPaper: [number, number, number];
  inkCharcoal: [number, number, number];
  ditherBg: [number, number, number];
  ditherInk: [number, number, number];
  ditherAccent: [number, number, number];
  blueprintBg: [number, number, number];
  blueprintLine: [number, number, number];
  hudText: string;
  hudMuted: string;
  hudGlassBg: string;
  hudBorder: string;
  hudAccentBg: string;
  hudAccentText: string;
}

const KOI_THEMES: Record<string, KoiThemeSpec> = {
  original: {
    isDark: true,
    waterDeep: [0.055, 0.145, 0.165],
    waterShallow: [0.105, 0.245, 0.26],
    causticRgb: [0.58, 0.88, 0.85],
    inkPaper: [0.955, 0.935, 0.892],
    inkCharcoal: [0.11, 0.105, 0.102],
    ditherBg: [0.95, 0.93, 0.885],
    ditherInk: [0.08, 0.11, 0.16],
    ditherAccent: [0.9, 0.27, 0.16],
    blueprintBg: [0.03, 0.105, 0.22],
    blueprintLine: [0.46, 0.82, 0.99],
    hudText: "#f2f7f6",
    hudMuted: "rgba(232, 244, 241, 0.68)",
    hudGlassBg: "rgba(10, 26, 30, 0.72)",
    hudBorder: "rgba(182, 224, 218, 0.18)",
    hudAccentBg: "#eef7f5",
    hudAccentText: "#0c2024",
  },
  obsidian: {
    isDark: true,
    waterDeep: [0.035, 0.04, 0.055],
    waterShallow: [0.08, 0.09, 0.115],
    causticRgb: [0.68, 0.74, 0.88],
    inkPaper: [0.085, 0.085, 0.095],
    inkCharcoal: [0.92, 0.92, 0.95],
    ditherBg: [0.05, 0.05, 0.06],
    ditherInk: [0.94, 0.94, 0.96],
    ditherAccent: [0.95, 0.36, 0.22],
    blueprintBg: [0.04, 0.05, 0.09],
    blueprintLine: [0.64, 0.76, 0.98],
    hudText: "#fafafa",
    hudMuted: "rgba(250, 250, 250, 0.64)",
    hudGlassBg: "rgba(14, 14, 18, 0.76)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#fafafa",
    hudAccentText: "#09090b",
  },
  alabaster: {
    isDark: false,
    waterDeep: [0.85, 0.89, 0.91],
    waterShallow: [0.93, 0.955, 0.965],
    causticRgb: [1.0, 1.0, 1.0],
    inkPaper: [0.975, 0.975, 0.98],
    inkCharcoal: [0.07, 0.075, 0.09],
    ditherBg: [0.98, 0.98, 0.985],
    ditherInk: [0.06, 0.06, 0.08],
    ditherAccent: [0.88, 0.25, 0.16],
    blueprintBg: [0.06, 0.16, 0.34],
    blueprintLine: [0.76, 0.91, 1.0],
    hudText: "#09090b",
    hudMuted: "rgba(9, 9, 11, 0.6)",
    hudGlassBg: "rgba(255, 255, 255, 0.82)",
    hudBorder: "rgba(9, 9, 11, 0.14)",
    hudAccentBg: "#09090b",
    hudAccentText: "#ffffff",
  },
  cream: {
    isDark: false,
    waterDeep: [0.84, 0.81, 0.74],
    waterShallow: [0.92, 0.895, 0.84],
    causticRgb: [1.0, 0.97, 0.9],
    inkPaper: [0.968, 0.952, 0.915],
    inkCharcoal: [0.12, 0.1, 0.09],
    ditherBg: [0.968, 0.952, 0.915],
    ditherInk: [0.14, 0.11, 0.09],
    ditherAccent: [0.68, 0.24, 0.1],
    blueprintBg: [0.08, 0.15, 0.26],
    blueprintLine: [0.92, 0.86, 0.74],
    hudText: "#1c1917",
    hudMuted: "rgba(28, 25, 23, 0.62)",
    hudGlassBg: "rgba(247, 244, 239, 0.84)",
    hudBorder: "rgba(154, 52, 18, 0.18)",
    hudAccentBg: "#9a3412",
    hudAccentText: "#fffbf5",
  },
  stone: {
    isDark: true,
    waterDeep: [0.1, 0.095, 0.088],
    waterShallow: [0.175, 0.165, 0.152],
    causticRgb: [0.84, 0.78, 0.68],
    inkPaper: [0.14, 0.13, 0.12],
    inkCharcoal: [0.93, 0.91, 0.88],
    ditherBg: [0.11, 0.1, 0.095],
    ditherInk: [0.93, 0.91, 0.88],
    ditherAccent: [0.9, 0.42, 0.22],
    blueprintBg: [0.09, 0.12, 0.16],
    blueprintLine: [0.82, 0.78, 0.72],
    hudText: "#f5f5f4",
    hudMuted: "rgba(245, 245, 244, 0.64)",
    hudGlassBg: "rgba(38, 34, 32, 0.8)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#f5f5f4",
    hudAccentText: "#1c1917",
  },
  cobalt: {
    isDark: true,
    waterDeep: [0.025, 0.075, 0.165],
    waterShallow: [0.055, 0.15, 0.31],
    causticRgb: [0.46, 0.76, 1.0],
    inkPaper: [0.04, 0.09, 0.19],
    inkCharcoal: [0.88, 0.95, 1.0],
    ditherBg: [0.03, 0.08, 0.17],
    ditherInk: [0.84, 0.93, 1.0],
    ditherAccent: [0.98, 0.44, 0.24],
    blueprintBg: [0.025, 0.075, 0.18],
    blueprintLine: [0.45, 0.78, 1.0],
    hudText: "#eff6ff",
    hudMuted: "rgba(239, 246, 255, 0.66)",
    hudGlassBg: "rgba(10, 26, 52, 0.8)",
    hudBorder: "rgba(96, 165, 250, 0.28)",
    hudAccentBg: "#3b82f6",
    hudAccentText: "#ffffff",
  },
};

function resolveKoiTheme(el: HTMLElement | null): string {
  if (typeof document === "undefined") return "original";
  let cur: HTMLElement | null = el;
  while (cur) {
    const t = cur.getAttribute("data-wui-theme");
    if (t && KOI_THEMES[t]) return t;
    cur = cur.parentElement;
  }
  const root = document.documentElement.getAttribute("data-wui-theme");
  if (root && KOI_THEMES[root]) return root;
  return "original";
}


// ============================================================================
// 6. PROCEDURAL 2D LAYER RENDERERS (KOI, CAT PAW, LILY PADS, WORDMARK, ATLAS)
// ============================================================================

function drawKoiFish(
  ctx: CanvasRenderingContext2D,
  fish: KoiFish,
  time: number,
  isLightWater: boolean
) {
  const N = fish.nodeCount;
  const nx = fish.nodesX;
  const ny = fish.nodesY;
  const L = fish.length;

  // Compute perpendicular tangents along spine with subtle sinusoidal tail swim wave
  const leftX = new Float32Array(N);
  const leftY = new Float32Array(N);
  const rightX = new Float32Array(N);
  const rightY = new Float32Array(N);
  const perpX = new Float32Array(N);
  const perpY = new Float32Array(N);
  const spineX = new Float32Array(N);
  const spineY = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const s = i / (N - 1);
    const tx = i === 0 ? nx[0] - nx[1] : i === N - 1 ? nx[N - 2] - nx[N - 1] : nx[i - 1] - nx[i + 1];
    const ty = i === 0 ? ny[0] - ny[1] : i === N - 1 ? ny[N - 2] - ny[N - 1] : ny[i - 1] - ny[i + 1];
    const tl = Math.hypot(tx, ty) || 1;
    const ux = tx / tl;
    const uy = ty / tl;
    const px = -uy;
    const py = ux;
    perpX[i] = px;
    perpY[i] = py;

    // Travelling body swim wave growing smoothly toward tail
    const sway = Math.sin(fish.phase - s * 4.4) * L * 0.048 * s * s;
    const sx = nx[i] + px * sway;
    const sy = ny[i] + py * sway;
    spineX[i] = sx;
    spineY[i] = sy;

    const hw = koiBodyHalfWidth(s) * L;
    leftX[i] = sx + px * hw;
    leftY[i] = sy + py * hw;
    rightX[i] = sx - px * hw;
    rightY[i] = sy - py * hw;
  }

  const effDepth = clamp(fish.depth + fish.rise * 0.35, 0.35, 1.0);
  const shadowOff = 14 + (effDepth - 0.35) * 28;
  const shadowAlpha = isLightWater ? 0.16 * effDepth : 0.38 * effDepth;

  // 1. Soft pond-floor depth shadow
  ctx.save();
  ctx.translate(shadowOff * 0.72, shadowOff);
  ctx.beginPath();
  ctx.moveTo(spineX[0], spineY[0]);
  for (let i = 1; i < N; i++) ctx.lineTo(leftX[i], leftY[i]);
  ctx.lineTo(spineX[N - 1], spineY[N - 1]);
  for (let i = N - 1; i >= 1; i--) ctx.lineTo(rightX[i], rightY[i]);
  ctx.closePath();
  ctx.fillStyle = `rgba(2, 10, 14, ${shadowAlpha.toFixed(3)})`;
  ctx.filter = "blur(6px)";
  ctx.fill();
  ctx.filter = "none";
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.62 + effDepth * 0.38;

  // 2. Translucent Pectoral & Pelvic Fins
  const drawFinPair = (nodeIdx: number, reach: number, width: number, sweepBack: number) => {
    const cx = spineX[nodeIdx];
    const cy = spineY[nodeIdx];
    const px = perpX[nodeIdx];
    const py = perpY[nodeIdx];
    const fx = py; // forward tangent
    const fy = -px;
    const hw = koiBodyHalfWidth(nodeIdx / (N - 1)) * L * 0.75;
    const flutter = Math.sin(fish.phase * 1.15 - nodeIdx * 0.7) * 0.14;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + px * hw * side, cy + py * hw * side);
      const baseAngle = Math.atan2(py * side, px * side) - side * (sweepBack + flutter * side);
      ctx.rotate(baseAngle);
      ctx.beginPath();
      ctx.ellipse(reach * 0.55, 0, reach * 0.62 * fish.flare, width, 0, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, 2, reach * 0.4, 0, reach * 1.15);
      grad.addColorStop(0, "rgba(255, 250, 242, 0.78)");
      grad.addColorStop(0.65, "rgba(255, 245, 232, 0.34)");
      grad.addColorStop(1, "rgba(255, 245, 232, 0.04)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }
    void fx;
    void fy;
  };

  drawFinPair(2, L * 0.16, L * 0.062, 0.55);
  drawFinPair(5, L * 0.095, L * 0.036, 0.62);

  // 3. Flowing Forked Caudal Tail Fin
  const tailBaseX = spineX[N - 2];
  const tailBaseY = spineY[N - 2];
  const tailTipX = spineX[N - 1];
  const tailTipY = spineY[N - 1];
  const tailDx = tailTipX - tailBaseX;
  const tailDy = tailTipY - tailBaseY;
  const tailLen = Math.hypot(tailDx, tailDy) || 1;
  const tux = tailDx / tailLen;
  const tuy = tailDy / tailLen;
  const tpx = -tuy;
  const tpy = tux;
  const wag = Math.sin(fish.phase - 4.7) * L * 0.06;
  const tailReach = L * 0.24 * fish.flare;
  const tailSpread = L * 0.135 * fish.flare;

  ctx.beginPath();
  ctx.moveTo(tailBaseX + tpx * L * 0.025, tailBaseY + tpy * L * 0.025);
  ctx.quadraticCurveTo(
    tailTipX + tux * tailReach * 0.45 + tpx * (tailSpread * 0.8 + wag),
    tailTipY + tuy * tailReach * 0.45 + tpy * (tailSpread * 0.8 + wag),
    tailTipX + tux * tailReach + tpx * (tailSpread + wag),
    tailTipY + tuy * tailReach + tpy * (tailSpread + wag)
  );
  ctx.quadraticCurveTo(
    tailTipX + tux * tailReach * 0.52 + tpx * wag * 0.5,
    tailTipY + tuy * tailReach * 0.52 + tpy * wag * 0.5,
    tailTipX + tux * tailReach - tpx * (tailSpread - wag),
    tailTipY + tuy * tailReach - tpy * (tailSpread - wag)
  );
  ctx.quadraticCurveTo(
    tailTipX + tux * tailReach * 0.45 - tpx * (tailSpread * 0.8 - wag),
    tailTipY + tuy * tailReach * 0.45 - tpy * (tailSpread * 0.8 - wag),
    tailBaseX - tpx * L * 0.025,
    tailBaseY - tpy * L * 0.025
  );
  ctx.closePath();
  const tailGrad = ctx.createLinearGradient(
    tailBaseX,
    tailBaseY,
    tailTipX + tux * tailReach,
    tailTipY + tuy * tailReach
  );
  tailGrad.addColorStop(0, "rgba(255, 250, 242, 0.82)");
  tailGrad.addColorStop(0.55, "rgba(255, 244, 232, 0.36)");
  tailGrad.addColorStop(1, "rgba(255, 244, 232, 0.05)");
  ctx.fillStyle = tailGrad;
  ctx.fill();

  // 4. Sculpted Organic Koi Body Path (Clipped for Crisp Nishikigoi Markings)
  const buildBodyPath = () => {
    ctx.beginPath();
    // Smooth rounded carp snout (zero pointed beak)
    const headAngle = Math.atan2(spineY[0] - spineY[1], spineX[0] - spineX[1]);
    const snoutCtrlX = spineX[0] + Math.cos(headAngle) * L * 0.048;
    const snoutCtrlY = spineY[0] + Math.sin(headAngle) * L * 0.048;
    ctx.moveTo(rightX[1], rightY[1]);
    ctx.bezierCurveTo(
      rightX[0] + Math.cos(headAngle) * L * 0.032,
      rightY[0] + Math.sin(headAngle) * L * 0.032,
      snoutCtrlX - perpX[0] * L * 0.04,
      snoutCtrlY - perpY[0] * L * 0.04,
      snoutCtrlX,
      snoutCtrlY
    );
    ctx.bezierCurveTo(
      snoutCtrlX + perpX[0] * L * 0.04,
      snoutCtrlY + perpY[0] * L * 0.04,
      leftX[0] + Math.cos(headAngle) * L * 0.032,
      leftY[0] + Math.sin(headAngle) * L * 0.032,
      leftX[1],
      leftY[1]
    );
    for (let i = 1; i < N - 1; i++) {
      const mx = (leftX[i] + leftX[i + 1]) * 0.5;
      const my = (leftY[i] + leftY[i + 1]) * 0.5;
      ctx.quadraticCurveTo(leftX[i], leftY[i], mx, my);
    }
    ctx.lineTo(spineX[N - 1], spineY[N - 1]);
    for (let i = N - 1; i > 1; i--) {
      const mx = (rightX[i] + rightX[i - 1]) * 0.5;
      const my = (rightY[i] + rightY[i - 1]) * 0.5;
      ctx.quadraticCurveTo(rightX[i], rightY[i], mx, my);
    }
    ctx.closePath();
  };

  ctx.save();
  buildBodyPath();
  ctx.fillStyle = fish.baseHex;
  ctx.fill();
  ctx.clip();

  // Subtle dorsal 3D shading gradient across body
  const bodyGrad = ctx.createLinearGradient(leftX[2], leftY[2], rightX[2], rightY[2]);
  bodyGrad.addColorStop(0, "rgba(255,255,255,0.22)");
  bodyGrad.addColorStop(0.45, "rgba(255,255,255,0.06)");
  bodyGrad.addColorStop(1, "rgba(12,24,30,0.28)");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(
    spineX[3] - L * 0.85,
    spineY[3] - L * 0.85,
    L * 1.7,
    L * 1.7
  );

  // Paint Nishikigoi organic markings along spine coordinates
  const paintPatches = (patches: KoiPatch[], color: string) => {
    ctx.fillStyle = color;
    for (const m of patches) {
      const fIdx = clamp(m.s * (N - 1), 0, N - 1.01);
      const i0 = Math.floor(fIdx);
      const frac = fIdx - i0;
      const cx = lerp(spineX[i0], spineX[i0 + 1], frac) + lerp(perpX[i0], perpX[i0 + 1], frac) * m.v * L;
      const cy = lerp(spineY[i0], spineY[i0 + 1], frac) + lerp(perpY[i0], perpY[i0 + 1], frac) * m.v * L;
      const ang = Math.atan2(spineY[i0] - spineY[i0 + 1], spineX[i0] - spineX[i0 + 1]);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, m.rs * L * 1.15, m.rv * L * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  paintPatches(fish.marks.red, fish.accentHex);
  paintPatches(fish.marks.black, fish.sumiHex);

  // Specular wet dorsal ridge highlight
  ctx.beginPath();
  ctx.moveTo(spineX[1], spineY[1]);
  for (let i = 2; i < N - 2; i++) ctx.lineTo(spineX[i], spineY[i]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = Math.max(2, L * 0.022);
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore(); // end body clip

  // 5. Expressive Eyes & Delicate Snout Barbels
  const eyeIdx = 1;
  const ex0 = lerp(spineX[0], spineX[eyeIdx], 0.65);
  const ey0 = lerp(spineY[0], spineY[eyeIdx], 0.65);
  const eOff = koiBodyHalfWidth(0.08) * L * 0.72;
  const eRad = Math.max(2.1, L * 0.018);
  for (const side of [-1, 1]) {
    const ex = ex0 + perpX[0] * eOff * side;
    const ey = ey0 + perpY[0] * eOff * side;
    ctx.beginPath();
    ctx.arc(ex, ey, eRad, 0, Math.PI * 2);
    ctx.fillStyle = "#121519";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - eRad * 0.25, ey - eRad * 0.25, eRad * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fill();
  }

  // Subtle dorsal fin ribbon
  ctx.beginPath();
  ctx.moveTo(spineX[2], spineY[2]);
  for (let i = 3; i <= 6; i++) {
    const finSway = Math.sin(fish.phase - i * 0.7 + time * 1.2) * L * 0.018;
    ctx.lineTo(spineX[i] + perpX[i] * finSway, spineY[i] + perpY[i] * finSway);
  }
  ctx.strokeStyle = "rgba(255, 252, 245, 0.55)";
  ctx.lineWidth = Math.max(1.8, L * 0.014);
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

function drawCatPaw(ctx: CanvasRenderingContext2D, paw: CatPawEvent, vw: number, vh: number) {
  const u = clamp(paw.age / paw.duration, 0, 1);
  // Reach in -> dip -> double tug -> flick away
  let backDist = 0;
  let alpha = 1;
  let squash = 1;
  if (u < 0.2) {
    const k = sstep(0, 0.2, u);
    backDist = lerp(Math.max(vw, vh) * 0.42, -10, k);
    alpha = sstep(0, 0.08, u);
  } else if (u < 0.58) {
    const tug = Math.sin(((u - 0.2) / 0.38) * Math.PI * 2);
    backDist = lerp(-6, 36, (u - 0.2) / 0.38) + tug * 10;
    squash = 1 + tug * 0.08;
  } else {
    const k = sstep(0.58, 1, u);
    backDist = lerp(36, Math.max(vw, vh) * 0.48, k * k);
    alpha = 1 - sstep(0.8, 1, u);
  }

  const dx = Math.cos(paw.edgeAngle);
  const dy = Math.sin(paw.edgeAngle);
  const px = paw.x - dx * backDist;
  const py = paw.y - dy * backDist;
  const pawR = clamp(Math.min(vw, vh) * 0.044, 24, 42);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(px, py);
  ctx.rotate(paw.edgeAngle);
  ctx.scale(squash, 1 / squash);

  // Soft water drop shadow under paw
  ctx.save();
  ctx.translate(10, 16);
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.filter = "blur(8px)";
  ctx.beginPath();
  ctx.roundRect(-pawR * 7.5, -pawR * 0.85, pawR * 7.6, pawR * 1.7, pawR * 0.85);
  ctx.fill();
  ctx.filter = "none";
  ctx.restore();

  // Velvety obsidian cat forearm + rounded paw hand
  const furGrad = ctx.createLinearGradient(0, -pawR, 0, pawR);
  furGrad.addColorStop(0, "#24252a");
  furGrad.addColorStop(0.55, "#141519");
  furGrad.addColorStop(1, "#090a0d");
  ctx.fillStyle = furGrad;

  ctx.beginPath();
  ctx.roundRect(-pawR * 8, -pawR * 0.82, pawR * 8.1, pawR * 1.64, pawR * 0.82);
  ctx.fill();

  // Four cute rounded toe beans at the tip
  const toeAngles = [-0.92, -0.32, 0.32, 0.92];
  for (const ta of toeAngles) {
    const tx = Math.cos(ta) * pawR * 0.78;
    const ty = Math.sin(ta) * pawR * 0.78;
    ctx.beginPath();
    ctx.arc(tx, ty, pawR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    // Subtle pink-charcoal pad highlight
    ctx.beginPath();
    ctx.arc(tx + pawR * 0.06, ty, pawR * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(210, 160, 165, 0.24)";
    ctx.fill();
    ctx.fillStyle = furGrad;
  }

  ctx.restore();
}

function drawSurfaceLayer(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  time: number,
  pads: LilyPad[],
  petals: SakuraPetal[],
  pellets: FoodPellet[],
  wave: WaveField2D,
  showLilyPads: boolean
) {
  ctx.clearRect(0, 0, vw, vh);
  const scale = clamp(Math.min(vw, vh) / 860, 0.62, 1.15);

  // 1. Floating Food Pellets
  for (const p of pellets) {
    if (p.eaten) continue;
    const fade = 1 - sstep(p.life - 2.2, p.life, p.age);
    if (fade <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = fade;
    // Soft halo ring
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6.5 + Math.sin(time * 5 + p.id) * 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255, 245, 224, 0.32)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Pellet body
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = "#d99b52";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x - 1, p.y - 1, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 248, 232, 0.8)";
    ctx.fill();
    ctx.restore();
  }

  if (!showLilyPads) return;

  // 2. Floating Lily Pads + Blooming Lotus Blossoms (koi swim gracefully UNDERNEATH!)
  for (const pad of pads) {
    const bob = wave.sampleHeight(pad.nx, pad.ny);
    const x = pad.nx * vw + Math.sin(time * 0.45 + pad.driftPhase) * 6 + bob * 5;
    const y = pad.ny * vh + Math.cos(time * 0.38 + pad.driftPhase) * 5 + bob * 5;
    const r = pad.radius * scale * (1 + bob * 0.035);
    const rot = pad.angle + Math.sin(time * 0.3 + pad.driftPhase) * 0.07 + bob * 0.14;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Underwater drop shadow
    ctx.save();
    ctx.translate(10, 14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, pad.notch * 0.5, Math.PI * 2 - pad.notch * 0.5);
    ctx.closePath();
    ctx.fillStyle = "rgba(2, 10, 12, 0.38)";
    ctx.filter = "blur(7px)";
    ctx.fill();
    ctx.filter = "none";
    ctx.restore();

    // Rich botanical lily pad surface
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, pad.notch * 0.5, Math.PI * 2 - pad.notch * 0.5);
    ctx.closePath();
    const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
    const gBase = Math.round(112 + pad.hueShift);
    grad.addColorStop(0, `rgb(78, ${gBase + 22}, 84)`);
    grad.addColorStop(0.7, `rgb(48, ${gBase}, 62)`);
    grad.addColorStop(1, `rgb(30, ${gBase - 26}, 44)`);
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle rim highlight & radial veins
    ctx.strokeStyle = "rgba(182, 224, 168, 0.24)";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.strokeStyle = "rgba(196, 232, 178, 0.18)";
    ctx.lineWidth = 1;
    const veins = 9;
    for (let v = 0; v < veins; v++) {
      const va = pad.notch * 0.65 + (v / (veins - 1)) * (Math.PI * 2 - pad.notch * 1.3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(va) * r * 0.88, Math.sin(va) * r * 0.88);
      ctx.stroke();
    }

    // Optional Blooming Lotus Flower
    if (pad.hasLotus) {
      const fR = r * 0.38;
      ctx.save();
      ctx.translate(-r * 0.15, -r * 0.1);
      for (let ring = 0; ring < 2; ring++) {
        const count = ring === 0 ? 8 : 6;
        const pLen = ring === 0 ? fR : fR * 0.66;
        const pW = ring === 0 ? fR * 0.34 : fR * 0.26;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + ring * 0.4;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(pLen * 0.55, 0, pLen * 0.6, pW, 0, 0, Math.PI * 2);
          ctx.fillStyle = ring === 0 ? pad.lotusTint : "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "rgba(220, 130, 150, 0.32)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.beginPath();
      ctx.arc(0, 0, fR * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = "#f2b84b";
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // 3. Drifting Sakura Blossom Petals
  for (const pt of petals) {
    const x = pt.nx * vw;
    const y = pt.ny * vh;
    const s = pt.size * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pt.angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.58, 0, 0, Math.PI * 2);
    ctx.fillStyle = pt.tint;
    ctx.fill();
    ctx.restore();
  }
}

function drawWordmarkMask(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  overlayMode: KoiOverlayMode,
  title: string,
  subtitle: string
) {
  ctx.clearRect(0, 0, vw, vh);
  if (overlayMode === "none") return;

  let mainText = (title || "WUI STUDIO").trim();
  let subText = (subtitle || "").trim();
  let dateText = "";

  if (overlayMode === "clock") {
    const now = new Date();
    mainText = now.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    subText = now.toLocaleDateString("en-GB", { weekday: "long" });
    dateText = now
      .toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
      .toUpperCase();
  }

  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const serifStack = `"Instrument Serif", "Playfair Display", Georgia, "Times New Roman", serif`;
  const monoStack = `"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;

  const maxMainW = vw * 0.78;
  let mainSize = clamp(
    Math.round(Math.min(vw * (overlayMode === "clock" ? 0.165 : 0.115), vh * 0.24)),
    48,
    188
  );
  ctx.font = `700 ${mainSize}px ${serifStack}`;
  const measured = ctx.measureText(mainText).width;
  if (measured > maxMainW && measured > 0) {
    mainSize = Math.max(36, Math.floor(mainSize * (maxMainW / measured)));
    ctx.font = `700 ${mainSize}px ${serifStack}`;
  }

  const centerY = vh * 0.47;
  ctx.fillText(mainText, vw * 0.5, centerY);

  if (subText) {
    const subSize = clamp(Math.round(mainSize * (overlayMode === "clock" ? 0.38 : 0.3)), 22, 60);
    ctx.font = `600 italic ${subSize}px ${serifStack}`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(subText, vw * 0.5, centerY + mainSize * 0.64);
  }

  if (dateText) {
    const dateSize = clamp(Math.round(vw * 0.013), 13, 18);
    ctx.font = `700 ${dateSize}px ${monoStack}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText(dateText, vw * 0.5, centerY + mainSize * 1.04);
  }

  ctx.restore();
}

function createAsciiAtlasTexture(): THREE.CanvasTexture {
  const glyphs = " .:-=+*#%@";
  const count = glyphs.length;
  const cell = 64;
  const canvas = document.createElement("canvas");
  canvas.width = count * cell;
  canvas.height = cell;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 46px "Geist Mono", ui-monospace, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < count; i++) {
    ctx.fillText(glyphs[i], i * cell + cell * 0.5, cell * 0.53);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 7. UNIFIED 5-MODE GLSL POST-PROCESS SHADER + RADIAL RIPPLE TRANSITION
// ============================================================================

const KOI_VERT_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const KOI_FRAG_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uUnderwater;
  uniform sampler2D uSurface;
  uniform sampler2D uWordmark;
  uniform sampler2D uWave;
  uniform sampler2D uAsciiAtlas;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform int uPrevMode;
  uniform int uNextMode;
  uniform float uTransProgress;
  uniform vec2 uTransOrigin;
  uniform float uCellScale;
  uniform float uIsDark;

  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  uniform vec3 uCausticRgb;
  uniform vec3 uInkPaper;
  uniform vec3 uInkCharcoal;
  uniform vec3 uDitherBg;
  uniform vec3 uDitherInk;
  uniform vec3 uDitherAccent;
  uniform vec3 uBlueprintBg;
  uniform vec3 uBlueprintLine;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float causticPattern(vec2 uv, float t) {
    vec2 p1 = uv * vec2(10.5, 6.2) + vec2(t * 0.22, -t * 0.14);
    vec2 p2 = uv * vec2(8.8, 7.6) + vec2(-t * 0.18, t * 0.20);
    float n1 = vnoise(p1);
    float n2 = vnoise(p2);
    float net = 1.0 - clamp(abs(n1 - n2) * 5.2, 0.0, 1.0);
    return pow(net, 2.2);
  }

  float bayer4(vec2 pos) {
    int x = int(mod(pos.x, 4.0));
    int y = int(mod(pos.y, 4.0));
    int idx = y * 4 + x;
    if (idx == 0) return 0.0 / 16.0;
    if (idx == 1) return 8.0 / 16.0;
    if (idx == 2) return 2.0 / 16.0;
    if (idx == 3) return 10.0 / 16.0;
    if (idx == 4) return 12.0 / 16.0;
    if (idx == 5) return 4.0 / 16.0;
    if (idx == 6) return 14.0 / 16.0;
    if (idx == 7) return 6.0 / 16.0;
    if (idx == 8) return 3.0 / 16.0;
    if (idx == 9) return 11.0 / 16.0;
    if (idx == 10) return 1.0 / 16.0;
    if (idx == 11) return 9.0 / 16.0;
    if (idx == 12) return 15.0 / 16.0;
    if (idx == 13) return 7.0 / 16.0;
    if (idx == 14) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  float bayer8(vec2 pos) {
    vec2 lo = mod(pos, 4.0);
    vec2 hi = floor(mod(pos, 8.0) / 4.0);
    float b4 = bayer4(lo);
    float quad = (hi.y * 2.0 + hi.x);
    float qVal = (quad < 0.5) ? 0.0 : (quad < 1.5 ? 2.0 : (quad < 2.5 ? 3.0 : 1.0));
    return (b4 * 16.0 * 4.0 + qVal) / 64.0;
  }

  float sampleAsciiGlyph(int glyphIdx, vec2 localUv) {
    float idx = clamp(float(glyphIdx), 0.0, 9.0);
    vec2 atlasUv = vec2((idx + clamp(localUv.x, 0.02, 0.98)) / 10.0, clamp(localUv.y, 0.02, 0.98));
    return texture2D(uAsciiAtlas, atlasUv).r;
  }

  // Base refracted glass pond sample shared across all 5 styles
  void sampleLivingPond(
    vec2 uv,
    out vec3 outColor,
    out vec4 outKoi,
    out vec4 outSurf,
    out float outWaveH,
    out vec2 outWaveN,
    out float outCaustic,
    out float outWord
  ) {
    vec4 wData = texture2D(uWave, uv);
    vec2 wn = (wData.rg - 0.5) * 2.0;
    float wh = (wData.b - 0.5) * 2.6;
    float wake = wData.a;

    vec2 refrUv = clamp(uv + wn * 0.026, vec2(0.002), vec2(0.998));
    vec4 under = texture2D(uUnderwater, refrUv);
    vec4 surf = texture2D(uSurface, clamp(uv + wn * 0.004, vec2(0.0), vec2(1.0)));
    float word = texture2D(uWordmark, clamp(uv + wn * 0.007, vec2(0.0), vec2(1.0))).a;

    // Radial pond floor depth gradient
    float radial = length((uv - 0.5) * vec2(1.15, 1.0));
    vec3 pondBed = mix(uWaterShallow, uWaterDeep, smoothstep(0.05, 0.85, radial));

    // Dual-field animated floor caustics modulated by waves
    float caus = causticPattern(refrUv + wn * 0.06, uTime);
    pondBed += uCausticRgb * caus * (uIsDark > 0.5 ? 0.14 : 0.09);

    // Composite swimming koi & river pebbles inside water
    vec3 col = mix(pondBed, under.rgb, under.a);

    // Subtle refracted caustic shimmer across koi backs
    col += uCausticRgb * caus * under.a * 0.085;

    // Composite floating lily pads, lotus blossoms, petals & pellets ABOVE water
    col = mix(col, surf.rgb, surf.a);

    // Specular sunlit glints & wake foam on wave crests
    vec3 lightDir = normalize(vec3(-0.45, -0.55, 1.0));
    vec3 surfN = normalize(vec3(wn * 1.45, 1.0));
    float spec = pow(max(dot(surfN, lightDir), 0.0), 26.0);
    float rimGlint = smoothstep(0.18, 0.85, length(wn));
    col += uCausticRgb * (spec * 0.42 + rimGlint * 0.22 + wake * 0.09) * (1.0 - surf.a * 0.75);

    outColor = col;
    outKoi = under;
    outSurf = surf;
    outWaveH = wh;
    outWaveN = wn;
    outCaustic = caus;
    outWord = word;
  }

  // MODE 0: Living Glass Water (koipond-demo signature)
  vec3 renderWaterMode(vec2 uv) {
    vec3 col;
    vec4 koi, surf;
    float wh, caus, word;
    vec2 wn;
    sampleLivingPond(uv, col, koi, surf, wh, wn, caus, word);

    // Translucent water-surface wordmark with warm sub-surface koi color-bleed
    if (word > 0.01) {
      vec3 textBase = uIsDark > 0.5 ? vec3(0.95, 0.97, 0.96) : vec3(0.1, 0.14, 0.16);
      vec3 koiGlow = mix(textBase, koi.rgb * 1.18 + 0.15, koi.a * 0.65);
      col = mix(col, koiGlow, word * 0.82);
    }

    // Subtle cinematic edge vignette
    float vig = smoothstep(1.12, 0.35, length((uv - 0.5) * vec2(1.1, 1.0)));
    col *= mix(0.86, 1.0, vig);
    return col;
  }

  // MODE 1: Hybrid Pixel-Mosaic + ASCII Glyphs (pursurer/ascii-koi signature)
  vec3 renderAsciiMode(vec2 uv) {
    float cellPx = clamp(floor(11.0 * uCellScale), 7.0, 20.0);
    vec2 cellSize = vec2(cellPx, cellPx * 1.24);
    vec2 px = uv * uResolution;
    vec2 cellId = floor(px / cellSize);
    vec2 cellCenterUv = (cellId + 0.5) * cellSize / uResolution;
    vec2 localUv = fract(px / cellSize);

    vec3 col;
    vec4 koi, surf;
    float wh, caus, word;
    vec2 wn;
    sampleLivingPond(cellCenterUv, col, koi, surf, wh, wn, caus, word);

    vec3 bg = mix(uWaterDeep * 0.82, uWaterShallow * 0.72, 0.45);
    float waveMag = clamp(length(wn) * 1.45 + abs(wh) * 0.55, 0.0, 1.0);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));

    // Ambient caustic + wave ASCII glyphs on open water
    float waterSignal = clamp(caus * 0.55 + waveMag * 0.95, 0.0, 1.0);
    int wGlyph = int(clamp(floor(waterSignal * 5.0), 0.0, 5.0));
    float wMask = sampleAsciiGlyph(wGlyph, localUv);
    vec3 outCol = mix(bg, mix(bg, uCausticRgb, 0.52), wMask * (0.28 + waveMag * 0.65));

    // Hybrid Mosaic-Tile + ASCII Shading for Koi & Lily Pads
    float entityA = max(koi.a, surf.a);
    vec3 entityCol = surf.a > 0.25 ? surf.rgb : koi.rgb;
    if (entityA > 0.15) {
      // Crisp pixel-mosaic body tile with hairline grid seam
      float seam = step(0.08, localUv.x) * step(localUv.x, 0.92) * step(0.08, localUv.y) * step(localUv.y, 0.92);
      int kGlyph = int(clamp(floor((1.0 - luma * 0.65) * 7.0) + 1.0, 1.0, 8.0));
      float gMask = sampleAsciiGlyph(kGlyph, localUv);
      vec3 tileFill = mix(bg, entityCol * (0.85 + 0.15 * seam), smoothstep(0.15, 0.55, entityA));
      // Translucent ASCII fin/edge glyph texture
      vec3 glyphTint = entityCol * 1.25 + 0.1;
      vec3 mosaic = mix(tileFill, mix(tileFill * 0.78, glyphTint, 0.55), gMask * 0.36);
      outCol = mix(outCol, mosaic, smoothstep(0.15, 0.45, entityA));
    }

    // Floating ASCII Serif Wordmark sampled on a finer character sub-grid for crisp weekday/subtitle clarity
    vec2 textCellSize = vec2(max(5.0, floor(cellPx * 0.58)), max(6.0, floor(cellPx * 0.72)));
    vec2 tCellId = floor(px / textCellSize);
    vec2 tCenterUv = (tCellId + 0.5) * textCellSize / uResolution;
    vec2 tLocalUv = fract(px / textCellSize);
    float fineWord = texture2D(uWordmark, tCenterUv).a;
    if (fineWord > 0.12) {
      int tGlyph = int(clamp(floor(fineWord * 5.0) + 4.0, 4.0, 9.0));
      float tMask = sampleAsciiGlyph(tGlyph, tLocalUv);
      vec3 baseInk = uIsDark > 0.5 ? vec3(0.93, 0.96, 0.95) : vec3(0.1, 0.12, 0.14);
      vec3 bledInk = mix(baseInk, koi.rgb * 1.3 + 0.12, koi.a * 0.78);
      vec3 letterTile = mix(outCol * 0.5, bledInk, 0.36 + 0.64 * tMask);
      outCol = mix(outCol, letterTile, smoothstep(0.12, 0.45, fineWord));
    }

    return outCol;
  }

  // MODE 2: Sumi-e Japanese Ink Wash on Textured Washi Rice Paper
  vec3 renderSumiInkMode(vec2 uv) {
    vec3 col;
    vec4 koi, surf;
    float wh, caus, word;
    vec2 wn;
    sampleLivingPond(uv, col, koi, surf, wh, wn, caus, word);

    // Washi rice-paper fiber grain
    float fiber = vnoise(uv * vec2(120.0, 42.0)) * 0.55 + vnoise(uv * vec2(28.0, 140.0)) * 0.45;
    vec3 paper = uInkPaper * (0.955 + fiber * 0.065);

    // Sobel edge ink bleed detection on koi + surface
    vec2 texel = 2.0 / uResolution;
    float aL = max(texture2D(uUnderwater, uv - vec2(texel.x, 0.0)).a, texture2D(uSurface, uv - vec2(texel.x, 0.0)).a);
    float aR = max(texture2D(uUnderwater, uv + vec2(texel.x, 0.0)).a, texture2D(uSurface, uv + vec2(texel.x, 0.0)).a);
    float aU = max(texture2D(uUnderwater, uv - vec2(0.0, texel.y)).a, texture2D(uSurface, uv - vec2(0.0, texel.y)).a);
    float aD = max(texture2D(uUnderwater, uv + vec2(0.0, texel.y)).a, texture2D(uSurface, uv + vec2(0.0, texel.y)).a);
    float edge = clamp(length(vec2(aR - aL, aD - aU)) * 2.2, 0.0, 1.0);

    // Concentric ink-brush water ripples
    float rippleRing = smoothstep(0.08, 0.42, abs(wh) * 1.4 + length(wn) * 0.75);
    vec3 outCol = mix(paper, mix(paper, uInkCharcoal, 0.24), rippleRing * 0.55);

    // Quantized Sumi-e ink-wash koi with Selective Vermilion Hanko Red!
    float entA = max(koi.a, surf.a);
    vec3 entRgb = surf.a > 0.25 ? surf.rgb : koi.rgb;
    if (entA > 0.04) {
      float redness = clamp((entRgb.r - max(entRgb.g, entRgb.b)) * 2.3, 0.0, 1.0);
      float goldness = clamp((entRgb.r * 0.6 + entRgb.g * 0.5 - entRgb.b) * 1.4, 0.0, 1.0);
      float luma = dot(entRgb, vec3(0.299, 0.587, 0.114));
      float washBand = floor(luma * 4.0 + fiber * 0.35) / 4.0;
      vec3 sumiBody = mix(uInkCharcoal, mix(paper, uInkCharcoal, 0.32), washBand);
      vec3 vermilion = vec3(0.84, 0.20, 0.14);
      vec3 ochre = vec3(0.82, 0.58, 0.22);
      vec3 painted = mix(sumiBody, ochre, goldness * 0.48 * (1.0 - surf.a));
      painted = mix(painted, vermilion, smoothstep(0.18, 0.55, redness));
      // Wet calligraphy ink outline
      painted = mix(painted, uInkCharcoal, edge * 0.78);
      outCol = mix(outCol, painted, smoothstep(0.04, 0.42, entA));
    }

    // Calligraphy woodblock wordmark
    if (word > 0.02) {
      vec3 wInk = mix(uInkCharcoal, vec3(0.82, 0.19, 0.13), clamp((koi.r - koi.g) * 2.0, 0.0, 1.0) * koi.a * 0.8);
      outCol = mix(outCol, wInk, smoothstep(0.05, 0.65, word) * 0.9);
    }

    return outCol;
  }

  // MODE 3: Editorial 8x8 Ordered Bayer Dither / Risograph Print
  vec3 renderDitherMode(vec2 uv) {
    float dotPx = clamp(floor(2.6 * uCellScale), 2.0, 6.0);
    vec2 cell = floor((uv * uResolution) / dotPx);
    vec2 sampleUv = (cell + 0.5) * dotPx / uResolution;

    vec3 col;
    vec4 koi, surf;
    float wh, caus, word;
    vec2 wn;
    sampleLivingPond(sampleUv, col, koi, surf, wh, wn, caus, word);

    float thresh = bayer8(cell);
    float waveTone = clamp(caus * 0.26 + length(wn) * 0.75 + abs(wh) * 0.45, 0.0, 1.0);
    float entA = max(koi.a, surf.a);
    vec3 entRgb = surf.a > 0.25 ? surf.rgb : koi.rgb;

    float redness = clamp((entRgb.r - max(entRgb.g, entRgb.b)) * 2.1, 0.0, 1.0) * entA;
    float darkness = clamp(0.12 + waveTone * 0.42 + entA * (1.0 - dot(entRgb, vec3(0.299, 0.587, 0.114)) * 0.58), 0.0, 1.0);

    vec3 outCol = uDitherBg;
    if (redness > 0.24 && (redness + 0.28) > thresh) {
      outCol = uDitherAccent;
    } else if (darkness > thresh) {
      outCol = uDitherInk;
    }

    if (word > 0.15) {
      vec3 wordInk = redness > 0.25 ? uDitherAccent : uDitherInk;
      if (word > thresh * 0.65) outCol = wordInk;
    }

    return outCol;
  }

  // MODE 4: Prussian Cyanotype / Archival Blueprint Contour
  vec3 renderBlueprintMode(vec2 uv) {
    vec3 col;
    vec4 koi, surf;
    float wh, caus, word;
    vec2 wn;
    sampleLivingPond(uv, col, koi, surf, wh, wn, caus, word);

    // Fine 48px architectural drafting grid
    vec2 gridPx = mod(uv * uResolution, 48.0);
    float gridLine = step(gridPx.x, 1.0) + step(gridPx.y, 1.0);
    vec3 outCol = mix(uBlueprintBg, uBlueprintLine, clamp(gridLine, 0.0, 1.0) * 0.14);

    // Topographic wave isolines
    float topo = abs(fract(wh * 4.5 + caus * 1.4) - 0.5);
    float isoLine = 1.0 - smoothstep(0.02, 0.09, topo);
    outCol += uBlueprintLine * isoLine * (0.14 + length(wn) * 0.55);

    // Edge-detected wireframe koi & lily pad contours
    vec2 texel = 1.6 / uResolution;
    float aC = max(koi.a, surf.a);
    float aL = max(texture2D(uUnderwater, uv - vec2(texel.x, 0.0)).a, texture2D(uSurface, uv - vec2(texel.x, 0.0)).a);
    float aR = max(texture2D(uUnderwater, uv + vec2(texel.x, 0.0)).a, texture2D(uSurface, uv + vec2(texel.x, 0.0)).a);
    float aU = max(texture2D(uUnderwater, uv - vec2(0.0, texel.y)).a, texture2D(uSurface, uv - vec2(0.0, texel.y)).a);
    float aD = max(texture2D(uUnderwater, uv + vec2(0.0, texel.y)).a, texture2D(uSurface, uv + vec2(0.0, texel.y)).a);
    float edge = clamp(length(vec2(aR - aL, aD - aU)) * 2.8, 0.0, 1.0);

    // Translucent cyanotype body fill + luminous contour
    outCol = mix(outCol, mix(uBlueprintBg, uBlueprintLine, 0.42), aC * 0.58);
    outCol += vec3(0.88, 0.97, 1.0) * edge * 0.92;

    if (word > 0.04) {
      outCol = mix(outCol, vec3(0.92, 0.97, 1.0), smoothstep(0.05, 0.65, word) * 0.92);
    }

    return outCol;
  }

  vec3 evalMode(int mode, vec2 uv) {
    if (mode == 0) return renderWaterMode(uv);
    if (mode == 1) return renderAsciiMode(uv);
    if (mode == 2) return renderSumiInkMode(uv);
    if (mode == 3) return renderDitherMode(uv);
    return renderBlueprintMode(uv);
  }

  void main() {
    if (uTransProgress >= 0.999 || uPrevMode == uNextMode) {
      gl_FragColor = vec4(evalMode(uNextMode, vUv), 1.0);
      return;
    }

    // Expanding radial water-ripple wipe between render styles
    vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
    float dist = length((vUv - uTransOrigin) * aspect);
    float maxDist = length(aspect) + 0.15;
    float radius = uTransProgress * maxDist;
    float edgeW = 0.055;
    float mask = 1.0 - smoothstep(radius - edgeW, radius + 0.01, dist);

    vec3 prevCol = evalMode(uPrevMode, vUv);
    vec3 nextCol = evalMode(uNextMode, vUv);
    vec3 col = mix(prevCol, nextCol, mask);

    // Shimmering wavefront ring on the transition boundary
    float ring = exp(-pow((dist - radius) / 0.022, 2.0)) * sin(uTransProgress * 3.14159);
    col += uCausticRgb * ring * 0.48;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const MODE_TO_INT: Record<KoiRenderMode, number> = {
  water: 0,
  ascii: 1,
  "sumi-ink": 2,
  dither: 3,
  blueprint: 4,
};

const RENDER_MODE_OPTIONS: { id: KoiRenderMode; label: string; keyHint: string }[] = [
  { id: "water", label: "Water", keyHint: "1" },
  { id: "ascii", label: "ASCII", keyHint: "2" },
  { id: "sumi-ink", label: "Sumi-e", keyHint: "3" },
  { id: "dither", label: "Dither", keyHint: "4" },
  { id: "blueprint", label: "Blueprint", keyHint: "5" },
];

const OVERLAY_MODE_OPTIONS: { id: KoiOverlayMode; label: string }[] = [
  { id: "wordmark", label: "Wordmark" },
  { id: "clock", label: "Clock" },
  { id: "none", label: "Pure" },
];

// ============================================================================
// 8. MAIN REACT COMPONENT — HERO KOI SANCTUARY
// ============================================================================

export function HeroKoiSanctuary({
  renderMode = "water",
  overlayMode = "wordmark",
  title = "WUI STUDIO",
  subtitle = "Still Waters · Interactive Craft",
  koiCount = 10,
  clickAction = "cat-paw",
  lilyPads = true,
  rain = true,
  cellScale = 1.0,
  enableAudio = true,
  showOverlay = true,
  className = "",
}: HeroKoiSanctuaryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  // Interactive local states synchronized with Vault props
  const [activeMode, setActiveMode] = useState<KoiRenderMode>(renderMode);
  const [activeOverlay, setActiveOverlay] = useState<KoiOverlayMode>(overlayMode);
  const [liveTitle, setLiveTitle] = useState(title);
  const [draftTitle, setDraftTitle] = useState(title);
  const [activeClickAction, setActiveClickAction] = useState<KoiClickAction>(clickAction);
  const [showPads, setShowPads] = useState(lilyPads);
  const [rainEnabled, setRainEnabled] = useState(rain);
  const [activeTheme, setActiveTheme] = useState("original");
  const [paused, setPaused] = useState(false);

  // Sync external Vault controls cleanly
  useEffect(() => setActiveMode(renderMode), [renderMode]);
  useEffect(() => setActiveOverlay(overlayMode), [overlayMode]);
  useEffect(() => {
    setLiveTitle(title);
    setDraftTitle(title);
  }, [title]);
  useEffect(() => setActiveClickAction(clickAction), [clickAction]);
  useEffect(() => setShowPads(lilyPads), [lilyPads]);
  useEffect(() => setRainEnabled(rain), [rain]);

  // Debounce live inline wordmark editing
  useEffect(() => {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === liveTitle) return;
    const t = window.setTimeout(() => setLiveTitle(trimmed), 260);
    return () => window.clearTimeout(t);
  }, [draftTitle, liveTitle]);

  // Live refs read by the 60fps WebGL loop with zero remounts
  const audioEnabledRef = useRef(enableAudio);
  audioEnabledRef.current = enableAudio;

  const clickActionRef = useRef(activeClickAction);
  clickActionRef.current = activeClickAction;

  const showPadsRef = useRef(showPads);
  showPadsRef.current = showPads;

  const rainRef = useRef(rainEnabled);
  rainRef.current = rainEnabled;

  const cellScaleRef = useRef(cellScale);
  cellScaleRef.current = cellScale;

  const koiCountRef = useRef(koiCount);
  koiCountRef.current = koiCount;

  const overlayRef = useRef(activeOverlay);
  overlayRef.current = activeOverlay;

  const titleRef = useRef(liveTitle);
  titleRef.current = liveTitle;

  const subtitleRef = useRef(subtitle);
  subtitleRef.current = subtitle;

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const engineRef = useRef<{
    switchMode: (next: KoiRenderMode, originUv?: [number, number]) => void;
    applyTheme: (themeKey: string) => void;
    redrawWordmark: () => void;
    syncKoiCount: (n: number) => void;
    feedCenter: () => void;
    triggerPawDemo: () => void;
  } | null>(null);

  // Watch [data-wui-theme] mutations for instant dual-theme parity
  useEffect(() => {
    const el = containerRef.current;
    const sync = () => {
      const next = resolveKoiTheme(el);
      setActiveTheme(next);
      engineRef.current?.applyTheme(next);
    };
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-wui-theme"],
    });
    let parent = el?.parentElement ?? null;
    while (parent && parent !== document.documentElement) {
      observer.observe(parent, { attributes: true, attributeFilter: ["data-wui-theme"] });
      parent = parent.parentElement;
    }
    return () => observer.disconnect();
  }, []);

  // Main Three.js WebGL2 + 2D Wave PDE + 10-Node Spine Koi Lifecycle
  useEffect(() => {
    const host = canvasHostRef.current;
    const rootEl = containerRef.current;
    if (!host || !rootEl) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = host.clientWidth || 1280;
    let vh = host.clientHeight || 760;

    // 1. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    // 2. Offscreen Layered Canvases (Underwater Koi, Surface Lily Pads/Petals, Wordmark Mask)
    const simScale = 0.85;
    const mkCanvas = () => {
      const c = document.createElement("canvas");
      c.width = Math.max(320, Math.round(vw * simScale));
      c.height = Math.max(200, Math.round(vh * simScale));
      return c;
    };

    const underCanvas = mkCanvas();
    const underCtx = underCanvas.getContext("2d")!;
    const surfCanvas = mkCanvas();
    const surfCtx = surfCanvas.getContext("2d")!;
    const wordCanvas = mkCanvas();
    const wordCtx = wordCanvas.getContext("2d")!;

    const mkTex = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      return t;
    };

    const underTex = mkTex(underCanvas);
    const surfTex = mkTex(surfCanvas);
    const wordTex = mkTex(wordCanvas);
    const asciiAtlasTex = createAsciiAtlasTexture();

    // 3. Real-Time 2D Wave-Equation Heightfield + Koi Simulation + Atmosphere
    const wave = new WaveField2D(192, 108);
    const audio = createPondAudio(audioEnabledRef);
    const { pads, petals, pebbles } = createPondAtmosphere();
    let school = createKoiSchool(clamp(koiCountRef.current, 4, 16), underCanvas.width, underCanvas.height);
    const pellets: FoodPellet[] = [];
    const paws: CatPawEvent[] = [];
    let nextPelletId = 1;

    // 4. Fullscreen GLSL Shader Quad
    const initThemeKey = resolveKoiTheme(rootEl);
    const initTheme = KOI_THEMES[initThemeKey] ?? KOI_THEMES.original;

    const uniforms = {
      uUnderwater: { value: underTex },
      uSurface: { value: surfTex },
      uWordmark: { value: wordTex },
      uWave: { value: wave.texture },
      uAsciiAtlas: { value: asciiAtlasTex },
      uResolution: { value: new THREE.Vector2(vw, vh) },
      uTime: { value: 0 },
      uPrevMode: { value: MODE_TO_INT[activeMode] },
      uNextMode: { value: MODE_TO_INT[activeMode] },
      uTransProgress: { value: 1.0 },
      uTransOrigin: { value: new THREE.Vector2(0.5, 0.5) },
      uCellScale: { value: cellScaleRef.current },
      uIsDark: { value: initTheme.isDark ? 1.0 : 0.0 },
      uWaterDeep: { value: new THREE.Vector3(...initTheme.waterDeep) },
      uWaterShallow: { value: new THREE.Vector3(...initTheme.waterShallow) },
      uCausticRgb: { value: new THREE.Vector3(...initTheme.causticRgb) },
      uInkPaper: { value: new THREE.Vector3(...initTheme.inkPaper) },
      uInkCharcoal: { value: new THREE.Vector3(...initTheme.inkCharcoal) },
      uDitherBg: { value: new THREE.Vector3(...initTheme.ditherBg) },
      uDitherInk: { value: new THREE.Vector3(...initTheme.ditherInk) },
      uDitherAccent: { value: new THREE.Vector3(...initTheme.ditherAccent) },
      uBlueprintBg: { value: new THREE.Vector3(...initTheme.blueprintBg) },
      uBlueprintLine: { value: new THREE.Vector3(...initTheme.blueprintLine) },
    };

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      vertexShader: KOI_VERT_SHADER,
      fragmentShader: KOI_FRAG_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });
    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    scene.add(quadMesh);

    // Helper: redraw wordmark / clock canvas
    let lastClockMinute = "";
    function redrawWordmark() {
      drawWordmarkMask(
        wordCtx,
        wordCanvas.width,
        wordCanvas.height,
        overlayRef.current,
        titleRef.current,
        subtitleRef.current
      );
      wordTex.needsUpdate = true;
    }
    redrawWordmark();

    // Helper: spawn floating food pellets at normalized UV
    function spawnFoodAt(u: number, v: number) {
      audio.unlock();
      const x = u * underCanvas.width;
      const y = v * underCanvas.height;
      const count = 4;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.8;
        const dist = 6 + Math.random() * 24;
        const px = clamp(x + Math.cos(ang) * dist, 24, underCanvas.width - 24);
        const py = clamp(y + Math.sin(ang) * dist, 24, underCanvas.height - 24);
        pellets.push({
          id: nextPelletId++,
          x: px,
          y: py,
          vx: Math.cos(ang) * 8,
          vy: Math.sin(ang) * 8,
          age: 0,
          life: 16 + Math.random() * 4,
          eaten: false,
        });
        wave.drop(px / underCanvas.width, py / underCanvas.height, 2.4, 0.55, 0.4);
      }
      if (pellets.length > 28) pellets.splice(0, pellets.length - 28);
      audio.plop(0.55, 1.35);
    }

    // Helper: summon animated Cat Paw splash from the nearest viewport edge
    function summonCatPawAt(u: number, v: number) {
      audio.unlock();
      const x = u * underCanvas.width;
      const y = v * underCanvas.height;
      const dLeft = u;
      const dRight = 1 - u;
      const dTop = v;
      const dBottom = 1 - v;
      const m = Math.min(dLeft, dRight, dTop, dBottom);
      let edgeAngle = Math.PI * 0.5;
      if (m === dTop) edgeAngle = Math.PI * 0.5 + (0.5 - u) * 0.35;
      else if (m === dBottom) edgeAngle = -Math.PI * 0.5 - (0.5 - u) * 0.35;
      else if (m === dLeft) edgeAngle = (0.5 - v) * 0.35;
      else edgeAngle = Math.PI - (0.5 - v) * 0.35;

      paws.push({
        x,
        y,
        edgeAngle,
        age: 0,
        duration: 1.25,
        dipped: false,
        tug1: false,
        tug2: false,
        flicked: false,
      });
      if (paws.length > 3) paws.shift();
    }

    // Helper: scatter koi around a splash point
    function scatterKoiFrom(sx: number, sy: number, radius: number) {
      for (const f of school) {
        const dx = f.nodesX[0] - sx;
        const dy = f.nodesY[0] - sy;
        const d = Math.hypot(dx, dy);
        if (d < radius) {
          f.fleeTimer = 1.15 + (1 - d / radius) * 0.9;
          f.fleeAngle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;
          f.speed = Math.max(f.speed, f.cruise * 2.55);
          f.flare = 1.38;
        }
      }
    }

    // Imperative bridge for React controls
    let transProgress = 1.0;

    function switchMode(next: KoiRenderMode, originUv: [number, number] = [0.5, 0.5]) {
      const nextInt = MODE_TO_INT[next];
      if (nextInt === uniforms.uNextMode.value) return;
      uniforms.uPrevMode.value = uniforms.uNextMode.value;
      uniforms.uNextMode.value = nextInt;
      uniforms.uTransOrigin.value.set(originUv[0], 1 - originUv[1]);
      transProgress = reducedMotion ? 1.0 : 0.0;
      uniforms.uTransProgress.value = transProgress;
      // Inject a gentle physical wave at the transition origin too
      wave.drop(originUv[0], originUv[1], 5.0, 0.95, 0.7);
      audio.plop(0.45, 0.9);
    }

    function applyTheme(themeKey: string) {
      const t = KOI_THEMES[themeKey] ?? KOI_THEMES.original;
      uniforms.uIsDark.value = t.isDark ? 1.0 : 0.0;
      uniforms.uWaterDeep.value.set(...t.waterDeep);
      uniforms.uWaterShallow.value.set(...t.waterShallow);
      uniforms.uCausticRgb.value.set(...t.causticRgb);
      uniforms.uInkPaper.value.set(...t.inkPaper);
      uniforms.uInkCharcoal.value.set(...t.inkCharcoal);
      uniforms.uDitherBg.value.set(...t.ditherBg);
      uniforms.uDitherInk.value.set(...t.ditherInk);
      uniforms.uDitherAccent.value.set(...t.ditherAccent);
      uniforms.uBlueprintBg.value.set(...t.blueprintBg);
      uniforms.uBlueprintLine.value.set(...t.blueprintLine);
    }

    function syncKoiCount(n: number) {
      const clamped = clamp(Math.round(n), 4, 16);
      if (clamped === school.length) return;
      school = createKoiSchool(clamped, underCanvas.width, underCanvas.height);
    }

    engineRef.current = {
      switchMode,
      applyTheme,
      redrawWordmark,
      syncKoiCount,
      feedCenter: () => spawnFoodAt(0.44 + Math.random() * 0.12, 0.44 + Math.random() * 0.12),
      triggerPawDemo: () => summonCatPawAt(0.54, 0.48),
    };

    // 5. Pointer & Keyboard Interactions
    let pointerU = -1;
    let pointerV = -1;
    let pointerActive = false;
    let lastWakeAt = 0;

    function getPointerUv(e: PointerEvent | MouseEvent): [number, number] {
      const r = renderer.domElement.getBoundingClientRect();
      return [
        clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1),
        clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1),
      ];
    }

    function onPointerMove(e: PointerEvent) {
      const [u, v] = getPointerUv(e);
      pointerU = u;
      pointerV = v;
      pointerActive = true;
      const now = performance.now();
      if (now - lastWakeAt > 28) {
        lastWakeAt = now;
        wave.drop(u, v, 2.2, 0.34, 0.48);
      }
    }

    function onPointerLeave() {
      pointerActive = false;
    }

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      audio.unlock();
      const [u, v] = getPointerUv(e);
      const act = clickActionRef.current;
      if (act === "cat-paw") {
        summonCatPawAt(u, v);
      } else if (act === "feed") {
        spawnFoodAt(u, v);
      } else {
        wave.drop(u, v, 4.6, 1.15, 0.85);
        audio.plop(0.62, 1.0);
        // Curious koi gently turn to investigate tap ripples
        const tx = u * underCanvas.width;
        const ty = v * underCanvas.height;
        for (const f of school) {
          const d = Math.hypot(f.nodesX[0] - tx, f.nodesY[0] - ty);
          if (d < 240 && f.boldness > 0.42) {
            f.targetAngle = Math.atan2(ty - f.nodesY[0], tx - f.nodesX[0]);
          }
        }
      }
    }

    function onContextMenu(e: MouseEvent) {
      e.preventDefault();
      const [u, v] = getPointerUv(e);
      spawnFoodAt(u, v);
    }

    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const modeKeys: KoiRenderMode[] = ["water", "ascii", "sumi-ink", "dither", "blueprint"];
      const idx = "12345".indexOf(e.key);
      if (idx >= 0) {
        const next = modeKeys[idx];
        setActiveMode(next);
        switchMode(next, [0.5, 0.85]);
      } else if (e.key === "f" || e.key === "F") {
        spawnFoodAt(0.38 + Math.random() * 0.24, 0.38 + Math.random() * 0.24);
      } else if (e.key === "r" || e.key === "R") {
        setRainEnabled((prev) => !prev);
      } else if (e.code === "Space") {
        e.preventDefault();
        setPaused((prev) => !prev);
      }
    }

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("keydown", onKeyDown);

    // 6. ResizeObserver & Tab Visibility Pause
    const ro = new ResizeObserver(() => {
      vw = host.clientWidth || 1;
      vh = host.clientHeight || 1;
      renderer.setSize(vw, vh);
      uniforms.uResolution.value.set(vw, vh);
      const nw = Math.max(320, Math.round(vw * simScale));
      const nh = Math.max(200, Math.round(vh * simScale));
      if (Math.abs(nw - underCanvas.width) > 12 || Math.abs(nh - underCanvas.height) > 12) {
        underCanvas.width = surfCanvas.width = wordCanvas.width = nw;
        underCanvas.height = surfCanvas.height = wordCanvas.height = nh;
        redrawWordmark();
      }
    });
    ro.observe(host);

    let tabHidden = false;
    const onVisibility = () => {
      tabHidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Seed gentle initial welcome ripples so the pond feels alive on frame 1
    wave.drop(0.32, 0.42, 4.2, 0.72, 0.5);
    wave.drop(0.68, 0.58, 3.8, 0.65, 0.45);

    // 7. Main 60fps Simulation & Multi-Style Render Loop
    let rafId = 0;
    let lastTime = performance.now();
    let simTime = 0;
    let rainAccum = 0;
    let waveStepAccum = 0;

    function stepKoiSchool(dt: number) {
      const cw = underCanvas.width;
      const ch = underCanvas.height;
      const maxBend = 0.42;

      // Update floating food pellets
      for (let i = pellets.length - 1; i >= 0; i--) {
        const p = pellets[i];
        p.age += dt;
        p.x = clamp(p.x + p.vx * dt, 18, cw - 18);
        p.y = clamp(p.y + p.vy * dt, 18, ch - 18);
        p.vx *= Math.exp(-dt * 2.2);
        p.vy *= Math.exp(-dt * 2.2);
        if (p.eaten || p.age >= p.life) pellets.splice(i, 1);
      }

      // Update drifting sakura petals
      for (const pt of petals) {
        pt.nx += (pt.vx + Math.sin(simTime * 0.6 + pt.angle) * 0.004) * dt;
        pt.ny += (pt.vy + Math.cos(simTime * 0.5 + pt.angle) * 0.003) * dt;
        pt.angle += pt.spin * dt;
        if (pt.nx > 1.05) pt.nx = -0.05;
        if (pt.ny > 1.05) pt.ny = -0.05;
      }

      // Update Cat Paw splashes
      for (let i = paws.length - 1; i >= 0; i--) {
        const paw = paws[i];
        paw.age += dt;
        const u = paw.age / paw.duration;
        const pu = clamp(paw.x / cw, 0.02, 0.98);
        const pv = clamp(paw.y / ch, 0.02, 0.98);
        if (!paw.dipped && u >= 0.2) {
          paw.dipped = true;
          wave.drop(pu, pv, 5.2, 1.35, 0.95);
          scatterKoiFrom(paw.x, paw.y, Math.min(cw, ch) * 0.34);
          audio.plop(0.82, 0.85);
        }
        if (!paw.tug1 && u >= 0.38) {
          paw.tug1 = true;
          wave.drop(pu, pv, 4.0, 0.95, 0.75);
          audio.plop(0.55, 1.15);
        }
        if (!paw.tug2 && u >= 0.55) {
          paw.tug2 = true;
          wave.drop(pu, pv, 3.6, 0.85, 0.65);
        }
        if (!paw.flicked && u >= 0.72) {
          paw.flicked = true;
          wave.drop(pu, pv, 4.6, 1.1, 0.85);
          audio.plop(0.65, 1.3);
        }
        if (paw.age >= paw.duration) paws.splice(i, 1);
      }

      // Update every 10-node spine-chain koi
      const pxPtr = pointerU * cw;
      const pyPtr = pointerV * ch;

      for (const f of school) {
        let hx = f.nodesX[0];
        let hy = f.nodesY[0];

        // Nearest uneaten food pellet attraction
        let bestPellet: FoodPellet | null = null;
        let bestDist = 360;
        if (simTime > f.fullUntil) {
          for (const p of pellets) {
            if (p.eaten) continue;
            const d = Math.hypot(p.x - hx, p.y - hy);
            if (d < bestDist) {
              bestDist = d;
              bestPellet = p;
            }
          }
        }

        if (f.fleeTimer > 0) {
          f.fleeTimer = Math.max(0, f.fleeTimer - dt);
          f.targetAngle = f.fleeAngle;
          f.speed = lerp(f.speed, f.cruise * 2.2, dt * 4);
        } else if (bestPellet) {
          f.targetAngle = Math.atan2(bestPellet.y - hy, bestPellet.x - hx);
          f.speed = lerp(f.speed, f.cruise * 1.95, dt * 3.2);
          f.rise = lerp(f.rise, 1.0, dt * 2.5);
          if (bestDist < 18) {
            bestPellet.eaten = true;
            f.fullUntil = simTime + 2.5;
            f.flare = 1.28;
            wave.drop(bestPellet.x / cw, bestPellet.y / ch, 3.6, 0.92, 0.75);
            audio.chime(f.id, 0.55);
          }
        } else {
          f.rise = lerp(f.rise, 0, dt * 1.1);
          f.speed = lerp(f.speed, f.cruise, dt * 1.8);
          f.wanderTimer -= dt;
          if (f.wanderTimer <= 0) {
            f.wanderTimer = 1.6 + Math.random() * 2.8;
            f.targetAngle = f.angle + (Math.random() - 0.5) * 1.35;
          }

          // Pointer glide reaction (shy koi steer gently aside; bold koi curve closer)
          if (pointerActive) {
            const dx = hx - pxPtr;
            const dy = hy - pyPtr;
            const dp = Math.hypot(dx, dy);
            if (dp < 150 && dp > 1) {
              if (f.boldness < 0.52) {
                f.targetAngle = Math.atan2(dy, dx);
                f.speed = lerp(f.speed, f.cruise * 1.45, dt * 3);
              } else {
                f.targetAngle = Math.atan2(-dy, -dx) + 0.55;
              }
            }
          }
        }

        // Gentle soft wall turning so koi stay gracefully inside the pond
        const margin = Math.min(cw, ch) * 0.13;
        if (hx < margin || hx > cw - margin || hy < margin || hy > ch - margin) {
          const toCenter = Math.atan2(ch * 0.5 - hy, cw * 0.5 - hx);
          f.targetAngle = toCenter + Math.sin(simTime * 0.7 + f.id) * 0.35;
        }

        // Mild koi-to-koi personal space separation
        for (const other of school) {
          if (other === f) continue;
          const dx = hx - other.nodesX[0];
          const dy = hy - other.nodesY[0];
          const d = Math.hypot(dx, dy);
          if (d < 54 && d > 0.1) {
            const away = Math.atan2(dy, dx);
            f.targetAngle += angleDiff(away, f.targetAngle) * 0.08;
          }
        }

        const turn = angleDiff(f.targetAngle, f.angle);
        const turnSpeed = f.fleeTimer > 0 ? 5.6 : bestPellet ? 4.0 : 1.75;
        f.angle += clamp(turn, -turnSpeed * dt, turnSpeed * dt);
        f.flare = lerp(f.flare, 1 + Math.min(0.32, Math.abs(turn) * 0.35), dt * 4);

        // Advance head
        hx += Math.cos(f.angle) * f.speed * dt;
        hy += Math.sin(f.angle) * f.speed * dt;
        f.nodesX[0] = hx;
        f.nodesY[0] = hy;

        // Solve 10-node trailing spine chain with organic curvature clamp
        let prevAng = f.angle;
        for (let j = 1; j < f.nodeCount; j++) {
          const px = f.nodesX[j - 1];
          const py = f.nodesY[j - 1];
          const dx = px - f.nodesX[j];
          const dy = py - f.nodesY[j];
          let segAng = Math.atan2(dy, dx);
          const bend = clamp(angleDiff(segAng, prevAng), -maxBend, maxBend);
          segAng = prevAng + bend;
          f.nodesX[j] = px - Math.cos(segAng) * f.segLen;
          f.nodesY[j] = py - Math.sin(segAng) * f.segLen;
          prevAng = segAng;
        }

        // Advance swim wave phase & inject delicate swimming wake into wave PDE
        f.phase += dt * (4.6 + (f.speed / f.cruise) * 3.8);
        f.wakeTick += dt;
        if (f.wakeTick > 0.065) {
          f.wakeTick = 0;
          const tailU = clamp(f.nodesX[f.nodeCount - 2] / cw, 0.02, 0.98);
          const tailV = clamp(f.nodesY[f.nodeCount - 2] / ch, 0.02, 0.98);
          const wakeAmp = (0.14 + f.rise * 0.16 + (f.fleeTimer > 0 ? 0.24 : 0)) * (0.55 + f.depth * 0.45);
          wave.drop(tailU, tailV, 1.8, wakeAmp, wakeAmp * 0.85);
        }
      }
    }

    function renderOffscreenLayers() {
      const cw = underCanvas.width;
      const ch = underCanvas.height;
      const isLightWater = uniforms.uIsDark.value < 0.5;

      // 1. Underwater Layer: Subtle River Pebbles + Sorted Koi (Deep -> Shallow) + Cat Paws
      underCtx.clearRect(0, 0, cw, ch);

      // Soft submerged river pebbles on pond bed (rendered strictly in Glass Water mode so Sumi-e / Dither / Blueprint stay gallery-pure)
      const showPebbles = uniforms.uNextMode.value === 0 || (transProgress < 0.99 && uniforms.uPrevMode.value === 0);
      if (showPebbles) {
        for (const p of pebbles) {
          underCtx.save();
          underCtx.translate(p.nx * cw, p.ny * ch);
          underCtx.rotate(p.rot);
          underCtx.beginPath();
          underCtx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          const lum = Math.round(isLightWater ? 182 + p.shade * 36 : 16 + p.shade * 26);
          underCtx.fillStyle = `rgba(${lum}, ${lum + 6}, ${lum + 10}, ${isLightWater ? 0.22 : 0.34})`;
          underCtx.fill();
          underCtx.restore();
        }
      }

      // Draw koi sorted by effective depth so rising koi swim cleanly above deeper koi
      const ordered = [...school].sort((a, b) => a.depth + a.rise * 0.35 - (b.depth + b.rise * 0.35));
      for (const f of ordered) {
        drawKoiFish(underCtx, f, simTime, isLightWater);
      }

      // Draw animated Cat Paws reaching into the water
      for (const paw of paws) {
        drawCatPaw(underCtx, paw, cw, ch);
      }
      underTex.needsUpdate = true;

      // 2. Surface Layer: Floating Lily Pads, Blooming Lotus, Sakura Petals, Food Pellets
      drawSurfaceLayer(surfCtx, cw, ch, simTime, pads, petals, pellets, wave, showPadsRef.current);
      surfTex.needsUpdate = true;

      // 3. Keep Live Clock wordmark refreshed once per minute
      if (overlayRef.current === "clock") {
        const nowKey = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
        if (nowKey !== lastClockMinute) {
          lastClockMinute = nowKey;
          redrawWordmark();
        }
      }
    }

    function animate(now: number) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 1 / 25);
      lastTime = now;
      if (tabHidden) return;

      if (!pausedRef.current) {
        const simDt = reducedMotion ? dt * 0.2 : dt;
        simTime += simDt;

        // Ambient raindrops
        if (rainRef.current && !reducedMotion) {
          rainAccum += simDt;
          if (rainAccum > 0.72) {
            rainAccum = Math.random() * 0.25;
            wave.drop(0.06 + Math.random() * 0.88, 0.06 + Math.random() * 0.88, 2.2, 0.48, 0.32);
          }
        }

        // Fixed-rate 60Hz wave-equation steps
        waveStepAccum += simDt;
        const maxSteps = 2;
        let steps = 0;
        while (waveStepAccum >= 1 / 60 && steps < maxSteps) {
          wave.step();
          waveStepAccum -= 1 / 60;
          steps++;
        }

        stepKoiSchool(simDt);
        renderOffscreenLayers();
      }

      // Smooth radial ripple transition between render modes
      if (transProgress < 1.0) {
        transProgress = Math.min(1.0, transProgress + dt * 1.35);
        // Ease-out cubic for silky wavefront expansion
        const eased = 1 - Math.pow(1 - transProgress, 3);
        uniforms.uTransProgress.value = eased;
      }

      uniforms.uTime.value = simTime;
      uniforms.uCellScale.value = clamp(cellScaleRef.current, 0.65, 1.8);
      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("keydown", onKeyDown);
      engineRef.current = null;
      quadGeo.dispose();
      quadMat.dispose();
      underTex.dispose();
      surfTex.dispose();
      wordTex.dispose();
      asciiAtlasTex.dispose();
      wave.dispose();
      audio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger radial ripple wipe when activeMode changes via Vault prop
  useEffect(() => {
    engineRef.current?.switchMode(activeMode, [0.5, 0.86]);
  }, [activeMode]);

  // Redraw floating wordmark / clock mask immediately on text or overlay change
  useEffect(() => {
    engineRef.current?.redrawWordmark();
  }, [activeOverlay, liveTitle, subtitle]);

  // Hot-update koi count
  useEffect(() => {
    engineRef.current?.syncKoiCount(koiCount);
  }, [koiCount]);

  // Smart HUD legibility: adapt automatically for light paper modes (sumi-ink / dither) vs dark water/blueprint
  const themeSpec = KOI_THEMES[activeTheme] ?? KOI_THEMES.original;
  const isLightCanvasNow =
    (activeMode === "sumi-ink" && themeSpec.inkPaper[0] > 0.5) ||
    (activeMode === "dither" && themeSpec.ditherBg[0] > 0.5) ||
    ((activeMode === "water" || activeMode === "ascii") && !themeSpec.isDark);

  const hud = isLightCanvasNow
    ? {
        text: "#181715",
        muted: "rgba(24, 23, 21, 0.62)",
        glass: "rgba(248, 245, 238, 0.82)",
        border: "rgba(24, 23, 21, 0.14)",
        accentBg: "#181715",
        accentText: "#f8f5ee",
      }
    : {
        text: themeSpec.hudText,
        muted: themeSpec.hudMuted,
        glass: themeSpec.hudGlassBg,
        border: themeSpec.hudBorder,
        accentBg: themeSpec.hudAccentBg,
        accentText: themeSpec.hudAccentText,
      };

  const handleModeClick = (next: KoiRenderMode, e: React.MouseEvent<HTMLButtonElement>) => {
    const hostRect = containerRef.current?.getBoundingClientRect();
    let origin: [number, number] = [0.5, 0.88];
    if (hostRect && hostRect.width > 0 && hostRect.height > 0) {
      const btnRect = e.currentTarget.getBoundingClientRect();
      origin = [
        clamp((btnRect.left + btnRect.width * 0.5 - hostRect.left) / hostRect.width, 0.05, 0.95),
        clamp((btnRect.top + btnRect.height * 0.5 - hostRect.top) / hostRect.height, 0.05, 0.95),
      ];
    }
    setActiveMode(next);
    engineRef.current?.switchMode(next, origin);
  };

  return (
    <section
      ref={containerRef}
      aria-label="Interactive Living Koi Sanctuary Hero"
      className={`relative w-full h-screen min-h-[680px] max-h-[1120px] overflow-hidden select-none ${className}`}
      style={{ backgroundColor: isLightCanvasNow ? "#f4efe4" : "#0b1f24", color: hud.text }}
    >
      {/* Full-Bleed WebGL2 Pond + Multi-Style Shader Canvas */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

      {showOverlay && (
        <>
          {/* TOP ARCHITECTURAL STUDIO BAR */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
            {/* Brand & Live Mode Telemetry */}
            <div
              className="pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2 backdrop-blur-md transition-[background-color,border-color,color] duration-300"
              style={{ backgroundColor: hud.glass, border: `1px solid ${hud.border}` }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-[11px] font-semibold tracking-[0.22em] uppercase">
                WUI // SANCTUARY
              </span>
              <span
                className="hidden sm:inline-block h-3 w-px"
                style={{ backgroundColor: hud.border }}
              />
              <span
                className="hidden sm:inline-block font-mono text-[10px] tracking-[0.14em] uppercase"
                style={{ color: hud.muted }}
              >
                {activeMode.toUpperCase()} ENGINE
              </span>
            </div>

            {/* Right: Overlay Switcher (Wordmark / Clock / Pure) + Live Wordmark Editor */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {activeOverlay === "wordmark" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (draftTitle.trim()) setLiveTitle(draftTitle.trim());
                  }}
                  className="flex items-center gap-2 rounded-full px-3.5 py-1.5 backdrop-blur-md transition-[background-color,border-color] duration-300"
                  style={{ backgroundColor: hud.glass, border: `1px solid ${hud.border}` }}
                >
                  <span
                    className="font-mono text-[10px] tracking-[0.14em] uppercase"
                    style={{ color: hud.muted }}
                  >
                    TITLE
                  </span>
                  <input
                    type="text"
                    value={draftTitle}
                    maxLength={20}
                    aria-label="Customize floating pond wordmark"
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="WUI STUDIO"
                    className="w-28 sm:w-36 bg-transparent text-xs font-semibold tracking-[0.1em] uppercase outline-none placeholder:opacity-45"
                    style={{ color: hud.text }}
                  />
                </form>
              )}

              <div
                className="flex items-center gap-1 rounded-full p-1 backdrop-blur-md transition-[background-color,border-color] duration-300"
                style={{ backgroundColor: hud.glass, border: `1px solid ${hud.border}` }}
              >
                {OVERLAY_MODE_OPTIONS.map((opt) => {
                  const active = activeOverlay === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveOverlay(opt.id)}
                      className="rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.08em] uppercase transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                      style={{
                        backgroundColor: active ? hud.accentBg : "transparent",
                        color: active ? hud.accentText : hud.muted,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM INTERACTIVE STYLE & POND CONTROL DOCK */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 px-5 pb-6 sm:px-8 sm:pb-8 lg:flex-row lg:items-end lg:justify-between">
            {/* Bottom-Left: 5-Style Shader Switcher */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <div
                className="flex flex-wrap items-center gap-1 rounded-full p-1 backdrop-blur-md transition-[background-color,border-color] duration-300"
                style={{ backgroundColor: hud.glass, border: `1px solid ${hud.border}` }}
              >
                {RENDER_MODE_OPTIONS.map((opt) => {
                  const active = activeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={(e) => handleModeClick(opt.id, e)}
                      className="rounded-full px-3.5 py-1.5 text-[11px] font-medium tracking-[0.04em] transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                      style={{
                        backgroundColor: active ? hud.accentBg : "transparent",
                        color: active ? hud.accentText : hud.muted,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <span
                className="hidden xl:inline-block font-mono text-[10px] tracking-[0.12em] uppercase"
                style={{ color: hud.muted }}
              >
                {activeClickAction === "cat-paw"
                  ? "Click: Cat Paw"
                  : activeClickAction === "feed"
                    ? "Click: Feed"
                    : "Click: Ripple"}{" "}
                &middot; Right-click: Feed &middot; 1–5 Styles
              </span>
            </div>

            {/* Bottom-Right: Pond Actions (Feed, Click Mode, Lily Pads, Rain) */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.feedCenter()}
                className="rounded-full px-4 py-2 text-[11px] font-semibold tracking-[0.1em] uppercase transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{ backgroundColor: hud.accentBg, color: hud.accentText }}
              >
                Feed Koi
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveClickAction((prev) =>
                    prev === "cat-paw" ? "ripple" : prev === "ripple" ? "feed" : "cat-paw"
                  )
                }
                title="Cycle left-click interaction"
                className="rounded-full px-3.5 py-2 text-[11px] font-medium tracking-[0.06em] uppercase backdrop-blur-md transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: hud.glass,
                  color: hud.text,
                  border: `1px solid ${hud.border}`,
                }}
              >
                {activeClickAction === "cat-paw"
                  ? "Paw Mode"
                  : activeClickAction === "ripple"
                    ? "Ripple Mode"
                    : "Feed Mode"}
              </button>

              <button
                type="button"
                onClick={() => setShowPads((p) => !p)}
                className="rounded-full px-3.5 py-2 text-[11px] font-medium tracking-[0.06em] uppercase backdrop-blur-md transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: showPads ? hud.glass : "transparent",
                  color: showPads ? hud.text : hud.muted,
                  border: `1px solid ${hud.border}`,
                }}
              >
                Lily Pads
              </button>

              <button
                type="button"
                onClick={() => setRainEnabled((r) => !r)}
                className="rounded-full px-3.5 py-2 text-[11px] font-medium tracking-[0.06em] uppercase backdrop-blur-md transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: rainEnabled ? hud.glass : "transparent",
                  color: rainEnabled ? hud.text : hud.muted,
                  border: `1px solid ${hud.border}`,
                }}
              >
                Rain
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default HeroKoiSanctuary;
