---
name: wui-awwwards-formula
description: The official WUI engineering & design formula for crafting 99.9% fidelity Awwwards-grade section blocks in React and Tailwind CSS v4.
---

# WUI Awwwards Formula — High-Craft Engineering & Motion Guide

This skill codifies the exact standards required to engineer Site-of-the-Day, Codrops-grade, and Awwwards-winning section blocks for WUI. Every section must adhere to three non-negotiable rules.

---

## Rule 1: Visual Thesis First (Before Writing Any JSX)

Never start coding a section with a generic layout or default typography. Every section must declare its **Visual Thesis**:

1. **Aesthetic Archetype**: Choose from WUI's 5 curated palettes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`).
2. **Typography Contrast Triangle**:
   - **Hero Display**: Expressive editorial serif (`font-serif italic`), geometric display sans, or brutalist heavy grotesque.
   - **Body / Subhead**: High-legibility neo-grotesque with fluid `clamp()` line-height (`text-balance`).
   - **Quiet Editorial Metadata**: Restrained, human-readable small uppercase captions or serif eyebrows. **STRICTLY FORBIDDEN (Anti-HUD-Slop Law)**: Never spam generic bracketed monospace HUD labels (`[ 00 // ... ]`, `01 // THESIS`, `02 // CAPABILITIES / 4 DISCIPLINES`, `// EDITION 2026`, `STUDIO METRIC`) across unrelated editorial blocks — real Awwwards editorial sites rely on clean typography and whitespace, not repetitive cyber-HUD prefixes.
3. **Focal Asset Archetype**: Curated Lummi 3D spatial renders, brutalist architectural pavilion photography, or dynamic GLSL canvas meshes.
4. **Motion Narrative**: What is the primary physical sensation?
   - Kinetic Typography (masked SplitText reveals with staggered upward momentum).
   - Gravitational Stacking (3D z-depth scroll scrub with dampening).
   - Magnetic Distortion (cursor-drawn SVG portal warp or quickTo physics).
   - Silk Waves (continuous mathematical noise distortion).

---

## Rule 2: 99.9% Physics Fidelity (Zero "ease-in-out" Slop)

Generic transitions like `transition: all 0.3s ease` immediately betray a component as amateur or AI-generated. All motion in WUI must obey real-world physical dynamics:

1. **Exact GSAP Easing**:
   - Explosive Snappy Entrances: `ease: "power4.out"` or `ease: "expo.out"`.
   - Smooth Spatial Glides: `ease: "power3.out"` with duration `0.8s` - `1.2s`.
   - Scrubbed Scroll Timelines: Scrub with exact inertia (`scrub: 1` or `scrub: 1.5`), never `scrub: true` which causes abrupt mechanical stops.
2. **Damped Cursor Physics (`quickTo`)**:
   - Cursor attraction or parallax must ALWAYS use `gsap.quickTo` with `duration: 0.35`–`0.5` and `ease: "power3.out"`.
   - Never tie element positions directly to `mousemove` coordinates without damping.
3. **Motion.dev Springs**:
   - Declarative micro-interactions must use calibrated springs:
     ```ts
     const snappySpring = { type: "spring", stiffness: 380, damping: 30 };
     const gentleSpring = { type: "spring", stiffness: 180, damping: 24, mass: 0.8 };
     ```

---

## Rule 3: Cross-Stack Transpilation Standards

When reverse-engineering or converting vanilla HTML/Astro/Webflow/CodePen/Codrops code into Next.js TypeScript:

1. **DOM Scoping & Memory Safety**:
   - Replace all `document.querySelector` / `document.querySelectorAll` with scoped `useRef` + `useGSAP(() => { ... }, { scope: containerRef })`.
   - Always register plugins once safely:
     ```ts
     if (typeof window !== "undefined") {
       gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
     }
     ```
2. **Event Cleanup**:
   - Convert vanilla `window.addEventListener('scroll')` to GSAP `ScrollTrigger` or Motion's `useScroll`.
   - Convert vanilla `mousemove` listeners into cleanup-safe React `useEffect` hooks or `quickTo` setters.
3. **Semantic Token Binding**:
   - Convert hardcoded hex colors (`#000`, `#fff`, `#3b82f6`) into semantic Tailwind CSS v4 tokens (`bg-background`, `text-foreground`, `border-border`, `bg-card`, `bg-primary`, `text-primary-foreground`).
   - Allow dynamic theme interpolation so switching between `obsidian`, `alabaster`, `cream`, `stone`, and `cobalt` immediately re-themes the entire section.
4. **Single-File KISS Packaging**:
   - Keep sections 100% self-contained in a single `.tsx` file unless using our shared `<ThreeSceneShell />` or Three.js helper.

---

## Rule 4: Original Re-Architecture & Full Interaction Fidelity

When building from any REA reference capture:
1. **Intentional Editorial Composition (Zero AI-Slop Layouts)**: Keep the editorial drama and focal presence of the reference's core interactive mechanic (e.g., full-bleed WebGL2 canvas behind monumental display typography) rather than falling back to generic 2-column left-text / right-image AI landing-page templates. Make the artwork, color palette, typography pairing, and section rhythm genuinely original while preserving gallery-level visual impact.
2. **Fresh Visual World, 4K/Ultra-Sharp Imagery & Original Copy**: Never imitate the reference's photographic subjects, color pairings, or headline phrasing. Every full-bleed or large hero/showcase image MUST have sufficient native pixel resolution (`>= 1600px` wide) so it never looks blurry or upscaled. Write 100% original human copy with zero repetitive `[ 00 // ... ]` HUD prefixes.
3. **Audit & Preserve Hover + Parallax Micro-Interactions**: Always inspect `TRACK 4` of REA's `BUNDLE_ANALYSIS.md` (`parallaxLayers`, `stickyStacks`, `hoverDeltas`) and implement rich, purposeful card hover animations (image scale/tilt, corner metadata reveals, magnetic border/pill motion) and multi-depth scroll parallax across the hero and every section.
4. **Crisp Sticky Stacking**: Never dim or darken the currently active sticky card (`brightness` filter or dark overlay while active). Keep the active slide 100% vibrant and trigger subtle recession (`scale`, `borderRadius`) ONLY on the covered slide as the *next* slide (`slides[idx + 1]`) enters from below.
