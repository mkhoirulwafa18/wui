import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { deobfuscateCapture } from "../../../../../scripts/rea-bundle-deobfuscator.mjs";

const CAPTURES_DIR = path.join(process.cwd(), "_references", "rea-captures");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * POST /api/rea/clip
 * Receives live DOM, computed styles, runtime GSAP/Three.js telemetry, and native screenshots from WUI Clipper
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      slug,
      url,
      category = "sections-layouts",
      categories = [],
      itemType = "section",
      tier = "pro",
      defaultTheme = "original",
      viewport = { width: 1920, height: 1080 },
      selector = "section",
      html = "",
      computedStyles = {},
      animations = [],
      surroundingContext = null,
      runtimeGsap = null,
      runtimeScrollTriggers = [],
      hasWebGLCanvas = false,
      webglTelemetry = null,
      techStack = [],
      scriptUrls = [],
      stylesheetUrls = [],
      overlayTextures = [],
      fullScreenshotDataUrl = null,
      cropScreenshotDataUrl = null,
      notes = "",
    } = body;

    const safeSlug = (slug || `clip-${Date.now()}`)
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .toLowerCase();

    const normalizedType = (itemType === "primitive" || itemType === "resource")
      ? "primitive"
      : itemType === "template"
      ? "template"
      : "section";

    // Auto-register new category in categories.json if unknown
    try {
      const catFilePath = path.join(process.cwd(), "src", "registry", "categories.json");
      const rawCats = await fs.readFile(catFilePath, "utf8");
      const cats = JSON.parse(rawCats);
      const cleanSlug = category.toLowerCase().replace(/[^a-z0-9_-]/g, "-").replace(/(^-|-$)/g, "");
      if (cleanSlug && !cats.some((c: any) => c.slug === cleanSlug)) {
        const label = cleanSlug
          .split("-")
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        cats.push({
          slug: cleanSlug,
          label,
          icon: "Sparkles",
          group: normalizedType === "primitive" ? "primitives" : "layouts",
          description: `Curated ${label} components and blueprints.`,
        });
        await fs.writeFile(catFilePath, JSON.stringify(cats, null, 2), "utf8");
      }
    } catch (e) {
      // ignore
    }

    const targetFilePath: string = normalizedType === "primitive"
      ? `src/registry/resources/${category}/${safeSlug}.tsx`
      : normalizedType === "template"
      ? `src/registry/templates/${safeSlug}.tsx`
      : `src/registry/sections/${category}/${safeSlug}.tsx`;

    const targetDir = path.join(CAPTURES_DIR, safeSlug);
    await fs.mkdir(targetDir, { recursive: true });

    // 1. Save Native Screenshots
    let desktopPath: string | null = null;
    let cropPath: string | null = null;

    if (fullScreenshotDataUrl && fullScreenshotDataUrl.startsWith("data:image")) {
      const raw = fullScreenshotDataUrl.replace(/^data:image\/\w+;base64,/, "");
      await fs.writeFile(path.join(targetDir, "desktop.png"), Buffer.from(raw, "base64"));
      desktopPath = `_references/rea-captures/${safeSlug}/desktop.png`;
    }

    if (cropScreenshotDataUrl && cropScreenshotDataUrl.startsWith("data:image")) {
      const raw = cropScreenshotDataUrl.replace(/^data:image\/\w+;base64,/, "");
      await fs.writeFile(path.join(targetDir, "element-crop.png"), Buffer.from(raw, "base64"));
      cropPath = `_references/rea-captures/${safeSlug}/element-crop.png`;
    }

    // 2. Initial Engine Recommendation
    let recommendedLevel = 0;
    let engineRecommendation = ["css"];

    if (hasWebGLCanvas || webglTelemetry?.hasWebGLCanvas || html.includes("canvas")) {
      recommendedLevel = 3;
      engineRecommendation = ["three"];
      if (runtimeGsap?.hasGsap) engineRecommendation.push("gsap");
    } else if (runtimeGsap?.hasGsap || runtimeScrollTriggers.length > 0) {
      recommendedLevel = 2;
      engineRecommendation = ["gsap"];
    } else if (animations.length > 0) {
      recommendedLevel = 1;
      engineRecommendation = ["motion"];
    } else if (computedStyles?.transform && computedStyles.transform !== "none") {
      recommendedLevel = 1;
      engineRecommendation = ["motion"];
    }

    // 3. Assemble capture.json with Dual-Engine Telemetry
    const captureData: any = {
      name: safeSlug,
      url,
      timestamp: new Date().toISOString(),
      category,
      categories,
      itemType: normalizedType,
      tier,
      defaultTheme,
      viewport,
      selector,
      metrics: {
        layout: computedStyles?.display || "flex",
        columns: computedStyles?.gridTemplateColumns || "none",
        gap: computedStyles?.gap || "0px",
      },
      computedStyles,
      animations,
      surroundingContext,
      hasWebGLCanvas: Boolean(hasWebGLCanvas || webglTelemetry?.hasWebGLCanvas),
      runtimeGsap,
      runtimeScrollTriggers,
      webglTelemetry,
      techStack,
      scriptUrls,
      stylesheetUrls,
      overlayTextures,
      recommendedLevel,
      engineRecommendation,
      desktopScreenshot: desktopPath,
      elementCrop: cropPath,
      notes,
    };

    await fs.writeFile(
      path.join(targetDir, "capture.json"),
      JSON.stringify(captureData, null, 2),
      "utf-8"
    );

    // 4. Automatically trigger Deep Dual-Engine Bundle Deobfuscator
    let deobfuscationResult = null;
    try {
      deobfuscationResult = await deobfuscateCapture(safeSlug, {
        url,
        scriptUrls,
        stylesheetUrls,
        runtimeGsap,
        webglTelemetry,
        overlayTextures,
        techStack,
      });
    } catch (e) {
      console.warn(`[POST /api/rea/clip] Auto-deobfuscation notice:`, e);
    }

    const mandatoryEngine = deobfuscationResult?.mandatoryEngine || engineRecommendation.join("+");

    // 5. Generate Master BUILD_SPEC.md with 2-Stage Workflow & Strict Engine Parity Laws
    const stage1Prompt = `@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-animations/SKILL.md
Read @_references/rea-captures/${safeSlug}/BUNDLE_ANALYSIS.md, @_references/rea-captures/${safeSlug}/BUILD_SPEC.md, and @_references/rea-captures/${safeSlug}/capture.json.
Inspect native Brave screenshots: \`@_references/rea-captures/${safeSlug}/element-crop.png\` and \`desktop.png\`.

Build the 99.9% faithful 1:1 EXACT TWIN of this ${normalizedType} at \`${targetFilePath}\`.
Strict Engine Parity: Use ${mandatoryEngine.toUpperCase()} with the exact extracted physics, lighting, and timeline sequencing.
Do NOT downgrade the stack or modify the visual composition. Verify with \`bun run build\`.`;

    const stage2Prompt = `@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-site-craft/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
Read @_references/rea-captures/${safeSlug}/BUNDLE_ANALYSIS.md, @_references/rea-captures/${safeSlug}/ASSET_MANIFEST.json, and \`${targetFilePath}\`.

Re-skin this section to target niche: "[INSERT TARGET NICHE OR PRODUCT CONCEPT HERE]"
Rules:
1. KEEP 100% INTACT: The spatial layout, 3D camera/orbit geometry, GSAP timelines, Three.js lighting rig, and micro-interactions.
2. DO NOT invent a new layout.
3. Replace domain copywriting, artwork, and bind colors to WUI's 5 semantic themes (\`bg-background\`, \`text-foreground\`, \`border-border\`).
4. Overwrite in-place and verify with \`bun run build\`.`;

    const specMd = `# WUI Section Engineering Specification // ${safeSlug}
> Clipped via WUI Clipper (Native Brave Extension) on ${new Date().toLocaleString()}
> Source: \`${url}\`

---

## 🔒 Mandatory Engine Lock & Architectural Parity Law
- **MANDATORY_ENGINE**: \`${mandatoryEngine.toUpperCase()}\`
- **Recommended Complexity**: Level ${recommendedLevel}
- **Deobfuscated Bundle Analysis**: \`@_references/rea-captures/${safeSlug}/BUNDLE_ANALYSIS.md\`

> [!IMPORTANT]
> **Strict Engine Parity Mandate**:
> 1. If **Three.js / WebGL** is detected: You MUST use \`three\` (with extracted 4-light rig, PBR materials, and camera physics). Faking 3D WebGL with 2D \`motion/react\` or CSS transforms is STRICTLY FORBIDDEN.
> 2. If **GSAP** is detected: You MUST use \`gsap\` + \`@gsap/react\` (\`useGSAP\`). Downgrading ScrollTrigger scrubs, pinned timelines, SplitText line reveals, or quickTo magnetic cursor physics to generic motion/react fades is STRICTLY FORBIDDEN.

---

## Target Source & Context
- **Category**: \`${category}\`
- **Tier**: \`${tier}\`
- **Default Theme**: \`${defaultTheme}\`
- **Target Selector**: \`${selector}\`
- **Native Viewport**: \`${viewport.width}×${viewport.height}\` (DPR: ${viewport.devicePixelRatio || 1})

## Native Visual References
- **Section Crop Screenshot**: \`@_references/rea-captures/${safeSlug}/element-crop.png\`
- **Full Viewport Screenshot**: \`@_references/rea-captures/${safeSlug}/desktop.png\`

## Extracted Computed Layout Math
\`\`\`css
display: ${computedStyles?.display || "flex"};
grid-template-columns: ${computedStyles?.gridTemplateColumns || "none"};
grid-template-rows: ${computedStyles?.gridTemplateRows || "none"};
gap: ${computedStyles?.gap || "0px"};
padding: ${computedStyles?.padding || "0px"};
margin: ${computedStyles?.margin || "0px"};
font-family: ${computedStyles?.fontFamily || "inherit"};
font-size: ${computedStyles?.fontSize || "inherit"};
line-height: ${computedStyles?.lineHeight || "normal"};
letter-spacing: ${computedStyles?.letterSpacing || "normal"};
color: ${computedStyles?.color || "inherit"};
background-color: ${computedStyles?.backgroundColor || "transparent"};
backdrop-filter: ${computedStyles?.backdropFilter || "none"};
\`\`\`

## Live Runtime Telemetry
- **GSAP Active**: \`${Boolean(runtimeGsap?.hasGsap)}\` (ScrollTriggers: ${runtimeScrollTriggers.length})
- **WebGL Canvas**: \`${Boolean(hasWebGLCanvas || webglTelemetry?.hasWebGLCanvas)}\`
- **Overlay Textures**: ${overlayTextures.length} detected

${notes.trim() ? `## User Motion & Customization Guidance\n${notes.trim()}\n` : ""}

