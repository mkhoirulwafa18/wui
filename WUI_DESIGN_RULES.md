# WUI Design Rules: Structural Discipline + Aesthetic Variety

This document establishes the official visual, typographic, and architectural standards for all **WUI Section Blocks** in Next.js 16, React 19, and Tailwind CSS v4.

---

## 1. The Core Law: Structural Discipline + Aesthetic Variety

WUI balances **uncompromising engineering discipline** with **boundless aesthetic freedom**:

### What Stays Consistent (The WUI Standard):
1. **Container Grid Geometry**: Max-w-7xl centered compositions, responsive padding (`px-4 sm:px-6 lg:px-8`), clean 12-column layouts.
2. **Fluid Typography Ratios**: `text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-balance` with zero orphan words.
3. **Semantic CSS Variables**: Strictly `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`. **Never hardcode hex colors** like `#09090b` or `#ffffff` inside component JSX.
4. **Performance & Motion Hygiene**: 60–120 FPS hardware-accelerated animations, proper GSAP `useGSAP` scoping and cleanup, and strict `prefers-reduced-motion` compliance.
5. **KISS Single-File Portability**: Standard sections live in 1 self-contained `.tsx` file, with categorized helpers cleanly isolated in `@/lib/motion` or `@/lib/gsap`.

### What Must Vary (Aesthetic Freedom):
Never build every section with the same monotonous dark monospace HUD aesthetic! WUI sections must explore diverse, award-winning visual archetypes:
- **Swiss Alabaster / Brutalist Light**: Razor-sharp white surfaces, pure black ink typography, bold structural rules, high-contrast primary CTAs.
- **Editorial Serif Luxury (Cream)**: Warm ivory paper surfaces (`#f7f4ef`), espresso typography, elegant italic serif accents (`font-serif italic text-primary`), and museum-grade architectural photography.
- **Architectural Slate (Stone)**: Warm charcoal slate surfaces (`#1c1917`), physical elevation, distinct card contrast, and rich concrete textures.
- **Technical Blueprint (Cobalt)**: Deep aerospace navy (`#071324`), electric cobalt accents (`#3b82f6`), crisp coordinate dividers, and real-time SLA status telemetry.
- **High-Contrast Cinema (Obsidian Dark)**: Obsidian black (`#09090b`), razor-sharp visible borders (`#27272a`), glowing accents, and dynamic video/parallax depth.

---

## 2. The 5 Curated WUI Multi-Theme Palettes

Defined in `src/app/globals.css` and scoped via `[data-wui-theme="..."]`:

| Theme Name | Description | Key Tokens | Ideal Archetype |
| :--- | :--- | :--- | :--- |
| `obsidian` | High-Contrast Obsidian Dark | Bg: `#09090b`, Card: `#121215`, Border: `#27272a`, Text: `#fafafa` | Parallax Cinema, WebGL Shaders, Footers |
| `alabaster` | Crisp Swiss Light | Bg: `#ffffff`, Card: `#ffffff`, Border: `#e4e4e7`, Text: `#09090b` | Clean Navigation, SaaS Pricing, Kinetic Gallery |
| `cream` | Editorial Luxury Warm Paper | Bg: `#f7f4ef`, Card: `#ede8df`, Border: `#d6cfc2`, Text: `#1c1917`, Accent: `#9a3412` | Editorial Magazine, Architectural Heros, Card Decks |
| `stone` | Architectural Warm Slate | Bg: `#1c1917`, Card: `#292524`, Border: `#44403c`, Text: `#f5f5f4` | Bento Grids, Technical Infrastructure |
| `cobalt` | Technical Blueprint | Bg: `#071324`, Card: `#0d213f`, Border: `#1d467e`, Text: `#f0f6fc`, Primary: `#3b82f6` | Contact Forms, Developer CLI, API Monitors |

---

## 3. High-Craft Lummi-Grade Visual Asset Standards

Empty dark gradient rectangles are strictly prohibited in WUI Hero, Bento, and Showcase sections.

1. **Curated Architectural & Spatial Photography**:
   - Use high-resolution, dependable Unsplash/Lummi-style URLs: `images.unsplash.com` with explicit `w=1400&auto=format&fit=crop&q=85`.
   - Subjects: brutalist concrete architecture, spatial museum pavilions, tactile geometric sculptures, micro-silicon wafer macros, and towering glass skyscrapers.
2. **Technical Artboard Framing**:
   - Every media window must be enclosed in a distinct architectural card: `border border-border bg-card p-2 sm:p-3 shadow-2xl`.
   - Feature fine header metadata (`FIG 01 // EXHIBIT SPEC`, `RATIO // 16:10 HDR`, `STATUS // LIVE`).
   - Add fine corner crosshair reticles (`+`) to reinforce precision engineering.
3. **Zero-Config Portability**:
   - Use standard `<img src="..." alt="..." loading="lazy" />` alongside Next.js image configuration so developers who copy blocks via `shadcn` never encounter missing domain errors.

---

## 4. Animation Physics & Cleanups

1. **Motion.dev Spring Standards**:
   - Active Tab/Pill transitions: `wuiSpring.snappy` (`stiffness: 380, damping: 30, mass: 0.8`).
   - Interactive Buttons: `whileHover={{ y: -2 }}`, press `scale: 0.98`.
2. **GSAP 3 Choreographies**:
   - Masked reveals: lines wrapped in `overflow-hidden` containers, animated with `yPercent: 110`, `ease: "power4.out"`, `stagger: 0.08` to `0.12`.
   - Magnetic blend cursors: `gsap.quickTo` with `mix-blend-difference` and automatic coarse pointer deactivation (`window.matchMedia('(pointer: coarse)')`).
   - Pinned horizontal tracks & card decks: Scrubbed via `ScrollTrigger` with smooth velocity damping.
3. **Reduced Motion**:
   - When `prefers-reduced-motion: reduce` is detected, animations immediately bypass transforms and fall back to clean, accessible opacity reveals.
