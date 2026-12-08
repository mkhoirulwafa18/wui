import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { execSync } from "child_process";
import { runReaCapture } from "@/../scripts/rea-capture.mjs";
import { renderAndSaveReaSnapshot } from "@/lib/rea-snapshot";

const CAPTURES_DIR = path.join(process.cwd(), "_references", "rea-captures");
const REPOS_DIR = path.join(process.cwd(), "_references", "rea-repos");

function isAllowed(request: Request) {
  const host = request.headers.get("host") || "";
  const isLocalhost = host.includes("localhost") || host.includes("127.0.0.1") || host.startsWith("172.");
  const isDev = process.env.NODE_ENV !== "production" || process.env.WUI_ENABLE_REA === "true";
  return isLocalhost || isDev;
}

/**
 * GET /api/rea - List previous captures
 */
export async function GET(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "Forbidden in production environment" }, { status: 403 });
  }

  try {
    await fs.mkdir(CAPTURES_DIR, { recursive: true });
    const entries = await fs.readdir(CAPTURES_DIR, { withFileTypes: true });

    const captures = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const jsonPath = path.join(CAPTURES_DIR, entry.name, "capture.json");
        const analysisPath = path.join(CAPTURES_DIR, entry.name, "BUNDLE_ANALYSIS.md");
        let hasAnalysis = false;
        try {
          await fs.access(analysisPath);
          hasAnalysis = true;
        } catch {}

        try {
          const content = await fs.readFile(jsonPath, "utf-8");
          const parsed = JSON.parse(content);
          captures.push({
            name: entry.name,
            ...parsed,
            hasBundleAnalysis: hasAnalysis,
          });
        } catch {
          captures.push({
            name: entry.name,
            timestamp: new Date().toISOString(),
            recommendedLevel: 0,
            engineRecommendation: ["css"],
            hasBundleAnalysis: hasAnalysis,
          });
        }
      }
    }

    captures.sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));

    return NextResponse.json({ captures, total: captures.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/rea - Run capture, GitHub analysis, or code transpilation
 */
export async function POST(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "Forbidden in production environment" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      action,
      mode,
      url,
      githubRepoUrl,
      selector,
      name,
      slug,
      specimenName,
      category,
      itemType,
      tier,
      theme,
      htmlCode,
      cssCode,
      jsCode,
      tsxCode,
      selectedAssets,
      includeLummiAssets,
    } = body;

    // Dedicated on-demand preview snapshot action
    if (action === "snapshot") {
      const targetSlug = (slug || name || specimenName || "").trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
      if (!targetSlug) {
        return NextResponse.json({ error: "Missing specimen slug for snapshot" }, { status: 400 });
      }

      const outputDir = path.join(CAPTURES_DIR, targetSlug);
      await fs.mkdir(outputDir, { recursive: true });

      let finalHtml = htmlCode;
      let finalCss = cssCode;
      let finalJs = jsCode; let finalTsx = tsxCode; try { if (!finalTsx) finalTsx = await fs.readFile(path.join(outputDir, "raw.tsx"), "utf-8"); } catch {}

      if (!finalHtml) {
        try { finalHtml = await fs.readFile(path.join(outputDir, "raw.html"), "utf-8"); } catch {}
      }
      if (!finalCss) {
        try { finalCss = await fs.readFile(path.join(outputDir, "raw.css"), "utf-8"); } catch {}
      }
      if (!finalJs) {
        try { finalJs = await fs.readFile(path.join(outputDir, "raw.js"), "utf-8"); } catch {}
      }

      const snapRes = await renderAndSaveReaSnapshot({
        outputDir,
        htmlCode: finalHtml || "",
        cssCode: finalCss || "",
        jsCode: finalJs || "", tsxCode: finalTsx || "",
        theme: theme || "cream",
        itemType: itemType || "primitive",
      });

      return NextResponse.json({
        success: true,
        slug: targetSlug,
        snapshots: snapRes,
        elementCrop: `/api/rea/media/${targetSlug}/element-crop.png`,
        desktopCrop: `/api/rea/media/${targetSlug}/desktop.png`,
      });
    }

    const rawSlug = slug || name || specimenName;
    const safeSlug = rawSlug
      ? rawSlug.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "")
      : `${category || "specimen"}-${Date.now().toString().slice(-4)}`;

    // Mode 1: GitHub Repository Direct Analysis
    if (mode === "github" || (githubRepoUrl && !url)) {
      const repoSlug = (githubRepoUrl || "").split("/").filter(Boolean).pop().replace(/\.git$/, "") || "repo";
      const targetDir = path.join(REPOS_DIR, repoSlug);
      await fs.mkdir(REPOS_DIR, { recursive: true });

      try {
        await fs.access(targetDir);
      } catch {
        execSync(`git clone --depth 1 "${githubRepoUrl}" "${targetDir}"`, { stdio: "pipe" });
      }

      const validExts = [".astro", ".tsx", ".jsx", ".vue", ".svelte", ".html", ".css", ".scss", ".js", ".ts", ".glsl"];
      const filesFound: string[] = [];

      async function scan(dir: string) {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const f of entries) {
          if (f.name === ".git" || f.name === "node_modules") continue;
          const full = path.join(dir, f.name);
          if (f.isDirectory()) await scan(full);
          else if (validExts.includes(path.extname(f.name).toLowerCase())) filesFound.push(full);
        }
      }
      await scan(targetDir);

      const targetTerms = [category, selector, "footer", "hero", "header", "section"]
        .filter(Boolean)
        .map((t: string) => t.toLowerCase());

      const matched = filesFound.filter((f) => targetTerms.some((term) => path.basename(f).toLowerCase().includes(term)));
      const candidate = matched[0] || filesFound[0];
      const candidateRel = candidate ? path.relative(targetDir, candidate) : "";
      const candidateCode = candidate ? await fs.readFile(candidate, "utf-8") : "";

      const outputDir = path.join(CAPTURES_DIR, safeSlug);
      await fs.mkdir(outputDir, { recursive: true });

      let detectedEngine = ["css"];
      let detectedLevel = 0;
      if (candidateCode.includes("THREE") || candidateCode.includes("glsl")) {
        detectedEngine = ["three", "gsap"];
        detectedLevel = 3;
      } else if (candidateCode.includes("gsap") || candidateCode.includes("ScrollTrigger")) {
        detectedEngine = ["gsap"];
        detectedLevel = 2;
      } else if (candidateCode.includes("motion") || candidateCode.includes("animate")) {
        detectedEngine = ["motion"];
        detectedLevel = 1;
      }

      const captureData = {
        name: safeSlug,
        mode: "github",
        githubUrl: githubRepoUrl,
        category: category || "heroes",
        tier: tier || "pro",
        theme: theme || "cream",
        timestamp: new Date().toISOString(),
        recommendedLevel: detectedLevel,
        engineRecommendation: detectedEngine,
        candidateFile: candidateRel,
      };

      await fs.writeFile(path.join(outputDir, "capture.json"), JSON.stringify(captureData, null, 2), "utf-8");

      const buildSpec = `# REA GitHub Repository Spec: \`${safeSlug}\`

- **GitHub Source**: ${githubRepoUrl}
- **Component File**: \`${candidateRel}\`
- **Target File**: \`src/registry/sections/${category || "heroes"}/${safeSlug}.tsx\`
- **Complexity**: Level ${detectedLevel} (${detectedEngine.join(" + ")})
- **Tier**: \`${tier || "pro"}\` | **Default Theme**: \`${theme || "cream"}\`

---

## 1. Unminified Source Code
\`\`\`${path.extname(candidateRel).replace(".", "") || "tsx"}
${candidateCode.slice(0, 5000)}
\`\`\`

---

## 2. Strict WUI Engineering Standard — Concept & Mechanics vs. Visual Vibe
- **Copy 99.9% Mechanics**: Layout math, fluid \`clamp()\`, scroll entrance triggers, rollover masks, spring configs, and pixel mosaic mechanics.
- **Transform & Originalize**: NEVER copy brand names, copyright disclaimers (e.g. "Atelier North"), or hardcoded reference colors. Bind to WUI semantic Tailwind tokens (\`bg-background\`, \`text-foreground\`, \`border-border\`, \`bg-primary\`) and original architectural copywriting.
${
  includeLummiAssets && selectedAssets && selectedAssets.length > 0
    ? `\n## 3. Paired Lummi Visual Assets (Opt-In)\n` +
      selectedAssets.map((a: any) => `- **${a.title}** (\`${a.role || a.aspectRatio}\`): \`${a.url}\``).join("\n")
    : "\n## 3. Visual Assets Strategy\n- **Pure Typography & Procedural Geometry**: Do NOT inject stock photos. Build with pure typography, semantic tokens, and CSS/Motion physics."
}

