"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface WardrobeGarmentItem {
  name: string;
  season?: string;
  front: string;
}

export interface SectionWardrobeRack3DProps {
  items?: WardrobeGarmentItem[];
  label?: string;
  /** 3D volumetric cloth inflation multiplier (0.2 – 1.8) */
  puff?: number;
  /** Cloth twist & ripple follow-through intensity (0 – 1.5) */
  flow?: number;
  /** Resting edge-on angle in degrees (negative, e.g. -76) */
  restAngleDeg?: number;
  className?: string;
}

const DEFAULT_GARMENTS: WardrobeGarmentItem[] = [
  {
    name: "Flight Bomber — Olive",
    season: "AW / 01",
    front: "/art/wardrobe/garment-01.png",
  },
  {
    name: "Cable Knit Crewneck — Oatmeal",
    season: "AW / 02",
    front: "/art/wardrobe/garment-02.png",
  },
  {
    name: "Brushed Suede Overshirt — Tobacco",
    season: "AW / 03",
    front: "/art/wardrobe/garment-03.png",
  },
  {
    name: "Melton Varsity Jacket — Midnight",
    season: "AW / 04",
    front: "/art/wardrobe/garment-04.png",
  },
  {
    name: "Architectural Moto Jacket — Onyx",
    season: "AW / 05",
    front: "/art/wardrobe/garment-05.png",
  },
  {
    name: "Selvedge Chore Jacket — Indigo",
    season: "AW / 06",
    front: "/art/wardrobe/garment-06.png",
  },
];

const SCALE_FACTOR = 0.44;
const CLOSED_SLOT_RATIO = 0.36;
const OPEN_SLOT_RATIO = 1.08;
const CAMERA_FOV = 6;
const REF_WIDTH = 1600;
const REF_HEIGHT = 924;
const LAYER_SHADOW = 0;
const LAYER_GARMENT = 1;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function cropAlphaBounds(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        found = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found) return canvas;

  const out = document.createElement("canvas");
  out.width = Math.max(1, maxX - minX + 1);
  out.height = Math.max(1, maxY - minY + 1);
  const outCtx = out.getContext("2d");
  outCtx?.drawImage(
    canvas,
    minX,
    minY,
    out.width,
    out.height,
    0,
    0,
    out.width,
    out.height
  );
  return out;
}

function isolateFrontCutout(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);

  // Detect optional split sheet (front + back side-by-side) and take left half
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const colCounts = new Uint32Array(canvas.width);
  for (let y = 0; y < canvas.height; y += 2) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 24) colCounts[x]++;
    }
  }

  const startX = Math.floor(canvas.width * 0.45);
  const endX = Math.floor(canvas.width * 0.9);
  let gap: [number, number] | null = null;
  let runStart = -1;

  for (let x = startX; x <= endX; x++) {
    const empty = colCounts[x] <= 1;
    if (empty && runStart < 0) runStart = x;
    if ((!empty || x === endX) && runStart >= 0) {
      if (!gap || x - runStart > gap[1] - gap[0]) gap = [runStart, x];
      runStart = -1;
    }
  }

  if (gap && gap[1] - gap[0] >= 6) {
    const splitW = (gap[0] + gap[1]) >> 1;
    const sliced = document.createElement("canvas");
    sliced.width = splitW;
    sliced.height = img.height;
    sliced
      .getContext("2d")
      ?.drawImage(img, 0, 0, splitW, img.height, 0, 0, splitW, img.height);
    return cropAlphaBounds(sliced);
  }

  return cropAlphaBounds(canvas);
}

/** Auto-detect hanger hook horizontal centroid from the top 14px silhouette */
function detectHookPivotX(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 0.5;
  const bandH = Math.min(canvas.height, 14);
  const data = ctx.getImageData(0, 0, canvas.width, bandH).data;
  let sumX = 0;
  let count = 0;
  for (let y = 0; y < bandH; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 40) {
        sumX += x;
        count++;
      }
    }
  }
  return count ? sumX / count / canvas.width : 0.5;
}

