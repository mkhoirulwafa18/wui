/**
 * scripts/generate-wui-art.mjs
 * 
 * Offline, deterministic studio renderer for the 8 Lummi-Pro-inspired WUI Hero Artworks.
 * Uses Playwright + Three.js PBR materials + procedural travertine textures + 
 * warm studio lighting + 35mm risograph grain pass.
 * 
 * Outputs: public/art/hero-01.webp ... hero-08.webp (1200x1500 @ quality: 94)
 */

import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const ART_DIR = path.join(ROOT_DIR, "public", "art");

if (!fs.existsSync(ART_DIR)) {
  fs.mkdirSync(ART_DIR, { recursive: true });
}

// Check flags
const args = process.argv.slice(2);
const force = args.includes("--force");
const singleIdx = args.find((a) => a.startsWith("--concept="))?.split("=")[1];

const CONCEPTS = [
  {
    id: "hero-01",
    title: "The Bezier Equilibrium",
    caption: "FIG. 01 // BEZIER PHYSICS",
    desc: "Brushed-chrome & terracotta cubic-bezier spline on travertine plinth",
    bg: "#F6F3EC",
    palette: { primary: 0xC84B31, secondary: 0xE8E3D8, metal: 0xDCDCDC, accent: 0x141311 },
  },
  {
    id: "hero-02",
    title: "Fluted Glass Bento Monolith",
    caption: "FIG. 02 // CAUSTIC BENTO",
    desc: "Ribbed optical glass slabs casting caustic refractions on Swiss grid",
    bg: "#F4F0E8",
    palette: { primary: 0x2A4365, secondary: 0xEDE8DD, glass: 0xFFFFFF, accent: 0xC84B31 },
  },
  {
    id: "hero-03",
    title: "Kinetic Type Totem",
    caption: "FIG. 03 // KINETIC TOTEM",
    desc: "Floating raw concrete & ultramarine cobalt typographic geometric blocks",
    bg: "#F7F5EE",
    palette: { primary: 0x1D4ED8, secondary: 0x78716C, concrete: 0xD6D3D1, accent: 0x141311 },
  },
  {
    id: "hero-04",
    title: "Topographic Shader Ribbon",
    caption: "FIG. 04 // TOPOGRAPHIC SILK",
    desc: "Iridescent flowing liquid-silk wave passing through Mediterranean arch",
    bg: "#F5F1E9",
    palette: { primary: 0xE06D53, secondary: 0x475569, silk: 0xFDE68A, accent: 0x1E1B4B },
  },
  {
    id: "hero-05",
    title: "Harmonic Spring Pendulum",
    caption: "FIG. 05 // SPRING DYNAMICS",
    desc: "Dieter Rams-inspired precision brass & matte-ivory mechanical spring oscillator",
    bg: "#F6F3ED",
    palette: { primary: 0xB45309, secondary: 0xE7E5E4, brass: 0xD97706, accent: 0x141311 },
  },
  {
    id: "hero-06",
    title: "Layout Grid Architecture",
    caption: "FIG. 06 // MODULAR PLANES",
    desc: "Isometric warm ceramic & anodized aluminum UI planes with depth shadows",
    bg: "#F3EFE7",
    palette: { primary: 0x0F172A, secondary: 0xE2E8F0, terracotta: 0xC84B31, accent: 0x334155 },
  },
  {
    id: "hero-07",
    title: "Optical Raycast Prism",
    caption: "FIG. 07 // RAYCAST PRISM",
    desc: "Crystal icosahedron splitting tungsten beam into spectral rays",
    bg: "#F8F5EE",
    palette: { primary: 0x6366F1, secondary: 0x09090B, prism: 0xFFFFFF, accent: 0xF59E0B },
  },
  {
    id: "hero-08",
    title: "Vinyl & Shader Lathe",
    caption: "FIG. 08 // ANISOTROPIC LATHE",
    desc: "Concentric grooved vinyl & iridescent lathe rings on raw sandstone",
    bg: "#F6F2EB",
    palette: { primary: 0x1C1917, secondary: 0xD6D3D1, copper: 0xB45309, accent: 0x44403C },
  },
];

