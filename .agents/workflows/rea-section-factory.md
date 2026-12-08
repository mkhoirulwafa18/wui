# REA v2 Section Factory Workflow — Omnivore Ingestion, 4-Phase Telemetry & Anti-Clone Originalization

This workflow documents WUI's REA v2 pipeline for capturing, analyzing, originalizing, and engineering Awwwards-grade React 19 + Tailwind CSS v4 blocks.

---

## 1. Omnivore Ingestion Channels (`/rea-lab`)

1. **Smart URL Omnibar** (`POST /api/rea/ingest`):
   - Paste any live URL (Awwwards, Webflow, Framer, CodePen, CueDesign, CodeSandbox, GitHub repo, or direct `.mp4`/`.webm` link).
   - Auto-routes to **4-Phase Capture** (`scripts/rea-capture.mjs`), **Full-Site Offline Mirror** (`scripts/rea-full-mirror.mjs`), GitHub inspector, or video fetcher.
2. **Smart Video & Screen-Recording Motion Analyzer** (`src/lib/rea-video-analyzer.ts`):
   - Scans video pixel-diff motion energy to isolate **Entry**, **Peak Velocity**, **Mid-Hold**, and **Exit** keyframe bursts with exact `ms` timestamps, estimated easing profile, and annotated `4×3` storyboard.
3. **WUI Clipper Extension (`Alt+S`)** (`tools/wui-clipper/`):
   - Live element/section picker + Multi-State `REC` mode + ES-module-safe WebGL shader & motion mutation interception.
4. **Universal Code & Component Sandbox** (`src/lib/rea-snapshot.ts`):
   - Accepts 3-pane HTML/CSS/JS or single-file React/TSX components, rendered in a modern ES-module sandbox (`Three.js r186+`, `GSAP 3.15+`, `Lenis 1.3+`, `Tailwind v4`).
5. **Screenshot / Figma Frame Vision Brief** (`src/lib/rea-image-analyzer.ts`):
   - Extracts dominant Ground / Surface / Ink / Accent hex palette, aspect ratio, and mood directly into `BUILD_SPEC.md`.

---

## 2. 4-Phase Telemetry & AST Bundle Analysis

- **Resilient Browser Engine** (`scripts/lib/rea-browser.mjs`): Automatically resolves system Chrome → Edge → Brave → Playwright Chromium.
- **Pre-Boot Hooks** (`scripts/lib/rea-telemetry-hooks.mjs`): Captures ES-module motion, WebGL1/2 GLSL shaders (`shaders/*.glsl`), WAAPI calls, View Transitions / Barba / Swup rules, and runtime Performance (`FPS`, `LCP`, `CLS`, `Long Tasks`, GPU `will-change` layers, `prefers-reduced-motion` check).
- **4-Phase Sweep**:
  - Phase A: Entry / Preloader burst (`0ms → 2800ms`)
  - Phase B: ScrollTrigger & Lenis state matrix (`0% → 25% → 50% → 75% → 100%`)
  - Phase C: Hover / Click micro-interaction probe
  - Phase D: Opt-in Route Click Page Transition capture
- **AST / Symbol-Alias Deobfuscator** (`scripts/lib/rea-ast-extractors.mjs` + `scripts/rea-bundle-deobfuscator.mjs`): Resolves minified ES-module aliases (`a.PlaneGeometry`, `e.timeline`), inline GLSL template literals, CustomEase curves, and spring physics constants.

---

## 3. Multi-Tier Asset Regeneration & Anti-Clone Manifest

Every capture produces `ASSET_MANIFEST.json` (`src/lib/rea-assets.ts`) scoring clone risk across photos, 3D textures, SVGs, proprietary fonts, and brand copy, allowing per-slot swaps across:
- **Tier 1**: Local `public/art/` packs or Procedural Canvas / SVG / GLSL generators
- **Tier 2**: Deduplicated Lummi / Unsplash archetype-matched photography
- **Tier 3**: Locked AI Image Regeneration briefs (aspect ratio, lighting, niche)

---

## 4. WUI Clean Code Modernization Contract

1. **Zero Stack Downgrades**: Genuine `three` for WebGL; `gsap` + `@gsap/react` (`useGSAP({ scope })`) for GSAP choreography.
2. **Reduced-Motion Safety**: Wrap non-essential motion inside `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`.
3. **Lenis & WebGL Hygiene**: Sync `ScrollTrigger` with Lenis; cap Three.js DPR at `2`; load textures via `Promise.all`; strictly `.dispose()` geometries, materials, textures, render targets, and renderer on unmount.
4. **Dual-Theme Freedom**: Support `defaultTheme: "original"` + all 5 WUI semantic palettes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`).
5. **Single-File KISS + Vault Controls**: Register in `src/registry/index.ts`, verify with `bun run build`, and record previews via `bun run registry:record --slug <slug>`.
