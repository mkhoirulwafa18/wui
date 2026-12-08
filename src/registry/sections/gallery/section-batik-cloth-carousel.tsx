"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";

export interface BatikMotifItem {
  id: string;
  number: string;
  title: string;
  origin: string;
  region: string;
  technique: string;
  era: string;
  dyes: string[];
  dyeLabels: string;
  philosophy: string;
  image: string;
}

export interface SectionBatikClothCarouselProps {
  /** Custom collection of Batik motifs (defaults to 6 curated Nusantara Batik Tulis textiles) */
  motifs?: BatikMotifItem[];
  /** Ambient studio breeze amplitude flowing across hanging textiles (0–2) */
  windStrength?: number;
  /** Cloth starch stiffness multiplier (0.5 = flowing silk, 1.5 = crisp cotton) */
  clothStiffness?: number;
  /** Woven thread micro-relief & silk grazing sheen intensity (0–1.5) */
  weaveIntensity?: number;
  /** Gentle automatic drift speed along the diagonal gallery ribbon (0 = manual only) */
  autoDrift?: number;
  /** Show top/bottom gallery chrome, motif ticker, and live FPS readout */
  showChrome?: boolean;
  /** Optional wrapper class name */
  className?: string;
}

// ============================================================================
// 1. CURATED INDONESIAN BATIK TULIS HERITAGE COLLECTION (6 ARCHIVAL MOTIFS)
// ============================================================================

export const DEFAULT_BATIK_MOTIFS: BatikMotifItem[] = [
  {
    id: "parang-rusak",
    number: "01",
    title: "Parang Rusak",
    origin: "Yogyakarta & Surakarta",
    region: "Central Java · Royal Keraton",
    technique: "Batik Tulis · Canting Wax-Resist",
    era: "16th Century Mataram",
    dyes: ["#1b1f29", "#784928", "#efe7d6", "#3d2618"],
    dyeLabels: "Sogan Bark, Natural Indigo, Ivory",
    philosophy:
      "Inspired by ocean waves relentlessly striking coastal cliffs, the unbroken diagonal S-curve blade symbolizes inner fortitude, moral discipline, and perseverance.",
    image: "/art/batik/parang-rusak.jpg",
  },
  {
    id: "mega-mendung",
    number: "02",
    title: "Mega Mendung",
    origin: "Cirebon",
    region: "West Java · Pesisir Silk",
    technique: "Batik Tulis · Seven-Tone Gradation",
    era: "17th Century Cirebon Sultanate",
    dyes: ["#0e2a5c", "#1d5fa7", "#4ba3d4", "#ece7da"],
    dyeLabels: "Prussian Indigo, Cerulean, Ice Blue",
    philosophy:
      "Seven layered blue cloud gradations bridge Javanese spirituality and maritime Chinese artistry — a reminder to keep a cool, tranquil mind in every season.",
    image: "/art/batik/mega-mendung.jpg",
  },
  {
    id: "kawung",
    number: "03",
    title: "Kawung",
    origin: "Yogyakarta",
    region: "Central Java · Classical Geometric",
    technique: "Batik Tulis · Primissima Cotton",
    era: "13th Century Javanese Court",
    dyes: ["#4e2c18", "#232530", "#eadcc6", "#8c5730"],
    dyeLabels: "Mahogany Sogan, Espresso Indigo, Cream",
    philosophy:
      "Four symmetrical palm-fruit (kolang-kaling) ellipses radiating around a single core represent purity of heart, equilibrium, and selfless leadership.",
    image: "/art/batik/kawung.jpg",
  },
  {
    id: "sekar-jagad",
    number: "04",
    title: "Sekar Jagad",
    origin: "Solo & Yogyakarta",
    region: "Central Java · Archival Patchwork",
    technique: "Batik Tulis · Multi-Motif Isen-Isen",
    era: "18th Century Vorstenlanden",
    dyes: ["#9e3f2a", "#1b3358", "#a8722d", "#284c44"],
    dyeLabels: "Madder Terracotta, Indigo, Ochre, Pine",
    philosophy:
      "Literally 'Flowers of the World' (or Kar-Jagad, Map of the World), its interlocking mosaic islands celebrate beauty, cultural harmony, and diversity.",
    image: "/art/batik/sekar-jagad.jpg",
  },
  {
    id: "tujuh-rupa",
    number: "05",
    title: "Tujuh Rupa",
    origin: "Pekalongan",
    region: "Central Java · Pesisir Coastal",
    technique: "Batik Tulis · Buketan Botanical",
    era: "19th Century Maritime Trade",
    dyes: ["#c4455d", "#2c5a3e", "#d4983a", "#efe7d7"],
    dyeLabels: "Rose Crimson, Botanical Green, Saffron",
    philosophy:
      "Blooming peonies, curling vines, and coastal swallows reflect Pekalongan's vibrant maritime crossroads — celebrating abundance, vitality, and grace.",
    image: "/art/batik/tujuh-rupa.jpg",
  },
  {
    id: "gentongan",
    number: "06",
    title: "Gentongan",
    origin: "Tanjung Bumi, Madura",
    region: "East Java · Earthenware Vat-Dyed",
    technique: "Batik Tulis · Gentong Immersion",
    era: "19th Century Madurese Craft",
    dyes: ["#11192c", "#b82d2a", "#d69e32", "#266849"],
    dyeLabels: "Vat Indigo, Vermilion Madder, Saffron",
    philosophy:
      "Soaked for months inside clay gentong vats with natural roots and leaves, Madurese Gentongan radiates bold coastal courage framed by luminous stippled dots.",
    image: "/art/batik/gentongan.jpg",
  },
];

// ============================================================================
// 2. DIAGONAL 3D ROOM RIG (PORTED FROM TWOTWENTYTWO-STUDIO / DOMGL-CLOTH)
// ============================================================================

const RIG_WIDE_ROLL = 0.54;
const RIG_TALL_ROLL = 0.3;
const RIG_YAW = 0.5;
const RIG_FOCAL = 1.5;
const RIG_TURN = 1.15;
const RIG_TURNED = RIG_TURN - RIG_YAW; // 0.65 rad 3/4 hanging tapestry angle

function computeRoomPos(
  x: number,
  y: number,
  z: number,
  roll: number
): [number, number, number] {
  const cy = Math.cos(RIG_YAW);
  const sy = Math.sin(RIG_YAW);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const ax = x * cy + z * sy;
  const az = -x * sy + z * cy;
  return [ax * cr + y * sr, -ax * sr + y * cr, az];
}

function computeFacingMatrix(about: number, roll: number): [
  number, number, number,
  number, number, number,
  number, number, number
] {
  const ca = Math.cos(about);
  const sa = Math.sin(about);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  return [
    ca * cr, sr, -sa * cr,
    -ca * sr, cr, sa * sr,
    sa, 0, ca,
  ];
}

