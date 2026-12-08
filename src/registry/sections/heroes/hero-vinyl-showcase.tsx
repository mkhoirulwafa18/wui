"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import gsap from "gsap";
import { Star, ChevronLeft, ChevronRight, Volume2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// ============================================================================
// HINDIA & INDIE MUSIC ALBUM DISCOGRAPHY DATA
// Master covers loaded seamlessly from /references/covers/ with procedural fallback
// ============================================================================

export interface AlbumReview {
  stars: number;
  source: string;
  quote: string;
}

export interface AlbumItem {
  id: string;
  title: string;
  artist: string;
  producers: string[];
  year: string;
  keyTracks: string[];
  catalog: string;
  discArt: string;
  reviews: AlbumReview[];
}

export const ALBUMS: AlbumItem[] = [
  {
    id: "menari-dengan-bayangan",
    title: "Menari Dengan Bayangan",
    artist: "Hindia",
    producers: ["Baskara Putra", "Petra Sihombing", "Kunto Aji"],
    year: "2019",
    keyTracks: ["Evaluasi", "Secukupnya", "Rumah ke Rumah", "Membasuh"],
    catalog: "SE-008-LP",
    discArt: "/references/covers/menari-dengan-bayangan.jpg",
    reviews: [
      {
        stars: 5,
        source: "ROLLING STONE ID",
        quote: "“A DEFINING MONUMENT OF INDONESIAN INDIE POP”",
      },
      {
        stars: 5,
        source: "NME ASIA",
        quote: "“CATHARTIC, BRUTALLY HONEST, AND UNFORGETTABLE”",
      },
    ],
  },
  {
    id: "membangun-dan-menghancurkan",
    title: "Membangun & Menghancurkan",
    artist: ".Feast",
    producers: ["Pandu Fuzztoni", ".Feast"],
    year: "2024",
    keyTracks: ["Konsekuens", "Tarot", "Gugatan Rakyat Menyeruak"],
    catalog: "SE-024-LP",
    discArt: "/references/covers/membangun-dan-menghancurkan.png",
    reviews: [
      {
        stars: 5,
        source: "THE JAKARTA POST",
        quote: "“RAW, VISCERAL, AND POLITICALLY SHARP”",
      },
      {
        stars: 5,
        source: "VICE",
        quote: "“THE BENCHMARK FOR MODERN INDONESIAN ROCK”",
      },
    ],
  },
  {
    id: "lagipula-hidup-akan-berakhir",
    title: "Lagipula Hidup Akan Berakhir",
    artist: "Hindia",
    producers: ["Enrico Octaviano", "Kareem Soenharjo", "Rayhan Noor"],
    year: "2023",
    keyTracks: ["Janji Palsu", "Cincin", "Berdansha, Karir Ini Tak Ada Artinya"],
    catalog: "SE-019-LP",
    discArt: "/references/covers/lagipula-hidup-akan-berakhir.jpg",
    reviews: [
      {
        stars: 5,
        source: "BILLBOARD ID",
        quote: "“AN IMMENSE 28-TRACK DYSTOPIAN MASTERPIECE”",
      },
      {
        stars: 5,
        source: "WHITEBOARD JOURNAL",
        quote: "“SPRAWLING, AMBITIOUS, AND DEEPLY PERSONAL”",
      },
    ],
  },
  {
    id: "selamat-datang-di-ujung-dunia",
    title: "Selamat Datang di Ujung Dunia",
    artist: "Lomba Sihir",
    producers: ["Rayhan Noor", "Enrico Octaviano", "Lomba Sihir"],
    year: "2021",
    keyTracks: ["Hati dan Paru-Paru", "Semua Orang Pernah Sakit Hati", "Nirwana"],
    catalog: "SE-012-LP",
    discArt: "/references/covers/selamat-datang-di-ujung-dunia.jpg",
    reviews: [
      {
        stars: 5,
        source: "NME ASIA",
        quote: "“THE ESSENTIAL SOUNDTRACK TO MODERN JAKARTA”",
      },
      {
        stars: 5,
        source: "FOLKATIVE",
        quote: "“INFECTIOUS CITY POP WITH BITTERSWEET WIT”",
      },
    ],
  },
  {
    id: "multiverses",
    title: "Multiverses",
    artist: ".Feast",
    producers: ["Wisnu Ikhsantama", ".Feast"],
    year: "2017",
    keyTracks: ["Sectumsempra", "Wives of Gomorrah", "Fastest Man Alive"],
    catalog: "SE-003-LP",
    discArt: "/references/covers/multiverses.jpg",
    reviews: [
      {
        stars: 5,
        source: "ROLLING STONE ID",
        quote: "“A MONUMENTAL, GENRE-BENDING SCI-FI ROCK ODYSSEY”",
      },
      {
        stars: 5,
        source: "HAI ONLINE",
        quote: "“PIONEERING SOUND AND UNCOMPROMISING VISION”",
      },
    ],
  },
  {
    id: "abdi-lara-insani",
    title: "Abdi Lara Insani",
    artist: ".Feast",
    producers: ["Rayhan Noor", "Vincent Rompies", ".Feast"],
    year: "2022",
    keyTracks: ["Bintang Massa Aksi", "Gugatan Rakyat Menyeruak", "Camkan"],
    catalog: "SE-016-LP",
    discArt: "/references/covers/abdi-lara-insani.jpg",
    reviews: [
      {
        stars: 5,
        source: "KOMPAS",
        quote: "“A POIGNANT POLITICAL MINI-OPERA FOR OUR TIME”",
      },
      {
        stars: 5,
        source: "THE TEMPO",
        quote: "“SHARP SATIRE WRAPPED IN ANTHEMIC RIFFS”",
      },
    ],
  },
];

// ============================================================================
// MAIN COMPONENT: HERO DISC ARC 01 (SYMMETRICAL CRADLE ARCHIVE)
// ============================================================================

export function HeroVinylShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Archival Preloader & Entrance Choreography States
  const isNoIntro =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("noIntro");

  const [loadProgress, setLoadProgress] = useState(isNoIntro ? 100 : 0);
  const [isPreloaderVisible, setIsPreloaderVisible] = useState(!isNoIntro);
  const [isIntroDone, setIsIntroDone] = useState(isNoIntro);

  useEffect(() => {
    if (isNoIntro) return;

    let startTime = performance.now();
    const duration = 780;
    let frameId: number;

    const updateCounter = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / duration);
      // Non-linear acceleration with crisp, deliberate snap at 100
      const easeP = 1 - Math.pow(1 - p, 2.5);
      const current = Math.round(easeP * 100);
      setLoadProgress(current);

      if (p < 1) {
        frameId = requestAnimationFrame(updateCounter);
      } else {
        setTimeout(() => {
          setIsIntroDone(true);
          setTimeout(() => {
            setIsPreloaderVisible(false);
          }, 850);
        }, 120);
      }
    };

    frameId = requestAnimationFrame(updateCounter);
    return () => cancelAnimationFrame(frameId);
  }, [isNoIntro]);

  const controllerRef = useRef<{
    scrollTo: (index: number) => void;
    next: () => void;
    prev: () => void;
  } | null>(null);

  // --------------------------------------------------------------------------
  // SYNTHESIZED VINYL AMBIENT & TONE GENERATOR (WEB AUDIO API)
  // --------------------------------------------------------------------------
  const toggleAudio = useCallback(() => {
    if (isPlayingAudio) {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setIsPlayingAudio(false);
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const r = Math.random();
        output[i] = r > 0.998 ? (Math.random() - 0.5) * 0.4 : (Math.random() - 0.5) * 0.015;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(800, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.045, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start();

      setIsPlayingAudio(true);
    } catch {
      setIsPlayingAudio(false);
    }
  }, [isPlayingAudio]);

  // --------------------------------------------------------------------------
  // THREE.JS WEBGL SYMMETRICAL CRADLE SETUP & ANIMATION LOOP
  // --------------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let animationFrameId: number;
    let isDisposed = false;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 7.8);
    camera.lookAt(0, 0, 0);

    // 2. High-Performance WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 3. Symmetrical Gallery Group Setup (Bigger ~1.46 scale, filling viewport)
    const galleryGroup = new THREE.Group();
    galleryGroup.rotation.x = THREE.MathUtils.degToRad(-13);
    galleryGroup.rotation.y = 0; // Strictly 0 for left-right symmetry
    galleryGroup.rotation.z = 0;
    galleryGroup.position.set(0, -0.38, 0);
    galleryGroup.scale.setScalar(1.46);
    scene.add(galleryGroup);

    // 4. Procedural Studio Equirectangular Panorama Map
    const envCanvas = document.createElement("canvas");
    envCanvas.width = 1024;
    envCanvas.height = 512;
    const envCtx = envCanvas.getContext("2d");
    if (envCtx) {
      const grad = envCtx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#484f5e");
      grad.addColorStop(0.3, "#2a303c");
      grad.addColorStop(0.5, "#1c222d");
      grad.addColorStop(0.8, "#252b36");
      grad.addColorStop(1, "#0d1017");
      envCtx.fillStyle = grad;
      envCtx.fillRect(0, 0, 1024, 512);

      // Studio overhead softbox reflection
      const softboxGrad = envCtx.createRadialGradient(512, 160, 20, 512, 160, 280);
      softboxGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      softboxGrad.addColorStop(0.5, "rgba(240, 245, 255, 0.40)");
      softboxGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      envCtx.fillStyle = softboxGrad;
      envCtx.fillRect(0, 0, 1024, 512);

      const r = 0.07;
      const strips: [number, number, number][] = [
        [0.14, r, 1.0],
        [0.4, r * 0.7, 0.6],
        [0.26, r * 1.1, 0.85],
        [0.62, r * 0.5, 0.35],
      ];
      strips.forEach(([yNorm, hNorm, alpha]) => {
        const stripGrad = envCtx.createLinearGradient(
          0,
          512 * (yNorm - hNorm),
          0,
          512 * (yNorm + hNorm)
        );
        stripGrad.addColorStop(0, "rgba(255,255,255,0)");
        stripGrad.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
        stripGrad.addColorStop(1, "rgba(255,255,255,0)");
        envCtx.fillStyle = stripGrad;
        envCtx.fillRect(0, 512 * (yNorm - hNorm), 1024, 512 * hNorm * 2);
      });
    }
    const envTexture = new THREE.CanvasTexture(envCanvas);
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    const pmremGen = new THREE.PMREMGenerator(renderer);
    const envMap = pmremGen.fromEquirectangular(envTexture);
    scene.environment = envMap.texture;
    scene.environmentIntensity = 1.15;
    envTexture.dispose();
    pmremGen.dispose();

    // 5. 4-Light Cinematic Studio Rig
    scene.add(new THREE.AmbientLight(0xffffff, 0.32));

    // Warm Grazing Key Light
    const keyLight = new THREE.DirectionalLight(0xfff9e8, 1.25);
    keyLight.position.set(2.5, -5.5, 5.5);
    scene.add(keyLight);

    // Soft Symmetrical Fill Light
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.65);
    fillLight.position.set(-4.0, -2.0, 5.0);
    scene.add(fillLight);

    // Cyan Rim Grazing Light
    const rimLight = new THREE.DirectionalLight(0x499ff5, 0.95);
    rimLight.position.set(0, 3.5, -6.0);
    scene.add(rimLight);

    // Back Key Light
    const backKeyLight = new THREE.DirectionalLight(0xfff9e8, 1.1);
    backKeyLight.position.set(-2.5, 3.0, -5.0);
    scene.add(backKeyLight);

    // Overhead Fluorescent Studio Strip Light
    RectAreaLightUniformsLib.init();
    const topLight = new THREE.RectAreaLight(0xffffff, 2.2, 7.5, 0.45);
    topLight.position.set(0, 3.4, 3.0);
    topLight.lookAt(0, 0, 0);
    scene.add(topLight);

    // 6. Procedural CD Front & Back Normal/Roughness Maps
    const createProceduralDiscTextures = (size = 512) => {
      const valueNoise = (x: number, y: number) => {
        const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        return v - Math.floor(v);
      };

      const clamp = (val: number, min: number, max: number) =>
        Math.min(max, Math.max(min, val));

      const writeNormals = (
        heightMap: Float32Array,
        data: Uint8ClampedArray,
        sz: number
      ) => {
        for (let y = 0; y < sz; y += 1) {
          for (let x = 0; x < sz; x += 1) {
            const left = heightMap[y * sz + Math.max(0, x - 1)];
            const right = heightMap[y * sz + Math.min(sz - 1, x + 1)];
            const up = heightMap[Math.max(0, y - 1) * sz + x];
            const down = heightMap[Math.min(sz - 1, y + 1) * sz + x];

            let nx = left - right;
            let ny = up - down;
            let nz = 1;

            const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
            nx *= inv;
            ny *= inv;
            nz *= inv;

            const idx = (y * sz + x) * 4;
            data[idx] = (nx * 0.5 + 0.5) * 255;
            data[idx + 1] = (ny * 0.5 + 0.5) * 255;
            data[idx + 2] = (nz * 0.5 + 0.5) * 255;
            data[idx + 3] = 255;
          }
        }
      };

      const center = size / 2;

      // Front Normal Map
      const fnData = new Uint8ClampedArray(size * size * 4);
      const fnHeight = new Float32Array(size * size);
      const texPrint = 0.35;
      const texScratches = 0.36;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = x - center;
          const dy = y - center;
          const radiusValue = Math.sqrt(dx * dx + dy * dy) + 0.0001;
          const optical = Math.sin(radiusValue * 0.6) * 0.02;
          const ink = (valueNoise(x * 0.4, y * 0.4) - 0.5) * 0.5 * texPrint;
          fnHeight[y * size + x] = optical + ink;
        }
      }

      const scratchCount = Math.floor(30 * texScratches);
      for (let scratch = 0; scratch < scratchCount; scratch++) {
        const angle = Math.random() * Math.PI * 2;
        const length = 30 + Math.random() * 220;
        const startX = Math.random() * size;
        const startY = Math.random() * size;
        const deltaX = Math.cos(angle);
        const deltaY = Math.sin(angle);
        const depth = (Math.random() * 0.7 + 0.2) * texScratches;
        for (let step = 0; step < length; step++) {
          const px = Math.round(startX + deltaX * step);
          const py = Math.round(startY + deltaY * step);
          if (px < 1 || py < 1 || px >= size - 1 || py >= size - 1) continue;
          fnHeight[py * size + px] -= depth;
        }
      }

      const dustCount = Math.floor(500 * texScratches);
      for (let dust = 0; dust < dustCount; dust++) {
        const px = Math.floor(Math.random() * size);
        const py = Math.floor(Math.random() * size);
        fnHeight[py * size + px] += (Math.random() - 0.5) * texScratches * 1.2;
      }
      writeNormals(fnHeight, fnData, size);

      // Front Roughness Map
      const frData = new Uint8ClampedArray(size * size * 4);
      const texGrain = 0.59;
      const texGloss = 1.0;
      const frontRoughBase = 0.42;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          let roughness = frontRoughBase;
          roughness += (valueNoise(x * 2.3, y * 2.3) - 0.5) * 0.35 * texGrain;
          roughness += (valueNoise(x * 0.5, y * 0.5) - 0.5) * 0.3 * texPrint;

          const dx = x - center;
          const dy = y - center;
          const radiusNorm = Math.sqrt(dx * dx + dy * dy) / (size * 0.5);

          roughness -= (Math.sin(radiusNorm * 14) * 0.5 + 0.5) * 0.5 * texGloss;
          roughness = clamp(roughness, 0.02, 1);

          const val = roughness * 255;
          const idx = (y * size + x) * 4;
          frData[idx] = val;
          frData[idx + 1] = val;
          frData[idx + 2] = val;
          frData[idx + 3] = 255;
        }
      }

      // Back Normal Map (Calibrated, smooth concentric swirl with silky refraction)
      const bnData = new Uint8ClampedArray(size * size * 4);
      const bnHeight = new Float32Array(size * size);
      const swirlHeight = 0.16; // Smooth, pleasing optical diffraction groove depth

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = x - center;
          const dy = y - center;
          const radiusValue = Math.sqrt(dx * dx + dy * dy);

          const ring = Math.sin(radiusValue * 2.6) * swirlHeight;
          const jitter = (valueNoise(x * 0.5, y * 0.5) - 0.5) * 0.015;
          bnHeight[y * size + x] = ring + jitter;
        }
      }
      writeNormals(bnHeight, bnData, size);

      // Back Roughness Map (Concentric sheen variations)
      const brData = new Uint8ClampedArray(size * size * 4);
      const backRoughBase = 0.16;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = x - center;
          const dy = y - center;
          const radiusValue = Math.sqrt(dx * dx + dy * dy);

          let roughness = backRoughBase;
          roughness += Math.sin(radiusValue * 1.6) * 0.020;
          roughness += (valueNoise(x * 1.0, y * 1.0) - 0.5) * 0.012;
          roughness = clamp(roughness, 0.04, 1);

          const val = roughness * 255;
          const idx = (y * size + x) * 4;
          brData[idx] = val;
          brData[idx + 1] = val;
          brData[idx + 2] = val;
          brData[idx + 3] = 255;
        }
      }

      const createTextureFromData = (data: Uint8ClampedArray, sz: number) => {
        const tex = new THREE.DataTexture(data, sz, sz, THREE.RGBAFormat);
        tex.needsUpdate = true;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
      };

      return {
        frontNormalMap: createTextureFromData(fnData, size),
        frontRoughnessMap: createTextureFromData(frData, size),
        backNormalMap: createTextureFromData(bnData, size),
        backRoughnessMap: createTextureFromData(brData, size),
      };
    };

    const {
      frontNormalMap,
      frontRoughnessMap,
      backNormalMap,
      backRoughnessMap,
    } = createProceduralDiscTextures();

    // 7. Lathe Geometry & Precision Hub Ring Profiles
    const discThickness = 0.016;
    const holeRadius = 0.14;
    const hubRadius = 0.24;
    const edgeBleed = 0.026;
    const edgeBevel = 0.44;
    const printedOuterRadius = 1 - edgeBleed;

    // Front & Back Printed Artwork Geometry
    const frontGeo = new THREE.RingGeometry(hubRadius, printedOuterRadius, 160, 1);
    const pos = frontGeo.attributes.position;
    const uvs = frontGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      uvs.setXY(i, px * 0.5 + 0.5, py * 0.5 + 0.5);
    }
    uvs.needsUpdate = true;
    const backGeo = frontGeo.clone();

    // Lathe Beveled Outer Edge Geometry
    const halfThick = discThickness / 2;
    const bevelRadius = 0.0015 + edgeBevel * Math.min(discThickness * 0.55, 0.018);
    const edgeInnerR = 1 - edgeBleed;
    const edgePoints = [
      new THREE.Vector2(edgeInnerR, halfThick),
      new THREE.Vector2(1 - bevelRadius, halfThick),
      new THREE.Vector2(1, halfThick - bevelRadius),
      new THREE.Vector2(1, -halfThick + bevelRadius),
      new THREE.Vector2(1 - bevelRadius, -halfThick),
      new THREE.Vector2(edgeInnerR, -halfThick),
    ];
    const edgeGeo = new THREE.LatheGeometry(edgePoints, 160);
    edgeGeo.computeVertexNormals();

    // Lathe Profile Generator for Concentric Hub Rings
    const createHubRingGeometry = (
      rIn: number,
      rOut: number,
      thick: number,
      bevelRatio: number,
      segments = 128
    ) => {
      const half = thick / 2;
      const s = Math.max(0.002, rIn);
      const span = Math.max(0.0001, rOut - s);
      const pts: THREE.Vector2[] = [new THREE.Vector2(s, -half), new THREE.Vector2(s, half)];
      for (let e = 0; e <= 5; e++) {
        const t = e / 5;
        const n = s + span * t;
        const a = half * (1 - bevelRatio) + half * bevelRatio * (0.6 + 0.4 * Math.cos(t * Math.PI * 3));
        pts.push(new THREE.Vector2(n, a));
      }
      pts.push(new THREE.Vector2(rOut, half * 0.92));
      pts.push(new THREE.Vector2(rOut, -half * 0.92));
      for (let e = 5; e >= 0; e--) {
        const t = e / 5;
        const n = s + span * t;
        const a = -(half * (1 - bevelRatio) + half * bevelRatio * (0.6 + 0.4 * Math.cos(t * Math.PI * 3)));
        pts.push(new THREE.Vector2(n, a));
      }
      const geo = new THREE.LatheGeometry(pts, segments);
      geo.computeVertexNormals();
      return geo;
    };

    // 3 Concentric Precision Lathe Hub Rings:
    const hubSpan = hubRadius - holeRadius;
    const rFrostIn = holeRadius;
    const rFrostOut = holeRadius + hubSpan * 0.34;
    const rMatrixIn = rFrostOut;
    const rMatrixOut = rFrostOut + hubSpan * 0.40;
    const rPolyIn = rMatrixOut;
    const rPolyOut = hubRadius;

    const cThick = discThickness * 1.02;
    const frostGeo = createHubRingGeometry(rFrostIn, rFrostOut, cThick * 0.96, 0.4, 96);
    const matrixGeo = createHubRingGeometry(rMatrixIn, rMatrixOut, cThick * 0.88, 0.12, 96);
    const hubGeo = createHubRingGeometry(rPolyIn, rPolyOut, cThick, 0.22, 128);

    // Picking Geometry strictly matching disc radius 1.0
    const pickGeo = new THREE.CircleGeometry(1.0, 32);
    const pickMat = new THREE.MeshBasicMaterial({
      visible: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // PBR Optical CD Platinum Silver Metallic Back Material
    // Silvery-platinum reflective base with silky rainbow diffraction grooves (never pitch black!)
    const backMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#6A7182"), // Luminous platinum silver base (not dark pitch black!)
      roughness: 0.16,
      metalness: 0.92,
      roughnessMap: backRoughnessMap,
      clearcoat: 0.65,
      clearcoatRoughness: 0.04,
      iridescence: 0.82, // Vibrant optical CD rainbow diffraction
      iridescenceIOR: 1.76,
      iridescenceThicknessRange: [160, 740], // Full smooth spectral rainbow colors
      normalMap: backNormalMap,
      normalScale: new THREE.Vector2(0.36, 0.36),
      envMapIntensity: 2.2, // Strong, crisp studio reflection
      side: THREE.DoubleSide,
    });

    // Beveled Polycarbonate Outer Lip Material
    const edgeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      roughness: 0.06,
      metalness: 0.0,
      transmission: 0.94,
      thickness: 0.018,
      ior: 1.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8,
      side: THREE.DoubleSide,
    });

    // Transparent Polycarbonate Hub Material
    const hubMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xffffff),
      roughness: 0.08,
      metalness: 0.0,
      transmission: 0.94,
      thickness: 0.02,
      ior: 1.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.8,
      side: THREE.DoubleSide,
    });

    // Frosted Hub Ring Material
    const frostMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xf5f7fb),
      roughness: 0.58,
      metalness: 0.0,
      transmission: 0.65,
      thickness: 0.016,
      ior: 1.54,
      envMapIntensity: 1.2,
      side: THREE.DoubleSide,
    });

    // Mirror Matrix Ring Material
    const matrixMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xdde3ec),
      roughness: 0.14,
      metalness: 0.92,
      clearcoat: 0.8,
      clearcoatRoughness: 0.05,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
    });

    // ========================================================================
    // 8. PRECISION RADIAL AUDIO WAVEFORM & EQUALIZER VISUALIZER RING
    // Attaches physically and tilts synchronously in 3D with the center disc
    // ========================================================================
    const eqSegments = 240;
    const eqInnerRadius = 1.022;
    const eqBaseHeight = 0.022;

    const waveformGroup = new THREE.Group();
    waveformGroup.visible = false;
    waveformGroup.renderOrder = 999;

    const waveformGeo = new THREE.BufferGeometry();
    const wavePosArr = new Float32Array((eqSegments + 1) * 2 * 3);
    const waveIndexArr: number[] = [];
    for (let p = 0; p < eqSegments; p++) {
      const topL = p * 2;
      const botL = p * 2 + 1;
      const topR = (p + 1) * 2;
      const botR = (p + 1) * 2 + 1;
      waveIndexArr.push(topL, botL, topR);
      waveIndexArr.push(topR, botL, botR);
    }
    waveformGeo.setAttribute("position", new THREE.BufferAttribute(wavePosArr, 3));
    waveformGeo.setIndex(waveIndexArr);

    const waveformMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ff6622"),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const waveformMesh = new THREE.Mesh(waveformGeo, waveformMat);
    waveformMesh.position.z = 0.026;
    waveformGroup.add(waveformMesh);

    // Delicate outer hairline orbit ring
    const haloGeo = new THREE.RingGeometry(1.020, 1.025, 160);
    const haloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#ff6622"),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = 0.024;
    waveformGroup.add(haloMesh);

    galleryGroup.add(waveformGroup);

    let waveformHover = 0;

    const updateWaveformGeometry = (
      progress: number,
      time: number,
      mouseAngle: number,
      mouseSpeed: number,
      isFlippedBack: boolean
    ) => {
      const posAttr = waveformGeo.getAttribute("position") as THREE.BufferAttribute;
      const t = time * 0.003;
      const beat = isPlayingAudio ? (Math.sin(t * 14) * 0.5 + 0.5) * 0.025 : 0;
      const backFade = isFlippedBack ? 0.2 : 1.0;

      for (let p = 0; p <= eqSegments; p++) {
        const frac = p / eqSegments;
        const theta = frac * Math.PI * 2;

        const bass = Math.sin(theta * 6 + t * 4.0) * 0.028;
        const mid = Math.cos(theta * 14 - t * 6.2) * 0.018;
        const treble = Math.sin(theta * 32 + t * 8.8) * 0.012;
        const transientSpikes =
          Math.pow(Math.abs(Math.sin(theta * 56 - t * 12.0)), 3.5) * 0.022;

        const angleDiff = Math.abs(
          Math.atan2(Math.sin(theta - mouseAngle), Math.cos(theta - mouseAngle))
        );
        const cursorProximity = Math.max(0, 1 - angleDiff / 1.3);
        const cursorSurge = cursorProximity * Math.min(0.045, 0.015 + mouseSpeed * 0.002);

        const waveHeight =
          (eqBaseHeight + bass + mid + treble + transientSpikes + cursorSurge + beat) *
          progress *
          backFade;

        const innerR = eqInnerRadius;
        const outerR = eqInnerRadius + Math.max(0.003, waveHeight);

        const cosA = Math.cos(theta);
        const sinA = Math.sin(theta);

        posAttr.setXYZ(p * 2, cosA * innerR, sinA * innerR, 0);
        posAttr.setXYZ(p * 2 + 1, cosA * outerR, sinA * outerR, 0);
      }
      posAttr.needsUpdate = true;
      waveformGeo.computeBoundingSphere();
    };

    // Theme sync - binds to WUI vibrant theme-distinct accent colors (#ff6622 / #ea580c / #f97316)
    const updateWaveformTheme = () => {
      if (!container || isDisposed) return;
      try {
        const themeEl = container.closest("[data-wui-theme]");
        const theme =
          themeEl?.getAttribute("data-wui-theme") ||
          document.documentElement.getAttribute("data-wui-theme") ||
          document.documentElement.getAttribute("data-theme") ||
          (document.documentElement.classList.contains("dark") ? "obsidian" : "cream");

        const THEME_ACCENTS: Record<string, string> = {
          cream: "#ea580c",     // Deep terracotta / vivid burnt orange (contrasts with ivory bg and charcoal text)
          obsidian: "#ff6622",  // Electric neon vermilion / molten vinyl orange (contrasts with obsidian bg and white text)
          alabaster: "#ea580c", // Rich vivid crimson-orange (contrasts with pure white bg and black text)
          stone: "#f97316",     // Radiant amber-orange (contrasts with stone slate bg and muted text)
          cobalt: "#ff6622",    // High-voltage electric coral-orange (complementary pop against deep navy)
        };

        const accentTrim = THEME_ACCENTS[theme] || "#ff6622";
        waveformMat.color.setStyle(accentTrim);
        haloMat.color.setStyle(accentTrim);
      } catch {
        waveformMat.color.set("#ff6622");
        haloMat.color.set("#ff6622");
      }
    };
    updateWaveformTheme();

    const themeObserver = new MutationObserver(updateWaveformTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-wui-theme", "style"],
    });

    const rootThemeEl = container.closest("[data-wui-theme]");
    if (rootThemeEl && rootThemeEl !== document.documentElement) {
      themeObserver.observe(rootThemeEl, {
        attributes: true,
        attributeFilter: ["data-wui-theme"],
      });
    }

    // 9. Texture Loader & Disc Mesh Pool
    const textureLoader = new THREE.TextureLoader();
    textureLoader.crossOrigin = "anonymous";

    interface DiscNode {
      index: number;
      root: THREE.Group;
      spin: THREE.Group;
      pick: THREE.Mesh;
      frontMat: THREE.MeshPhysicalMaterial;
      hover: number;
      spinX: number;
      spinY: number;
      wasVisible: boolean;
      pushX: number;
      pushY: number;
      pushZ: number;
      pushVX: number;
      pushVY: number;
      pushVZ: number;
      pushRotX: number;
      pushRotY: number;
      pushRotVX: number;
      pushRotVY: number;
    }

    const discs: DiscNode[] = [];
    const pickMeshes: THREE.Object3D[] = [];

    // Fallback Canvas Texture
    const createPlaceholderTexture = (title: string, artist: string) => {
      const cvs = document.createElement("canvas");
      cvs.width = 512;
      cvs.height = 512;
      const ctx = cvs.getContext("2d");
      if (ctx) {
        const grad = ctx.createRadialGradient(256, 256, 50, 256, 256, 256);
        grad.addColorStop(0, "#22252b");
        grad.addColorStop(1, "#09090b");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);

        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        for (let r = 70; r < 240; r += 6) {
          ctx.beginPath();
          ctx.arc(256, 256, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title.toUpperCase(), 256, 130);

        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "12px monospace";
        ctx.fillText(artist.toUpperCase(), 256, 160);
      }
      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    };

    ALBUMS.forEach((album, index) => {
      const root = new THREE.Group();
      const spin = new THREE.Group();
      root.add(spin);

      const placeholderTex = createPlaceholderTexture(album.title, album.artist);

      const frontMat = new THREE.MeshPhysicalMaterial({
        map: placeholderTex,
        roughness: 0.28,
        metalness: 0.48,
        roughnessMap: frontRoughnessMap,
        normalMap: frontNormalMap,
        normalScale: new THREE.Vector2(0.38, 0.38),
        clearcoat: 1.0,
        clearcoatRoughness: 0.035,
        iridescence: 0.55,
        iridescenceIOR: 1.6,
        iridescenceThicknessRange: [120, 600],
        envMapIntensity: 1.45,
        side: THREE.DoubleSide,
      });

      textureLoader.load(
        album.discArt,
        (loadedTex) => {
          if (isDisposed) return;
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.minFilter = THREE.LinearMipmapLinearFilter;
          loadedTex.magFilter = THREE.LinearFilter;
          frontMat.map = loadedTex;
          frontMat.needsUpdate = true;
        },
        undefined,
        () => {}
      );

      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      frontMesh.position.z = 0.0056;

      const backMesh = new THREE.Mesh(backGeo, backMat);
      backMesh.position.z = -0.0056;
      backMesh.rotation.y = Math.PI;

      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      edgeMesh.rotation.x = Math.PI / 2;

      const frostMesh = new THREE.Mesh(frostGeo, frostMat);
      frostMesh.rotation.x = Math.PI / 2;

      const matrixMesh = new THREE.Mesh(matrixGeo, matrixMat);
      matrixMesh.rotation.x = Math.PI / 2;

      const hubMesh = new THREE.Mesh(hubGeo, hubMat);
      hubMesh.rotation.x = Math.PI / 2;

      spin.add(frontMesh, backMesh, edgeMesh, frostMesh, matrixMesh, hubMesh);

      // Stationary pickMesh for exact click & hover raycasting
      const pickMesh = new THREE.Mesh(pickGeo, pickMat);
      pickMesh.userData = { index };
      pickMesh.position.z = 0.02;
      pickMeshes.push(pickMesh);
      root.add(pickMesh);

      galleryGroup.add(root);

      discs.push({
        index,
        root,
        spin,
        pick: pickMesh,
        frontMat,
        hover: 0,
        spinX: 0,
        spinY: 0,
        wasVisible: false,
        pushX: 0,
        pushY: 0,
        pushZ: 0,
        pushVX: 0,
        pushVY: 0,
        pushVZ: 0,
        pushRotX: 0,
        pushRotY: 0,
        pushRotVX: 0,
        pushRotVY: 0,
      });
    });

    // 10. Interactive Physics & Drag Modes
    let currentScroll = 0;
    let targetScroll = 0;
    let scrollVelocity = 0;

    let isDragging = false;
    let dragMode: "carousel" | "disc" = "carousel";
    let draggedDiscIndex: number | null = null;

    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastDragTime = performance.now();

    let hoveredDiscIndex: number | null = null;
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(0, 0);

    const total = ALBUMS.length;
    let continuousVelocity = 0;
    let springVelocity = 0;
    let lastScroll = 0;

    // Symmetrical Arc Bloom Entrance
    const isNoIntro =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).has("noIntro");

    const introState = {
      progress: isNoIntro ? 1 : 0,
      centerSpin: isNoIntro ? 0 : -Math.PI * 0.45,
      lift: isNoIntro ? 0 : 0.45,
    };

    if (!isNoIntro) {
      gsap.to(introState, {
        progress: 1,
        centerSpin: 0,
        lift: 0,
        duration: 1.15,
        ease: "power3.out",
        delay: 0.88, // Synchronized with preloader curtain lift
      });
    }

    const scrollTo = (index: number) => {
      let diff = (index - (targetScroll % total) + total) % total;
      if (diff > total / 2) diff -= total;
      targetScroll = targetScroll + diff;
      continuousVelocity = THREE.MathUtils.clamp(
        continuousVelocity + Math.sign(diff) * 4.5,
        -12,
        12
      );

      // Return any spun disc smoothly to front face when moving carousel
      discs.forEach((d) => {
        if (Math.abs(d.spinX) > 0.001 || Math.abs(d.spinY) > 0.001) {
          gsap.to(d, {
            spinX: 0,
            spinY: 0,
            duration: 0.65,
            ease: "power3.out",
          });
        }
      });
    };
    const next = () => {
      targetScroll = Math.round(targetScroll) + 1;
      continuousVelocity = THREE.MathUtils.clamp(continuousVelocity + 4.5, -12, 12);
    };
    const prev = () => {
      targetScroll = Math.round(targetScroll) - 1;
      continuousVelocity = THREE.MathUtils.clamp(continuousVelocity - 4.5, -12, 12);
    };

    controllerRef.current = { scrollTo, next, prev };

    // Canvas Resize Observer (Bigger presence: 1.46 scale on desktop)
    const updateSize = () => {
      if (!container || !canvas || isDisposed) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width === 0 || height === 0) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);

      if (width < 1024) {
        galleryGroup.scale.setScalar(0.96);
        galleryGroup.position.set(0, -0.60, 0);
      } else {
        const hScale = Math.min(1.55, Math.max(1.30, (height / 850) * 1.46));
        galleryGroup.scale.setScalar(hScale);
        galleryGroup.position.set(0, -0.38, 0);
      }
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    updateSize();

    // 11. Pointer Event Handlers with Free Drag Inspection & Instant Spring Return
    let lastMouseClientX = 0;
    let lastMouseClientY = 0;
    let lastMouseMoveTime = performance.now();
    let mouseVelX = 0;
    let mouseVelY = 0;
    let prevHoveredDiscIndex: number | null = null;
    let isMouseOverCanvas = true;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      lastDragTime = performance.now();
      const rect = canvas.getBoundingClientRect();

      mouse.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      mouse.y = THREE.MathUtils.clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1);
      raycaster.setFromCamera(mouse, camera);
      const visiblePickMeshes = pickMeshes.filter((m) => {
        const idx = m.userData.index;
        return typeof idx === "number" && discs[idx]?.root.visible;
      });
      const hits = raycaster.intersectObjects(visiblePickMeshes, false);

      if (hits.length > 0) {
        const activeRounded = ((Math.round(targetScroll) % total) + total) % total;
        const centerHit = hits.find((h) => h.object.userData.index === activeRounded);
        const bestHit = centerHit || hits[0];
        const hitIndex = bestHit.object.userData.index;

        if (hitIndex === activeRounded) {
          dragMode = "disc";
          draggedDiscIndex = hitIndex;
        } else {
          dragMode = "carousel";
          draggedDiscIndex = null;
        }
      } else {
        dragMode = "carousel";
        draggedDiscIndex = null;
      }

      container.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();

      const isInside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!isInside && !isDragging) {
        if (isMouseOverCanvas) {
          isMouseOverCanvas = false;
          lastMouseClientX = 0;
          lastMouseClientY = 0;
          mouseVelX = 0;
          mouseVelY = 0;
          hoveredDiscIndex = null;
          mouse.set(0, 0);
          container.style.cursor = "default";
        }
        return;
      }

      isMouseOverCanvas = true;

      mouse.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      mouse.y = THREE.MathUtils.clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1);

      const now = performance.now();
      const timeDelta = now - lastMouseMoveTime;
      if (timeDelta < 100 && timeDelta > 4 && lastMouseClientX !== 0) {
        const normFactor = 16.67 / Math.max(8, timeDelta);
        mouseVelX = THREE.MathUtils.clamp((e.clientX - lastMouseClientX) * normFactor, -30, 30);
        mouseVelY = THREE.MathUtils.clamp((e.clientY - lastMouseClientY) * normFactor, -30, 30);
      } else {
        mouseVelX = 0;
        mouseVelY = 0;
      }
      lastMouseClientX = e.clientX;
      lastMouseClientY = e.clientY;
      lastMouseMoveTime = now;

      if (isDragging) {
        const dt = now - lastDragTime;
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        lastDragTime = now;

        if (dragMode === "disc" && draggedDiscIndex !== null) {
          const disc = discs[draggedDiscIndex];
          if (disc) {
            // Free 360 degree spin while actively dragging so user can inspect the back face effortlessly
            const sensitivity = 0.009;
            disc.spinY += dx * sensitivity;
            disc.spinX = THREE.MathUtils.clamp(
              disc.spinX + dy * sensitivity,
              -Math.PI * 0.48,
              Math.PI * 0.48
            );
          }
        } else {
          const span = 5.2;
          const deltaScroll = -(dx / rect.width) * span;
          currentScroll += deltaScroll;
          targetScroll = currentScroll;

          if (dt > 8) {
            scrollVelocity = (deltaScroll / dt) * 16.67;
          }
        }
      } else {
        raycaster.setFromCamera(mouse, camera);
        const visiblePickMeshes = pickMeshes.filter((m) => {
          const idx = m.userData.index;
          return typeof idx === "number" && discs[idx]?.root.visible;
        });
        const hits = raycaster.intersectObjects(visiblePickMeshes, false);
        const activeRounded = ((Math.round(targetScroll) % total) + total) % total;
        if (hits.length > 0) {
          const centerHit = hits.find((h) => h.object.userData.index === activeRounded);
          const bestHit = centerHit || hits[0];
          hoveredDiscIndex = bestHit.object.userData.index ?? null;

          if (hoveredDiscIndex !== null && hoveredDiscIndex !== prevHoveredDiscIndex) {
            const discSpeed = Math.hypot(mouseVelX, mouseVelY);
            const wipeMinSpeed = 5.0;
            const wipePush = 0.024;
            const targetDisc = discs[hoveredDiscIndex];
            if (targetDisc && discSpeed >= wipeMinSpeed) {
              targetDisc.pushVX = THREE.MathUtils.clamp(targetDisc.pushVX + mouseVelX * wipePush, -0.4, 0.4);
              targetDisc.pushVY = THREE.MathUtils.clamp(targetDisc.pushVY - mouseVelY * wipePush, -0.4, 0.4);
            }
          }

          container.style.cursor =
            hoveredDiscIndex === activeRounded ? "grab" : "pointer";
        } else {
          hoveredDiscIndex = null;
          container.style.cursor = "default";
        }
        prevHoveredDiscIndex = hoveredDiscIndex;
      }
    };

    const onPointerLeave = () => {
      isMouseOverCanvas = false;
      lastMouseClientX = 0;
      lastMouseClientY = 0;
      mouseVelX = 0;
      mouseVelY = 0;
      if (!isDragging) {
        hoveredDiscIndex = null;
        mouse.set(0, 0);
        container.style.cursor = "default";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture?.(e.pointerId);
      } catch {}

      const moveDist = Math.hypot(lastDragX - dragStartX, lastDragY - dragStartY);
      if (moveDist < 8 && hoveredDiscIndex !== null) {
        scrollTo(hoveredDiscIndex);
      } else if (dragMode === "carousel") {
        const snapIndex = Math.round(currentScroll + scrollVelocity * 0.18);
        targetScroll = snapIndex;
        scrollVelocity = 0;
      }

      // CRITICAL: Always reset disc smoothly back to initial front face (spinX: 0, spinY: 0) upon release!
      // Back face is visible while actively holding and dragging only.
      discs.forEach((d) => {
        if (Math.abs(d.spinX) > 0.001 || Math.abs(d.spinY) > 0.001) {
          gsap.to(d, {
            spinX: 0,
            spinY: 0,
            duration: 0.75,
            ease: "power3.out",
          });
        }
      });

      draggedDiscIndex = null;
      container.style.cursor = "default";
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 18) {
        if (delta > 0) next();
        else prev();
      }
    };

    const onClick = () => {
      const moveDist = Math.hypot(lastDragX - dragStartX, lastDragY - dragStartY);
      if (moveDist < 6 && hoveredDiscIndex !== null) {
        scrollTo(hoveredDiscIndex);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("click", onClick);

    // 12. Main 60FPS Render Loop with Harmonic Oscillator Spring
    let lastTime = performance.now();
    let prevActiveIndex = -1;
    let isPaused = false;

    const handleEngineMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === "WUI_ENGINE_STATE") {
        const nextPaused = Boolean(e.data.paused);
        if (isPaused !== nextPaused) {
          isPaused = nextPaused;
          if (!isPaused && !isDisposed) {
            lastTime = performance.now();
            animationFrameId = requestAnimationFrame(tick);
          }
        }
      }
    };
    window.addEventListener("message", handleEngineMessage);

    const tick = () => {
      if (isDisposed) return;
      if (isPaused) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Harmonic Oscillator Spring
      if (!isDragging || dragMode !== "carousel") {
        const diff = targetScroll - currentScroll;
        if (Math.abs(diff) > 0.0005 || Math.abs(springVelocity) > 0.0005) {
          const snapFreq = 9.5;
          const snapDamping = 12.0;
          springVelocity += diff * snapFreq * snapFreq * dt;
          springVelocity *= Math.exp(-snapDamping * dt);
          currentScroll += springVelocity * dt;

          if (Math.abs(diff) < 0.0008 && Math.abs(springVelocity) < 0.004) {
            currentScroll = targetScroll;
            springVelocity = 0;
          }
        } else {
          currentScroll = targetScroll;
          springVelocity = 0;
        }
      } else {
        springVelocity = 0;
      }

      // Spring disc return & cursor deflection integration
      const pushDamping = 4.5;
      const pushReturn = 3.4;
      const dampFactor = Math.exp(-pushDamping * dt);
      const returnFactor = Math.min(1, dt * pushReturn);

      discs.forEach((d) => {
        d.pushX += d.pushVX * dt;
        d.pushVX *= dampFactor;
        d.pushY += d.pushVY * dt;
        d.pushVY *= dampFactor;
        d.pushZ += d.pushVZ * dt;
        d.pushVZ *= dampFactor;

        d.pushRotX += d.pushRotVX * dt;
        d.pushRotVX *= dampFactor;
        d.pushRotY += d.pushRotVY * dt;
        d.pushRotVY *= dampFactor;

        d.pushX -= d.pushX * returnFactor;
        d.pushY -= d.pushY * returnFactor;
        d.pushZ -= d.pushZ * returnFactor;
        d.pushRotX -= d.pushRotX * returnFactor;
        d.pushRotY -= d.pushRotY * returnFactor;

        // Apply physical push translation & deflection directly to disc.spin
        // Zero artificial Z-elevation: disc maintains steady scale with zero zoom jump on click/hold!
        d.spin.position.set(d.pushX, d.pushY, d.pushZ);
        d.spin.rotation.x = d.spinX + d.pushRotX;
        d.spin.rotation.y = d.spinY + d.pushRotY;
      });

      // Synchronize active index
      const isCurrentlyMoving =
        (isDragging && dragMode === "carousel") || Math.abs(targetScroll - currentScroll) > 0.04;
      setIsMoving(isCurrentlyMoving);

      const roundedIndex = ((Math.round(currentScroll) % total) + total) % total;
      if (roundedIndex !== prevActiveIndex && !isCurrentlyMoving) {
        prevActiveIndex = roundedIndex;
        setActiveIndex(roundedIndex);
      }

      // Continuous Velocity tracking
      const rawVelocity = THREE.MathUtils.clamp(
        (currentScroll - lastScroll) / Math.max(dt, 0.001),
        -40,
        40
      );
      lastScroll = currentScroll;
      const velTrackingSpeed =
        Math.abs(rawVelocity) > Math.abs(continuousVelocity) ? 14 : 6;
      continuousVelocity +=
        (rawVelocity - continuousVelocity) * Math.min(1, dt * velTrackingSpeed);
      if (Math.abs(continuousVelocity) < 0.005) continuousVelocity = 0;

      // Flow Lean, Bank, and Dip Physics
      const flowLean = 0.055;
      const flowLeanMax = 0.3;
      const flowBank = 0.32;
      const flowDip = 0.014;
      const flowDipMax = 0.09;

      const flowAngle = THREE.MathUtils.clamp(
        Math.sign(continuousVelocity) * Math.sqrt(Math.abs(continuousVelocity)) * flowLean,
        -flowLeanMax,
        flowLeanMax
      );
      const flowDrop = Math.min(flowDipMax, Math.abs(continuousVelocity) * flowDip);

      // RADIAL WAVEFORM VISUALIZER: Synchronized in 3D with center disc
      const activeCenterIndex = ((Math.round(currentScroll) % total) + total) % total;

      if (!isDragging && isMouseOverCanvas) {
        raycaster.setFromCamera(mouse, camera);
        const visiblePickMeshes = pickMeshes.filter((m) => {
          const idx = m.userData.index;
          return typeof idx === "number" && discs[idx]?.root.visible;
        });
        const hits = raycaster.intersectObjects(visiblePickMeshes, false);
        if (hits.length > 0) {
          const activeRounded = ((Math.round(targetScroll) % total) + total) % total;
          const centerHit = hits.find((h) => h.object.userData.index === activeRounded);
          const bestHit = centerHit || hits[0];
          hoveredDiscIndex = bestHit.object.userData.index ?? null;
        } else {
          hoveredDiscIndex = null;
        }
      } else if (!isMouseOverCanvas) {
        hoveredDiscIndex = null;
      }

      const isMainDiscHovered = hoveredDiscIndex !== null && hoveredDiscIndex === activeCenterIndex;
      const targetWaveformHover = isMainDiscHovered ? 1 : 0;
      waveformHover += (targetWaveformHover - waveformHover) * Math.min(1, dt * 14.0);

      const centerDisc = discs[activeCenterIndex];
      if (centerDisc && waveformHover > 0.002) {
        waveformGroup.visible = true;

        const targetWorldPos = centerDisc.root.position.clone().add(centerDisc.spin.position);
        waveformGroup.position.copy(targetWorldPos);

        // Synchronize 3D rotation with disc root + spin
        waveformGroup.rotation.x = centerDisc.root.rotation.x + centerDisc.spin.rotation.x;
        waveformGroup.rotation.y = centerDisc.root.rotation.y + centerDisc.spin.rotation.y;
        waveformGroup.rotation.z = centerDisc.root.rotation.z;
        waveformGroup.scale.copy(centerDisc.root.scale);

        const mouseAngle = Math.atan2(mouse.y, mouse.x);
        const mouseSpeed = Math.hypot(mouseVelX, mouseVelY);
        const normSpinY = Math.atan2(Math.sin(centerDisc.spinY), Math.cos(centerDisc.spinY));
        const isFlippedBack = Math.abs(normSpinY) > Math.PI * 0.45;

        updateWaveformGeometry(waveformHover, now, mouseAngle, mouseSpeed, isFlippedBack);
      } else {
        waveformGroup.visible = false;
      }

      // ======================================================================
      // 13. WIDE-SPREAD SYMMETRICAL CRADLE ARC
      // Completely constant scale (zero scale morphing when isDragging is true)
      // ======================================================================

      discs.forEach((disc) => {
        let diff = (disc.index - currentScroll) % total;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;
        if (diff === total / 2) diff = -total / 2;
        const m = diff;
        const absM = Math.abs(m);
        const isCenter = absM < 0.5;

        // Display 5 discs symmetrically across the screen (-2 to +2)
        const isVisible = absM <= 2.45;
        disc.root.visible = isVisible;
        disc.pick.visible = isVisible;
        if (!isVisible) {
          disc.wasVisible = false;
          return;
        }

        // Calibrated horizontal spread: wide, airy cradle arc without center stacking (only ~12% overlap)
        const angle = m * 0.270;
        const hSpread = 6.6;
        const arcLift = 2.2;
        const depthCurve = 1.20;

        // Kinematic separation: when active center disc is rotated/inspected in 3D, flanking discs gently yield outward
        const activeCenterDisc = discs[activeCenterIndex];
        const isCenterInspected =
          (isDragging && dragMode === "disc") ||
          (activeCenterDisc &&
            (Math.abs(activeCenterDisc.spinX) > 0.005 ||
              Math.abs(activeCenterDisc.spinY) > 0.005));
        const inspectionTilt = activeCenterDisc
          ? Math.hypot(activeCenterDisc.spinX, activeCenterDisc.spinY)
          : 0;
        const partingAmount =
          !isCenter && isCenterInspected
            ? Math.sign(m) * Math.min(0.40, 0.12 + inspectionTilt * 0.28)
            : 0;

        // X: Sinusoidal spread + kinematic parting
        const targetX = Math.sin(angle) * hSpread + partingAmount;

        // Y: Cradle smile arc
        const targetY =
          (1 - Math.cos(angle)) * arcLift +
          (isCenter ? 0.05 : 0) -
          flowDrop * (isCenter ? 0.7 : 1.0);

        // Z: Foremost center disc, progressive depth layering
        const targetZ =
          (isCenter ? 0.22 : 0) + (Math.cos(angle) - 1) * depthCurve - 0.12;

        // Bloom entrance interpolation
        const fannedX = isCenter ? targetX : targetX * introState.progress;
        const fannedY =
          targetY -
          (isCenter
            ? introState.lift * (1 - introState.progress)
            : 0.28 * (1 - introState.progress));
        const fannedZ = isCenter
          ? targetZ
          : targetZ - (1 - introState.progress) * 1.8;

        // Hover pitch and yaw
        const isHovered =
          hoveredDiscIndex === disc.index && !isDragging && isMouseOverCanvas;
        disc.hover += ((isHovered ? 1 : 0) - disc.hover) * Math.min(1, dt * 10.0);

        const safeMouseX = THREE.MathUtils.clamp(mouse.x, -1, 1);
        const safeMouseY = THREE.MathUtils.clamp(mouse.y, -1, 1);
        const hoverPitch =
          isHovered && disc.hover > 0.001 ? safeMouseY * 0.18 * disc.hover : 0;
        const hoverYaw =
          isHovered && disc.hover > 0.001 ? safeMouseX * 0.18 * disc.hover : 0;

        // Depth perspective pitch for flanking discs:
        const depthPitch = isCenter ? 0 : -0.05 * Math.min(2.0, absM);
        const targetRotX = hoverPitch + depthPitch;

        // Amphitheater inward yaw: flanking discs angle gently towards the center viewer
        const amphitheaterYaw = -angle * 0.85;
        const targetRotY =
          amphitheaterYaw +
          flowAngle * (isCenter ? 1.0 : 1.15) +
          hoverYaw;
        const fannedRotY = isCenter
          ? targetRotY + introState.centerSpin * (1 - introState.progress)
          : targetRotY * introState.progress;
        const targetRotZ = -flowAngle * flowBank * (isCenter ? 0.7 : 1.0);

        // Prominent hierarchy: active center disc is 1.10, immediate flanking discs are ~0.85, outer discs are ~0.74
        // Smooth continuous curve ensures zero jumping/popping as carousel scrolls
        const centerProximity = THREE.MathUtils.clamp(1 - Math.abs(m) * 0.72, 0, 1);
        const smoothProximity = centerProximity * centerProximity * (3 - 2 * centerProximity);
        const outerTaper = Math.max(0, (Math.abs(m) - 1.0) * 0.11);
        const targetScale = THREE.MathUtils.lerp(0.85, 1.10, smoothProximity) - outerTaper;
        const fannedScale = isCenter
          ? targetScale
          : targetScale * THREE.MathUtils.lerp(0.65, 1.0, introState.progress);

        // Visual differentiation: center disc is vibrant, flanking discs dimmed
        const focusFactor = THREE.MathUtils.clamp(1 - absM * 0.58, 0, 1);
        const luminance = THREE.MathUtils.lerp(0.40, 1.0, focusFactor);
        disc.frontMat.color.setRGB(luminance, luminance, luminance);
        disc.frontMat.envMapIntensity = THREE.MathUtils.lerp(0.50, 1.70, focusFactor);
        disc.frontMat.roughness = THREE.MathUtils.lerp(0.48, 0.24, focusFactor);
        disc.frontMat.clearcoat = THREE.MathUtils.lerp(0.25, 1.0, focusFactor);
        disc.frontMat.iridescence = THREE.MathUtils.lerp(0.12, 0.65, focusFactor);

        if (!disc.wasVisible) {
          disc.root.position.set(fannedX, fannedY, fannedZ);
          disc.root.rotation.set(targetRotX, fannedRotY, targetRotZ);
          disc.root.scale.setScalar(fannedScale);
          disc.wasVisible = true;
        } else {
          const followBase = 11;
          const followFalloff = 1.15;
          const followMin = 6.5;
          const followTight = 15;
          const k = THREE.MathUtils.clamp(
            followBase - absM * followFalloff,
            followMin,
            followTight
          );
          const followRate = Math.min(1, dt * k);

          disc.root.position.x += (fannedX - disc.root.position.x) * followRate;
          disc.root.position.y += (fannedY - disc.root.position.y) * followRate;
          disc.root.position.z += (fannedZ - disc.root.position.z) * followRate;

          disc.root.rotation.x += (targetRotX - disc.root.rotation.x) * followRate;
          disc.root.rotation.y += (fannedRotY - disc.root.rotation.y) * followRate;
          disc.root.rotation.z += (targetRotZ - disc.root.rotation.z) * followRate;

          disc.root.scale.x += (fannedScale - disc.root.scale.x) * followRate;
          disc.root.scale.y += (fannedScale - disc.root.scale.y) * followRate;
          disc.root.scale.z += (fannedScale - disc.root.scale.z) * followRate;
        }

        // Layering order: center disc is foremost
        disc.root.renderOrder = isCenter ? 600 : Math.round(500 - absM * 20);
      });

      // ======================================================================
      // 14. TWO-PASS DEPTH ISOLATION: Zero Collision on 3D Inspection
      // When center disc is being inspected (dragged or tilted), clear depth
      // buffer before rendering center disc + waveform so flanking discs
      // NEVER slice, clip, or occlude the active center disc!
      // ======================================================================
      const activeCenter = discs[activeCenterIndex];
      const isInspectingDisc =
        (isDragging && dragMode === "disc") ||
        (activeCenter &&
          (Math.abs(activeCenter.spinX) > 0.005 || Math.abs(activeCenter.spinY) > 0.005));

      if (isInspectingDisc && activeCenter) {
        renderer.autoClear = false;
        renderer.clear(); // Clear color, depth, and stencil once at the start of frame

        // Pass 1: Render background scene & flanking discs
        activeCenter.root.visible = false;
        const wasWaveformVis = waveformGroup.visible;
        waveformGroup.visible = false;
        renderer.render(scene, camera);

        // Reset depth buffer ONLY (color buffer of flanking discs is preserved!)
        renderer.clearDepth();

        // Pass 2: Render active center disc & waveform on top without depth clipping
        activeCenter.root.visible = true;
        waveformGroup.visible = wasWaveformVis;
        discs.forEach((d) => {
          if (d.index !== activeCenterIndex) d.root.visible = false;
        });
        renderer.render(scene, camera);

        // Restore renderer.autoClear & visibility flags for subsequent frames & raycasting
        renderer.autoClear = true;
        discs.forEach((d) => {
          let dDiff = (d.index - currentScroll) % total;
          if (dDiff > total / 2) dDiff -= total;
          if (dDiff < -total / 2) dDiff += total;
          d.root.visible = Math.abs(dDiff) <= 2.45;
        });
      } else {
        renderer.render(scene, camera);
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    tick();

    // 14. Resource Cleanup
    return () => {
      isDisposed = true;
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("message", handleEngineMessage);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("click", onClick);

      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }

      frontGeo.dispose();
      backGeo.dispose();
      edgeGeo.dispose();
      frostGeo.dispose();
      matrixGeo.dispose();
      hubGeo.dispose();
      pickGeo.dispose();
      pickMat.dispose();
      backMat.dispose();
      edgeMat.dispose();
      hubMat.dispose();
      frostMat.dispose();
      matrixMat.dispose();
      waveformMat.dispose();
      waveformGeo.dispose();
      haloMat.dispose();
      haloGeo.dispose();
      frontNormalMap.dispose();
      frontRoughnessMap.dispose();
      backNormalMap.dispose();
      backRoughnessMap.dispose();
      renderer.dispose();
    };
  }, []);

  // Controller Handlers
  const activeAlbum = ALBUMS[activeIndex] ?? ALBUMS[0];

  const nextAlbum = useCallback(() => {
    controllerRef.current?.next();
  }, []);

  const prevAlbum = useCallback(() => {
    controllerRef.current?.prev();
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") nextAlbum();
      else if (e.key === "ArrowLeft") prevAlbum();
    },
    [nextAlbum, prevAlbum]
  );

  return (
    <section
      ref={containerRef}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Symmetrical Disc Arc Hero - Sun Eater Vinyl Archive"
      className="relative w-full h-[100svh] min-h-[720px] max-h-[1080px] overflow-hidden bg-background text-foreground transition-colors duration-300 focus:outline-hidden select-none flex flex-col justify-between"
    >
      {/* 0. ARCHIVAL PRELOADER CURTAIN */}
      <AnimatePresence>
        {isPreloaderVisible && (
          <motion.div
            initial={{ opacity: 1, y: 0 }}
            animate={isIntroDone ? { y: "-100%" } : { y: 0 }}
            transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-0 z-50 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-background text-foreground border-b border-border/40 select-none overflow-hidden"
          >
            {/* Preloader Top Bar */}
            <div className="flex items-center justify-between font-mono text-[9px] sm:text-[10px] tracking-widest text-muted-foreground uppercase">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                <span>SUN EATER ARCHIVES // VOL. 02</span>
              </div>
              <div className="hidden sm:block">
                <span>[ HI-FI VINYL CALIBRATION ]</span>
              </div>
              <div>
                <span>REV. 33 ⅓ RPM</span>
              </div>
            </div>

            {/* Preloader Center Spindle & Counter */}
            <div className="flex flex-col items-center justify-center text-center my-auto">
              {/* Spindle Reticle SVG */}
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-border/80 animate-[spin_12s_linear_infinite]" />
                <div className="absolute inset-2 rounded-full border border-primary/40 border-dashed animate-[spin_7s_linear_infinite_reverse]" />
                <div className="w-5 h-5 rounded-full bg-card border border-primary flex items-center justify-center shadow-xs">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                </div>
              </div>

              {/* Large Monospace Numeric Counter */}
              <div className="mt-6 flex items-baseline justify-center gap-1 font-mono text-4xl sm:text-5xl font-light tracking-tighter text-foreground">
                <span>{String(loadProgress).padStart(2, "0")}</span>
                <span className="text-base sm:text-lg text-primary font-medium">%</span>
              </div>

              {/* Hairline Progress Bar */}
              <div className="mt-4 w-48 sm:w-64 h-[2px] bg-border/50 overflow-hidden relative rounded-full">
                <div
                  className="h-full bg-primary transition-all duration-75"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>

              <span className="mt-3 text-[9px] sm:text-[10px] font-mono tracking-[0.22em] text-muted-foreground uppercase">
                CALIBRATING OPTICAL VINYL ARCHIVE
              </span>
            </div>

            {/* Preloader Bottom Bar */}
            <div className="flex items-center justify-between font-mono text-[9px] sm:text-[10px] tracking-widest text-muted-foreground uppercase">
              <span>[ 180G VIRGIN VINYL MASTER ]</span>
              <span className="hidden sm:inline">STEREO HI-FI REPRODUCTION</span>
              <span>[ 0{activeIndex + 1} // 0{ALBUMS.length} ]</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. 35mm FILM GRAIN NOISE OVERLAY */}
      <div
        className="pointer-events-none absolute inset-0 z-40 opacity-[0.20] mix-blend-overlay filter contrast-[75%] brightness-[70%]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundSize: "125px 125px",
        }}
      />

      {/* 2. TOP EDITORIAL NAVIGATION & HEADLINE SUITE (ALIGNED AT TOP HORIZON) */}
      <header className="relative w-full px-6 sm:px-10 lg:px-14 pt-5 sm:pt-7 z-40 pointer-events-auto">
        {/* Top-Left: Hexagonal Brand Mark & Archival Badge */}
        <motion.div
          initial={isNoIntro ? false : { opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: isNoIntro ? 0 : 0.88, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-6 sm:left-10 lg:left-14 top-5 sm:top-7 flex items-center gap-3 z-10"
        >
          <div className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-card/70 border border-border/80 backdrop-blur-xs shadow-xs">
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-primary fill-primary/20 stroke-[1.8]"
            >
              <polygon
                points="12 2, 21 7, 21 17, 12 22, 3 17, 3 7"
                stroke="currentColor"
              />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-muted-foreground leading-none">
              ARCHIVE // VOL. 02
            </span>
            <span className="font-serif text-xs sm:text-sm font-bold tracking-tight text-foreground uppercase mt-0.5">
              SUN EATER
            </span>
          </div>
        </motion.div>

        {/* Top-Right: Rotating Circular Audio Badge / Index Dial */}
        <motion.div
          initial={isNoIntro ? false : { opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: isNoIntro ? 0 : 0.92, ease: [0.16, 1, 0.3, 1] }}
          className="absolute right-6 sm:right-10 lg:right-14 top-5 sm:top-7 z-10 group cursor-pointer flex items-center gap-3"
          onClick={toggleAudio}
          role="button"
          tabIndex={0}
          title={isPlayingAudio ? "Mute audio preview" : "Play vinyl crackle preview"}
        >
          <div className="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className="w-full h-full animate-[spin_18s_linear_infinite]"
            >
              <defs>
                <path
                  id="circlePathArc"
                  d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0"
                />
              </defs>
              <text className="text-[9px] font-mono uppercase tracking-[0.24em] fill-muted-foreground">
                <textPath href="#circlePathArc" startOffset="0%">
                  • SUN EATER SOUND ARCHIVES • HI-RES STEREO
                </textPath>
              </text>
            </svg>
            <div className="absolute inset-0 m-auto w-7 h-7 sm:w-7.5 sm:h-7.5 rounded-full border border-border/90 bg-card/80 backdrop-blur-xs flex items-center justify-center text-[10px] font-mono font-bold text-foreground group-hover:scale-105 group-hover:border-primary transition-all">
              {isPlayingAudio ? (
                <Volume2 className="w-3.5 h-3.5 text-primary animate-pulse" />
              ) : (
                `0${activeIndex + 1}`
              )}
            </div>
          </div>
        </motion.div>

        {/* Top-Center: Refined Headline, Subtitle, and 3 Chips aligned at top with Left & Right components */}
        <motion.div
          initial={isNoIntro ? false : { opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: isNoIntro ? 0 : 0.96, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center max-w-2xl sm:max-w-3xl lg:max-w-4xl mx-auto px-16 sm:px-24"
        >
          {/* Main Title: Pushed upper, perfectly aligned */}
          <AnimatePresence mode="wait">
            <motion.h1
              key={`title-${activeAlbum.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="font-[family-name:var(--font-cinzel)] text-xl sm:text-2xl md:text-3xl lg:text-[38px] font-medium tracking-[0.05em] uppercase text-foreground leading-tight whitespace-nowrap"
            >
              {activeAlbum.title}
            </motion.h1>
          </AnimatePresence>

          {/* Subtitle Bar */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`sub-${activeAlbum.id}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25, delay: 0.03 }}
              className="mt-1 sm:mt-1.5 flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-mono tracking-[0.18em] uppercase text-muted-foreground"
            >
              <span className="font-semibold text-foreground">{activeAlbum.artist}</span>
              <span>•</span>
              <span className="hidden sm:inline">PROD. BY {activeAlbum.producers[0]}</span>
              <span className="hidden sm:inline">•</span>
              <span>ARCHIVAL EDITION</span>
            </motion.div>
          </AnimatePresence>

          {/* 3 Horizontal Pill Boxes */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`chips-${activeAlbum.id}`}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.24, delay: 0.06 }}
              className="mt-2 sm:mt-2.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5"
            >
              {/* Chip 1: Catalog */}
              <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-border/80 bg-card/60 backdrop-blur-xs font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-foreground font-semibold">CATALOG</span>
                <span>[{activeAlbum.catalog}]</span>
              </div>

              {/* Chip 2: Release Year */}
              <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-border/80 bg-card/60 backdrop-blur-xs font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-muted-foreground">
                <span className="text-foreground font-semibold">RELEASE</span>
                <span>[{activeAlbum.year}]</span>
              </div>

              {/* Chip 3: Audio Format & Speed */}
              <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full border border-border/80 bg-card/60 backdrop-blur-xs font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-muted-foreground">
                <span className="text-foreground font-semibold">FORMAT</span>
                <span>[180G VINYL • 33 ⅓ RPM]</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </header>

      {/* 3. SYMMETRICAL FLANKING CHEVRON BUTTONS */}
      <motion.div
        initial={isNoIntro ? false : { opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.75, delay: isNoIntro ? 0 : 1.04, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-30 pointer-events-auto"
      >
        <button
          type="button"
          onClick={prevAlbum}
          aria-label="Previous album"
          className="p-2.5 sm:p-3 rounded-full border border-border/80 bg-card/60 hover:bg-card/90 backdrop-blur-xs text-foreground hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-xs"
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </motion.div>

      <motion.div
        initial={isNoIntro ? false : { opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.75, delay: isNoIntro ? 0 : 1.04, ease: [0.16, 1, 0.3, 1] }}
        className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-30 pointer-events-auto"
      >
        <button
          type="button"
          onClick={nextAlbum}
          aria-label="Next album"
          className="p-2.5 sm:p-3 rounded-full border border-border/80 bg-card/60 hover:bg-card/90 backdrop-blur-xs text-foreground hover:scale-110 active:scale-95 transition-all cursor-pointer shadow-xs"
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </motion.div>

      {/* 4. GENUINE THREE.JS WEBGL CRADLE CANVAS (BIGGER ARCHIVAL PRESENCE) */}
      <div className="absolute inset-0 z-20 pointer-events-auto overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full block focus:outline-hidden touch-none"
        />
      </div>

      {/* 5. BOTTOM EDITORIAL REVIEW BAR & PLAYBACK CONTROLS */}
      <motion.footer
        initial={isNoIntro ? false : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: isNoIntro ? 0 : 1.10, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full px-6 sm:px-10 lg:px-14 pb-5 sm:pb-7 z-40 pointer-events-none flex flex-col items-center"
      >
        <AnimatePresence mode="wait">
          {!isMoving && (
            <motion.div
              key={`quote-${activeAlbum.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, delay: 0.08 }}
              className="flex flex-col items-center text-center gap-1.5 max-w-xl"
            >
              <div
                className="flex items-center gap-1 text-primary"
                aria-label={`${activeAlbum.reviews[0]?.stars ?? 5} out of 5 stars`}
              >
                {Array.from({ length: activeAlbum.reviews[0]?.stars ?? 5 }).map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-current text-primary" />
                ))}
              </div>

              <p className="font-[family-name:var(--font-cormorant)] text-base sm:text-lg lg:text-xl uppercase tracking-[0.06em] text-foreground font-medium leading-snug">
                {activeAlbum.reviews[0]?.quote}
              </p>

              <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-muted-foreground font-semibold">
                {activeAlbum.reviews[0]?.source}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-2.5 flex items-center gap-4 text-[9px] sm:text-[10px] font-mono tracking-widest text-muted-foreground uppercase">
          <span>[ ◄ DRAG DISC TO INSPECT • DRAG CANVAS FOR CAROUSEL ► ]</span>
        </div>
      </motion.footer>
    </section>
  );
}

export default HeroVinylShowcase;
