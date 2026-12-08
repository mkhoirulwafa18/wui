# AGENTS.md — WUI Engineering & Architecture Guide

> [!CRITICAL]
> ## MANDATORY SKILL ROUTING GATE
> Before writing, modifying, or auditing any component in `src/registry/sections/` or reverse-engineering bundles, you MUST read the following skills in your first tool call batch:
> 1. `@.agents/skills/wui-awwwards-formula/SKILL.md` — The official formula for 99.9% fidelity Awwwards blocks.
> 2. `@.agents/skills/awwwards-animations/SKILL.md` — Production React animation with GSAP (`useGSAP`), Three.js WebGL, and Motion.
> 3. `@.agents/skills/awwwards-site-craft/SKILL.md` (when art-directing or re-skinning niches).

Welcome to **WUI** — the open-source, high-craft React & Tailwind CSS v4 Motion Vault & shadcn Registry built on Next.js 16 (App Router) and licensed under MIT + Commons Clause.

---

## 1. Strict Engine Parity Laws & The 2-Stage Pipeline

### LAW 1 — ZERO STACK DOWNGRADES (NEITHER THREE.JS NOR GSAP MAY BE DOWNGRADED)
Whenever building or reversing a section from a reference capture:
1. **Always read `_references/rea-captures/<slug>/BUNDLE_ANALYSIS.md` and `bundles/deobfuscated-main.js` FIRST**.
2. **If Three.js / WebGL is detected (`MANDATORY_ENGINE = "three"` or `"three+gsap"`)**:
   - You MUST use `three` with genuine WebGL.
   - **STRICTLY FORBIDDEN**: Faking 3D WebGL with 2D `motion/react` or CSS 3D transforms (`perspective`, `rotateY`).
   - Implement the exact extracted 4-light studio rig, PBR `MeshPhysicalMaterial` parameters (roughness, metalness, clearcoat, iridescence, transmission), PMREM studio panorama reflection maps, stationary `pickMesh` raycaster collision hit-testing, and velocity physics (`continuousVelocity`, `flowBank`, `flowLean`, `flowDip`).
3. **If GSAP is detected (`MANDATORY_ENGINE = "gsap"` or `"three+gsap"`)**:
   - You MUST use `gsap` + `@gsap/react` (`useGSAP` with safe plugin registration: `ScrollTrigger`, `SplitText`, `Flip`, `CustomEase`, `Observer`).
   - **STRICTLY FORBIDDEN**: Downgrading a GSAP `ScrollTrigger` scrub, pinned timeline, `SplitText` mask reveal, `Flip` layout morph, or `quickTo` magnetic follower to generic `motion/react` `whileInView` fades or basic CSS transitions!
   - **GSAP Fidelity Checklist**:
     * Replicate exact extracted eases (`CustomEase.create(...)`, `expo.out`, `power4.inOut`) and timeline position offsets (`"<"`, `"-=0.35"`).
     * For `SplitText`, use GSAP's `SplitText.create(el, { type: "lines,words,chars", mask: "lines", autoSplit: true })` (or clean overflow-clip line/word masks) with exact extracted stagger math.
     * For `ScrollTrigger`, replicate exact `pin`, `scrub` damping (numeric lag like `1.2`), `start`/`end` ratios, and velocity skew/banking (`self.getVelocity()`).
     * For cursor/magnetic tracking, use `gsap.quickTo(el, "x", { duration, ease })` for 60fps zero-allocation tracking.

### LAW 2 — TWO-STAGE PIPELINE (STAGE 1: MECHANICS STUDY -> STAGE 2: ORIGINAL RE-ARCHITECTURE)
- **Stage 1 (`Mechanical & Physics Study`)**:
  Analyze the reference with REA v3 (`BUNDLE_ANALYSIS.md`, `TELEMETRY_REPORT.json`, `TRACK 1–4`) to extract 100% of the genuine technical stack: WebGL2/Three.js shaders, GSAP `ScrollTrigger` timelines, **hero & section parallax speed ratios**, **sticky stack transforms**, and **card/button hover computed-style deltas**.