## Cleaned Live DOM Structure
\`\`\`html
${html.slice(0, 5000)}
\`\`\`

---

## 🚀 2-Stage Antigravity Prompts

### [Stage 1: 1:1 Twin Rebuild Prompt]
\`\`\`markdown
${stage1Prompt}
\`\`\`

### [Stage 2: In-Place Niche & Theme Re-Skin Prompt]
\`\`\`markdown
${stage2Prompt}
\`\`\`
`;

    await fs.writeFile(path.join(targetDir, "BUILD_SPEC.md"), specMd, "utf-8");

    // 6. Write status.json for real-time polling
    await fs.writeFile(
      path.join(targetDir, "status.json"),
      JSON.stringify(
        {
          status: "ready",
          timestamp: Date.now(),
          slug: safeSlug,
          engineLock: mandatoryEngine,
          hasAnalysis: Boolean(deobfuscationResult),
        },
        null,
        2
      ),
      "utf-8"
    );

    return NextResponse.json(
      {
        ok: true,
        slug: safeSlug,
        engineLock: mandatoryEngine,
        specPath: `_references/rea-captures/${safeSlug}/BUILD_SPEC.md`,
        analysisPath: `_references/rea-captures/${safeSlug}/BUNDLE_ANALYSIS.md`,
        stage1Prompt,
        stage2Prompt,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: `Clip failed: ${err.message}` },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