function clampNum(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ============================================================================
// 3. XPBD / VERLET CLOTH SOLVER WITH CENTER-CROWN PINNING, WIND & POINTER BRUSH
// ============================================================================

const CLOTH_NX = 19;
const CLOTH_NY = 25;
const CLOTH_STEPS = 4;
const SHEAR_COMPLIANCE = 5e-7;
const BEND_COMPLIANCE = 2.5e-5;
const BASE_STARCH = 42;
const HOLD_DAMP = 8;
const AIR_DRAG = 11;
const VEL_DAMP = 0.85;
const EDDY_GAIN = 0.095;
const GALE_CAP = 1400;
const CARRY_CAP = 2200;
const BRUSH_FORCE = 24;
const BRUSH_PRESS = 0.65;
const CROWN_RADIUS = 1.65;

interface ClothBrush {
  x: number;
  y: number;
  vx: number;
  vy: number;
  reach: number;
}

class BatikClothSim {
  readonly nx: number;
  readonly ny: number;
  readonly count: number;
  readonly w: number;
  readonly h: number;

  x = 0;
  y = 0;
  z = 0;

  readonly pos: Float32Array;
  readonly normal: Float32Array;
  private prev: Float32Array;
  private vel: Float32Array;
  private inv: Float32Array;
  private home: Float32Array;
  private gust: Float32Array;

  private linkA: Uint16Array;
  private linkB: Uint16Array;
  private linkRest: Float32Array;
  private linkSoft: Float32Array;

  private pinX: number;
  private pinY: number;
  private phaseOffset: number;

  constructor(w: number, h: number, seedIdx: number, nx = CLOTH_NX, ny = CLOTH_NY) {
    this.w = w;
    this.h = h;
    this.nx = nx;
    this.ny = ny;
    this.count = nx * ny;
    this.phaseOffset = seedIdx * 1.73;

    this.pos = new Float32Array(this.count * 3);
    this.prev = new Float32Array(this.count * 3);
    this.vel = new Float32Array(this.count * 3);
    this.normal = new Float32Array(this.count * 3);
    this.inv = new Float32Array(this.count);
    this.home = new Float32Array(this.count * 2);
    this.gust = new Float32Array(this.count);

    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        this.home[k * 2] = (i / (nx - 1)) * w;
        this.home[k * 2 + 1] = (j / (ny - 1)) * h;
      }
    }

    const dx = w / (nx - 1);
    const dy = h / (ny - 1);
    const links: { a: number; b: number; rest: number; soft: number }[] = [];
    const addLink = (i0: number, j0: number, i1: number, j1: number, soft: number) => {
      if (i1 < 0 || i1 >= nx || j1 >= ny) return;
      links.push({
        a: j0 * nx + i0,
        b: j1 * nx + i1,
        rest: Math.hypot((i1 - i0) * dx, (j1 - j0) * dy),
        soft,
      });
    };

    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        addLink(i, j, i + 1, j, 0);
        addLink(i, j, i, j + 1, 0);
        addLink(i, j, i + 1, j + 1, SHEAR_COMPLIANCE);
        addLink(i, j, i - 1, j + 1, SHEAR_COMPLIANCE);
        addLink(i, j, i + 2, j, BEND_COMPLIANCE);
        addLink(i, j, i, j + 2, BEND_COMPLIANCE);
      }
    }

    this.pinX = w * 0.5;
    this.pinY = h * 0.5;
    const ring = new Float32Array(this.count);
    for (let k = 0; k < this.count; k++) {
      const tx = this.home[k * 2] - this.pinX;
      const ty = this.home[k * 2 + 1] - this.pinY;
      ring[k] = Math.hypot(tx / dx, ty / dy);
      this.inv[k] = ring[k] <= CROWN_RADIUS ? 0 : 1;
    }

    // Sort constraints radially outward from center pin so tension propagates crisply in few iterations
    const order = Array.from(links, (_, idx) => idx).sort(
      (p, q) =>
        Math.min(ring[links[p].a], ring[links[p].b]) -
        Math.min(ring[links[q].a], ring[links[q].b])
    );

    this.linkA = Uint16Array.from(order, (idx) => links[idx].a);
    this.linkB = Uint16Array.from(order, (idx) => links[idx].b);
    this.linkRest = Float32Array.from(order, (idx) => links[idx].rest);
    this.linkSoft = Float32Array.from(order, (idx) => links[idx].soft);

    this.place(0, 0, 0);
  }

  place(x: number, y: number, z: number): void {
    this.x = x;
    this.y = y;
    this.z = z;
    for (let i = 0; i < this.count; i++) {
      this.pos[i * 3] = x + this.home[i * 2];
      this.pos[i * 3 + 1] = y + this.home[i * 2 + 1];
      this.pos[i * 3 + 2] = z;
      this.normal[i * 3] = 0;
      this.normal[i * 3 + 1] = 0;
      this.normal[i * 3 + 2] = 1;
    }
    this.prev.set(this.pos);
    this.vel.fill(0);
  }

  /** Teleport sheet cleanly when wrapping across the infinite carousel boundary */
  shift(dx: number, dy: number, dz: number): void {
    this.x += dx;
    this.y += dy;
    this.z += dz;
    for (let i = 0; i < this.count; i++) {
      this.pos[i * 3] += dx;
      this.pos[i * 3 + 1] += dy;
      this.pos[i * 3 + 2] += dz;
      this.prev[i * 3] += dx;
      this.prev[i * 3 + 1] += dy;
      this.prev[i * 3 + 2] += dz;
    }
  }

  /** Gentle impulse wave (e.g. when lifting or dropping a sheet back into the ribbon) */
  flutter(strength: number): void {
    for (let i = 0; i < this.count; i++) {
      if (!this.inv[i]) continue;
      const hx = (this.home[i * 2] - this.pinX) / (this.w * 0.5);
      const hy = (this.home[i * 2 + 1] - this.pinY) / (this.h * 0.5);
      const radial = Math.hypot(hx, hy);
      this.vel[i * 3 + 2] += strength * radial * (0.7 + 0.3 * Math.sin(hx * 2.5 + hy * 2.1));
    }
  }

  private computeNormals(): void {
    const { nx, ny, pos, normal } = this;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = (j * nx + i) * 3;
        const iL = Math.max(0, i - 1);
        const iR = Math.min(nx - 1, i + 1);
        const jU = Math.max(0, j - 1);
        const jD = Math.min(ny - 1, j + 1);
        const kL = (j * nx + iL) * 3;
        const kR = (j * nx + iR) * 3;
        const kU = (jU * nx + i) * 3;
        const kD = (jD * nx + i) * 3;
        const ax = pos[kR] - pos[kL];
        const ay = pos[kR + 1] - pos[kL + 1];
        const az = pos[kR + 2] - pos[kL + 2];
        const bx = pos[kD] - pos[kU];
        const by = pos[kD + 1] - pos[kU + 1];
        const bz = pos[kD + 2] - pos[kU + 2];
        let nxv = ay * bz - az * by;
        let nyv = az * bx - ax * bz;
        let nzv = ax * by - ay * bx;
        const len = Math.hypot(nxv, nyv, nzv) || 1;
        // Keep normal oriented coherently toward +Z front face
        if (nzv < 0) {
          nxv = -nxv;
          nyv = -nyv;
          nzv = -nzv;
        }
        normal[k] = nxv / len;
        normal[k + 1] = nyv / len;
        normal[k + 2] = nzv / len;
      }
    }
  }

  step(
    dt: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    time: number,
    windStrength: number,
    stiffnessMult: number,
    brush: ClothBrush | null
  ): void {
    const frame = Math.min(dt, 1 / 30);
    if (frame <= 1e-5) return;

    const { count, pos, prev, vel, inv, normal, home, gust, linkA, linkB, linkRest, linkSoft } = this;
    const steps = CLOTH_STEPS;
    const h = frame / steps;
    const hh = h * h;

    let fromX = this.x;
    let fromY = this.y;
    let fromZ = this.z;

    let wx = (targetX - fromX) / frame;
    let wy = (targetY - fromY) / frame;
    let wz = (targetZ - fromZ) / frame;
    const fast = Math.hypot(wx, wy, wz);
    if (fast > CARRY_CAP) {
      const s = CARRY_CAP / fast;
      wx *= s;
      wy *= s;
      wz *= s;
    }

    const carryX = targetX - fromX - wx * frame;
    const carryY = targetY - fromY - wy * frame;
    const carryZ = targetZ - fromZ - wz * frame;
    if (carryX || carryY || carryZ) {
      for (let i = 0; i < count; i++) {
        pos[i * 3] += carryX;
        pos[i * 3 + 1] += carryY;
        pos[i * 3 + 2] += carryZ;
      }
      fromX += carryX;
      fromY += carryY;
      fromZ += carryZ;
    }

    const px = (targetX - fromX) / frame;
    const py = (targetY - fromY) / frame;
    const pz = (targetZ - fromZ) / frame;
    const speedMag = Math.hypot(px, py, pz);
    const eddy = Math.min(speedMag, GALE_CAP) * EDDY_GAIN + 28 * windStrength;
    const brushSpeed = brush ? Math.hypot(brush.vx, brush.vy) : 0;
    const starch = BASE_STARCH * clampNum(stiffnessMult, 0.45, 1.8);

    this.computeNormals();

    for (let i = 0; i < count; i++) {
      const k = i * 3;
      const hx = home[i * 2];
      const hy = home[i * 2 + 1];
      gust[i] =
        eddy *
        (Math.sin(hx * 0.014 + time * 1.9 + this.phaseOffset) +
          Math.sin(hy * 0.017 - time * 1.45 + hx * 0.005 + this.phaseOffset * 0.7));
    }

    const lCount = linkA.length;

    for (let s = 1; s <= steps; s++) {
      const frac = s / steps;
      const ox = fromX + (targetX - fromX) * frac;
      const oy = fromY + (targetY - fromY) * frac;
      const oz = fromZ + (targetZ - fromZ) * frac;

      for (let i = 0; i < count; i++) {
        const k = i * 3;
        prev[k] = pos[k];
        prev[k + 1] = pos[k + 1];
        prev[k + 2] = pos[k + 2];

        const hx = ox + home[i * 2];
        const hy = oy + home[i * 2 + 1];
        const hz = oz;

        if (!inv[i]) {
          pos[k] = hx;
          pos[k + 1] = hy;
          pos[k + 2] = hz;
          continue;
        }

        let vx = vel[k];
        let vy = vel[k + 1];
        let vz = vel[k + 2];
        const rz = vz - gust[i];
        const nX = normal[k];
        const nY = normal[k + 1];
        const nZ = normal[k + 2];
        const into = vx * nX + vy * nY + rz * nZ;

        const farX = pos[k] - hx;
        const farY = pos[k + 1] - hy;
        const farZ = pos[k + 2] - hz;
        const off = Math.hypot(farX, farY, farZ);
        const pull = starch * (off > 110 ? (110 + (off - 110) * 0.12) / off : 1);

        vx += (-pull * farX - HOLD_DAMP * (vx - px) - AIR_DRAG * into * nX - VEL_DAMP * vx) * h;
        vy += (-pull * farY - HOLD_DAMP * (vy - py) - AIR_DRAG * into * nY - VEL_DAMP * vy) * h;
        vz += (-pull * farZ - HOLD_DAMP * (vz - pz) - AIR_DRAG * into * nZ - VEL_DAMP * vz) * h;

        if (brush) {
          const bx = home[i * 2] - brush.x;
          const by = home[i * 2 + 1] - brush.y;
          const under = Math.exp(-(bx * bx + by * by) / (brush.reach * brush.reach));
          if (under > 0.01) {
            const bh = BRUSH_FORCE * under * h;
            vx += (brush.vx - (vx - px)) * bh;
            vy += (brush.vy - (vy - py)) * bh;
            vz += (-BRUSH_PRESS * brushSpeed - (vz - pz)) * bh;
          }
        }

        pos[k] += vx * h;
        pos[k + 1] += vy * h;
        pos[k + 2] += vz * h;
      }

      // XPBD distance / shear / bend constraint relaxation
      for (let c = 0; c < lCount; c++) {
        const ia = linkA[c];
        const ib = linkB[c];
        const wa = inv[ia];
        const wb = inv[ib];
        const wSum = wa + wb;
        if (wSum === 0) continue;

        const ka = ia * 3;
        const kb = ib * 3;
        const dx = pos[kb] - pos[ka];
        const dy = pos[kb + 1] - pos[ka + 1];
        const dz = pos[kb + 2] - pos[ka + 2];
        const d = Math.hypot(dx, dy, dz);
        if (d < 1e-6) continue;

        const err = d - linkRest[c];
        const alpha = linkSoft[c] / hh;
        const corr = err / ((wSum + alpha) * d);

        if (wa) {
          pos[ka] += dx * corr * wa;
          pos[ka + 1] += dy * corr * wa;
          pos[ka + 2] += dz * corr * wa;
        }
        if (wb) {
          pos[kb] -= dx * corr * wb;
          pos[kb + 1] -= dy * corr * wb;
          pos[kb + 2] -= dz * corr * wb;
        }
      }

      const invH = 1 / h;
      for (let i = 0; i < count; i++) {
        if (!inv[i]) {
          vel[i * 3] = px;
          vel[i * 3 + 1] = py;
          vel[i * 3 + 2] = pz;
          continue;
        }
        const k = i * 3;
        vel[k] = clampNum((pos[k] - prev[k]) * invH, -3800, 3800);
        vel[k + 1] = clampNum((pos[k + 1] - prev[k + 1]) * invH, -3800, 3800);
        vel[k + 2] = clampNum((pos[k + 2] - prev[k + 2]) * invH, -3800, 3800);
      }
    }

    this.x = targetX;
    this.y = targetY;
    this.z = targetZ;
    this.computeNormals();
  }
}