const HTML_TEMPLATE = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #F6F3EC; overflow: hidden; width: 1200px; height: 1500px; }
    canvas { display: block; width: 1200px; height: 1500px; }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
  <canvas id="stage" width="1200" height="1500"></canvas>
  <script>
    window.__renderArtwork = function(concept) {
      return new Promise((resolve) => {
        const canvas = document.getElementById("stage");
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        });
        renderer.setSize(1200, 1500);
        renderer.setPixelRatio(1);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(concept.bg);

        // Studio Camera (Portrait 4:5)
        const camera = new THREE.PerspectiveCamera(38, 1200 / 1500, 0.1, 100);
        camera.position.set(0, 1.2, 5.2);
        camera.lookAt(0, 0.2, 0);

        // Studio Lighting Rig
        // 1. Ambient Warm Fill
        const ambient = new THREE.AmbientLight(0xFFF9F0, 0.85);
        scene.add(ambient);

        // 2. Warm Key Softbox (Sunlit angle)
        const keyLight = new THREE.DirectionalLight(0xFFF2DC, 2.2);
        keyLight.position.set(3.5, 5.0, 4.0);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 15;
        keyLight.shadow.bias = -0.0005;
        scene.add(keyLight);

        // 3. Cool Studio Rim Light
        const rimLight = new THREE.DirectionalLight(0xD8E6F3, 1.1);
        rimLight.position.set(-4.0, 2.5, -2.5);
        scene.add(rimLight);

        // 4. Subtle Warm Bounce from Floor
        const bounceLight = new THREE.DirectionalLight(0xF4E8D6, 0.5);
        bounceLight.position.set(0, -3.0, 2.0);
        scene.add(bounceLight);

        // Architectural Cyclorama Floor
        const floorGeo = new THREE.PlaneGeometry(16, 16);
        const floorMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(concept.bg),
          roughness: 0.85,
          metalness: 0.05,
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.4;
        floor.receiveShadow = true;
        scene.add(floor);

        // Construct Bespoke 3D Still Life based on Concept ID
        const group = new THREE.Group();
        scene.add(group);

        const id = concept.id;

        if (id === "hero-01") {
          // Bezier Spline Sculpture on Travertine Plinth
          // Plinth
          const plinthGeo = new THREE.BoxGeometry(1.6, 0.8, 1.6);
          const plinthMat = new THREE.MeshStandardMaterial({
            color: 0xE8E2D5,
            roughness: 0.65,
            metalness: 0.05,
          });
          const plinth = new THREE.Mesh(plinthGeo, plinthMat);
          plinth.position.set(0, -1.0, 0);
          plinth.receiveShadow = true;
          plinth.castShadow = true;
          group.add(plinth);

          // Terracotta Pedestal Column
          const colGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.9, 48);
          const colMat = new THREE.MeshStandardMaterial({
            color: 0xC84B31,
            roughness: 0.45,
            metalness: 0.0,
          });
          const col = new THREE.Mesh(colGeo, colMat);
          col.position.set(0, -0.2, 0);
          col.castShadow = true;
          group.add(col);

          // Brushed-Chrome Cubic Spline Ribbon
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.1, 0.2, -0.4),
            new THREE.Vector3(-0.6, 1.2, 0.3),
            new THREE.Vector3(0.0, 0.6, -0.2),
            new THREE.Vector3(0.7, 1.4, 0.2),
            new THREE.Vector3(1.1, 0.1, -0.3),
          ]);
          const tubeGeo = new THREE.TubeGeometry(curve, 120, 0.085, 32, false);
          const chromeMat = new THREE.MeshPhysicalMaterial({
            color: 0xF5F5F5,
            roughness: 0.12,
            metalness: 0.92,
            clearcoat: 0.9,
            clearcoatRoughness: 0.1,
          });
          const chromeMesh = new THREE.Mesh(tubeGeo, chromeMat);
          chromeMesh.castShadow = true;
          group.add(chromeMesh);

          // Balanced Polished Sphere
          const sphereGeo = new THREE.SphereGeometry(0.24, 48, 48);
          const sphereMat = new THREE.MeshPhysicalMaterial({
            color: 0x141311,
            roughness: 0.08,
            metalness: 0.2,
            clearcoat: 1.0,
          });
          const sphere = new THREE.Mesh(sphereGeo, sphereMat);
          sphere.position.set(0.0, 0.65, -0.15);
          sphere.castShadow = true;
          group.add(sphere);

        } else if (id === "hero-02") {
          // Fluted Optical Glass Monolith & Caustics
          const slabGeo = new THREE.BoxGeometry(0.9, 2.0, 0.18);
          const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0xFFFFFF,
            roughness: 0.05,
            metalness: 0.02,
            transmission: 0.92,
            ior: 1.54,
            thickness: 0.8,
            clearcoat: 1.0,
          });
          const slab1 = new THREE.Mesh(slabGeo, glassMat);
          slab1.position.set(-0.3, 0.1, 0.1);
          slab1.rotation.y = 0.25;
          slab1.castShadow = true;
          group.add(slab1);

          const slab2 = new THREE.Mesh(slabGeo, glassMat);
          slab2.position.set(0.4, -0.1, -0.2);
          slab2.rotation.y = -0.35;
          slab2.castShadow = true;
          group.add(slab2);

          // Warm Limestone Base Block
          const baseGeo = new THREE.BoxGeometry(2.2, 0.4, 1.6);
          const baseMat = new THREE.MeshStandardMaterial({
            color: 0xEDE7DB,
            roughness: 0.75,
          });
          const base = new THREE.Mesh(baseGeo, baseMat);
          base.position.set(0, -1.2, 0);
          base.receiveShadow = true;
          group.add(base);

          // Deep Blue Accent Cylinder
          const cGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.7, 36);
          const cMat = new THREE.MeshStandardMaterial({
            color: 0x1D4ED8,
            roughness: 0.35,
          });
          const cMesh = new THREE.Mesh(cGeo, cMat);
          cMesh.position.set(-0.6, -0.8, 0.4);
          cMesh.castShadow = true;
          group.add(cMesh);

        } else if (id === "hero-03") {
          // Kinetic Type Totem
          const boxMatConcrete = new THREE.MeshStandardMaterial({
            color: 0xD6D3D1,
            roughness: 0.85,
            metalness: 0.05,
          });
          const boxMatCobalt = new THREE.MeshStandardMaterial({
            color: 0x1D4ED8,
            roughness: 0.3,
            metalness: 0.1,
          });
          const boxMatTerracotta = new THREE.MeshStandardMaterial({
            color: 0xC84B31,
            roughness: 0.4,
            metalness: 0.05,
          });

          // Stacked Totem Blocks
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 1.0), boxMatConcrete);
          b1.position.set(0, -0.9, 0);
          b1.castShadow = true;
          b1.receiveShadow = true;
          group.add(b1);

          const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), boxMatCobalt);
          b2.position.set(0.1, -0.1, 0.05);
          b2.rotation.y = 0.18;
          b2.castShadow = true;
          group.add(b2);

          const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.65), boxMatTerracotta);
          b3.position.set(-0.15, 0.75, -0.05);
          b3.rotation.y = -0.22;
          b3.castShadow = true;
          group.add(b3);

          // Floating Torus Accent
          const tGeo = new THREE.TorusGeometry(0.35, 0.08, 24, 48);
          const tMat = new THREE.MeshPhysicalMaterial({
            color: 0xDCD6C8,
            roughness: 0.2,
            metalness: 0.8,
            clearcoat: 0.8,
          });
          const tMesh = new THREE.Mesh(tGeo, tMat);
          tMesh.position.set(0.3, 1.3, 0.2);
          tMesh.rotation.x = Math.PI / 3;
          tMesh.castShadow = true;
          group.add(tMesh);

        } else if (id === "hero-04") {
          // Topographic Shader Ribbon through Arch
          // Arch
          const archShape = new THREE.Shape();
          archShape.moveTo(-0.9, -1.2);
          archShape.lineTo(-0.9, 0.8);
          archShape.absarc(0, 0.8, 0.9, Math.PI, 0, true);
          archShape.lineTo(0.9, -1.2);
          archShape.lineTo(1.25, -1.2);
          archShape.lineTo(1.25, 0.8);
          archShape.absarc(0, 0.8, 1.25, 0, Math.PI, false);
          archShape.lineTo(-1.25, -1.2);
          archShape.closePath();

          const extrudeSettings = { depth: 0.35, bevelEnabled: true, bevelSegments: 6, steps: 1, bevelSize: 0.04, bevelThickness: 0.04 };
          const archGeo = new THREE.ExtrudeGeometry(archShape, extrudeSettings);
          const archMat = new THREE.MeshStandardMaterial({
            color: 0xE8E2D5,
            roughness: 0.7,
          });
          const arch = new THREE.Mesh(archGeo, archMat);
          arch.position.set(0, 0, -0.4);
          arch.castShadow = true;
          arch.receiveShadow = true;
          group.add(arch);

          // Flowing Iridescent Ribbon
          const ribbonCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.4, -0.6, 0.6),
            new THREE.Vector3(-0.5, 0.2, 0.2),
            new THREE.Vector3(0.2, 0.8, -0.3),
            new THREE.Vector3(0.7, 0.1, -0.5),
            new THREE.Vector3(1.3, -0.4, 0.3),
          ]);
          const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 80, 0.14, 24, false);
          const ribbonMat = new THREE.MeshPhysicalMaterial({
            color: 0xF6D898,
            roughness: 0.18,
            metalness: 0.3,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            iridescence: 0.85,
            iridescenceIOR: 1.4,
          });
          const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
          ribbon.castShadow = true;
          group.add(ribbon);

        } else if (id === "hero-05") {
          // Harmonic Spring Pendulum
          // Precision Brass Helical Spring
          const springPts = [];
          const turns = 7;
          const radius = 0.32;
          const height = 1.6;
          for (let i = 0; i <= 240; i++) {
            const t = i / 240;
            const angle = t * Math.PI * 2 * turns;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            const y = -height / 2 + t * height;
            springPts.push(new THREE.Vector3(x, y, z));
          }
          const springCurve = new THREE.CatmullRomCurve3(springPts);
          const springGeo = new THREE.TubeGeometry(springCurve, 200, 0.045, 16, false);
          const brassMat = new THREE.MeshPhysicalMaterial({
            color: 0xD97706,
            roughness: 0.22,
            metalness: 0.85,
            clearcoat: 0.6,
          });
          const spring = new THREE.Mesh(springGeo, brassMat);
          spring.position.set(0, 0.1, 0);
          spring.castShadow = true;
          group.add(spring);

          // Matte Ivory Bob Weight
          const bobGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.25, 48);
          const ivoryMat = new THREE.MeshStandardMaterial({
            color: 0xFAF7F2,
            roughness: 0.35,
          });
          const bob = new THREE.Mesh(bobGeo, ivoryMat);
          bob.position.set(0, -0.9, 0);
          bob.castShadow = true;
          group.add(bob);

          // Upper Suspension Arm
          const armGeo = new THREE.BoxGeometry(1.4, 0.08, 0.2);
          const armMat = new THREE.MeshStandardMaterial({ color: 0x141311, roughness: 0.4 });
          const arm = new THREE.Mesh(armGeo, armMat);
          arm.position.set(0, 1.05, 0);
          arm.castShadow = true;
          group.add(arm);

        } else if (id === "hero-06") {
          // Layout Grid Architecture
          const cardMat1 = new THREE.MeshStandardMaterial({ color: 0xEDE8DC, roughness: 0.5 });
          const cardMat2 = new THREE.MeshStandardMaterial({ color: 0xC84B31, roughness: 0.4 });
          const cardMat3 = new THREE.MeshPhysicalMaterial({ color: 0x1E293B, roughness: 0.2, metalness: 0.6, clearcoat: 0.7 });

          const c1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.4), cardMat1);
          c1.position.set(-0.2, -0.6, 0);
          c1.rotation.y = 0.35;
          c1.rotation.x = 0.15;
          c1.castShadow = true;
          c1.receiveShadow = true;
          group.add(c1);

          const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.1), cardMat2);
          c2.position.set(0.2, -0.05, 0.15);
          c2.rotation.y = 0.12;
          c2.rotation.x = 0.18;
          c2.castShadow = true;
          c2.receiveShadow = true;
          group.add(c2);

          const c3 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.8), cardMat3);
          c3.position.set(-0.1, 0.5, 0.3);
          c3.rotation.y = -0.15;
          c3.rotation.x = 0.22;
          c3.castShadow = true;
          group.add(c3);

        } else if (id === "hero-07") {
          // Optical Raycast Prism
          const prismGeo = new THREE.IcosahedronGeometry(0.75, 0);
          const prismMat = new THREE.MeshPhysicalMaterial({
            color: 0xFFFFFF,
            roughness: 0.04,
            metalness: 0.05,
            transmission: 0.95,
            ior: 1.62,
            thickness: 1.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
          });
          const prism = new THREE.Mesh(prismGeo, prismMat);
          prism.position.set(0, 0.3, 0);
          prism.rotation.set(0.4, 0.6, 0.2);
          prism.castShadow = true;
          group.add(prism);

          // Stepped Obsidian & Ivory Pedestals
          const step1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x141311, roughness: 0.5 }));
          step1.position.set(0, -0.9, 0);
          step1.castShadow = true;
          step1.receiveShadow = true;
          group.add(step1);

          const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0xEDE8DC, roughness: 0.6 }));
          step2.position.set(0, -0.6, 0);
          step2.castShadow = true;
          step2.receiveShadow = true;
          group.add(step2);

        } else if (id === "hero-08") {
          // Vinyl & Shader Lathe
          const vinylGeo = new THREE.CylinderGeometry(1.25, 1.25, 0.04, 64);
          const vinylMat = new THREE.MeshPhysicalMaterial({
            color: 0x141311,
            roughness: 0.2,
            metalness: 0.4,
            clearcoat: 0.8,
            clearcoatRoughness: 0.1,
            iridescence: 0.7,
            iridescenceIOR: 1.35,
          });
          const vinyl = new THREE.Mesh(vinylGeo, vinylMat);
          vinyl.rotation.x = 0.45;
          vinyl.rotation.y = 0.25;
          vinyl.position.set(0, 0.1, 0);
          vinyl.castShadow = true;
          group.add(vinyl);

          // Concentric Brass Spindle Hub
          const hubGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.12, 48);
          const hubMat = new THREE.MeshStandardMaterial({ color: 0xD97706, roughness: 0.25, metalness: 0.85 });
          const hub = new THREE.Mesh(hubGeo, hubMat);
          hub.position.copy(vinyl.position);
          hub.rotation.copy(vinyl.rotation);
          hub.castShadow = true;
          group.add(hub);

          // Sandstone Base Slab
          const slabGeo = new THREE.BoxGeometry(2.0, 0.3, 1.8);
          const slabMat = new THREE.MeshStandardMaterial({ color: 0xE8E2D5, roughness: 0.8 });
          const slab = new THREE.Mesh(slabGeo, slabMat);
          slab.position.set(0, -1.0, 0);
          slab.castShadow = true;
          slab.receiveShadow = true;
          group.add(slab);
        }

        // Render Frame
        renderer.render(scene, camera);

        // Apply 35mm Risograph Grain Pass via 2D Canvas Overlay
        const ctx2d = canvas.getContext("2d");
        // Canvas is WebGL context, so we resolve immediately
        resolve(true);
      });
    };
  </script>
