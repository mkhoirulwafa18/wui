#!/usr/bin/env node

/**
 * scripts/rea-capture.mjs (REA v2)
 *
 * 4-Phase Awwwards Live URL Capture Engine:
 * - Resilient browser launcher (`launchReaBrowser`: Chrome / Edge / Brave / Playwright)
 * - Pre-boot telemetry hooks (`REA_PREBOOT_TELEMETRY_SCRIPT`) catching ES-module motion, WebGL shaders,
 *   WAAPI, View Transitions / Barba / Swup, and Performance (`LCP`, `CLS`, `FPS`, GPU layers)
 * - Phase A: Entry / Preloader burst (`0ms -> 2800ms`)
 * - Phase B: ScrollTrigger State Matrix (`0% -> 25% -> 50% -> 75% -> 100%`)
 * - Phase C: Hover / Click micro-interaction probe
 * - Phase D: Opt-in Page Transition probe + `prefers-reduced-motion` accessibility check
 * - Generates `capture.json`, `TELEMETRY_REPORT.json`, `ASSET_MANIFEST.json`, `shaders/*.glsl`,
 *   `phases/*.png`, `desktop.png`, `element-crop.png`, `mobile.png`, and `BUILD_SPEC.md`.
 */

import fs from "fs/promises";
import path from "path";
import { execSync } from "child_process";
import { launchReaBrowser } from "./lib/rea-browser.mjs";
import { REA_PREBOOT_TELEMETRY_SCRIPT } from "./lib/rea-telemetry-hooks.mjs";
import { deobfuscateCapture } from "./rea-bundle-deobfuscator.mjs";