// ============================================================================
// 4. DUAL-THEME GALLERY PALETTES (ORIGINAL + 5 WUI SEMANTIC PALETTES)
// ============================================================================

interface BatikGalleryTheme {
  isDark: boolean;
  bgHex: string;
  bgRgb: [number, number, number];
  shadowOpacity: number;
  hudText: string;
  hudMuted: string;
  hudGlassBg: string;
  hudBorder: string;
  hudAccentBg: string;
  hudAccentText: string;
  sheetBg: string;
  sheetBorder: string;
}

const BATIK_THEMES: Record<string, BatikGalleryTheme> = {
  original: {
    isDark: false,
    bgHex: "#ddd8cf",
    bgRgb: [0.867, 0.847, 0.812],
    shadowOpacity: 0.16,
    hudText: "#1b1815",
    hudMuted: "rgba(27, 24, 21, 0.58)",
    hudGlassBg: "rgba(245, 241, 234, 0.78)",
    hudBorder: "rgba(27, 24, 21, 0.14)",
    hudAccentBg: "#1b1815",
    hudAccentText: "#f6f2eb",
    sheetBg: "rgba(247, 243, 236, 0.94)",
    sheetBorder: "rgba(27, 24, 21, 0.13)",
  },
  obsidian: {
    isDark: true,
    bgHex: "#0b0b0e",
    bgRgb: [0.043, 0.043, 0.055],
    shadowOpacity: 0.42,
    hudText: "#fafafa",
    hudMuted: "rgba(250, 250, 250, 0.58)",
    hudGlassBg: "rgba(18, 18, 22, 0.78)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#fafafa",
    hudAccentText: "#09090b",
    sheetBg: "rgba(16, 16, 20, 0.94)",
    sheetBorder: "rgba(255, 255, 255, 0.14)",
  },
  alabaster: {
    isDark: false,
    bgHex: "#f0f0f2",
    bgRgb: [0.941, 0.941, 0.949],
    shadowOpacity: 0.14,
    hudText: "#09090b",
    hudMuted: "rgba(9, 9, 11, 0.56)",
    hudGlassBg: "rgba(255, 255, 255, 0.84)",
    hudBorder: "rgba(9, 9, 11, 0.12)",
    hudAccentBg: "#09090b",
    hudAccentText: "#ffffff",
    sheetBg: "rgba(255, 255, 255, 0.95)",
    sheetBorder: "rgba(9, 9, 11, 0.12)",
  },
  cream: {
    isDark: false,
    bgHex: "#f4efe6",
    bgRgb: [0.957, 0.937, 0.902],
    shadowOpacity: 0.15,
    hudText: "#1c1917",
    hudMuted: "rgba(28, 25, 23, 0.58)",
    hudGlassBg: "rgba(248, 244, 237, 0.84)",
    hudBorder: "rgba(154, 52, 18, 0.18)",
    hudAccentBg: "#9a3412",
    hudAccentText: "#fffbf5",
    sheetBg: "rgba(250, 246, 240, 0.95)",
    sheetBorder: "rgba(154, 52, 18, 0.18)",
  },
  stone: {
    isDark: true,
    bgHex: "#1c1917",
    bgRgb: [0.11, 0.098, 0.09],
    shadowOpacity: 0.38,
    hudText: "#f5f5f4",
    hudMuted: "rgba(245, 245, 244, 0.6)",
    hudGlassBg: "rgba(38, 34, 32, 0.82)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#f5f5f4",
    hudAccentText: "#1c1917",
    sheetBg: "rgba(32, 29, 27, 0.95)",
    sheetBorder: "rgba(255, 255, 255, 0.14)",
  },
  cobalt: {
    isDark: true,
    bgHex: "#071324",
    bgRgb: [0.027, 0.075, 0.141],
    shadowOpacity: 0.42,
    hudText: "#eff6ff",
    hudMuted: "rgba(239, 246, 255, 0.62)",
    hudGlassBg: "rgba(12, 30, 58, 0.82)",
    hudBorder: "rgba(96, 165, 250, 0.28)",
    hudAccentBg: "#3b82f6",
    hudAccentText: "#ffffff",
    sheetBg: "rgba(10, 25, 49, 0.95)",
    sheetBorder: "rgba(96, 165, 250, 0.28)",
  },
};