/** Dilate interior RGB outward across semi-transparent alpha rims to avoid edge halos */
function dilateAlphaEdges(
  canvas: HTMLCanvasElement,
  passes = 5
): HTMLCanvasElement {
  const { width, height } = canvas;
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.drawImage(canvas, 0, 0);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const total = width * height;
  let mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) mask[i] = data[i * 4 + 3] > 200 ? 1 : 0;

  for (let p = 0; p < passes; p++) {
    const next = mask.slice();
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (
          mask[idx] &&
          !(
            mask[idx - 1] &&
            mask[idx + 1] &&
            mask[idx - width] &&
            mask[idx + width]
          )
        ) {
          next[idx] = 0;
        }
      }
    }
    mask = next;
  }

  for (let p = 0; p < passes + 3; p++) {
    const next = mask.slice();
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (mask[idx] || data[idx * 4 + 3] < 8) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        const neighbors = [
          idx - 1,
          idx + 1,
          idx - width,
          idx + width,
          idx - width - 1,
          idx - width + 1,
          idx + width - 1,
          idx + width + 1,
        ];
        for (const nb of neighbors) {
          if (mask[nb]) {
            r += data[nb * 4];
            g += data[nb * 4 + 1];
            b += data[nb * 4 + 2];
            n++;
          }
        }
        if (n > 0) {
          data[idx * 4] = r / n;
          data[idx * 4 + 1] = g / n;
          data[idx * 4 + 2] = b / n;
          next[idx] = 1;
        }
      }
    }
    mask = next;
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

function makeCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Procedural 2.5D Volumetric Garment Geometry:
 * 2-pass Chamfer Distance Transform + silhouette inflation + high-pass luminance fabric folds.
 */
function buildVolumetricShells(
  canvas: HTMLCanvasElement,
  puff: number,
  cols = 112
): { front: THREE.PlaneGeometry; back: THREE.PlaneGeometry } {
  const origW = canvas.width;
  const origH = canvas.height;
  const rows = Math.max(16, Math.round((cols * origH) / origW));

  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const ctx = sample.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0, cols, rows);

  const px = ctx.getImageData(0, 0, cols, rows).data;
  const count = cols * rows;
  const alpha = new Float32Array(count);
  const luma = new Float32Array(count);
  const solid = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    alpha[i] = px[i * 4 + 3] / 255;
    solid[i] = alpha[i] > 0.5 ? 1 : 0;
    luma[i] =
      (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
  }

  // 2-pass Chamfer distance transform
  const dist = new Float32Array(count);
  for (let i = 0; i < count; i++) dist[i] = solid[i] ? 1e6 : 0;

  const getD = (x: number, y: number) =>
    x < 0 || y < 0 || x >= cols || y >= rows ? 0 : dist[y * cols + x];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      if (solid[idx]) {
        dist[idx] = Math.min(
          dist[idx],
          getD(x - 1, y) + 1,
          getD(x, y - 1) + 1,
          getD(x - 1, y - 1) + 1.414,
          getD(x + 1, y - 1) + 1.414
        );
      }
    }
  }
  for (let y = rows - 1; y >= 0; y--) {
    for (let x = cols - 1; x >= 0; x--) {
      const idx = y * cols + x;
      if (solid[idx]) {
        dist[idx] = Math.min(
          dist[idx],
          getD(x + 1, y) + 1,
          getD(x, y + 1) + 1,
          getD(x + 1, y + 1) + 1.414,
          getD(x - 1, y + 1) + 1.414
        );
      }
    }
  }

  // Fast separable 2-pass box blur helper
  const boxBlur = (src: Float32Array, radius: number): Float32Array => {
    const buf = src.slice();
    const tmp = new Float32Array(count);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < rows; y++) {
        let acc = 0;
        for (let x = -radius; x < cols + radius; x++) {
          acc +=
            (x + radius < cols && x + radius >= 0
              ? buf[y * cols + x + radius]
              : 0) -
            (x - radius - 1 >= 0 && x - radius - 1 < cols
              ? buf[y * cols + x - radius - 1]
              : 0);
          if (x >= 0 && x < cols) tmp[y * cols + x] = acc / (2 * radius + 1);
        }
      }
      for (let x = 0; x < cols; x++) {
        let acc = 0;
        for (let y = -radius; y < rows + radius; y++) {
          acc +=
            (y + radius < rows && y + radius >= 0
              ? tmp[(y + radius) * cols + x]
              : 0) -
            (y - radius - 1 >= 0 && y - radius - 1 < rows
              ? tmp[(y - radius - 1) * cols + x]
              : 0);
          if (y >= 0 && y < rows) buf[y * cols + x] = acc / (2 * radius + 1);
        }
      }
    }
    return buf;
  };

  const softMask = boxBlur(Float32Array.from(solid), Math.round(cols * 0.1));
  const lumaFine = boxBlur(luma, 2);
  const lumaCoarse = boxBlur(luma, 9);
  const rimWidth = cols * 0.055;
  const depth = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    if (!solid[i]) continue;
    const edgeT = Math.min(dist[i] / rimWidth, 1);
    const bevel = Math.sqrt(1 - (1 - edgeT) * (1 - edgeT)) * origW * 0.026;
    const body =
      Math.pow(Math.max(0, (softMask[i] - 0.42) / 0.58), 1.4) * origW * 0.075;
    const fold =
      Math.max(-0.12, Math.min(0.12, lumaFine[i] - lumaCoarse[i])) *
      origW *
      0.045 *
      edgeT;
    depth[i] = (bevel + body + fold) * puff;
  }

  const smoothDepth = boxBlur(depth, 3);
  for (let i = 0; i < count; i++) {
    depth[i] = smoothDepth[i] * Math.min(1, alpha[i] * 1.4);
  }

  const front = new THREE.PlaneGeometry(origW, origH, cols - 1, rows - 1);
  const fPos = front.attributes.position;
  for (let i = 0; i < count; i++) fPos.setZ(i, depth[i]);
  front.computeVertexNormals();

  const back = front.clone();
  const bPos = back.attributes.position;
  for (let i = 0; i < count; i++) bPos.setZ(i, -depth[i] * 0.8);
  back.computeVertexNormals();

  return { front, back };
}

