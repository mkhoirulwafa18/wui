import type { AssetManifest } from "@/lib/rea-assets";

export interface ReaPromptInput {
  slug: string;
  category: string;
  itemType: string;
  theme: string;
  engineLock: string;
  isMirror?: boolean;
  targetNiche?: string;
  assetManifest?: AssetManifest | null;
}

export function resolveRegistryTargetPath(
  slug: string,
  category: string,
  itemType: string
): { normalizedType: "primitive" | "section" | "template"; targetFile: string } {
  const normalizedType =
    itemType === "resource" || itemType === "primitive"
      ? "primitive"
      : itemType === "template"
      ? "template"
      : "section";

  const targetFile =
    normalizedType === "primitive"
      ? `src/registry/resources/${category}/${slug}.tsx`
      : normalizedType === "template"
      ? `src/registry/templates/${slug}.tsx`
      : `src/registry/sections/${category}/${slug}.tsx`;

  return { normalizedType, targetFile };
}

export const CLEAN_CODE_MODERNIZATION_CONTRACT = `## WUI Clean Code & Modernization Contract (Mandatory)
1. **Single-File KISS Architecture**: 100% self-contained React 19 + TypeScript component with strict exported prop interfaces and zero unnecessary external helper imports.
2. **Modern GSAP (when GSAP is used)**:
   - Use \`gsap\` + \`@gsap/react\` (\`useGSAP({ scope: containerRef })\`), never imperative uncleaned \`useEffect\` tweens.
   - Wrap non-essential motion inside \`gsap.matchMedia()\` checking \`(prefers-reduced-motion: no-preference)\` so reduced-motion visitors never see elements trapped at \`opacity: 0\`.
   - Sync \`ScrollTrigger\` cleanly with \`Lenis\` smooth scroll, and use \`gsap.quickTo\` for 60fps zero-allocation pointer physics.
3. **Modern Three.js (when WebGL is used)**:
   - Cap pixel ratio \`Math.min(window.devicePixelRatio, 2)\`, load textures in parallel (\`Promise.all\`), use \`ResizeObserver\`, and strictly call \`.dispose()\` on every geometry, material, texture, render target, and renderer on unmount.
4. **Micro-Interaction & CSS Craft**:
   - Use custom ease-out curves (\`cubic-bezier(0.23, 1, 0.32, 1)\`), tactile \`active:scale-[0.97]\`, explicit transition properties (never \`transition-all\`), and WCAG AA/AAA text contrast.
5. **Dual-Theme Freedom + Vault Controls**:
   - Preserve authentic art direction via \`defaultTheme: "original"\` while also supporting all 5 WUI semantic palettes (\`obsidian\`, \`alabaster\`, \`cream\`, \`stone\`, \`cobalt\`) via \`[data-wui-theme]\`.
   - Register declarative \`controls\` in \`src/registry/index.ts\`, verify with \`bun run build\`, and record 2x Retina poster + 60fps video via \`bun run registry:record --slug <slug>\`.`;

function formatAssetManifestSection(manifest?: AssetManifest | null): string {
  if (!manifest || (!manifest.slots.length && !manifest.fontMap.length)) {
    return "No external media slots detected — rely on pure typography, procedural geometry, and WUI semantic tokens.";
  }

  const slotLines = manifest.slots
    .map(
      (s) =>
        `- [${s.kind} | risk:${s.cloneRisk} | tier:${s.tier}] **${s.label}**: replace \`${s.originalRef.slice(0, 64)}\` → \`${s.replacementValue}\`${
          s.tier === "ai-brief" && s.aiBrief ? ` (AI Brief: ${s.aiBrief})` : ""
        }`
    )
    .join("\n");

  const fontLines = manifest.fontMap
    .map((f) => `- Font \`${f.original}\` → **${f.wuiReplacement}** (${f.reason})`)
    .join("\n");

  return `### Asset Replacement Manifest (Anti-Clone)\n${slotLines || "- None"}\n\n### Typography Substitution\n${fontLines || "- Use locally bundled Geist / Bricolage Grotesque / Instrument Serif"}`;
}