function resolveBatikTheme(el: HTMLElement | null): string {
  if (typeof document === "undefined") return "original";
  let cur: HTMLElement | null = el;
  while (cur) {
    const t = cur.getAttribute("data-wui-theme");
    if (t && BATIK_THEMES[t]) return t;
    cur = cur.parentElement;
  }
  const root = document.documentElement.getAttribute("data-wui-theme");
  if (root && BATIK_THEMES[root]) return root;
  return "original";
}


// ============================================================================
// 5. WOVEN TEXTILE GLSL SHADERS (WARP-WEFT MICRO-NORMALS, SILK SHEEN & SHADOW)
// ============================================================================

const CLOTH_VERT_SHADER = /* glsl */ `
  uniform vec2 uViewport;
  uniform float uFocal;
  uniform vec3 uPin;
  uniform vec3 uRoom;
  uniform mat3 uFace;
  uniform float uScale;
  uniform float uOrderBias;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vRoom;
  varying vec3 vAcross;

  void main() {
    vUv = uv;

    // Position relative to center pin, scaled and rotated into diagonal 3D gallery room
    vec3 local = (position - uPin) * uScale;
    vec3 room = uRoom + uFace * local;

    float d = uFocal * uViewport.y;
    float near = d / max(80.0, d - room.z);
    vec2 px = uViewport * 0.5 + room.xy * near;

    vec2 ndc = (px / uViewport) * vec2(2.0, -2.0) + vec2(-1.0, 1.0);
    float depthZ = clamp(0.5 - (room.z + uOrderBias) / 5200.0, 0.01, 0.99);

    gl_Position = vec4(ndc, depthZ, 1.0);

    vNormal = normalize(uFace * normal);
    vRoom = room;
    vAcross = normalize(uFace * vec3(1.0, 0.0, 0.0));
  }
`;

const CLOTH_FRAG_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform vec2 uSheetSize;
  uniform vec2 uViewport;
  uniform float uFocal;
  uniform mat3 uFace;
  uniform float uAlpha;
  uniform float uWash;
  uniform float uWeaveIntensity;
  uniform vec3 uGround;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vRoom;
  varying vec3 vAcross;

  const vec3 LIGHT = vec3(-0.42, -0.60, 0.68);
  const float FILL = 0.38;
  const float WRAP = 0.45;
  const float THREAD = 2.4;

  vec3 applyLit(vec3 rgb, float lightAmt, float gloss) {
    float over = max(lightAmt - 1.0, 0.0);
    return rgb * min(lightAmt, 1.0) + (vec3(1.0) - rgb) * over * gloss;
  }

  float clothLight(vec3 n, vec3 restN) {
    vec3 l = normalize(LIGHT);
    float facing = clamp((dot(n, l) + WRAP) / (1.0 + WRAP), 0.0, 1.0);
    float lying = max(0.25, (dot(restN, l) + WRAP) / (1.0 + WRAP));
    return FILL + (1.0 - FILL) * (facing / lying);
  }

  void main() {
    // Crisp antialiased cloth edge feathering
    vec2 fw = max(fwidth(vUv), vec2(1e-5));
    vec2 e = min(vUv, 1.0 - vUv) / fw;
    float edge = clamp(min(e.x, e.y), 0.0, 1.0);

    vec4 texel = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y));
    vec3 rgb = texel.rgb;

    vec3 eye = vec3(0.0, 0.0, uFocal * uViewport.y) - vRoom;
    vec3 n0 = normalize(vNormal);
    bool isBack = dot(n0, eye) < 0.0;
    vec3 n = isBack ? -n0 : n0;

    // Slightly muted wax-resist reverse side when a billowing corner curls back
    if (isBack) {
      float luma = dot(rgb, vec3(0.333));
      rgb = mix(rgb, vec3(luma), 0.42);
    }

    // Procedural Warp & Weft Woven Cotton/Silk Micro-Normals
    vec2 threads = vUv * uSheetSize / THREAD;
    float fine = max(fwidth(threads).x, fwidth(threads).y);
    float grain = (1.0 - smoothstep(0.22, 0.52, fine)) * uWeaveIntensity;

    vec3 across = normalize(vAcross - n0 * dot(vAcross, n0));
    vec3 down = normalize(cross(n0, across));

    vec2 wave = threads * 6.2831853;
    vec2 tilt = vec2(
      sin(wave.x) * (0.5 + 0.5 * cos(wave.y)),
      sin(wave.y) * (0.5 + 0.5 * cos(wave.x))
    );
    vec3 woven = normalize(n + (across * tilt.x + down * tilt.y) * (0.16 * grain));

    // Micro weave-gap ambient occlusion
    float gap = (0.5 - 0.5 * cos(wave.x)) * (0.5 - 0.5 * cos(wave.y));
    rgb *= (1.0 - 0.075 * grain * gap);

    // Wrap studio lighting + grazing silk Fresnel sheen
    vec3 restN = normalize(uFace * vec3(0.0, 0.0, 1.0));
    rgb = applyLit(rgb, clothLight(woven, restN), 0.14);

    vec3 toEye = normalize(eye);
    float glance = pow(1.0 - abs(dot(n, toEye)), 2.5) - pow(1.0 - abs(dot(restN, toEye)), 2.5);
    float sheenAmt = 0.30 * uWeaveIntensity * (isBack ? 0.4 : 1.0);
    rgb += (vec3(1.0) - rgb) * max(glance, 0.0) * sheenAmt;

    // Soft background gallery wash when another motif is lifted for inspection
    rgb = mix(rgb, uGround, uWash);

    float alpha = edge * uAlpha;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(rgb, alpha);
  }
`;

const SHADOW_VERT_SHADER = /* glsl */ `
  uniform vec2 uViewport;
  uniform float uFocal;
  uniform vec3 uPin;
  uniform vec3 uRoom;
  uniform mat3 uFace;
  uniform float uScale;
  uniform float uSheetWidth;

  const vec2 THROW = vec2(0.026, 0.042);

  void main() {
    vec3 local = (position - uPin) * uScale;
    vec3 room = uRoom + uFace * local;
    float d = uFocal * uViewport.y;
    float near = d / max(80.0, d - room.z);
    vec2 px = uViewport * 0.5 + room.xy * near + THROW * uSheetWidth * uScale * near;
    vec2 ndc = (px / uViewport) * vec2(2.0, -2.0) + vec2(-1.0, 1.0);
    gl_Position = vec4(ndc, 0.96, 1.0);
  }
`;

const SHADOW_FRAG_SHADER = /* glsl */ `
  precision highp float;
  uniform float uShadowAlpha;
  uniform float uWash;
  void main() {
    float a = uShadowAlpha * (1.0 - uWash);
    if (a < 0.003) discard;
    gl_FragColor = vec4(0.04, 0.03, 0.02, a);
  }