---

## 4. Antigravity Build Execution Prompt
\`\`\`markdown
Read @_references/rea-captures/${safeSlug}/BUILD_SPEC.md and @_references/rea-captures/${safeSlug}/capture.json, and build the 99.9% faithful Next.js TypeScript section block at \`src/registry/sections/${category || "heroes"}/${safeSlug}.tsx\`.

Requirements:
1. 100% self-contained in a single file following the KISS principle.
2. Bind all colors to WUI semantic Tailwind tokens (\`bg-background\`, \`text-foreground\`, \`border-border\`, \`bg-primary\`).
3. Implement Level ${detectedLevel} physics using ${detectedEngine.join(" + ")}.
4. Apply the "Concept & Mechanics vs. Visual Vibe" rule: preserve exact interaction math while adopting original WUI copywriting and aesthetic.
5. Register the section in \`src/registry/index.ts\` and verify with \`bun run build\`.
\`\`\`
`;

      await fs.writeFile(path.join(outputDir, "BUILD_SPEC.md"), buildSpec, "utf-8");

      return NextResponse.json({
        success: true,
        slug: safeSlug,
        result: captureData,
      });
    }

    // Mode: Local Media References (Images, Videos, Storyboards)
    if (mode === "media") {
      const outputDir = path.join(CAPTURES_DIR, safeSlug);
      await fs.mkdir(outputDir, { recursive: true });

      const jsonPath = path.join(outputDir, "capture.json");
      let captureData: any = {
        name: safeSlug,
        mode: "media",
        category: category || "heroes",
        tier: tier || "pro",
        theme: theme || "cream",
        timestamp: new Date().toISOString(),
        recommendedLevel: 2,
        engineRecommendation: ["motion", "gsap"],
      };

      try {
        const existing = await fs.readFile(jsonPath, "utf-8");
        captureData = { ...captureData, ...JSON.parse(existing) };
      } catch {}

      await fs.writeFile(jsonPath, JSON.stringify(captureData, null, 2), "utf-8");

      return NextResponse.json({
        success: true,
        slug: safeSlug,
        result: captureData,
      });
    }

    // Mode 2: Live URL Capture
    if (mode === "url" || url) {
      const result = await runReaCapture({
        url,
        selector: selector || "header, section, main, [data-section]",
        name: safeSlug,
        category: category || "heroes",
        tier: tier || "pro",
        theme: theme || "obsidian",
        githubRepoUrl: githubRepoUrl || null,
      });

      return NextResponse.json({
        success: true,
        slug: safeSlug,
        result,
      });
    }

    // Mode 3: Raw Code Transpiler
    const outputDir = path.join(CAPTURES_DIR, safeSlug);
    await fs.mkdir(outputDir, { recursive: true });

    if (htmlCode) await fs.writeFile(path.join(outputDir, "raw.html"), htmlCode, "utf-8");
    if (cssCode) await fs.writeFile(path.join(outputDir, "raw.css"), cssCode, "utf-8");
    if (jsCode) await fs.writeFile(path.join(outputDir, "raw.js"), jsCode, "utf-8");
    if (tsxCode) await fs.writeFile(path.join(outputDir, "raw.tsx"), tsxCode, "utf-8");

    let detectedEngine = ["css"];
    let detectedLevel = 0;
    if (jsCode?.includes("THREE") || jsCode?.includes("glsl") || jsCode?.includes("shader")) {
      detectedEngine = ["three", "gsap"];
      detectedLevel = 3;
    } else if (jsCode?.includes("gsap") || jsCode?.includes("ScrollTrigger") || jsCode?.includes("SplitText")) {
      detectedEngine = ["gsap"];
      detectedLevel = 2;
    } else if (jsCode?.includes("animate") || jsCode?.includes("motion")) {
      detectedEngine = ["motion"];
      detectedLevel = 1;
    }

    const captureData = {
      name: safeSlug,
      mode: mode || "code",
      itemType: itemType || "primitive",
      category: category || "buttons",
      tier: tier || "pro",
      theme: theme || "cream",
      timestamp: new Date().toISOString(),
      recommendedLevel: detectedLevel,
      engineRecommendation: detectedEngine,
      selectedAssets: includeLummiAssets ? selectedAssets || [] : [],
    };

    await fs.writeFile(path.join(outputDir, "capture.json"), JSON.stringify(captureData, null, 2), "utf-8");

    // Auto-generate high-res Playwright screenshots on ingestion
    let snapshotResult = { elementCrop: false, desktop: false };
    try {
      snapshotResult = await renderAndSaveReaSnapshot({
        outputDir,
        htmlCode: htmlCode || "",
        cssCode: cssCode || "",
        jsCode: jsCode || "",
        tsxCode: tsxCode || "",
        theme: theme || "cream",
        itemType: itemType || "primitive",
      });
    } catch (snapErr) {
      console.error("[REA Auto-Snapshot Failed]:", snapErr);
    }

    const buildSpec = `# REA Transpilation Spec: \`${safeSlug}\`

- **Mode**: Raw Code Transpilation
- **Target File**: \`src/registry/sections/${category || "heroes"}/${safeSlug}.tsx\`
- **Complexity**: Level ${detectedLevel} (${detectedEngine.join(" + ")})
- **Tier**: \`${tier || "pro"}\` | **Default Theme**: \`${theme || "cream"}\`

${
  includeLummiAssets && selectedAssets && selectedAssets.length > 0
    ? `\n## 1. Paired Lummi Visual Assets (Opt-In)\n` +
      selectedAssets.map((a: any) => `- **${a.title}** (\`${a.role || a.aspectRatio}\`): \`${a.url}\``).join("\n")
    : "\n## 1. Visual Strategy\n- **Pure Typography & Procedural Geometry**: Do NOT inject stock photos. Preserve native reference structure."
}