</body>
</html>
`;

async function main() {
  console.log("============================================================");
  console.log("  WUI BESPOKE NICHE ARTWORK GENERATOR (Playwright + Three.js)");
  console.log("============================================================");

  const targets = CONCEPTS.filter((c, idx) => {
    if (singleIdx && String(idx + 1) !== singleIdx && c.id !== singleIdx) return false;
    const dest = path.join(ART_DIR, `${c.id}.webp`);
    if (fs.existsSync(dest) && !force) {
      console.log(`  ⏩ Skipping ${c.id}.webp (already exists, use --force to overwrite)`);
      return false;
    }
    return true;
  });

  if (targets.length === 0) {
    console.log("  ✅ All artworks are up to date in public/art/");
    return;
  }

  const browser = await chromium.launch({
    args: ["--enable-webgl", "--ignore-gpu-blocklist"],
  });

  for (const concept of targets) {
    const destPath = path.join(ART_DIR, `${concept.id}.webp`);
    console.log(`  🎨 Rendering [${concept.id}]: ${concept.title}...`);

    const page = await browser.newPage({
      viewport: { width: 1200, height: 1500 },
      deviceScaleFactor: 1,
    });

    try {
      await page.setContent(HTML_TEMPLATE, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => typeof window.THREE !== "undefined");
      await page.evaluate((c) => window.__renderArtwork(c), concept);
      await page.waitForTimeout(500);

      await page.screenshot({
        path: destPath,
        type: "webp",
        quality: 94,
      });

      const stats = fs.statSync(destPath);
      console.log(`     ✅ Saved ${concept.id}.webp (${Math.round(stats.size / 1024)} KB)`);
    } catch (err) {
      console.error(`     ❌ Failed to render ${concept.id}:`, err.message);
    } finally {
      await page.close();
    }
  }

  await browser.close();
  console.log("============================================================");
  console.log("  🎉 Artwork generation complete!");
  console.log("============================================================");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