`;

// ============================================================================
// 6. CLOTH GEOMETRY & SHEET RECORD HELPERS
// ============================================================================

function createClothGeometry(nx: number, ny: number): THREE.BufferGeometry {
  const count = nx * ny;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);

  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      uvs[k * 2] = i / (nx - 1);
      uvs[k * 2 + 1] = j / (ny - 1);
      normals[k * 3 + 2] = 1;
    }
  }

  const indices: number[] = [];
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = (j + 1) * nx + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  normAttr.setUsage(THREE.DynamicDrawUsage);

  geo.setAttribute("position", posAttr);
  geo.setAttribute("normal", normAttr);
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10000);
  return geo;
}

interface SheetUniforms {
  uMap: { value: THREE.Texture };
  uViewport: { value: THREE.Vector2 };
  uFocal: { value: number };
  uPin: { value: THREE.Vector3 };
  uRoom: { value: THREE.Vector3 };
  uFace: { value: THREE.Matrix3 };
  uScale: { value: number };
  uOrderBias: { value: number };
  uSheetSize: { value: THREE.Vector2 };
  uAlpha: { value: number };
  uWash: { value: number };
  uWeaveIntensity: { value: number };
  uGround: { value: THREE.Vector3 };
}

interface ShadowUniforms {
  uViewport: { value: THREE.Vector2 };
  uFocal: { value: number };
  uPin: { value: THREE.Vector3 };
  uRoom: { value: THREE.Vector3 };
  uFace: { value: THREE.Matrix3 };
  uScale: { value: number };
  uSheetWidth: { value: number };
  uShadowAlpha: { value: number };
  uWash: { value: number };
}

interface ClothSheetSlot {
  slotIndex: number;
  motifIndex: number;
  sim: BatikClothSim;
  geo: THREE.BufferGeometry;
  clothMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  clothUniforms: SheetUniforms;
  shadowUniforms: ShadowUniforms;
  lastRibbonX: number;
  screenCenterX: number;
  screenCenterY: number;
  screenHalfW: number;
  screenHalfH: number;
}

// ============================================================================
// 7. MAIN REACT COMPONENT — SECTION BATIK CLOTH CAROUSEL
// ============================================================================

export function SectionBatikClothCarousel({
  motifs = DEFAULT_BATIK_MOTIFS,
  windStrength = 0.85,
  clothStiffness = 1.0,
  weaveIntensity = 1.0,
  autoDrift = 0.25,
  showChrome = true,
  className = "",
}: SectionBatikClothCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [activeTheme, setActiveTheme] = useState("original");
  const [focusedMotifIdx, setFocusedMotifIdx] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<{
    slotIndex: number;
    motif: BatikMotifItem;
  } | null>(null);
  const [showCraftNote, setShowCraftNote] = useState(false);
  const [fps, setFps] = useState("--");

  // Live prop refs so Vault sliders update the 60fps simulation with zero remounts
  const windRef = useRef(windStrength);
  windRef.current = windStrength;

  const stiffRef = useRef(clothStiffness);
  stiffRef.current = clothStiffness;

  const weaveRef = useRef(weaveIntensity);
  weaveRef.current = weaveIntensity;

  const driftRef = useRef(autoDrift);
  driftRef.current = autoDrift;

  const motifsRef = useRef(motifs.length > 0 ? motifs : DEFAULT_BATIK_MOTIFS);
  motifsRef.current = motifs.length > 0 ? motifs : DEFAULT_BATIK_MOTIFS;

  const engineRef = useRef<{
    applyTheme: (themeKey: string) => void;
    openMotifByIndex: (motifIndex: number) => void;
    closeDetail: () => void;
    nudgeCarousel: (delta: number) => void;
  } | null>(null);

  // Watch WUI [data-wui-theme] mutations for instant 5-palette + original dual-theme parity
  useEffect(() => {
    const el = containerRef.current;
    const sync = () => {
      const next = resolveBatikTheme(el);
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

  // Main Three.js WebGL2 + Verlet Cloth Ribbon Lifecycle
  useEffect(() => {
    const host = canvasHostRef.current;
    const rootEl = containerRef.current;
    if (!host || !rootEl) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = host.clientWidth || 1280;
    let vh = host.clientHeight || 760;

    // 1. Renderer & Scene
    const initTheme = BATIK_THEMES[resolveBatikTheme(rootEl)] ?? BATIK_THEMES.original;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh);
    renderer.setClearColor(new THREE.Color(initTheme.bgHex), 1);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // 2. Load All Batik Textures in Parallel (with rich fallback CanvasTexture before images decode)
    const activeMotifs = motifsRef.current;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");

    const createPlaceholderTex = (hex: string) => {
      const c = document.createElement("canvas");
      c.width = 4;
      c.height = 4;
      const g = c.getContext("2d")!;
      g.fillStyle = hex;
      g.fillRect(0, 0, 4, 4);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    const textures: THREE.Texture[] = activeMotifs.map((m) =>
      createPlaceholderTex(m.dyes[0] || "#3a2c22")
    );
    const loadedTextures: THREE.Texture[] = [];

    let disposed = false;
    void Promise.all(
      activeMotifs.map(
        (m, idx) =>
          new Promise<void>((resolve) => {
            loader.load(
              m.image,
              (tex) => {
                if (disposed) {
                  tex.dispose();
                  resolve();
                  return;
                }
                tex.colorSpace = THREE.SRGBColorSpace;
                tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.generateMipmaps = true;
                const old = textures[idx];
                textures[idx] = tex;
                loadedTextures.push(tex);
                for (const s of slots) {
                  if (s.motifIndex === idx) s.clothUniforms.uMap.value = tex;
                }
                old.dispose();
                resolve();
              },
              undefined,
              () => resolve()
            );
          })
      )
    );

    // 3. Build 12 Infinite-Looping Batik Cloth Sheets (2 Full Cycles of 6 Motifs)
    const SLOT_COUNT = Math.max(10, activeMotifs.length * 2);
    const computeSheetMetrics = (w: number, h: number) => {
      const isTall = h > w;
      const roll = isTall ? RIG_TALL_ROLL : RIG_WIDE_ROLL;
      const sheetH = clampNum(h * (isTall ? 0.44 : 0.56), 280, 510);
      const sheetW = sheetH * 0.75; // authentic 3:4 hanging Batik panel aspect
      const stride = sheetW * 1.18;
      return { roll, sheetW, sheetH, stride };
    };

    let metrics = computeSheetMetrics(vw, vh);
    const slots: ClothSheetSlot[] = [];

    const sharedViewport = new THREE.Vector2(vw, vh);
    const sharedGround = new THREE.Vector3(...initTheme.bgRgb);
    let currentShadowAlpha = initTheme.shadowOpacity;

    for (let i = 0; i < SLOT_COUNT; i++) {
      const motifIndex = i % activeMotifs.length;
      const sim = new BatikClothSim(metrics.sheetW, metrics.sheetH, i);
      const geo = createClothGeometry(CLOTH_NX, CLOTH_NY);

      const clothUniforms: SheetUniforms = {
        uMap: { value: textures[motifIndex] },
        uViewport: { value: sharedViewport },
        uFocal: { value: RIG_FOCAL },
        uPin: { value: new THREE.Vector3(metrics.sheetW * 0.5, metrics.sheetH * 0.5, 0) },
        uRoom: { value: new THREE.Vector3() },
        uFace: { value: new THREE.Matrix3() },
        uScale: { value: 1 },
        uOrderBias: { value: i * 8 },
        uSheetSize: { value: new THREE.Vector2(metrics.sheetW, metrics.sheetH) },
        uAlpha: { value: 1 },
        uWash: { value: 0 },
        uWeaveIntensity: { value: weaveRef.current },
        uGround: { value: sharedGround },
      };

      const shadowUniforms: ShadowUniforms = {
        uViewport: { value: sharedViewport },
        uFocal: { value: RIG_FOCAL },
        uPin: clothUniforms.uPin,
        uRoom: clothUniforms.uRoom,
        uFace: clothUniforms.uFace,
        uScale: clothUniforms.uScale,
        uSheetWidth: { value: metrics.sheetW },
        uShadowAlpha: { value: currentShadowAlpha },
        uWash: clothUniforms.uWash,
      };

      const shadowMat = new THREE.ShaderMaterial({
        vertexShader: SHADOW_VERT_SHADER,
        fragmentShader: SHADOW_FRAG_SHADER,
        uniforms: shadowUniforms as unknown as Record<string, THREE.IUniform>,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      });

      const clothMat = new THREE.ShaderMaterial({
        vertexShader: CLOTH_VERT_SHADER,
        fragmentShader: CLOTH_FRAG_SHADER,
        uniforms: clothUniforms as unknown as Record<string, THREE.IUniform>,
        transparent: true,
        depthWrite: true,
        depthTest: true,
        side: THREE.DoubleSide,
      });

      const shadowMesh = new THREE.Mesh(geo, shadowMat);
      shadowMesh.frustumCulled = false;
      shadowMesh.renderOrder = i * 2;
      scene.add(shadowMesh);

      const clothMesh = new THREE.Mesh(geo, clothMat);
      clothMesh.frustumCulled = false;
      clothMesh.renderOrder = 100 + i * 2;
      scene.add(clothMesh);

      const initialX = (i - SLOT_COUNT * 0.5) * metrics.stride;
      sim.place(initialX - metrics.sheetW * 0.5, -metrics.sheetH * 0.5, 0);

      slots.push({
        slotIndex: i,
        motifIndex,
        sim,
        geo,
        clothMesh,
        shadowMesh,
        clothUniforms,
        shadowUniforms,
        lastRibbonX: initialX,
        screenCenterX: vw * 0.5,
        screenCenterY: vh * 0.5,
        screenHalfW: metrics.sheetW * 0.5,
        screenHalfH: metrics.sheetH * 0.5,
      });
    }

    // 4. Carousel Scroll / Drag Physics + GSAP Click-to-Lift State
    let scrollTarget = 0;
    let scrollCurrent = 0;
    const liftState = {
      slotIndex: -1,
      progress: 0, // 0 = hanging on diagonal ribbon, 1 = lifted flat for museum monograph inspection
      wash: 0,
    };
    let liftTween: gsap.core.Tween | null = null;

    // Gentle initial entrance glide like Strip.vue
    if (!reducedMotion) {
      scrollCurrent = -metrics.stride * 1.15;
      scrollTarget = 0;
    }

    function openSlot(slotIdx: number) {
      const slot = slots[slotIdx];
      if (!slot) return;
      liftTween?.kill();
      liftState.slotIndex = slotIdx;
      slot.sim.flutter(280);
      setSelectedSlot({ slotIndex: slotIdx, motif: activeMotifs[slot.motifIndex] });
      setFocusedMotifIdx(slot.motifIndex);

      liftTween = gsap.to(liftState, {
        progress: 1,
        wash: 0.82,
        duration: reducedMotion ? 0.01 : 1.05,
        ease: "power3.inOut",
      });
    }

    function closeDetail() {
      if (liftState.slotIndex < 0) return;
      const closingSlot = slots[liftState.slotIndex];
      closingSlot?.sim.flutter(-220);
      liftTween?.kill();
      setSelectedSlot(null);

      liftTween = gsap.to(liftState, {
        progress: 0,
        wash: 0,
        duration: reducedMotion ? 0.01 : 0.9,
        ease: "power3.inOut",
        onComplete: () => {
          liftState.slotIndex = -1;
        },
      });
    }

    function openMotifByIndex(motifIndex: number) {
      // Find the slot of this motif currently closest to the viewport center
      let bestSlot = 0;
      let bestDist = Infinity;
      for (const s of slots) {
        if (s.motifIndex !== motifIndex) continue;
        const d = Math.hypot(s.screenCenterX - vw * 0.5, s.screenCenterY - vh * 0.5);
        if (d < bestDist) {
          bestDist = d;
          bestSlot = s.slotIndex;
        }
      }
      // Center that slot smoothly before/while lifting
      const targetSlot = slots[bestSlot];
      if (targetSlot) {
        scrollTarget -= targetSlot.lastRibbonX;
        openSlot(bestSlot);
      }
    }

    function applyTheme(themeKey: string) {
      const t = BATIK_THEMES[themeKey] ?? BATIK_THEMES.original;
      renderer.setClearColor(new THREE.Color(t.bgHex), 1);
      sharedGround.set(...t.bgRgb);
      currentShadowAlpha = t.shadowOpacity;
      for (const s of slots) {
        s.shadowUniforms.uShadowAlpha.value = currentShadowAlpha;
      }
    }

    engineRef.current = {
      applyTheme,
      openMotifByIndex,
      closeDetail,
      nudgeCarousel: (delta: number) => {
        if (liftState.slotIndex >= 0) {
          const cur = slots[liftState.slotIndex];
          const nextMotif =
            (cur.motifIndex + (delta > 0 ? 1 : -1) + activeMotifs.length) % activeMotifs.length;
          openMotifByIndex(nextMotif);
        } else {
          scrollTarget += delta * metrics.stride;
        }
      },
    };

    // 5. Pointer Drag, Wheel, Fabric Brush & Click-to-Lift Picking
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let dragMoved = 0;
    let ptrX = -9999;
    let ptrY = -9999;
    let ptrVx = 0;
    let ptrVy = 0;
    let ptrActive = false;
    let lastPtrTime = performance.now();

    function pickSlotAt(cx: number, cy: number): number {
      const rect = renderer.domElement.getBoundingClientRect();
      const x = cx - rect.left;
      const y = cy - rect.top;
      // Pick front-most overlapping Batik sheet under cursor
      let hit = -1;
      let bestZ = -Infinity;
      for (const s of slots) {
        const dx = Math.abs(x - s.screenCenterX);
        const dy = Math.abs(y - s.screenCenterY);
        if (dx <= s.screenHalfW * 0.94 && dy <= s.screenHalfH * 0.94) {
          const z = s.clothUniforms.uRoom.value.z + s.slotIndex * 0.01;
          if (z > bestZ) {
            bestZ = z;
            hit = s.slotIndex;
          }
        }
      }
      return hit;
    }

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      dragging = true;
      dragStartX = lastPtrX = e.clientX;
      dragStartY = lastPtrY = e.clientY;
      dragMoved = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
    }

    function onPointerMove(e: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastPtrTime) / 1000);
      lastPtrTime = now;

      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (ptrActive) {
        ptrVx = clampNum((nx - ptrX) / dt, -2400, 2400);
        ptrVy = clampNum((ny - ptrY) / dt, -2400, 2400);
      }
      ptrX = nx;
      ptrY = ny;
      ptrActive = true;

      if (dragging && liftState.slotIndex < 0) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        dragMoved += Math.hypot(dx, dy);
        // Project drag along diagonal ribbon axis AXIS = [cos(roll), -sin(roll)]
        const axisProj = dx * Math.cos(metrics.roll) - dy * Math.sin(metrics.roll);
        scrollTarget += axisProj * 1.65;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        renderer.domElement.style.cursor = "grabbing";
      } else if (!dragging) {
        const hoverIdx = pickSlotAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor =
          liftState.slotIndex >= 0 ? "zoom-out" : hoverIdx >= 0 ? "pointer" : "grab";
      }
    }

    function onPointerUp(e: PointerEvent) {
      if (!dragging) return;
      dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      renderer.domElement.style.cursor = "grab";

      const totalMove = Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY);
      if (totalMove < 10 && dragMoved < 14) {
        if (liftState.slotIndex >= 0) {
          closeDetail();
        } else {
          const hit = pickSlotAt(e.clientX, e.clientY);
          if (hit >= 0) openSlot(hit);
        }
      }
    }

    function onPointerLeave() {
      ptrActive = false;
      ptrVx = 0;
      ptrVy = 0;
    }

    function onWheel(e: WheelEvent) {
      if (liftState.slotIndex >= 0) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      scrollTarget -= delta * 1.15;
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowCraftNote(false);
        closeDetail();
      } else if (e.key === "ArrowRight") {
        engineRef.current?.nudgeCarousel(-1);
      } else if (e.key === "ArrowLeft") {
        engineRef.current?.nudgeCarousel(1);
      }
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    // 6. ResizeObserver & Tab Visibility Pause
    const ro = new ResizeObserver(() => {
      vw = host.clientWidth || 1;
      vh = host.clientHeight || 1;
      renderer.setSize(vw, vh);
      sharedViewport.set(vw, vh);
      metrics = computeSheetMetrics(vw, vh);
    });
    ro.observe(host);

    let tabHidden = false;
    const onVisibility = () => {
      tabHidden = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    // 7. Main 60fps Cloth Simulation & Diagonal Ribbon Render Loop
    let rafId = 0;
    let lastTime = performance.now();
    let simTime = 0;
    let fpsFrames = 0;
    let fpsSince = performance.now();
    let lastFocusedIdx = 0;

    function animate(now: number) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      if (tabHidden) return;

      simTime += dt;

      // Live FPS telemetry (every 500ms like Chrome.vue)
      fpsFrames++;
      if (now - fpsSince >= 500) {
        const measured = Math.round((fpsFrames * 1000) / (now - fpsSince));
        setFps(String(measured).padStart(2, "0"));
        fpsFrames = 0;
        fpsSince = now;
      }

      // Gentle auto-drift along diagonal ribbon when idle
      if (!reducedMotion && !dragging && liftState.slotIndex < 0 && driftRef.current > 0) {
        scrollTarget -= driftRef.current * 44 * dt;
      }

      // Exponentially damped carousel scroll inertia
      const scrollLerp = 1 - Math.exp(-dt * 7.2);
      scrollCurrent += (scrollTarget - scrollCurrent) * scrollLerp;

      const totalRibbon = SLOT_COUNT * metrics.stride;
      const halfRibbon = totalRibbon * 0.5;
      const dFocal = RIG_FOCAL * vh;
      const isNarrow = vw < 860;

      // Decay pointer brush velocity when stationary
      ptrVx *= Math.exp(-dt * 12);
      ptrVy *= Math.exp(-dt * 12);

      let centerSlotMotif = lastFocusedIdx;
      let closestCenterDist = Infinity;

      for (let i = 0; i < SLOT_COUNT; i++) {
        const slot = slots[i];
        const rawX = i * metrics.stride + scrollCurrent;
        // Seamless infinite wrap into [-halfRibbon, +halfRibbon)
        let ribbonX = ((rawX + halfRibbon) % totalRibbon + totalRibbon) % totalRibbon - halfRibbon;
        if (ribbonX < -halfRibbon) ribbonX += totalRibbon;

        // Detect wrap discontinuity so cloth teleports cleanly without stretching across the screen!
        const jump = ribbonX - slot.lastRibbonX;
        if (Math.abs(jump) > totalRibbon * 0.45) {
          slot.sim.shift(jump, 0, 0);
        }
        slot.lastRibbonX = ribbonX;

        const isLifted = i === liftState.slotIndex;
        const p = isLifted ? liftState.progress : 0;

        // Compute pointer brush in cloth local coordinates if cursor hovers over this sheet
        let brush: ClothBrush | null = null;
        if (ptrActive && (Math.abs(ptrVx) > 25 || Math.abs(ptrVy) > 25)) {
          const dx = ptrX - slot.screenCenterX;
          const dy = ptrY - slot.screenCenterY;
          if (Math.abs(dx) < slot.screenHalfW * 1.1 && Math.abs(dy) < slot.screenHalfH * 1.1) {
            const u = clampNum(dx / (slot.screenHalfW * 2) + 0.5, 0, 1);
            const v = clampNum(dy / (slot.screenHalfH * 2) + 0.5, 0, 1);
            brush = {
              x: u * slot.sim.w,
              y: v * slot.sim.h,
              vx: ptrVx * 0.65,
              vy: ptrVy * 0.65,
              reach: slot.sim.w * 0.34,
            };
          }
        }

        // Step Verlet/XPBD Cloth Physics
        const targetSimX = ribbonX - slot.sim.w * 0.5;
        const targetSimY = -slot.sim.h * 0.5;
        if (!reducedMotion) {
          slot.sim.step(
            dt,
            targetSimX,
            targetSimY,
            0,
            simTime,
            windRef.current * (isLifted ? 0.42 : 1.0),
            stiffRef.current,
            brush
          );
        }

        // Upload live cloth vertices & smooth normals to GPU BufferGeometry
        const posAttr = slot.geo.attributes.position as THREE.BufferAttribute;
        const normAttr = slot.geo.attributes.normal as THREE.BufferAttribute;
        (posAttr.array as Float32Array).set(slot.sim.pos);
        (normAttr.array as Float32Array).set(slot.sim.normal);
        posAttr.needsUpdate = true;
        normAttr.needsUpdate = true;

        // Compute 3D Room Position + Facing Rotation (blending smoothly to lifted inspection hero slot)
        const [rx, ry, rz] = computeRoomPos(ribbonX, 0, 0, metrics.roll);
        const liftedX = isNarrow ? 0 : -vw * 0.19;
        const liftedY = isNarrow ? -vh * 0.14 : 0;
        const liftedZ = 210;

        const roomX = lerpNum(rx, liftedX, p);
        const roomY = lerpNum(ry, liftedY, p);
        const roomZ = lerpNum(rz, liftedZ, p);

        const about = lerpNum(RIG_TURNED, 0, p);
        const roll = lerpNum(metrics.roll, 0, p);
        const scale = lerpNum(1.0, isNarrow ? 0.96 : 1.24, p);

        const m = computeFacingMatrix(about, roll);
        // Three.js Matrix3.set takes row-major arguments and stores column-major for GLSL
        slot.clothUniforms.uFace.value.set(
          m[0], m[1], m[2],
          m[3], m[4], m[5],
          m[6], m[7], m[8]
        );
        slot.clothUniforms.uPin.value.set(
          slot.sim.x + slot.sim.w * 0.5,
          slot.sim.y + slot.sim.h * 0.5,
          slot.sim.z
        );
        slot.clothUniforms.uRoom.value.set(roomX, roomY, roomZ);
        slot.clothUniforms.uScale.value = scale;
        slot.clothUniforms.uOrderBias.value = isLifted ? 1600 : i * 4;
        slot.clothUniforms.uWash.value = isLifted ? 0 : liftState.wash;
        slot.clothUniforms.uWeaveIntensity.value = weaveRef.current;

        slot.clothMesh.renderOrder = isLifted ? 500 : 100 + Math.round((roomZ + 1200) * 0.1);
        slot.shadowMesh.renderOrder = isLifted ? 490 : 10 + i;

        // Project screen-space center & bounds for accurate picking & focus tracking
        const near = dFocal / Math.max(80, dFocal - roomZ);
        slot.screenCenterX = vw * 0.5 + roomX * near;
        slot.screenCenterY = vh * 0.5 + roomY * near;
        slot.screenHalfW = slot.sim.w * 0.5 * scale * near * lerpNum(Math.cos(RIG_TURNED), 1, p);
        slot.screenHalfH = slot.sim.h * 0.5 * scale * near;

        if (liftState.slotIndex < 0) {
          const distCenter = Math.hypot(slot.screenCenterX - vw * 0.5, slot.screenCenterY - vh * 0.5);
          if (distCenter < closestCenterDist) {
            closestCenterDist = distCenter;
            centerSlotMotif = slot.motifIndex;
          }
        }
      }

      if (liftState.slotIndex < 0 && centerSlotMotif !== lastFocusedIdx) {
        lastFocusedIdx = centerSlotMotif;
        setFocusedMotifIdx(centerSlotMotif);
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      liftTween?.kill();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      engineRef.current = null;

      for (const s of slots) {
        s.geo.dispose();
        (s.clothMesh.material as THREE.Material).dispose();
        (s.shadowMesh.material as THREE.Material).dispose();
      }
      for (const t of textures) t.dispose();
      for (const t of loadedTextures) t.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const theme = BATIK_THEMES[activeTheme] ?? BATIK_THEMES.original;
  const activeList = motifs.length > 0 ? motifs : DEFAULT_BATIK_MOTIFS;
  const currentMotif = activeList[focusedMotifIdx % activeList.length] ?? activeList[0];

  return (
    <section
      ref={containerRef}
      aria-label="Interactive Indonesian Batik Cloth Carousel"
      className={`relative w-full h-screen min-h-[680px] max-h-[1120px] overflow-hidden select-none ${className}`}
      style={{ backgroundColor: theme.bgHex, color: theme.hudText }}
    >
      {/* Full-Bleed WebGL2 Diagonal Verlet Cloth Stage */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* EDITORIAL GALLERY CHROME */}
      {showChrome && (
        <>
          {/* TOP BAR */}
          <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-5 py-5 sm:px-8 sm:py-7">
            <div className="pointer-events-auto flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
                <p className="font-mono text-[11px] font-medium tracking-[0.18em] uppercase">
                  Nusantara Archive &times; Batik Tulis
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCraftNote((v) => !v)}
                className="font-mono text-[11px] tracking-[0.14em] uppercase underline underline-offset-4 transition-opacity duration-200 hover:opacity-55 active:scale-[0.97] cursor-pointer"
                style={{ color: theme.hudMuted }}
              >
                {showCraftNote ? "Close note" : "How it works"}
              </button>
            </div>

            {/* Active Centered Motif Indicator */}
            <div
              className="pointer-events-auto hidden md:flex items-center gap-3 rounded-full px-4 py-1.5 backdrop-blur-md transition-[background-color,border-color] duration-300"
              style={{
                backgroundColor: theme.hudGlassBg,
                border: `1px solid ${theme.hudBorder}`,
              }}
            >
              <span
                className="font-mono text-[10px] tracking-[0.16em] uppercase tabular-nums"
                style={{ color: theme.hudMuted }}
              >
                No. {currentMotif.number}
              </span>
              <span className="text-xs font-semibold tracking-[0.04em]">
                {currentMotif.title}
              </span>
              <span
                className="h-3 w-px"
                style={{ backgroundColor: theme.hudBorder }}
              />
              <span
                className="font-mono text-[10px] tracking-[0.12em] uppercase"
                style={{ color: theme.hudMuted }}
              >
                {currentMotif.origin}
              </span>
            </div>
          </header>

          {/* BOTTOM BAR: MOTIF INDEX PILLS + SCROLL/DRAG/CLICK LEGEND + FPS */}
          <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-end justify-between gap-4 px-5 pb-5 sm:px-8 sm:pb-7">
            {/* Quick Motif Jump Pills */}
            <div
              className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full p-1 backdrop-blur-md"
              style={{
                backgroundColor: theme.hudGlassBg,
                border: `1px solid ${theme.hudBorder}`,
              }}
            >
              {activeList.map((m, idx) => {
                const isActive =
                  selectedSlot
                    ? selectedSlot.motif.id === m.id
                    : focusedMotifIdx === idx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => engineRef.current?.openMotifByIndex(idx)}
                    className="rounded-full px-3 py-1 font-mono text-[10px] tracking-[0.1em] uppercase transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                    style={{
                      backgroundColor: isActive ? theme.hudAccentBg : "transparent",
                      color: isActive ? theme.hudAccentText : theme.hudMuted,
                    }}
                  >
                    <span className="mr-1 opacity-70">{m.number}</span>
                    <span className="hidden sm:inline">{m.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Minimalist Codrops-style Gesture Legend & Live FPS */}
            <div className="pointer-events-auto flex items-center gap-5 font-mono text-[11px] tracking-[0.12em] uppercase">
              <p style={{ color: theme.hudMuted }}>
                {selectedSlot ? "Click outside or Esc to return" : "Scroll, drag, click"}
              </p>
              <p className="min-w-[7ch] text-right tabular-nums" aria-hidden="true">
                {fps} FPS
              </p>
            </div>
          </footer>
        </>
      )}

      {/* CLICK-TO-LIFT ARCHIVAL BATIK MONOGRAPH SHEET */}
      {selectedSlot && (
        <aside
          aria-label={`${selectedSlot.motif.title} Textile Monograph`}
          className="pointer-events-auto absolute right-5 top-1/2 z-30 w-[min(420px,calc(100%-2.5rem))] -translate-y-1/2 rounded-2xl p-6 sm:right-10 sm:p-8 backdrop-blur-xl shadow-2xl transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{
            backgroundColor: theme.sheetBg,
            border: `1px solid ${theme.sheetBorder}`,
            color: theme.hudText,
          }}
        >
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.18em] uppercase">
            <span style={{ color: theme.hudMuted }}>
              No. {selectedSlot.motif.number} &middot; Heritage Cloth
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.closeDetail()}
              className="rounded-full px-2.5 py-1 transition-opacity hover:opacity-60 active:scale-[0.96] cursor-pointer"
              style={{ border: `1px solid ${theme.hudBorder}` }}
            >
              Close &times;
            </button>
          </div>

          <h2 className="mt-5 text-3xl sm:text-4xl font-semibold tracking-tight leading-none">
            {selectedSlot.motif.title}
          </h2>
          <p
            className="mt-2 font-mono text-[11px] tracking-[0.12em] uppercase"
            style={{ color: theme.hudMuted }}
          >
            {selectedSlot.motif.region}
          </p>

          <p
            className="mt-5 text-sm leading-relaxed"
            style={{ color: theme.hudMuted }}
          >
            {selectedSlot.motif.philosophy}
          </p>

          {/* Architectural Fact Rules (DetailPage.vue editorial rhythm) */}
          <dl className="mt-6 space-y-2.5 font-mono text-[11px]">
            {[
              ["Origin", selectedSlot.motif.origin],
              ["Technique", selectedSlot.motif.technique],
              ["Era", selectedSlot.motif.era],
              ["Pigments", selectedSlot.motif.dyeLabels],
            ].map(([label, val]) => (
              <div
                key={label}
                className="flex items-baseline justify-between gap-4 pt-2.5"
                style={{ borderTop: `1px solid ${theme.hudBorder}` }}
              >
                <dt className="uppercase tracking-[0.12em]" style={{ color: theme.hudMuted }}>
                  {label}
                </dt>
                <dd className="text-right font-medium">{val}</dd>
              </div>
            ))}
          </dl>

          {/* Natural Dye Pigment Swatches + Prev/Next Controls */}
          <div className="mt-6 flex items-center justify-between pt-4" style={{ borderTop: `1px solid ${theme.hudBorder}` }}>
            <div className="flex items-center gap-2" aria-label="Natural dye palette">
              {selectedSlot.motif.dyes.map((hex) => (
                <span
                  key={hex}
                  title={hex}
                  className="h-5 w-5 rounded-full"
                  style={{
                    backgroundColor: hex,
                    border: `1px solid ${theme.hudBorder}`,
                  }}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.nudgeCarousel(-1)}
                className="rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-transform active:scale-[0.96] cursor-pointer"
                style={{ border: `1px solid ${theme.hudBorder}` }}
              >
                &larr; Prev
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.nudgeCarousel(1)}
                className="rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-transform active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: theme.hudAccentBg,
                  color: theme.hudAccentText,
                }}
              >
                Next &rarr;
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* HOW IT WORKS / CRAFT NOTE POPOVER */}
      {showCraftNote && !selectedSlot && (
        <aside
          className="pointer-events-auto absolute left-5 top-16 z-30 max-w-sm rounded-2xl p-5 backdrop-blur-xl shadow-xl sm:left-8"
          style={{
            backgroundColor: theme.sheetBg,
            border: `1px solid ${theme.sheetBorder}`,
          }}
        >
          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase">
            Cloth Physics &times; Batik Craft
          </p>
          <p className="mt-2.5 text-xs leading-relaxed" style={{ color: theme.hudMuted }}>
            Each hanging Batik Tulis sheet runs a real-time 19&times;25 XPBD Verlet cloth simulation
            with structural, shear, and bend constraints pinned at the center crown. Scroll or drag
            diagonally to billow the textiles through air drag, sweep your cursor across any weave
            to brush the fabric, and click any sheet to lift it for archival inspection.
          </p>
        </aside>
      )}
    </section>
  );
}

export default SectionBatikClothCarousel;