interface ClothUniforms {
  uTwistC: { value: number };
  uTwistH: { value: number };
  uEnergy: { value: number };
  uTime: { value: number };
  uTop: { value: number };
  uH: { value: number };
  uPivotX: { value: number };
  uSway: { value: number };
}

/** Custom GLSL cloth-lag vertex twist + view-angle edge shadow shading */
function createClothMaterial(
  map: THREE.Texture,
  uniforms: ClothUniforms,
  tintHex = 0xffffff
): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    map,
    color: tintHex,
    side: THREE.DoubleSide,
    alphaTest: 0.03,
    transparent: true,
    depthWrite: true,
  });

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <alphatest_fragment>",
        `
        diffuseColor.a = smoothstep(0.03, 0.32, diffuseColor.a);
        #include <alphatest_fragment>`
      )
      .replace(
        "#include <opaque_fragment>",
        `
        float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
        outgoingLight *= mix(0.32, 1.0, smoothstep(0.05, 0.6, facing));
        #include <opaque_fragment>`
      );

    shader.vertexShader =
      `uniform float uTwistC, uTwistH, uEnergy, uTime, uTop, uH, uPivotX, uSway;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float below = clamp((uTop - transformed.y) / uH, 0.0, 1.0);
        float side = clamp(abs(transformed.x - uPivotX) / (uH * 0.33), 0.0, 1.0);
        float tw = (uTwistC * smoothstep(0.0, 0.55, below) + (uTwistH - uTwistC) * smoothstep(0.35, 1.0, below)) * (1.0 + 0.7 * side * side);
        vec2 p = vec2(transformed.x - uPivotX, transformed.z);
        float cs = cos(tw), sn = sin(tw);
        p = vec2(cs * p.x + sn * p.y, -sn * p.x + cs * p.y);
        transformed.x = p.x + uPivotX;
        transformed.z = p.y;
        transformed.z += sin(uTime * 1.05 + transformed.y * 0.016) * uH * 0.004 * below;
        float wave = transformed.y * 0.028 + uTime * 7.5;
        transformed.z += sin(wave + transformed.x * 0.01) * uH * 0.011 * uEnergy * below;
        transformed.x += sin(wave * 0.8 + 1.7) * uH * 0.004 * uEnergy * below * (0.5 + side);
        transformed.x += uSway * uH * below * below;
        `
      );
  };

  return mat;
}

/** Critically damped spring-damper integrator (SmoothDamp) */
function smoothDamp(
  current: number,
  target: number,
  velocity: number,
  smoothTime: number,
  dt: number
): [number, number] {
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const delta = current - target;
  const temp = (velocity + omega * delta) * dt;
  return [target + (delta + temp) * exp, (velocity - omega * temp) * exp];
}

