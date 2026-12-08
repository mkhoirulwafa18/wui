"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { RotateCcw } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export type PixelRevealDirection = "top" | "bottom" | "left" | "right";
export type PixelRevealTrigger = "load" | "view" | "scrub";

export interface ImagePixelRevealProps {
  /** Image URL (local path or CORS-enabled external URL) */
  src?: string;
  /** Accessible alternative text */
  alt?: string;
  /** Pixel mosaic cell size in CSS pixels (reference default: 20) */
  pixelSize?: number;
  /** Relative thickness of the stochastic pixel frontier band (0.05..0.5, reference default: 0.2) */
  bandHeight?: number;
  /** Hex color of the pixel mosaic blocks, or "auto" to harmonize with the active WUI theme */
  pixelColor?: string;
  /** Direction the stochastic pixel frontier sweeps across the image */
  direction?: PixelRevealDirection;
  /** Reveal tween duration in seconds (reference default: 1.6) */
  duration?: number;
  /** Delay before mount reveal starts in seconds */
  delay?: number;
  /** GSAP easing curve (reference default: "none" / linear sweep) */
  ease?: string;
  /** Reveal trigger mode: immediate on mount, GSAP ScrollTrigger on view, or scroll-scrubbed */
  trigger?: PixelRevealTrigger;
  /** When trigger="view", replay whenever the image re-enters the viewport */
  replayOnScroll?: boolean;
  /** Optional controlled progress (0..1) overriding automatic GSAP animation */
  progress?: number;
  /** Increment to imperatively replay the reveal without remounting the shader */
  replayKey?: number;
  /** Allow clicking the frame to replay the pixel reveal */
  replayOnClick?: boolean;
  /** Render the photograph in archival monochrome */
  monochrome?: boolean;
  /** Optional editorial caption beneath the image */
  caption?: string;
  /** Additional classes applied to the outer frame container */
  className?: string;
  /** Vault viewport display mode */
  displayMode?: "primitive" | "applied";
}

// ============================================================================
// GLSL SHADERS (Faithful port of the WebGL stochastic pixel-grid reveal shader)
// ============================================================================

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uContainerRes;
  uniform float uProgress;
  uniform float uPixelSize;
  uniform float uBandHeight;
  uniform vec3 uColor;
  uniform float uDirection;
  uniform float uMonochrome;

  varying vec2 vUv;

  float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
  }

  vec2 squaresGrid(vec2 uv) {
    float safeResX = max(uResolution.x, 1.0);
    float safeResY = max(uResolution.y, 1.0);

    float containerAspectX = safeResX / safeResY;
    float containerAspectY = safeResY / safeResX;

    vec2 ratio = vec2(
      min(containerAspectX, 1.0),
      min(containerAspectY, 1.0)
    );

    return vec2(
      uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      uv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );
  }

  void main() {
    float safeResX = max(uResolution.x, 1.0);
    float safeResY = max(uResolution.y, 1.0);
    float safeConX = max(uContainerRes.x, 1.0);
    float safeConY = max(uContainerRes.y, 1.0);

    float imageAspectX = safeResX / safeResY;
    float imageAspectY = safeResY / safeResX;

    float containerAspectX = safeConX / safeConY;
    float containerAspectY = safeConY / safeConX;

    vec2 ratio = vec2(
      min(containerAspectX / imageAspectX, 1.0),
      min(containerAspectY / imageAspectY, 1.0)
    );

    vec2 coverUvs = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec4 texColor = texture2D(uTexture, coverUvs);
    if (uMonochrome > 0.5) {
      float lum = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));
      texColor.rgb = vec3(lum);
    }

    if (uProgress <= 0.0005) {
      gl_FragColor = vec4(0.0);
      return;
    }

    if (uProgress >= 0.9995) {
      gl_FragColor = vec4(texColor.rgb, 1.0);
      return;
    }

    vec2 squareUvs = squaresGrid(coverUvs);
    float gridSize = max(2.0, floor(safeConX / max(uPixelSize, 4.0)));
    vec2 grid = vec2(
      floor(squareUvs.x * gridSize) / gridSize,
      floor(squareUvs.y * gridSize) / gridSize
    );

    float coord = grid.y;
    if (uDirection > 0.5 && uDirection < 1.5) {
      coord = 1.0 - grid.y;
    } else if (uDirection >= 1.5 && uDirection < 2.5) {
      coord = 1.0 - grid.x;
    } else if (uDirection >= 2.5) {
      coord = grid.x;
    }

    float height = max(uBandHeight, 0.02);
    float progress = (1.0 + height) - (uProgress * (1.0 + height + height));

    float d = distance(coord, progress);
    float dist = 1.0 - d;
    float clampedDist = smoothstep(height, 0.0, d);

    float rand = random(grid);
    float randDist = step(1.0 - height * rand, dist);
    dist = step(1.0 - height, dist);

    float alpha = clamp(dist * (clampedDist + rand - 0.5 * (1.0 - randDist)), 0.0, 1.0);
    float revealed = step(progress, coord);

    vec3 outRgb = mix(uColor, mix(texColor.rgb, uColor, alpha), revealed);
    float outAlpha = max(revealed, alpha);

    gl_FragColor = vec4(outRgb, outAlpha);
  }