---

## 2. Antigravity Build Execution Prompt
\`\`\`markdown
Read @_references/rea-captures/${safeSlug}/BUILD_SPEC.md and @_references/rea-captures/${safeSlug}/capture.json, inspect raw code files in @_references/rea-captures/${safeSlug}/, and build the self-contained Next.js TypeScript section block at \`src/registry/sections/${category || "heroes"}/${safeSlug}.tsx\`.

Requirements:
1. 100% self-contained in a single file following the KISS principle.
2. Bind all colors to WUI semantic Tailwind tokens (\`bg-background\`, \`text-foreground\`, \`border-border\`, \`bg-primary\`).
3. Implement Level ${detectedLevel} physics using ${detectedEngine.join(" + ")}.
4. Apply the "Concept & Mechanics vs. Visual Vibe" rule: preserve exact interaction math while adopting original WUI copywriting and aesthetic.
5. Register the section in \`src/registry/index.ts\` and verify with \`bun run build\`.
\`\`\`
`;

    await fs.writeFile(path.join(outputDir, "BUILD_SPEC.md"), buildSpec, "utf-8");

    return NextResponse.json({
      success: true,
      slug: safeSlug,
      result: captureData,
      elementCrop: `/api/rea/media/${safeSlug}/element-crop.png`,
      desktopCrop: `/api/rea/media/${safeSlug}/desktop.png`,
      snapshots: snapshotResult,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