class HangingGarment {
  front: HTMLCanvasElement;
  name: string;
  group = new THREE.Group();
  turn = new THREE.Group();
  hook: number;
  u: ClothUniforms;
  shell!: THREE.Mesh;
  backShell!: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  map: THREE.CanvasTexture;
  frontMat: THREE.MeshLambertMaterial;
  backMat: THREE.MeshLambertMaterial;

  target: number;
  mid: number;
  a: number;
  chest: number;
  hem: number;
  mv = 0;
  av = 0;
  cv = 0;
  hv = 0;
  energy = 0;
  sway = 0;
  sv = 0;
  acc = 0;
  xAcc = 0;
  carry = 0;
  px: number | undefined;
  pv = 0;
  slot: [number, number] = [0, 0];

  constructor(
    frontCanvas: HTMLCanvasElement,
    name: string,
    puff: number,
    restRad: number
  ) {
    this.front = frontCanvas;
    this.name = name;
    this.target = restRad;
    this.mid = restRad;
    this.a = restRad;
    this.chest = restRad;
    this.hem = restRad;

    this.hook = detectHookPivotX(frontCanvas);
    this.group.add(this.turn);

    this.u = {
      uTwistC: { value: 0 },
      uTwistH: { value: 0 },
      uEnergy: { value: 0 },
      uTime: { value: 0 },
      uTop: { value: frontCanvas.height / 2 },
      uH: { value: frontCanvas.height },
      uPivotX: { value: (this.hook - 0.5) * frontCanvas.width },
      uSway: { value: 0 },
    };

    this.map = makeCanvasTexture(dilateAlphaEdges(frontCanvas));
    this.frontMat = createClothMaterial(this.map, this.u, 0xffffff);
    this.backMat = createClothMaterial(this.map, this.u, 0x7a7a7a);
    this.buildShell(puff);

    // Soft blurred silhouette drop shadow behind garment on Layer 0
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = frontCanvas.width + 120;
    shadowCanvas.height = frontCanvas.height + 120;
    const sCtx = shadowCanvas.getContext("2d")!;
    sCtx.filter = "blur(22px)";
    sCtx.drawImage(frontCanvas, 60, 60);
    sCtx.globalCompositeOperation = "source-in";
    sCtx.filter = "none";
    sCtx.fillStyle = "#000000";
    sCtx.fillRect(0, 0, shadowCanvas.width, shadowCanvas.height);

    this.shadowMat = new THREE.MeshBasicMaterial({
      map: makeCanvasTexture(shadowCanvas),
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(shadowCanvas.width, shadowCanvas.height),
      this.shadowMat
    );
    shadowMesh.position.set(
      (0.5 - this.hook) * frontCanvas.width + 10,
      -frontCanvas.height / 2 - 26,
      -90
    );
    shadowMesh.renderOrder = -1;
    shadowMesh.layers.set(LAYER_SHADOW);
    this.turn.add(shadowMesh);
  }

  buildShell(puff: number) {
    if (this.shell) {
      this.turn.remove(this.shell, this.backShell);
      this.shell.geometry.dispose();
      this.backShell.geometry.dispose();
    }
    const { front, back } = buildVolumetricShells(this.front, puff);
    this.shell = new THREE.Mesh(front, this.frontMat);
    this.backShell = new THREE.Mesh(back, this.backMat);

    for (const mesh of [this.shell, this.backShell]) {
      mesh.position.set(
        (0.5 - this.hook) * this.front.width,
        -this.front.height / 2,
        0
      );
      mesh.layers.set(LAYER_GARMENT);
      this.turn.add(mesh);
    }
    this.backShell.renderOrder = 0;
    this.shell.renderOrder = 1;
  }

  update(dt: number, elapsed: number, flow: number) {
    this.carry += dt;
    const fixedStep = 1 / 240;
    while (this.carry >= fixedStep) {
      this.step(fixedStep);
      this.carry -= fixedStep;
    }

    this.turn.rotation.y = this.a;
    this.group.rotation.z = this.sway * 0.35 + Math.sin(elapsed * 0.6) * 0.003;
    this.u.uTwistC.value = (this.chest - this.a) * flow;
    this.u.uTwistH.value = (this.hem - this.a) * flow;
    this.u.uEnergy.value = this.energy * flow;
    this.u.uSway.value = this.sway * 0.08;
    this.u.uTime.value = elapsed;
    this.shadowMat.opacity = 0.2 * Math.sqrt(Math.max(0, Math.cos(this.a)));
  }

  private step(dt: number) {
    const prevAv = this.av;
    [this.mid, this.mv] = smoothDamp(this.mid, this.target, this.mv, 0.17, dt);
    [this.a, this.av] = smoothDamp(this.a, this.mid, this.av, 0.17, dt);

    const kChest = 200;
    const cChest = 2 * Math.sqrt(kChest) * 0.45;
    this.cv += ((this.a - this.chest) * kChest - this.cv * cChest) * dt;
    this.chest += this.cv * dt;

    const kHem = 120;
    const cHem = 2 * Math.sqrt(kHem) * 0.4;
    this.hv += ((this.chest - this.hem) * kHem - this.hv * cHem) * dt;
    this.hem += this.hv * dt;

    const targetEnergy = Math.min(
      1,
      (Math.abs(this.av) + Math.abs(this.hv) * 0.5) / 2.6
    );
    this.energy += (targetEnergy - this.energy) * Math.min(1, dt * 6);
    this.acc += ((this.av - prevAv) / dt - this.acc) * Math.min(1, dt * 20);

    const kSway = 26;
    const cSway = 2 * Math.sqrt(kSway) * 0.55;
    this.sv +=
      ((-this.acc * 9e-4 - this.xAcc * 22e-6 - this.sway) * kSway -
        this.sv * cSway) *
      dt;
    this.sway += this.sv * dt;
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.MeshBasicMaterial | undefined;
      mat?.map?.dispose();
      mat?.dispose();
    });
  }
}