- **Stage 2 (`Original Structural & Art-Direction Re-Architecture`)**:
  When shipping any WUI Vault template, section, or primitive:
  * **KEEP 100% INTACT (CORE ENGINE & PHYSICS)**: The genuine WebGL2/Three.js shaders, cursor physics, GSAP timelines/ScrollTriggers, measured parallax depth ratios, and card/button hover micro-interactions.
  * **EDITORIAL COMPOSITION (NO AI-SLOP FALLBACKS)**: Never replace an iconic full-bleed editorial hero with a generic 2-column left-text / right-image AI landing-page split. Preserve the dramatic visual presence of the core mechanic while making the art direction, color system, imagery, and wording genuinely original.
  * **ANTI-HUD-SLOP LAW**: Never spam bracketed monospace prefixes (`[ 00 // ... ]`, `01 // THESIS`, `02 // CAPABILITIES / 4 DISCIPLINES`, `// EDITION 2026`) across editorial blocks — use quiet serif eyebrows, clean human language, and generous whitespace.
  * **NATIVE RESOLUTION SHARP IMAGERY**: Never stretch portrait (`1200×1500`) images into full-width `1920px` landscape banners. Match widescreen (`>= 1920px` wide) photography to full-bleed horizontal sections and portrait photography strictly to portrait cards.
  * **CRISP STICKY STACKING RULE**: Never darken or place a black overlay over the currently active sticky card. Trigger subtle recession ONLY on the covered card as the *next* slide physically enters from the bottom (`trigger: slides[idx + 1], start: "top bottom", end: "top top"`).
  * **AUTHENTIC CRAFT & PALETTE FREEDOM**: Keep bespoke signature aesthetics as `original` (`defaultTheme: "original"`) while also cleanly adapting to WUI's 5 curated palettes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`).

---

## 2. The KISS Single-File Rule & 4-Level Complexity Architecture

Every section in WUI is engineered to be **100% SELF-CONTAINED in a SINGLE `.tsx` file** whenever possible. When a developer copies a block or runs `npx shadcn add @wui/<slug>`, they must receive a single, pristine component file with zero unnecessary helper dependencies.

### Before Writing Any Section, Ask:
> *"Can 90% of this effect be achieved with pure Tailwind CSS v4?"*

Always build at the **lowest sufficient complexity level**:

### LEVEL 0: `css` (Zero-JS / Pure Tailwind v4)
- **Mechanics**: CSS Grid, Flexbox, `backdrop-blur`, `@starting-style`, CSS `transition-all`, keyframe loops.
- **Output**: 1 file (`section.tsx`), **0 animation npm dependencies**.
- **Badge**: Core OSS (`tier: "free"`).

### LEVEL 1: `motion` (Declarative Micro-Interactions)
- **Mechanics**: Shared layout animations across tabs/pills (`layoutId`), mobile drawers/collapsible panels (`AnimatePresence`), spring hover/press micro-interactions.
- **Output**: 1 self-contained file (`section.tsx`), only `"motion"` in registry `dependencies`.
- **Rule**: Inline spring configs directly in the section file (e.g. `const snappy = { type: "spring", stiffness: 380, damping: 30 };`). **Never import from `lib/motion.ts`** unless creating a multi-file bundle.
- **Badge**: Core OSS (`tier: "free"`).

### LEVEL 2: `gsap` (Scroll & Masked Typography Choreography)
- **Mechanics**: Masked headline character/line reveals (`SplitText`), high-precision cursor magnetic physics (`quickTo`), scroll-linked scrubbing and pinning (`ScrollTrigger`).
- **Output**: 1 self-contained file (`section.tsx`), only `["gsap", "@gsap/react"]` in registry `dependencies`.
- **Rule**: Register plugins safely at module top (`if (typeof window !== "undefined") gsap.registerPlugin(...)`) and scope animations with `useGSAP(..., { scope: containerRef })`. **Never import from `lib/gsap.ts`**.
- **Badge**: Core OSS or Flagship (`tier: "pro"` — still 100% open & free).