async function inspectGithubRepo(repoUrl, category = "heroes", targetSelector = "") {
  try {
    const repoSlug = repoUrl.split("/").filter(Boolean).pop().replace(/\.git$/, "");
    const reposDir = path.join(process.cwd(), "_references", "rea-repos", repoSlug);

    try {
      await fs.access(reposDir);
    } catch {
      await fs.mkdir(path.dirname(reposDir), { recursive: true });
      execSync(`git clone --depth 1 "${repoUrl}" "${reposDir}"`, { stdio: "pipe" });
    }

    const validExts = [".astro", ".tsx", ".jsx", ".vue", ".svelte", ".html", ".css", ".scss", ".js", ".ts", ".glsl"];
    const foundFiles = [];

    async function scanDir(dir) {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist") continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await scanDir(full);
        else if (validExts.includes(path.extname(entry.name).toLowerCase())) foundFiles.push(full);
      }
    }

    await scanDir(reposDir);

    const targetTerms = [category, targetSelector.replace(/[^a-zA-Z0-9]/g, ""), "footer", "hero", "header", "section"]
      .filter(Boolean)
      .map((t) => t.toLowerCase());

    const matched = foundFiles.filter((f) =>
      targetTerms.some((term) => path.basename(f).toLowerCase().includes(term))
    );

    const candidateFile = matched[0] || foundFiles[0];
    if (candidateFile) {
      const content = await fs.readFile(candidateFile, "utf-8");
      return {
        repoUrl,
        repoSlug,
        totalFilesScanned: foundFiles.length,
        candidateFile: path.relative(reposDir, candidateFile),
        candidateExt: path.extname(candidateFile).replace(".", "") || "tsx",
        snippet: content.slice(0, 5000),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function runReaCapture({
  url,
  selector = "header, section, main, [data-section], #root, body",
  name = `capture-${Date.now()}`,
  category = "sections-layouts",
  itemType = "section",
  tier = "pro",
  theme = "original",
  githubRepoUrl = null,
  captureTransitions = false,
}) {
  if (!url) throw new Error("url parameter is required for REA capture.");

  const safeName = name.replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
  const outputDir = path.join(process.cwd(), "_references", "rea-captures", safeName);
  const phasesDir = path.join(outputDir, "phases");
  const shadersDir = path.join(outputDir, "shaders");
  await fs.mkdir(phasesDir, { recursive: true });
  await fs.mkdir(shadersDir, { recursive: true });

  const browser = await launchReaBrowser({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
  });

  try {
    const page = await context.newPage();
    await page.addInitScript(REA_PREBOOT_TELEMETRY_SCRIPT);

    const capturedScriptUrls = new Set();
    const capturedStyleUrls = new Set();

    page.on("response", (res) => {
      try {
        const u = res.url();
        const ct = (res.headers()["content-type"] || "").toLowerCase();
        if (ct.includes("javascript") || /\.m?js(\?|$)/i.test(u)) capturedScriptUrls.add(u);
        if (ct.includes("css") || /\.css(\?|$)/i.test(u)) capturedStyleUrls.add(u);
      } catch {}
    });

    // PHASE A: ENTRY & PRELOADER BURST
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(phasesDir, "entry-01-boot.png") }).catch(() => {});
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(phasesDir, "entry-02-mid.png") }).catch(() => {});
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(phasesDir, "entry-03-settled.png") }).catch(() => {});

    // Desktop hero screenshot & element crop
    const desktopPath = path.join(outputDir, "desktop.png");
    const elementCropPath = path.join(outputDir, "element-crop.png");
    await page.screenshot({ path: desktopPath });

    const locator = page.locator(selector).first();
    const cropBox = await locator.boundingBox().catch(() => null);
    if (cropBox && cropBox.width > 40 && cropBox.height > 40 && cropBox.height <= 1200) {
      await locator.screenshot({ path: elementCropPath }).catch(async () => {
        await page.screenshot({ path: elementCropPath });
      });
    } else {
      await page.screenshot({ path: elementCropPath });
    }

    // PHASE B: SCROLLTRIGGER STATE MATRIX
    const scrollMatrix = [];
    const maxScroll = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    );

    if (maxScroll > 120) {
      for (const pct of [0.25, 0.5, 0.75, 1.0]) {
        const targetY = Math.round(maxScroll * pct);
        await page.evaluate((y) => {
          window.scrollTo({ top: y, behavior: "smooth" });
          if (window.lenis && typeof window.lenis.scrollTo === "function") {
            window.lenis.scrollTo(y, { immediate: false });
          }
        }, targetY);
        await page.waitForTimeout(600);
        const snap = await page.evaluate((p) => ({
          progress: p,
          scrollY: Math.round(window.scrollY),
          pinSpacers: document.querySelectorAll(".pin-spacer").length,
          transformedCount: Array.from(document.querySelectorAll("section, div, canvas, h1, h2, img"))
            .slice(0, 120)
            .filter((el) => {
              const t = getComputedStyle(el).transform;
              return t && t !== "none";
            }).length,
        }), pct);
        scrollMatrix.push(snap);
        await page.screenshot({ path: path.join(phasesDir, `scroll-${Math.round(pct * 100)}.png`) }).catch(() => {});
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(450);
    }

    // PHASE C: HOVER & MICRO-INTERACTION PROBE
    const hoverTargets = await page.$$("button, a, canvas, [data-hover]");
    for (const el of hoverTargets.slice(0, 8)) {
      try {
        const b = await el.boundingBox();
        if (b && b.width > 16 && b.height > 16 && b.y < 850) {
          await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
          await page.waitForTimeout(160);
        }
      } catch {}
    }
    await page.screenshot({ path: path.join(phasesDir, "hover-probe.png") }).catch(() => {});

    // PHASE D: OPT-IN PAGE TRANSITION PROBE
    const transitionSnapshots = [];
    if (captureTransitions) {
      try {
        const internalLink = await page.evaluate(() => {
          const origin = location.origin;
          const links = Array.from(document.querySelectorAll("a[href]"));
          const match = links.find((a) => {
            try {
              const u = new URL(a.href, origin);
              return u.origin === origin && u.pathname !== location.pathname && !u.hash;
            } catch {
              return false;
            }
          });
          return match ? match.getAttribute("href") : null;
        });

        if (internalLink) {
          await page.screenshot({ path: path.join(phasesDir, "transition-01-before.png") }).catch(() => {});
          await page.locator(`a[href="${internalLink}"]`).first().click().catch(() => {});
          await page.waitForTimeout(280);
          await page.screenshot({ path: path.join(phasesDir, "transition-02-mid.png") }).catch(() => {});
          await page.waitForTimeout(900);
          await page.screenshot({ path: path.join(phasesDir, "transition-03-after.png") }).catch(() => {});
          transitionSnapshots.push("transition-01-before.png", "transition-02-mid.png", "transition-03-after.png");
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 }).catch(() => {});
          await page.waitForTimeout(800);
        }
      } catch {}
    }

    // EXTRACT DOM, TYPOGRAPHY, MEDIA, COLORS & RUNTIME TELEMETRY
    const extracted = await page.evaluate((targetSelector) => {
      const el = document.querySelector(targetSelector) || document.body;
      const computed = getComputedStyle(el);
      const rect = el.getBoundingClientRect();

      const typography = Array.from(el.querySelectorAll("h1, h2, h3, h4, p, a, button"))
        .slice(0, 18)
        .map((n) => {
          const s = getComputedStyle(n);
          return {
            tag: n.tagName.toLowerCase(),
            text: (n.textContent || "").trim().slice(0, 90),
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            letterSpacing: s.letterSpacing,
            fontFamily: s.fontFamily.split(",")[0].trim().replace(/['"]/g, ""),
            color: s.color,
          };
        });

      const images = Array.from(document.querySelectorAll("img"))
        .slice(0, 24)
        .map((img) => ({
          src: img.currentSrc || img.src || "",
          alt: img.alt || "",
          width: img.naturalWidth || img.offsetWidth || 0,
          height: img.naturalHeight || img.offsetHeight || 0,
        }))
        .filter((i) => i.src && !i.src.startsWith("data:image/svg"));

      const svgs = Array.from(document.querySelectorAll("svg"))
        .slice(0, 16)
        .map((svg) => ({
          id: svg.id || "",
          className: typeof svg.className === "string" ? svg.className : svg.getAttribute("class") || "",
          width: Math.round(svg.getBoundingClientRect().width),
          height: Math.round(svg.getBoundingClientRect().height),
        }));

      const fontsLoaded = Array.from(document.fonts || [])
        .filter((f) => f.status === "loaded")
        .map((f) => f.family.replace(/['"]/g, ""));

      const telemetry =
        typeof window.__WUI_COLLECT_REA_TELEMETRY__ === "function"
          ? window.__WUI_COLLECT_REA_TELEMETRY__()
          : null;

      return {
        outerHtmlSnippet: el.outerHTML.slice(0, 4500),
        dimensions: { width: Math.round(rect.width), height: Math.round(rect.height) },
        layout: {
          display: computed.display,
          gridTemplateColumns: computed.gridTemplateColumns,
          gap: computed.gap,
          padding: computed.padding,
          background: computed.backgroundColor,
        },
        typography,
        images,
        svgs,
        fonts: Array.from(new Set(fontsLoaded)),
        telemetry,
        githubHref: document.querySelector('a[href*="github.com"]')?.getAttribute("href") || null,
      };
    }, selector);

    // REDUCED-MOTION ACCESSIBILITY CHECK
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(300);
    const reducedMotionHiddenCount = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll("h1, h2, h3, p, a, button"));
      let hidden = 0;
      for (const n of nodes.slice(0, 80)) {
        const r = n.getBoundingClientRect();
        if (r.top >= 0 && r.top < window.innerHeight && r.width > 10 && r.height > 10) {
          if (parseFloat(getComputedStyle(n).opacity) < 0.05) hidden++;
        }
      }
      return hidden;
    });

    // Mobile screenshot
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(outputDir, "mobile.png") }).catch(() => {});

    // Dump compiled WebGL shaders
    const shaders = extracted.telemetry?.shaders || [];
    for (let i = 0; i < shaders.length; i++) {
      const sh = shaders[i];
      const ext = sh.type === "VERTEX" ? "vert.glsl" : sh.type === "FRAGMENT" ? "frag.glsl" : "shader.glsl";
      await fs.writeFile(
        path.join(shadersDir, `shader-${String(i + 1).padStart(2, "0")}.${ext}`),
        sh.source || "",
        "utf-8"
      );
    }

    const telemetryReport = {
      ...(extracted.telemetry || {}),
      scrollMatrix,
      transitionSnapshots,
      reducedMotionHiddenCount,
      fonts: extracted.fonts,
    };

    await fs.writeFile(
      path.join(outputDir, "TELEMETRY_REPORT.json"),
      JSON.stringify(telemetryReport, null, 2),
      "utf-8"
    );

    // GitHub analysis if linked
    const effectiveGithubUrl = githubRepoUrl || extracted.githubHref;
    const githubData = effectiveGithubUrl
      ? await inspectGithubRepo(effectiveGithubUrl, category, selector)
      : null;

    // Determine engine lock
    const hasWebGL =
      (extracted.telemetry?.webglStats?.contexts || 0) > 0 ||
      shaders.length > 0 ||
      Boolean(extracted.telemetry?.domMotionSignatures?.hasThreeGlobal);
    const hasGsap =
      Boolean(extracted.telemetry?.domMotionSignatures?.hasGsapGlobal) ||
      (extracted.telemetry?.domMotionSignatures?.pinSpacers || 0) > 0 ||
      (extracted.telemetry?.entryMutations?.length || 0) > 8;

    let recommendedLevel = 0;
    let engineRecommendation = ["css"];
    if (hasWebGL) {
      recommendedLevel = 3;
      engineRecommendation = hasGsap ? ["three", "gsap"] : ["three"];
    } else if (hasGsap) {
      recommendedLevel = 2;
      engineRecommendation = ["gsap"];
    } else if ((extracted.telemetry?.waapiCalls?.length || 0) > 0) {
      recommendedLevel = 1;
      engineRecommendation = ["motion"];
    }

    const captureResult = {
      name: safeName,
      sourceUrl: url,
      url,
      githubUrl: effectiveGithubUrl,
      selector,
      itemType,
      category,
      tier,
      theme,
      defaultTheme: theme,
      timestamp: new Date().toISOString(),
      recommendedLevel,
      engineRecommendation,
      scriptUrls: Array.from(capturedScriptUrls).slice(0, 30),
      stylesheetUrls: Array.from(capturedStyleUrls).slice(0, 15),
      desktopScreenshot: `_references/rea-captures/${safeName}/desktop.png`,
      elementCrop: `_references/rea-captures/${safeName}/element-crop.png`,
      phases: [
        "phases/entry-01-boot.png",
        "phases/entry-02-mid.png",
        "phases/entry-03-settled.png",
        ...(maxScroll > 120 ? ["phases/scroll-25.png", "phases/scroll-50.png", "phases/scroll-75.png", "phases/scroll-100.png"] : []),
        "phases/hover-probe.png",
        ...transitionSnapshots.map((t) => `phases/${t}`),
      ],
      performance: extracted.telemetry?.performance || null,
      shadersCount: shaders.length,
      reducedMotionHiddenCount,
      desktop: {
        dimensions: extracted.dimensions,
        layout: extracted.layout,
        typography: extracted.typography,
        images: extracted.images,
        svgs: extracted.svgs,
        fonts: extracted.fonts,
      },
      github: githubData,
    };

    await fs.writeFile(
      path.join(outputDir, "capture.json"),
      JSON.stringify(captureResult, null, 2),
      "utf-8"
    );

    // Run AST-aware bundle deobfuscator automatically
    let deobRes = null;
    try {
      deobRes = await deobfuscateCapture(safeName, {
        url,
        scriptUrls: captureResult.scriptUrls,
        stylesheetUrls: captureResult.stylesheetUrls,
        runtimeTelemetry: telemetryReport,
      });
    } catch {}

    const targetFile =
      itemType === "primitive"
        ? `src/registry/resources/${category}/${safeName}.tsx`
        : itemType === "template"
        ? `src/registry/templates/${safeName}.tsx`
        : `src/registry/sections/${category}/${safeName}.tsx`;

    const buildSpec = `# REA v2 Engineering Specification // \`${safeName}\`

- **Source**: ${url}
- **Target File**: \`${targetFile}\`
- **Granularity**: \`${itemType}\` | **Category**: \`${category}\` | **Tier**: \`${tier}\`
- **Theme Policy**: \`defaultTheme: "${theme}"\` (Original aesthetic preserved + full support for WUI's 5 semantic palettes)
- **Mandatory Engine Lock**: \`${(deobRes?.mandatoryEngine || engineRecommendation.join("+")).toUpperCase()}\` (Level ${recommendedLevel})

---

## 1. 4-Phase Telemetry & Performance Summary
- **FPS**: avg \`${telemetryReport.performance?.avgFps ?? "n/a"}\` / min \`${telemetryReport.performance?.minFps ?? "n/a"}\` | **LCP**: \`${telemetryReport.performance?.lcpMs ?? "n/a"}ms\` | **CLS**: \`${telemetryReport.performance?.cls ?? 0}\`
- **DOM Nodes**: \`${telemetryReport.performance?.domNodeCount ?? "n/a"}\` | **GPU \`will-change\` Layers**: \`${telemetryReport.performance?.willChangeCount ?? 0}\`
- **WebGL**: \`${telemetryReport.webglStats?.contexts ?? 0}\` context(s), \`${shaders.length}\` captured GLSL shader(s), \`${telemetryReport.webglStats?.texturesUploaded ?? 0}\` textures
- **Motion Signatures**: \`${telemetryReport.domMotionSignatures?.pinSpacers ?? 0}\` ScrollTrigger pin spacers, \`${telemetryReport.domMotionSignatures?.splitTextNodes ?? 0}\` split-text nodes, \`${telemetryReport.entryMutations?.length ?? 0}\` entry mutations, Lenis: \`${Boolean(telemetryReport.domMotionSignatures?.hasLenisDom)}\`
- **Page Transitions**: ViewTransitions calls \`${telemetryReport.pageTransitions?.viewTransitionCalls ?? 0}\`, Barba \`${Boolean(telemetryReport.pageTransitions?.hasBarba)}\`, Swup \`${Boolean(telemetryReport.pageTransitions?.hasSwup)}\`
- **Reduced Motion Audit**: \`${reducedMotionHiddenCount}\` elements stuck hidden on \`prefers-reduced-motion: reduce\` (WUI rebuild MUST fix to \`0\`)

---

## 2. Visual Artifacts & Deep Reports
- \`@_references/rea-captures/${safeName}/desktop.png\` & \`element-crop.png\`
- \`@_references/rea-captures/${safeName}/TELEMETRY_REPORT.json\`
- \`@_references/rea-captures/${safeName}/BUNDLE_ANALYSIS.md\`
- \`@_references/rea-captures/${safeName}/ASSET_MANIFEST.json\`
- Phase Screenshots: ${captureResult.phases.map((p) => `\`${p}\``).join(", ")}