/**
 * SectionWardrobeRack3D
 *
 * Interactive 3D Three.js WebGL hanging garment rack with procedural volumetric extrusion,
 * 240Hz coupled cloth-lag spring physics, dynamic accordion rack spacing, custom GLSL vertex
 * twist shaders, 4x MSAA multi-pass rendering, and keyboard-accessible inspection lightbox.
 */
export function SectionWardrobeRack3D({
  items = DEFAULT_GARMENTS,
  label = "Wardrobe",
  puff = 1.0,
  flow = 0.85,
  restAngleDeg = -76,
  className = "",
}: SectionWardrobeRack3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const setOpenRef = useRef<((idx: number) => void) | null>(null);

  const flowRef = useRef(flow);
  flowRef.current = flow;
  const restRad = THREE.MathUtils.degToRad(restAngleDeg);

  const garmentsRef = useRef<HangingGarment[]>([]);
  const previewUrlsRef = useRef<string[]>([]);

  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [displayedIdx, setDisplayedIdx] = useState(-1);
  const [transitioning, setTransitioning] = useState(false);
  const [ready, setReady] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(-1);

  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const rail = railRef.current;
    if (!container || !canvas || !rail) return;

    let cancelled = false;
    setReady(false);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 10, 200000);

    scene.add(new THREE.AmbientLight(0xffffff, 0.62 * Math.PI));
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.5 * Math.PI);
    keyLight.position.set(-0.45, 0.5, 1);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfff4e8, 0.18 * Math.PI);
    rimLight.position.set(1, 0.2, -0.4);
    scene.add(rimLight);

    scene.traverse((obj) => {
      if ((obj as THREE.Light).isLight) obj.layers.enableAll();
    });

    const rackGroup = new THREE.Group();
    scene.add(rackGroup);

    // Offscreen 4x MSAA HalfFloat render target for razor-clean premultiplied edges
    const rt = new THREE.WebGLRenderTarget(4, 4, {
      samples: 4,
      type: THREE.HalfFloatType,
    });

    const compositeGeo = new THREE.PlaneGeometry(2, 2);
    const compositeMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: rt.texture } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tex;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tex, vUv);
          if (c.a < 0.004) discard;
          gl_FragColor = vec4(c.rgb / c.a, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a);
        }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });

    const compositeQuad = new THREE.Mesh(compositeGeo, compositeMat);
    compositeQuad.frustumCulled = false;
    const compositeScene = new THREE.Scene();
    compositeScene.add(compositeQuad);
    const compositeCam = new THREE.Camera();

    let width = 1;
    let height = 1;
    let unitScale = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      unitScale = Math.min(width / REF_WIDTH, height / REF_HEIGHT);

      renderer.setSize(width, height, false);
      const dpr = renderer.getPixelRatio();
      rt.setSize(Math.round(width * dpr), Math.round(height * dpr));

      camera.aspect = width / height;
      camera.position.set(
        0,
        0,
        height / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2))
      );
      camera.updateProjectionMatrix();

      const railY = height * 0.5 - 330 * unitScale;
      const railH = Math.max(7, 14 * unitScale);
      rail.style.top = `${railY - railH / 2}px`;
      rail.style.height = `${railH}px`;
      rackGroup.position.y =
        height / 2 - (railY - railH / 2 - Math.max(2.5, 5 * unitScale));

      for (const g of garmentsRef.current) {
        g.group.scale.setScalar(SCALE_FACTOR * unitScale);
      }
    };

    const layoutSlots = (dt: number) => {
      const list = garmentsRef.current;
      if (!list.length) return;

      const s = unitScale * SCALE_FACTOR;
      const widths = list.map((g) => {
        const openT = THREE.MathUtils.clamp(
          1 - g.a / (restRad || -0.001),
          0,
          1
        );
        return (
          g.front.width *
          s *
          (CLOSED_SLOT_RATIO + (OPEN_SLOT_RATIO - CLOSED_SLOT_RATIO) * openT)
        );
      });

      let cursorX = -widths.reduce((acc, v) => acc + v, 0) / 2;
      list.forEach((g, idx) => {
        const centerX = cursorX + widths[idx] / 2;
        const velX = dt ? (centerX - (g.px ?? centerX)) / dt : 0;
        const accX = dt ? (velX - g.pv) / dt : 0;
        g.xAcc += (accX / unitScale - g.xAcc) * Math.min(1, dt * 12);
        g.px = centerX;
        g.pv = velX;
        g.group.position.x = centerX;
        g.slot = [width / 2 + cursorX, width / 2 + cursorX + widths[idx]];
        cursorX += widths[idx];
      });

      const railWidth =
        list.reduce((acc, g) => acc + g.front.width * s * CLOSED_SLOT_RATIO, 0) +
        Math.max(...list.map((g) => g.front.width)) *
          s *
          (OPEN_SLOT_RATIO - CLOSED_SLOT_RATIO) +
        140 * unitScale;

      rail.style.left = `${width / 2 - railWidth / 2}px`;
      rail.style.width = `${railWidth}px`;
    };

    const ro = new ResizeObserver(() => {
      resize();
      layoutSlots(0);
    });
    ro.observe(container);
    resize();

    // Load all garment textures in parallel for fast simultaneous mount
    (async () => {
      try {
        const loadedImages = await Promise.all(
          items.map((item) => loadImage(item.front))
        );
        if (cancelled) return;

        const built: HangingGarment[] = [];
        loadedImages.forEach((img, idx) => {
          const cutout = isolateFrontCutout(img);
          previewUrlsRef.current[idx] = cutout.toDataURL("image/webp", 0.92);
          const garment = new HangingGarment(
            cutout,
            items[idx].name,
            puff,
            restRad
          );
          garment.group.scale.setScalar(SCALE_FACTOR * unitScale);
          built.push(garment);
          rackGroup.add(garment.group);
        });

        garmentsRef.current = built;
        layoutSlots(0);
        setReady(true);
      } catch {
        // Ignore aborted texture load on rapid unmount
      }
    })();

    let activeHover = -1;

    const hitTestSlot = (e: MouseEvent | PointerEvent): number => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const topY = height / 2 - rackGroup.position.y;
      const bottomY = topY + 1250 * unitScale * SCALE_FACTOR;
      if (y < topY || y > bottomY) return -1;
      return garmentsRef.current.findIndex(
        (g) => x >= g.slot[0] && x < g.slot[1]
      );
    };

    const setOpenIndex = (idx: number) => {
      activeHover = idx;
      setHoveredIdx(idx);
      garmentsRef.current.forEach((g, i) => {
        g.target = i === idx ? 0 : restRad;
      });
    };
    setOpenRef.current = setOpenIndex;

    const onPointerMove = (e: PointerEvent) => {
      if (selectedIdxRef.current >= 0) return;
      const idx = hitTestSlot(e);
      if (idx !== activeHover) setOpenIndex(idx);
    };

    const onPointerLeave = () => {
      if (selectedIdxRef.current < 0) setOpenIndex(-1);
    };

    const onClick = (e: MouseEvent) => {
      if (selectedIdxRef.current >= 0) return;
      const idx = hitTestSlot(e);
      if (idx >= 0) setSelectedIdx(idx);
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("click", onClick);

    const clock = new THREE.Clock();
    let rafId = 0;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 1 / 30);
      const elapsed = clock.elapsedTime;

      layoutSlots(dt);
      for (const g of garmentsRef.current) {
        g.update(dt, elapsed, flowRef.current);
      }

      renderer.autoClear = false;
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      camera.layers.set(LAYER_GARMENT);
      renderer.render(scene, camera);

      renderer.setRenderTarget(null);
      renderer.clear();
      camera.layers.set(LAYER_SHADOW);
      renderer.render(scene, camera);
      renderer.render(compositeScene, compositeCam);

      rafId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("click", onClick);
      garmentsRef.current.forEach((g) => g.dispose());
      garmentsRef.current = [];
      rt.dispose();
      compositeGeo.dispose();
      compositeMat.dispose();
      renderer.dispose();
    };
  }, [items, puff, restRad]);

  // Smooth crossfade when stepping between inspected garments
  useEffect(() => {
    if (selectedIdx < 0) return;
    if (displayedIdx < 0) {
      setDisplayedIdx(selectedIdx);
      return;
    }
    if (displayedIdx === selectedIdx) return;
    setTransitioning(true);
    const timer = setTimeout(() => {
      setDisplayedIdx(selectedIdx);
      setTransitioning(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedIdx, displayedIdx]);

  const handleClose = () => {
    const prev = selectedIdx;
    setSelectedIdx(-1);
    setDisplayedIdx(-1);
    setOpenRef.current?.(prev);
  };

  // Keyboard navigation in inspection lightbox
  useEffect(() => {
    if (selectedIdx < 0) return;
    const total = items.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "ArrowLeft")
        setSelectedIdx((i) => (i - 1 + total) % total);
      if (e.key === "ArrowRight") setSelectedIdx((i) => (i + 1) % total);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const isInspecting = selectedIdx >= 0;
  const activeItem = displayedIdx >= 0 ? items[displayedIdx] : null;
  const hoveredItem = hoveredIdx >= 0 ? items[hoveredIdx] : null;

  return (
    <section
      ref={containerRef}
      className={`wui-wr3d-root relative w-full h-screen min-h-[640px] overflow-hidden select-none ${className}`}
      style={{
        backgroundColor: "var(--wr-bg)",
        color: "var(--wr-ink)",
      }}
    >
      <style>{`
        .wui-wr3d-root {
          --wr-bg: #ffffff;
          --wr-ink: #2b3461;
          --wr-muted: #6d7078;
          --wr-rail-shadow: rgba(0, 0, 0, 0.22);
        }
        [data-wui-theme="obsidian"] .wui-wr3d-root {
          --wr-bg: #0b0b0d;
          --wr-ink: #f4f4f5;
          --wr-muted: #a1a1aa;
          --wr-rail-shadow: rgba(0, 0, 0, 0.65);
        }
        [data-wui-theme="alabaster"] .wui-wr3d-root {
          --wr-bg: #ffffff;
          --wr-ink: #111827;
          --wr-muted: #6b7280;
          --wr-rail-shadow: rgba(0, 0, 0, 0.2);
        }
        [data-wui-theme="cream"] .wui-wr3d-root {
          --wr-bg: #f7f4ef;
          --wr-ink: #1c1917;
          --wr-muted: #78716c;
          --wr-rail-shadow: rgba(28, 25, 23, 0.22);
        }
        [data-wui-theme="stone"] .wui-wr3d-root {
          --wr-bg: #1c1917;
          --wr-ink: #f5f5f4;
          --wr-muted: #a8a29e;
          --wr-rail-shadow: rgba(0, 0, 0, 0.55);
        }
        [data-wui-theme="cobalt"] .wui-wr3d-root {
          --wr-bg: #071324;
          --wr-ink: #f0f6fc;
          --wr-muted: #93c5fd;
          --wr-rail-shadow: rgba(0, 0, 0, 0.65);
        }
      `}</style>

      {/* Three.js WebGL Garment Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block w-full h-full"
        style={{
          cursor: hoveredIdx >= 0 && !isInspecting ? "pointer" : "default",
          transition:
            "filter 0.55s cubic-bezier(0.22, 0.8, 0.24, 1), opacity 0.55s ease",
          filter: isInspecting ? "blur(11px)" : "none",
          opacity: isInspecting ? 0.42 : 1,
        }}
      />

      {/* Brushed Chrome Garment Rail */}
      <div
        ref={railRef}
        aria-hidden="true"
        className="absolute pointer-events-none rounded-full"
        style={{
          boxShadow: "0 5px 8px -3px var(--wr-rail-shadow)",
          background:
            "linear-gradient(180deg, #fbfbfb 0%, #d7d8d8 22%, #8e9092 48%, #c8c9ca 70%, #f1f1f1 86%, #9c9ea0 100%)",
          transition:
            "filter 0.55s cubic-bezier(0.22, 0.8, 0.24, 1), opacity 0.55s ease",
          filter: isInspecting ? "blur(11px)" : "none",
          opacity: isInspecting ? 0.42 : 1,
        }}
      >
        <div
          className="absolute left-[30%] w-[40%] top-[15%] h-[35%] rounded-[3px] blur-[0.6px]"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(30,32,36,0.58) 30%, rgba(30,32,36,0.58) 70%, transparent)",
          }}
        />
      </div>

      {/* Bottom Editorial Title & Live Hovered Piece Caption */}
      <div
        className="absolute inset-x-0 bottom-[7%] text-center pointer-events-none transition-opacity duration-400 px-4"
        style={{ opacity: ready && !isInspecting ? 1 : 0 }}
      >
        <p className="font-serif italic text-[30px] sm:text-[34px] leading-tight tracking-[0.01em]">
          {hoveredItem ? hoveredItem.name : label}
        </p>
        <p
          className="mt-1 text-xs tracking-[0.14em] uppercase"
          style={{ color: "var(--wr-muted)" }}
        >
          {hoveredItem
            ? "Click garment to inspect"
            : "Hover across rack to browse"}
        </p>
      </div>

      {/* Inspection Lightbox Overlay */}
      <div
        aria-hidden={!isInspecting}
        className="absolute inset-0 transition-opacity duration-350"
        style={{
          opacity: isInspecting ? 1 : 0,
          pointerEvents: isInspecting ? "auto" : "none",
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-6 sm:right-9 top-6 text-sm tracking-[0.08em] uppercase font-medium cursor-pointer hover:opacity-70 transition-opacity"
          style={{ color: "var(--wr-ink)" }}
        >
          Close
        </button>

        {activeItem && (
          <img
            key={displayedIdx}
            src={previewUrlsRef.current[displayedIdx] || activeItem.front}
            alt={activeItem.name}
            className="absolute left-1/2 top-[15%] h-[58%] -translate-x-1/2 object-contain transition-opacity duration-250"
            style={{
              filter: "drop-shadow(0 24px 28px rgba(0, 0, 0, 0.22))",
              opacity: transitioning ? 0 : 1,
            }}
          />
        )}

        <button
          type="button"
          aria-label="Previous garment"
          onClick={() =>
            setSelectedIdx((i) => (i - 1 + items.length) % items.length)
          }
          className="absolute top-[45%] left-6 sm:left-[calc(50%-300px)] w-10 h-10 rounded-full flex items-center justify-center text-base cursor-pointer transition-transform duration-150 active:scale-[0.94]"
          style={{
            border: "1.3px solid var(--wr-ink)",
            color: "var(--wr-ink)",
          }}
        >
          ←
        </button>

        <button
          type="button"
          aria-label="Next garment"
          onClick={() => setSelectedIdx((i) => (i + 1) % items.length)}
          className="absolute top-[45%] right-6 sm:right-auto sm:left-[calc(50%+260px)] w-10 h-10 rounded-full flex items-center justify-center text-base cursor-pointer transition-transform duration-150 active:scale-[0.94]"
          style={{
            border: "1.3px solid var(--wr-ink)",
            color: "var(--wr-ink)",
          }}
        >
          →
        </button>

        <div
          className="absolute inset-x-0 top-[79%] text-center text-xs tracking-[0.14em] uppercase"
          style={{ color: "var(--wr-muted)" }}
        >
          {activeItem &&
            `${String(displayedIdx + 1).padStart(2, "0")} / ${String(
              items.length
            ).padStart(2, "0")}${
              activeItem.season ? ` — ${activeItem.season}` : ""
            }`}
        </div>

        <div
          className="absolute inset-x-0 top-[83%] text-center font-serif italic text-2xl sm:text-[28px] px-6 transition-opacity duration-250"
          style={{ opacity: transitioning ? 0 : 1 }}
        >
          {activeItem?.name}
        </div>
      </div>
    </section>
  );
}

export default SectionWardrobeRack3D;