export function buildStage1Prompt(input: ReaPromptInput): string {
  const { normalizedType, targetFile } = resolveRegistryTargetPath(
    input.slug,
    input.category,
    input.itemType
  );
  const baseDir = input.isMirror
    ? `_references/full-sites/${input.slug}`
    : `_references/rea-captures/${input.slug}`;

  return `@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-animations/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
Read @${baseDir}/BUNDLE_ANALYSIS.md, @${baseDir}/TELEMETRY_REPORT.json, and ${
    input.isMirror ? `@${baseDir}/deobfuscated/` : `@${baseDir}/BUILD_SPEC.md`
  }.
Inspect captured phase screenshots in \`@${baseDir}/phases/\`, \`desktop.png\`, and any GLSL shaders in \`@${baseDir}/shaders/\`.

STAGE 1 — Build the 99.9% mechanical 1:1 EXACT TWIN of this ${normalizedType} at \`${targetFile}\`.
- Registry metadata: \`itemType: "${normalizedType}"\`, \`category: "${input.category}"\`, \`defaultTheme: "${input.theme}"\`.
- Strict Engine Parity: **${input.engineLock.toUpperCase()}** (do NOT downgrade Three.js WebGL or GSAP choreography).

${CLEAN_CODE_MODERNIZATION_CONTRACT}`;
}

export function buildStage2Prompt(input: ReaPromptInput): string {
  const { normalizedType, targetFile } = resolveRegistryTargetPath(
    input.slug,
    input.category,
    input.itemType
  );
  const niche = input.targetNiche?.trim() || "WUI Architectural Digital Studio";
  const baseDir = input.isMirror
    ? `_references/full-sites/${input.slug}`
    : `_references/rea-captures/${input.slug}`;

  return `@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-site-craft/SKILL.md
@.agents/skills/emil-design-eng/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
STAGE 2 — ORIGINALIZE & DE-CLONE \`${targetFile}\` (Target Niche: "${niche}").
Reference manifest: @${baseDir}/ASSET_MANIFEST.json & @${baseDir}/TELEMETRY_REPORT.json.

Strict Originalization & Re-Architecture Rules:
1. **KEEP 100% INTACT (ENGINE & INTERACTIVE PHYSICS)**: Preserve the core technical engine (${input.engineLock.toUpperCase()}), WebGL/Three.js shaders, cursor refraction/physics, GSAP timelines, measured hero/section parallax ratios, and card/button hover micro-interactions documented in \`TRACK 4\` of \`BUNDLE_ANALYSIS.md\`.
2. **MATERIALLY RE-ARCHITECT THE LAYOUT**: Do NOT clone the reference hero or section layout slot-for-slot. Redesign the composition, grid proportions, and typographic framing into an original architecture that highlights the core interactive mechanic even better.
3. **100% FRESH CONCEPT, SHARP IMAGERY & ORIGINAL WORDING**: Never mimic the reference's photo subjects, color pairings, or phrasing. Create a distinct brand/studio world with crisp high-resolution original media and brand-new copy across every eyebrow, headline, card, testimonial, and CTA.
4. **CRISP STICKY STACKING**: Never darken or dim the currently active sticky card — trigger subtle scale/depth recession ONLY on the covered card as the *next* slide enters from the bottom.
5. **DUAL-THEME SUPPORT**: Preserve signature bespoke styling under \`defaultTheme: "${input.theme}"\` AND ensure clean adaptation across all 5 WUI semantic palettes (\`obsidian\`, \`alabaster\`, \`cream\`, \`stone\`, \`cobalt\`).

${formatAssetManifestSection(input.assetManifest)}

${CLEAN_CODE_MODERNIZATION_CONTRACT}
Update \`src/registry/index.ts\` in place (\`itemType: "${normalizedType}"\`) and verify with \`bun run build\`.`;
}

export function buildDecomposePrompt(input: ReaPromptInput): string {
  const { normalizedType, targetFile } = resolveRegistryTargetPath(
    input.slug,
    input.category,
    input.itemType
  );

  return `@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-animations/SKILL.md
@.agents/skills/vercel-composition-patterns/SKILL.md
DECOMPOSE \`${input.slug}\` INTO REUSABLE ATOMIC PRIMITIVES + MASTER COMPOSITION.

Step 1 — Extract standalone interactive atoms (Buttons, Cursors, Text Reveals, Scroll Cards, Menus, Shaders):
- Each primitive lives in its own single file under \`src/registry/resources/<category>/<atom-slug>.tsx\`.
- Register each primitive in \`src/registry/index.ts\` with \`itemType: "primitive"\` and declarative \`controls\`.

Step 2 — Compose Master Block at \`${targetFile}\`:
- Strict Engine Lock: **${input.engineLock.toUpperCase()}**.
- Register with \`itemType: "${normalizedType}"\` and \`composedOf: [/* extracted atom slugs */]\`.

${CLEAN_CODE_MODERNIZATION_CONTRACT}`;
}