### LEVEL 3: `codrops` / `webgl` (Awwwards & Codrops Flagship)
- **Mechanics**: WebGL fragment/vertex shaders, interactive 3D hero meshes, fluid noise planes, and multi-timeline GSAP choreography.
- **Output**: 1-2 files max (the section `.tsx` file + optional canvas/shader shell).
- **Badge**: Flagship (`tier: "pro"` — still 100% open & free).

---

## 3. Open-Source Access & Flagship Labeling

- **100% OPEN & FREE**:
  - Every single block in WUI — primitives, marketing sections, WebGL shaders, GSAP choreography, and full templates — is freely accessible with **no auth, no paywall, and no token** at `/r/<slug>` and `/r/<slug>.json`.
  - Licensed under **MIT + Commons Clause** (see `LICENSE.md`): free for personal, startup, agency, and commercial client products; reselling WUI itself as a competing UI library or template pack is prohibited.
- **CORE vs. FLAGSHIP METADATA (`tier: "free" | "pro"`)**:
  - The `tier` field in `src/registry/index.ts` is purely an editorial complexity badge (Core vs. Flagship WebGL/GSAP craft) and does **not** gate any code or CLI install.
  - Sustainability is funded voluntarily via **GitHub Sponsors** and **Ko-fi** on `/sponsors`.

---

## 4. Inspecting Reference Repositories (`_references/`)

The local vault `./_references/` contains cloned open-source references (`kokonutui`, `react-bits`, `tailark`, `magicui`, `motion-primitives`, `originui`, and `rea-captures/`).

### Strict Reference Rules:
1. **Never copy brand assets or hardcoded hex colors**: Adapt design mechanics to WUI's semantic tokens (`bg-background`, `text-foreground`, `border-border/60`).
2. **Never import from `_references/`**: The `_references/` directory is strictly excluded in `.gitignore`, `tsconfig.json`, and Next.js Turbopack compilation.
3. **Analyze mechanics, not verbatim code**: Extract animation curves, layout grid compositions, and responsive behaviors, and implement them in single self-contained files.

---

## 5. Registering New Section Blocks

Follow this standardized workflow to create and publish a new section block:

### Step 1: Create the Section Component
Create `src/registry/sections/<category>/<section-name>.tsx` as a **100% self-contained file**:
```tsx
"use client";

import React, { useRef } from "react";
// Import ONLY what is required:
// Level 0: Pure Tailwind CSS / React
// Level 1: import { motion } from "motion/react";
// Level 2: import gsap from "gsap"; import { useGSAP } from "@gsap/react";
// Level 3: import * as THREE from "three";

export function HeroModern01() {
  const containerRef = useRef<HTMLDivElement>(null);
  // ...
  return <section ref={containerRef} className="...">...</section>;
}

export default HeroModern01;
```

### Step 2: Register in `src/registry/index.ts`
Add the section to `registry`:
```ts
{
  name: "hero-modern-01",
  title: "Modern Hero 01",
  description: "Description of mechanics and design...",
  type: "registry:block",
  category: "heroes",
  tier: "free", // or "pro"
  engines: ["css"], // or ["motion"] or ["gsap"] or ["three"]
  component: HeroModern01,
  file: "src/registry/sections/heroes/hero-modern-01.tsx",
  registryDependencies: ["button", "badge"],
}
```

### Step 3: Automatic Dependency Bundling
The WUI Registry Engine (`src/lib/registry-loader.ts`) automatically inspects the section file imports and outputs a clean single-file JSON payload with accurate npm dependencies for shadcn CLI installation.