---

## 3. WUI Clean Code Modernization Contract
1. **Single-File KISS**: Self-contained React 19 + TypeScript component at \`${targetFile}\` with strict prop interfaces.
2. **Modern GSAP**: Use \`@gsap/react\` \`useGSAP({ scope })\`, wrap non-essential animations in \`gsap.matchMedia("(prefers-reduced-motion: no-preference)")\`, sync ScrollTrigger cleanly with Lenis, and use \`gsap.quickTo\` for 60fps pointer physics.
3. **Modern Three.js** (if WebGL): Cap DPR \`Math.min(dpr, 2)\`, load textures in parallel (\`Promise.all\`), and strictly dispose every geometry, material, texture, renderTarget, and renderer on unmount.
4. **Anti-Clone Originalization**: Follow \`ASSET_MANIFEST.json\` to replace copyrighted images, logos, proprietary fonts, and brand copy with original assets while keeping 99.9% of spatial layout and motion mechanics intact.
5. **Dual Theme + Controls**: Support \`defaultTheme: "${theme}"\` + all 5 WUI semantic palettes and register declarative \`controls\` in \`src/registry/index.ts\`.
`;

    await fs.writeFile(path.join(outputDir, "BUILD_SPEC.md"), buildSpec, "utf-8");

    await browser.close();
    return captureResult;
  } catch (error) {
    await browser.close().catch(() => {});
    throw error;
  }
}

if (process.argv[1] && process.argv[1].endsWith("rea-capture.mjs")) {
  const args = process.argv.slice(2);
  const getArg = (key, fallback = "") => {
    const idx = args.indexOf(key);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
  };

  const url = getArg("--url");
  if (!url) {
    console.error("Usage: node scripts/rea-capture.mjs --url <URL> [--name <slug>] [--category <cat>]");
    process.exit(1);
  }

  runReaCapture({
    url,
    selector: getArg("--selector", "header, section, main, [data-section], #root, body"),
    name: getArg("--name", `capture-${Date.now()}`),
    category: getArg("--category", "sections-layouts"),
    tier: getArg("--tier", "pro"),
    theme: getArg("--theme", "original"),
    githubRepoUrl: getArg("--github", null),
    captureTransitions: args.includes("--transitions"),
  }).catch((e) => {
    console.error("REA capture failed:", e);
    process.exit(1);
  });
}