`;

// ============================================================================
// SHARED SINGLE-CONTEXT THREE.JS WEBGL PIPELINE
// Keeps GPU usage to exactly 1 WebGL context even with dozens of primitives
// mounted across an editorial page, while blitting crisp per-element canvases.
// ============================================================================

interface SharedWebGLPipeline {
  renderer: THREE.WebGLRenderer;
  camera: THREE.OrthographicCamera;
  geometry: THREE.PlaneGeometry;
  width: number;
  height: number;
}

let sharedPipeline: SharedWebGLPipeline | null = null;
let webglUnavailable = false;

function getSharedWebGLPipeline(): SharedWebGLPipeline | null {
  if (typeof window === "undefined" || webglUnavailable) return null;
  if (sharedPipeline) return sharedPipeline;

  try {
    const offscreen = document.createElement("canvas");
    const renderer = new THREE.WebGLRenderer({
      canvas: offscreen,
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(1);
    renderer.setSize(64, 64, false);
    renderer.setClearColor(0x000000, 0);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);

    sharedPipeline = {
      renderer,
      camera,
      geometry,
      width: 64,
      height: 64,
    };
    return sharedPipeline;
  } catch {
    webglUnavailable = true;
    return null;
  }
}

const DIRECTION_INDEX: Record<PixelRevealDirection, number> = {
  top: 0,
  bottom: 1,
  left: 2,
  right: 3,
};

const THEME_PIXEL_COLORS: Record<string, string> = {
  original: "#242424",
  alabaster: "#242424",
  obsidian: "#d4d4d8",
  cream: "#9a3412",
  stone: "#a8a29e",
  cobalt: "#3b82f6",
};

function parseHexToSrgbVec3(hex: string): THREE.Vector3 {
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
    return new THREE.Vector3(36 / 255, 36 / 255, 36 / 255);
  }
  return new THREE.Vector3(
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255
  );
}

function resolveThemePixelColor(node: HTMLElement | null, pixelColor: string): string {
  if (pixelColor && pixelColor !== "auto") return pixelColor;
  if (typeof document === "undefined") return "#242424";
  const themedEl =
    node?.closest<HTMLElement>("[data-wui-theme]") ??
    document.querySelector<HTMLElement>("[data-wui-theme]");
  const theme = themedEl?.getAttribute("data-wui-theme") || "original";
  return THEME_PIXEL_COLORS[theme] ?? "#242424";
}

/**
 * ImagePixelReveal
 *
 * Self-contained Three.js WebGL + GSAP stochastic pixel-grid image reveal primitive.
 * Faithful single-file port of the GLSL square-cell frontier shader from pixelimageeffect.pages.dev:
 * - Aspect-correct cover UVs and 1:1 square pixel cell quantization (`squaresGrid`)
 * - Stochastic frontier alpha band (`random(grid)` + `smoothstep` + `step`) sweeping across the frame
 * - Single shared WebGL context pipeline blitting crisp DPR-scaled frames to local `<canvas>` nodes
 * - Supports `load`, `view` (GSAP ScrollTrigger), and `scrub` modes plus controlled `progress` scrubbing
 */
export function ImagePixelReveal({
  src = "/art/hero-02.webp",
  alt = "Editorial architectural study",
  pixelSize = 20,
  bandHeight = 0.2,
  pixelColor = "auto",
  direction = "top",
  duration = 1.6,
  delay = 0.15,
  ease = "none",
  trigger = "load",
  replayOnScroll = true,
  progress,
  replayKey = 0,
  replayOnClick = true,
  monochrome = false,
  className = "",
}: ImagePixelRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const textureReadyRef = useRef(false);
  const pixelColorRef = useRef(pixelColor);
  const sizeRef = useRef({ cssW: 0, cssH: 0, physW: 0, physH: 0 });
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  pixelColorRef.current = pixelColor;

  const [materialReady, setMaterialReady] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const renderFrame = useCallback(() => {
    const pipeline = getSharedWebGLPipeline();
    const canvas = canvasRef.current;
    const scene = sceneRef.current;
    const material = materialRef.current;

    if (!pipeline || !canvas || !scene || !material || !textureReadyRef.current) return;

    const { physW, physH } = sizeRef.current;
    if (physW < 2 || physH < 2) return;

    if (physW > pipeline.width || physH > pipeline.height) {
      pipeline.width = Math.max(pipeline.width, physW);
      pipeline.height = Math.max(pipeline.height, physH);
      pipeline.renderer.setSize(pipeline.width, pipeline.height, false);
    }

    pipeline.renderer.setViewport(0, 0, physW, physH);
    pipeline.renderer.setScissor(0, 0, physW, physH);
    pipeline.renderer.setScissorTest(true);
    pipeline.renderer.setClearColor(0x000000, 0);
    pipeline.renderer.clear();
    pipeline.renderer.render(scene, pipeline.camera);

    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;

    if (canvas.width !== physW || canvas.height !== physH) {
      canvas.width = physW;
      canvas.height = physH;
    }
    ctx2d.clearRect(0, 0, physW, physH);
    ctx2d.drawImage(
      pipeline.renderer.domElement,
      0,
      pipeline.height - physH,
      physW,
      physH,
      0,
      0,
      physW,
      physH
    );
  }, []);

  // Initialize Three.js scene, ShaderMaterial, ResizeObserver, and theme watcher
  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(prefersReduced);
    if (prefersReduced) return;

    const pipeline = getSharedWebGLPipeline();
    const container = containerRef.current;
    if (!pipeline || !container) return;

    const initialColor = resolveThemePixelColor(container, pixelColor);
    const initialProgress = typeof progress === "number" ? progress : 0;

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: false,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTexture: { value: new THREE.Texture() },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uContainerRes: { value: new THREE.Vector2(1, 1) },
        uProgress: { value: initialProgress },
        uPixelSize: { value: pixelSize },
        uBandHeight: { value: bandHeight },
        uColor: { value: parseHexToSrgbVec3(initialColor) },
        uDirection: { value: DIRECTION_INDEX[direction] },
        uMonochrome: { value: monochrome ? 1.0 : 0.0 },
      },
    });

    const scene = new THREE.Scene();
    const mesh = new THREE.Mesh(pipeline.geometry, material);
    scene.add(mesh);

    sceneRef.current = scene;
    materialRef.current = material;
    setMaterialReady(true);

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      const physW = Math.max(1, Math.round(cssW * dpr));
      const physH = Math.max(1, Math.round(cssH * dpr));
      sizeRef.current = { cssW, cssH, physW, physH };
      material.uniforms.uContainerRes.value.set(cssW, cssH);
      renderFrame();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Watch active WUI theme attribute so pixelColor="auto" updates live
    const themeTarget =
      container.closest<HTMLElement>("[data-wui-theme]") ?? document.documentElement;
    const mo = new MutationObserver(() => {
      if (pixelColorRef.current !== "auto") return;
      const nextHex = resolveThemePixelColor(container, "auto");
      material.uniforms.uColor.value.copy(parseHexToSrgbVec3(nextHex));
      renderFrame();
    });
    mo.observe(themeTarget, { attributes: true, attributeFilter: ["data-wui-theme"] });

    return () => {
      ro.disconnect();
      mo.disconnect();
      scene.remove(mesh);
      textureRef.current?.dispose();
      textureRef.current = null;
      material.dispose();
      materialRef.current = null;
      sceneRef.current = null;
      textureReadyRef.current = false;
      setMaterialReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderFrame]);

  // Load / swap texture whenever `src` changes
  useEffect(() => {
    const material = materialRef.current;
    if (!materialReady || !material || reducedMotion) return;

    let cancelled = false;
    textureReadyRef.current = false;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      src,
      (tex) => {
        if (cancelled || !materialRef.current) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;

        const prevTex = textureRef.current;
        textureRef.current = tex;
        prevTex?.dispose();

        const img = tex.image as HTMLImageElement | undefined;
        const nw = img?.naturalWidth || img?.width || 1;
        const nh = img?.naturalHeight || img?.height || 1;

        materialRef.current.uniforms.uTexture.value = tex;
        materialRef.current.uniforms.uResolution.value.set(nw, nh);
        textureReadyRef.current = true;
        setWebglReady(true);
        renderFrame();
      },
      undefined,
      () => {
        if (!cancelled) {
          setWebglReady(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [src, materialReady, reducedMotion, renderFrame]);

  // Sync reactive shader uniforms without recreating the WebGL pipeline
  useEffect(() => {
    const material = materialRef.current;
    if (!material) return;
    const resolvedHex = resolveThemePixelColor(containerRef.current, pixelColor);
    material.uniforms.uPixelSize.value = pixelSize;
    material.uniforms.uBandHeight.value = bandHeight;
    material.uniforms.uColor.value.copy(parseHexToSrgbVec3(resolvedHex));
    material.uniforms.uDirection.value = DIRECTION_INDEX[direction];
    material.uniforms.uMonochrome.value = monochrome ? 1.0 : 0.0;
    renderFrame();
  }, [pixelSize, bandHeight, pixelColor, direction, monochrome, renderFrame]);

  // Sync controlled `progress` prop when provided
  useEffect(() => {
    if (typeof progress !== "number") return;
    const material = materialRef.current;
    if (!material) return;
    tweenRef.current?.kill();
    material.uniforms.uProgress.value = Math.max(0, Math.min(1, progress));
    renderFrame();
  }, [progress, renderFrame]);

  // GSAP + ScrollTrigger reveal choreography
  const { contextSafe } = useGSAP(
    () => {
      if (!materialReady || reducedMotion || typeof progress === "number") return;
      const container = containerRef.current;
      const material = materialRef.current;
      if (!container || !material) return;

      tweenRef.current?.kill();
      material.uniforms.uProgress.value = 0;
      renderFrame();

      if (trigger === "scrub") {
        tweenRef.current = gsap.fromTo(
          material.uniforms.uProgress,
          { value: 0 },
          {
            value: 1,
            ease: "none",
            onUpdate: renderFrame,
            scrollTrigger: {
              trigger: container,
              start: "top 92%",
              end: "center 42%",
              scrub: 1.1,
            },
          }
        );
      } else if (trigger === "view") {
        tweenRef.current = gsap.fromTo(
          material.uniforms.uProgress,
          { value: 0 },
          {
            value: 1,
            duration,
            ease,
            onUpdate: renderFrame,
            scrollTrigger: {
              trigger: container,
              start: "top 88%",
              end: "bottom top",
              toggleActions: replayOnScroll
                ? "play reset restart reset"
                : "play none none none",
            },
          }
        );
      } else {
        tweenRef.current = gsap.fromTo(
          material.uniforms.uProgress,
          { value: 0 },
          {
            value: 1,
            duration,
            delay: replayKey > 0 ? 0 : delay,
            ease,
            onUpdate: renderFrame,
          }
        );
      }
    },
    {
      scope: containerRef,
      dependencies: [
        materialReady,
        trigger,
        duration,
        delay,
        ease,
        replayOnScroll,
        direction,
        replayKey,
        reducedMotion,
        progress !== undefined,
      ],
    }
  );

  const handleReplay = contextSafe(() => {
    if (reducedMotion || typeof progress === "number") return;
    const material = materialRef.current;
    if (!material) return;
    tweenRef.current?.kill();
    tweenRef.current = gsap.fromTo(
      material.uniforms.uProgress,
      { value: 0 },
      {
        value: 1,
        duration,
        ease,
        onUpdate: renderFrame,
      }
    );
  });

  return (
    <div
      ref={containerRef}
      onClick={replayOnClick && typeof progress !== "number" ? handleReplay : undefined}
      className={`relative overflow-hidden select-none ${
        replayOnClick && typeof progress !== "number" ? "cursor-pointer" : ""
      } ${className}`}
    >
      {/* Semantic image for SEO, accessibility, layout sizing, and reduced-motion fallback */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          monochrome ? "grayscale" : ""
        } ${webglReady && !reducedMotion ? "opacity-0 pointer-events-none" : "opacity-100"}`}
      />

      {/* WebGL Shader Blit Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />
      )}
    </div>
  );
}

// ============================================================================
// VAULT DEMO SHOWCASE (Primitive + Applied Specimens)
// ============================================================================

const APPLIED_ARCHIVE_PLATES = [
  {
    id: "plate-01",
    index: "01",
    title: "Travertine Monolith & Fluted Glass",
    location: "Study No. 12 — North Gallery",
    src: "/art/hero-02.webp",
    aspect: "aspect-[4/5]",
    colClass: "md:col-span-6 md:col-start-2",
  },
  {
    id: "plate-02",
    index: "02",
    title: "Chrome & Terracotta Loop",
    location: "Study No. 04 — Morning Aperture",
    src: "/art/hero-01.webp",
    aspect: "aspect-[4/5]",
    colClass: "md:col-span-4 md:col-start-9 md:mt-24",
  },
  {
    id: "plate-03",
    index: "03",
    title: "Limestone Arch & Suspended Silk",
    location: "Study No. 08 — Courtyard Pavilion",
    src: "/art/hero-04.webp",
    aspect: "aspect-[4/5]",
    colClass: "md:col-span-5 md:col-start-1",
  },
  {
    id: "plate-04",
    index: "04",
    title: "Brass Harmonic Oscillator",
    location: "Study No. 15 — Kinetic Pedestal",
    src: "/art/hero-05.webp",
    aspect: "aspect-[4/5]",
    colClass: "md:col-span-5 md:col-start-7 md:mt-20",
  },
];

export function ImagePixelRevealDemo({
  pixelSize = 20,
  bandHeight = 0.2,
  pixelColor = "auto",
  direction = "top",
  duration = 1.6,
  trigger = "load",
  monochrome = false,
  displayMode = "primitive",
}: ImagePixelRevealProps) {
  const [replayNonce, setReplayNonce] = useState(0);
  const [manualProgress, setManualProgress] = useState<number | null>(null);

  const themeStyleBlock = (
    <style>{`
      .wui-pixel-reveal-root {
        --pr-bg: #ffffff;
        --pr-surface: #f7f7f7;
        --pr-fg: #171717;
        --pr-muted: #737373;
        --pr-border: rgba(23, 23, 23, 0.12);
        --pr-pill-bg: rgba(23, 23, 23, 0.06);
        --pr-pill-hover: rgba(23, 23, 23, 0.12);
      }
      [data-wui-theme="obsidian"] .wui-pixel-reveal-root {
        --pr-bg: #09090b;
        --pr-surface: #111113;
        --pr-fg: #fafafa;
        --pr-muted: #a1a1aa;
        --pr-border: rgba(255, 255, 255, 0.12);
        --pr-pill-bg: rgba(255, 255, 255, 0.08);
        --pr-pill-hover: rgba(255, 255, 255, 0.16);
      }
      [data-wui-theme="alabaster"] .wui-pixel-reveal-root {
        --pr-bg: #ffffff;
        --pr-surface: #f4f4f5;
        --pr-fg: #09090b;
        --pr-muted: #52525b;
        --pr-border: #e4e4e7;
        --pr-pill-bg: rgba(9, 9, 11, 0.05);
        --pr-pill-hover: rgba(9, 9, 11, 0.11);
      }
      [data-wui-theme="cream"] .wui-pixel-reveal-root {
        --pr-bg: #f7f4ef;
        --pr-surface: #ede8df;
        --pr-fg: #1c1917;
        --pr-muted: #78716c;
        --pr-border: #d6cfc2;
        --pr-pill-bg: rgba(154, 52, 18, 0.09);
        --pr-pill-hover: rgba(154, 52, 18, 0.16);
      }
      [data-wui-theme="stone"] .wui-pixel-reveal-root {
        --pr-bg: #1c1917;
        --pr-surface: #292524;
        --pr-fg: #f5f5f4;
        --pr-muted: #a8a29e;
        --pr-border: #44403c;
        --pr-pill-bg: rgba(245, 245, 244, 0.08);
        --pr-pill-hover: rgba(245, 245, 244, 0.16);
      }
      [data-wui-theme="cobalt"] .wui-pixel-reveal-root {
        --pr-bg: #071324;
        --pr-surface: #0d213f;
        --pr-fg: #f0f6fc;
        --pr-muted: #93c5fd;
        --pr-border: #1d467e;
        --pr-pill-bg: rgba(59, 130, 246, 0.16);
        --pr-pill-hover: rgba(59, 130, 246, 0.28);
      }
    `}</style>
  );

  if (displayMode === "primitive") {
    return (
      <div
        className="wui-pixel-reveal-root w-full min-h-screen flex flex-col items-center justify-center px-6 py-10 sm:py-14 transition-colors duration-300"
        style={{
          backgroundColor: "var(--pr-bg)",
          color: "var(--pr-fg)",
        }}
      >
        {themeStyleBlock}

        <figure className="w-full max-w-[430px] flex flex-col gap-3">
          <ImagePixelReveal
            src="/art/hero-02.webp"
            alt="Travertine monolith framed by fluted architectural glass"
            pixelSize={pixelSize}
            bandHeight={bandHeight}
            pixelColor={pixelColor}
            direction={direction}
            duration={duration}
            delay={0.55}
            trigger={trigger === "scrub" ? "load" : trigger}
            progress={manualProgress ?? undefined}
            replayKey={replayNonce}
            monochrome={monochrome}
            replayOnClick
            className="w-full aspect-[4/5]"
          />

          <figcaption
            className="flex items-center justify-between text-[11px] font-mono tracking-[0.06em]"
            style={{ color: "var(--pr-muted)" }}
          >
            <span>Plate 01 — Travertine Monolith</span>
            <span className="uppercase opacity-80">Click image to replay</span>
          </figcaption>
        </figure>

        {/* Tactile Specimen Controls: Replay + Manual Frontier Scrubber */}
        <div
          className="mt-7 w-full max-w-[430px] flex items-center gap-3 px-3.5 py-2.5 rounded-full border transition-colors"
          style={{
            backgroundColor: "var(--pr-surface)",
            borderColor: "var(--pr-border)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setManualProgress(null);
              setReplayNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: "var(--pr-pill-bg)",
              color: "var(--pr-fg)",
            }}
          >
            <RotateCcw className="w-3 h-3" />
            Replay
          </button>

          <div className="flex-1 flex items-center gap-2.5 min-w-0">
            <span
              className="text-[10px] font-mono uppercase tracking-[0.12em] shrink-0"
              style={{ color: "var(--pr-muted)" }}
            >
              Scrub
            </span>
            <input
              type="range"
              aria-label="Scrub pixel reveal progress"
              min={0}
              max={1}
              step={0.005}
              value={manualProgress ?? 1}
              onChange={(e) => setManualProgress(Number.parseFloat(e.target.value))}
              className="w-full h-1 accent-current cursor-pointer opacity-80 hover:opacity-100"
            />
            <span
              className="text-[10px] font-mono tabular-nums w-8 text-right shrink-0"
              style={{ color: "var(--pr-muted)" }}
            >
              {Math.round((manualProgress ?? 1) * 100)}%
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Applied Mode: Minimalist Swiss-Editorial Archival Scroll Gallery
  return (
    <section
      className="wui-pixel-reveal-root w-full py-20 sm:py-28 transition-colors duration-300"
      style={{
        backgroundColor: "var(--pr-bg)",
        color: "var(--pr-fg)",
      }}
    >
      {themeStyleBlock}

      <div className="max-w-[1280px] mx-auto px-6 sm:px-10">
        <header
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 mb-16 border-b"
          style={{ borderColor: "var(--pr-border)" }}
        >
          <div>
            <p
              className="text-[11px] font-mono uppercase tracking-[0.18em] mb-2"
              style={{ color: "var(--pr-muted)" }}
            >
              Archival Plates // WebGL Pixel Frontier
            </p>
            <h2 className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] leading-[1.05]">
              Spatial Material Studies
            </h2>
          </div>
          <p
            className="max-w-xs text-xs font-mono leading-relaxed"
            style={{ color: "var(--pr-muted)" }}
          >
            Scroll to trigger stochastic GLSL pixel-grid reveals across each architectural study.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-y-20 md:gap-y-28 md:gap-x-8 items-start">
          {APPLIED_ARCHIVE_PLATES.map((plate) => (
            <figure key={plate.id} className={`${plate.colClass} flex flex-col gap-3`}>
              <ImagePixelReveal
                src={plate.src}
                alt={plate.title}
                pixelSize={pixelSize}
                bandHeight={bandHeight}
                pixelColor={pixelColor}
                direction={direction}
                duration={duration}
                trigger={trigger === "scrub" ? "scrub" : "view"}
                replayOnScroll
                monochrome={monochrome}
                className={`w-full ${plate.aspect}`}
              />
              <figcaption
                className="flex items-baseline justify-between gap-4 text-xs"
                style={{ color: "var(--pr-muted)" }}
              >
                <span className="font-medium" style={{ color: "var(--pr-fg)" }}>
                  {plate.title}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] shrink-0">
                  {plate.index} / {plate.location}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ImagePixelRevealDemo;