### Step 4: Automated Video & Poster Preview Recording
Run the Playwright preview recorder to capture a 16:9 `.webm` loop and `.webp` poster:
```bash
bun run registry:record --slug <section-name>
```
This automatically saves `public/previews/<section-name>/preview.webm` and `poster.webp`, powering the zero-iframe showcase cards on `/` and `/sections/[category]` while reserving the live `<SectionViewport />` for `/blocks/<section-name>`.

---

## 6. Multi-Theme Engine & Aesthetic Freedom (Original & 5 Semantic Palettes)

Never feel locked into only the 5 semantic palettes. True Awwwards and editorial craft often depends on bespoke, authentic color identities (cinematic monochrome, brutalist chartreuse, luxury champagne, dark CRT glow, etc.). All WUI sections adhere to **Structural Discipline + Aesthetic Freedom**:

1. **Original / Bespoke Theme Freedom (`original`)**:
   - If a vault item is better experienced in its authentic original art direction or signature palette, **keep it original** (`defaultTheme: "original"`).
   - Bespoke gradients, custom lighting, and signature colors are fully supported and celebrated.
2. **Dual-Capability (Original + 5 Semantic Palettes)**:
   - While honoring the original aesthetic, design components so they also cleanly adapt to WUI's 5 curated palettes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`) when switched via the theme picker or `data-wui-theme`.
   - In the live vault viewer, developers can toggle between **Original / Bespoke** and all 5 semantic themes with zero friction.
3. **5 Curated Palettes (Optional Swappable Themes)**:

   - `obsidian`: High-contrast Obsidian Dark (`#09090b` bg, `#27272a` borders)
   - `alabaster`: Crisp Swiss Light (`#ffffff` bg, `#e4e4e7` borders, `#09090b` text)
   - `cream`: Editorial Luxury Warm Paper (`#f7f4ef` ivory bg, `#ede8df` card, `#1c1917` espresso text, `#9a3412` terracotta accent)
   - `stone`: Architectural Warm Slate (`#1c1917` charcoal bg, `#292524` card, `#44403c` borders)
   - `cobalt`: Technical Blueprint (`#071324` navy bg, `#0d213f` card, `#1d467e` borders, `#3b82f6` electric cobalt)
4. **Lummi-Grade Photography**: All media frames must display high-resolution, curated architectural, brutalist, and spatial imagery with fine technical metadata and crosshair reticles.

---

## 7. Full-Site Animated Mirror & Local Replay Engine

When analyzing full animated references (Three.js WebGL, GSAP ScrollTrigger, Lenis, Astro, Next.js, Webflow):

1. **Harvester**: Run `bun run rea:mirror --url <URL> --slug <slug>` (`scripts/rea-full-mirror.mjs`).
   - Intercepts 100% of network responses across all origins (main host + multi-CDN assets like BunnyCDN, CloudFront, Google Fonts).
   - Runs a 3-pass animation sweep (Boot & WebGL -> Smooth ScrollTrigger & Lenis sweep -> Interactive hover/canvas triggers).
   - Generates `_references/full-sites/<slug>/network-map.json`, `raw-index.html`, `hydrated-dom.html`, `files/`, and `deobfuscated/`.
2. **Replay Server**: Run `bun run rea:serve --slug <slug> --port 4400` (`scripts/rea-mirror-server.mjs`).
   - Injects non-destructive runtime shim `/__wui-mirror-shim.js` overriding `fetch`, `XMLHttpRequest`, `Image.src`, `Script.src`, and `Worker` so dynamic CDN textures and WASM decoders load 100% offline.
3. **Automated Skill Routing**:
   Every generated Stage 1 & Stage 2 prompt must load:
   `@.agents/skills/wui-awwwards-formula/SKILL.md`
   `@.agents/skills/awwwards-animations/SKILL.md`
   `@.agents/skills/vercel-react-best-practices/SKILL.md`


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
