#!/usr/bin/env node

/**
 * scripts/rea-full-mirror.mjs (REA v2)
 *
 * CDP Full-Site Animated Mirror Harvester (100% Offline Fidelity + Full Awwwards Telemetry)
 * - Uses resilient `launchReaBrowser` (Chrome / Edge / Brave / Playwright fallback)
 * - Injects pre-boot hooks (`REA_PREBOOT_TELEMETRY_SCRIPT`) before host scripts run
 * - Intercepts 100% of network responses across all origins (host + multi-CDN assets)
 * - Runs 4-phase sweep (Entry/Boot -> Smooth ScrollTrigger/Lenis -> Interactive Hover -> Telemetry Collect)
 * - Saves `desktop.png`, `element-crop.png`, `phases/*.png`, `shaders/*.glsl`, `TELEMETRY_REPORT.json`,
 *   `raw-index.html`, `hydrated-dom.html`, `network-map.json`, prettified bundles, and `BUNDLE_ANALYSIS.md`.
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { launchReaBrowser } from "./lib/rea-browser.mjs";
import { REA_PREBOOT_TELEMETRY_SCRIPT } from "./lib/rea-telemetry-hooks.mjs";
import { prettifyJs, prettifyCss, deobfuscateFullSite } from "./rea-bundle-deobfuscator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FULL_SITES_DIR = path.resolve(__dirname, "../_references/full-sites");

export function getAssetFileSubpath(urlStr, contentType = "") {
  try {
    const parsed = new URL(urlStr);
    const hostname = parsed.hostname.replace(/[^a-zA-Z0-9.-]/g, "_");
    let pathname = decodeURIComponent(parsed.pathname);

    if (!pathname || pathname === "/" || pathname.endsWith("/")) {
      pathname += "index.html";
    }

    const segments = pathname.split("/").map((seg) => {
      let s = seg.replace(/[/\\?%*:|"<>]/g, "_");
      if (!s || s === "." || s === "..") s = "_";
      return s;
    });

    let filename = segments.pop() || "asset";
    const dirPath = segments.filter(Boolean).join("/");

    let ext = path.extname(filename);
    let base = path.basename(filename, ext);

    if (parsed.search) {
      const qHash = crypto.createHash("md5").update(parsed.search).digest("hex").slice(0, 8);
      base = `${base}__q_${qHash}`;
    }

    if (!ext || ext.length > 6) {
      const ct = (contentType || "").toLowerCase();
      if (ct.includes("javascript")) ext = ".js";
      else if (ct.includes("css")) ext = ".css";
      else if (ct.includes("image/webp")) ext = ".webp";
      else if (ct.includes("image/avif")) ext = ".avif";
      else if (ct.includes("image/png")) ext = ".png";
      else if (ct.includes("image/jpeg")) ext = ".jpg";
      else if (ct.includes("image/svg")) ext = ".svg";
      else if (ct.includes("image/gif")) ext = ".gif";
      else if (ct.includes("application/wasm")) ext = ".wasm";
      else if (ct.includes("font/woff2")) ext = ".woff2";
      else if (ct.includes("font/woff")) ext = ".woff";
      else if (ct.includes("model/gltf-binary") || (ct.includes("octet-stream") && urlStr.includes(".glb"))) ext = ".glb";
      else if (ct.includes("model/gltf")) ext = ".gltf";
      else if (ct.includes("video/mp4")) ext = ".mp4";
      else if (ct.includes("video/webm")) ext = ".webm";
      else if (ct.includes("audio/mpeg")) ext = ".mp3";
      else if (ct.includes("text/html")) ext = ".html";
      else if (ct.includes("application/json")) ext = ".json";
      else ext = ".bin";
    }

    const safeFilename = `${base}${ext}`;
    return path.join(/*turbopackIgnore: true*/ hostname, dirPath, safeFilename).replace(/\\/g, "/");
  } catch {
    const hash = crypto.createHash("md5").update(urlStr).digest("hex").slice(0, 16);
    return `unknown_origin/asset_${hash}.bin`;
  }
}

export async function mirrorSite({
  url,
  slug,
  isInteractive = false,
  port = 4400,
  onProgress = () => {},
}) {
  if (!url) throw new Error("A target URL is required to mirror.");
  const safeSlug = (slug || new URL(url).hostname.replace(/[^a-zA-Z0-9_-]/g, "-"))
    .toLowerCase()
    .replace(/[^a-zA-Z0-9_-]/g, "-");

  const siteDir = path.join(FULL_SITES_DIR, safeSlug);
  const filesDir = path.join(siteDir, "files");
  const deobfuscatedDir = path.join(siteDir, "deobfuscated");
  const phasesDir = path.join(siteDir, "phases");
  const shadersDir = path.join(siteDir, "shaders");

  fs.mkdirSync(filesDir, { recursive: true });
  fs.mkdirSync(deobfuscatedDir, { recursive: true });
  fs.mkdirSync(phasesDir, { recursive: true });
  fs.mkdirSync(shadersDir, { recursive: true });

  const targetUrlObj = new URL(url);
  const mainHost = targetUrlObj.hostname;

  onProgress({ stage: "launching_browser", message: "Launching resilient Chromium (Chrome/Edge/Brave)..." });

  const browser = await launchReaBrowser({
    headless: !isInteractive,
    args: [
      "--disable-web-security",
      "--allow-running-insecure-content",
      "--disable-features=IsolateOrigins,site-per-process",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    bypassCSP: true,
    ignoreHTTPSErrors: true,
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 WUI-Harvester/2.0",
  });

  const page = await context.newPage();
  await page.addInitScript(REA_PREBOOT_TELEMETRY_SCRIPT);

  const networkMap = {
    slug: safeSlug,
    sourceUrl: url,
    mirroredAt: new Date().toISOString(),
    primaryHost: mainHost,
    totalAssets: 0,
    totalBytes: 0,
    assets: {},
    relativeMap: {},
    runtimeTelemetry: null,
  };

  const capturedUrls = new Set();
  const capturedJsFiles = [];
  const capturedCssFiles = [];
  let rawServerHtml = "";

  page.on("response", async (res) => {
    try {
      const resUrl = res.url();
      if (resUrl.startsWith("data:") || resUrl.startsWith("blob:") || resUrl.startsWith("javascript:")) return;
      if (capturedUrls.has(resUrl)) return;

      const status = res.status();
      if (status < 200 || status >= 400) return;

      const headers = res.headers();
      const contentType = headers["content-type"] || "";

      let buffer;
      try {
        buffer = await res.body();
      } catch {
        return;
      }
      if (!buffer || buffer.length === 0) return;
      capturedUrls.add(resUrl);

      if (
        !rawServerHtml &&
        (resUrl === url ||
          resUrl === url + "/" ||
          (contentType.includes("text/html") && res.request().isNavigationRequest()))
      ) {
        rawServerHtml = buffer.toString("utf-8");
      }

      const relativeSubpath = getAssetFileSubpath(resUrl, contentType);
      const absFilePath = path.join(filesDir, relativeSubpath);
      fs.mkdirSync(path.dirname(absFilePath), { recursive: true });
      fs.writeFileSync(absFilePath, buffer);

      networkMap.totalAssets++;
      networkMap.totalBytes += buffer.length;

      const parsedResUrl = new URL(resUrl);
      const isExternalCdn = parsedResUrl.hostname !== mainHost;

      networkMap.assets[resUrl] = {
        localRelativePath: `files/${relativeSubpath}`,
        contentType,
        status,
        size: buffer.length,
        isExternalCdn,
        url: resUrl,
      };

      const pathWithSearch = parsedResUrl.pathname + parsedResUrl.search;
      networkMap.relativeMap[pathWithSearch] = resUrl;
      if (!networkMap.relativeMap[parsedResUrl.pathname]) {
        networkMap.relativeMap[parsedResUrl.pathname] = resUrl;
      }

      if (contentType.includes("javascript") || relativeSubpath.endsWith(".js") || relativeSubpath.endsWith(".mjs")) {
        capturedJsFiles.push({ absFilePath, relativeSubpath, buffer });
      } else if (contentType.includes("css") || relativeSubpath.endsWith(".css")) {
        capturedCssFiles.push({ absFilePath, relativeSubpath, buffer });
      }
    } catch {}
  });

  // PASS 1: ENTRY / PRELOADER BURST & WEBGL BOOT
  onProgress({ stage: "pass_1", message: "Pass 1: Capturing boot, entry choreography & WebGL shaders..." });
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  } catch {}

  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(phasesDir, "entry-01-boot.png") }).catch(() => {});
  await page.waitForTimeout(1150);
  await page.screenshot({ path: path.join(phasesDir, "entry-02-mid.png") }).catch(() => {});
  await page.waitForTimeout(2000);

  await page.screenshot({ path: path.join(siteDir, "desktop.png") }).catch(() => {});
  await page.screenshot({ path: path.join(siteDir, "element-crop.png") }).catch(() => {});
  await page.screenshot({ path: path.join(phasesDir, "entry-03-settled.png") }).catch(() => {});

  if (!rawServerHtml) {
    try {
      rawServerHtml = await page.content();
    } catch {}
  }

  // PASS 2: SCROLLTRIGGER & LENIS STATE MATRIX SWEEP
  onProgress({ stage: "pass_2", message: "Pass 2: Sweeping ScrollTrigger & Lenis checkpoints..." });
  const maxScroll = await page
    .evaluate(() =>
      Math.max(
        0,
        Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight
      )
    )
    .catch(() => 0);

  if (maxScroll > 120) {
    for (const pct of [0.25, 0.5, 0.75, 1.0]) {
      const y = Math.round(maxScroll * pct);
      await page.evaluate((pos) => {
        window.scrollTo({ top: pos, behavior: "smooth" });
        if (window.lenis && typeof window.lenis.scrollTo === "function") {
          window.lenis.scrollTo(pos, { immediate: false });
        }
      }, y);
      await page.waitForTimeout(650);
      await page
        .screenshot({ path: path.join(phasesDir, `scroll-${Math.round(pct * 100)}.png`) })
        .catch(() => {});
    }
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      if (window.lenis && typeof window.lenis.scrollTo === "function") {
        window.lenis.scrollTo(0, { immediate: true });
      }
    });
    await page.waitForTimeout(700);
  }

  // PASS 2B: MICRO-SCROLL HERO PARALLAX & STICKY STACK TELEMETRY
  onProgress({ stage: "pass_2b", message: "Pass 2B: Measuring hero/section parallax speed ratios & sticky stack transforms..." });
  const parallaxLayers = [];
  const stickyStacks = [];
  if (maxScroll > 300) {
    try {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(450);

      // Snapshot top-of-page hero elements & sticky containers before micro-scroll
      const snapAtScroll = async (scrollY) => {
        await page.evaluate((pos) => {
          window.scrollTo({ top: pos, behavior: "instant" });
          if (window.lenis && typeof window.lenis.scrollTo === "function") {
            window.lenis.scrollTo(pos, { immediate: true });
          }
        }, scrollY);
        await page.waitForTimeout(320);
        return await page.evaluate(() => {
          const nodes = Array.from(
            document.querySelectorAll("section, main > div, canvas, img, video, h1, h2, [style*='transform']")
          ).slice(0, 140);
          return nodes.map((el, idx) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
              idx,
              tag: el.tagName.toLowerCase(),
              cls: (typeof el.className === "string" ? el.className : "").slice(0, 60),
              text: (el.innerText || el.getAttribute("alt") || "").trim().slice(0, 48),
              top: Math.round(r.top),
              w: Math.round(r.width),
              h: Math.round(r.height),
              position: cs.position,
              transform: cs.transform,
              opacity: cs.opacity,
              filter: cs.filter,
            };
          });
        });
      };

      const s0 = await snapAtScroll(0);
      const s1 = await snapAtScroll(Math.min(400, maxScroll));
      const actualDelta = Math.min(400, maxScroll);

      for (let i = 0; i < Math.min(s0.length, s1.length); i++) {
        const a = s0[i];
        const b = s1[i];
        if (a.w < 20 || a.h < 20) continue;
        if (a.position === "sticky") {
          stickyStacks.push({
            tag: a.tag,
            cls: a.cls,
            text: a.text,
            height: a.h,
            transformAt0: a.transform,
            transformAt400: b.transform,
            filterAt0: a.filter,
            filterAt400: b.filter,
          });
        }
        const expectedTop = a.top - actualDelta;
        const parallaxDrift = b.top - expectedTop;
        const transformChanged = a.transform !== b.transform && b.transform !== "none";
        if (Math.abs(parallaxDrift) >= 8 || transformChanged) {
          const speedRatio = Number((1 - parallaxDrift / Math.max(1, actualDelta)).toFixed(2));
          if (parallaxLayers.length < 24) {
            parallaxLayers.push({
              tag: a.tag,
              cls: a.cls,
              text: a.text,
              size: `${a.w}x${a.h}`,
              speedRatio,
              parallaxDriftPx: Math.round(parallaxDrift),
              transformBefore: a.transform,
              transformAfter: b.transform,
            });
          }
        }
      }

      // Reset to top for hover pass
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
        if (window.lenis && typeof window.lenis.scrollTo === "function") {
          window.lenis.scrollTo(0, { immediate: true });
        }
      });
      await page.waitForTimeout(450);
    } catch {}
  }

  // PASS 3: INTERACTIVE POINTER SWEEP & CARD/BUTTON HOVER DELTA AUDIT
  onProgress({ stage: "pass_3", message: "Pass 3: Auditing card/component hover deltas & interactive canvas..." });
  const hoverDeltas = [];
  if (isInteractive) {
    await page.evaluate(() => {
      if (document.getElementById("__wui_interactive_hud__")) return;
      const hud = document.createElement("div");
      hud.id = "__wui_interactive_hud__";
      hud.style.cssText =
        "position:fixed;top:20px;right:20px;z-index:2147483647;background:rgba(9,9,11,0.95);border:1px solid #3f3f46;padding:14px 18px;border-radius:12px;font-family:ui-monospace,monospace;color:white;text-align:center;";
      hud.innerHTML = `<div style="font-weight:bold;font-size:12px;margin-bottom:8px;">WUI REA Interactive Mirror</div><button id="__wui_finish_btn__" style="background:#e8664a;color:white;border:none;padding:8px 14px;border-radius:8px;font-weight:bold;font-size:12px;cursor:pointer;width:100%;">Finish &amp; Save Mirror</button>`;
      document.documentElement.appendChild(hud);
      const btn = document.getElementById("__wui_finish_btn__");
      if (btn) btn.onclick = () => { window.__wui_finished = true; };
    });
    await page.waitForFunction(() => window.__wui_finished === true, { timeout: 0 });
  } else {
    // Move mouse away first to establish neutral baseline
    await page.mouse.move(4, 4);
    await page.waitForTimeout(150);

    const probeTargets = await page.$$("canvas, article, a, button, [data-hover], [role='button'], [class*='card']");
    const readHoverSnap = async (handle) =>
      await handle.evaluate((el) => {
        const cs = getComputedStyle(el);
        const childImg = el.querySelector("img, video");
        const imgCs = childImg ? getComputedStyle(childImg) : null;
        return {
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 48),
          cls: (typeof el.className === "string" ? el.className : "").slice(0, 60),
          transform: cs.transform,
          opacity: cs.opacity,
          filter: cs.filter,
          bg: cs.backgroundColor,
          color: cs.color,
          borderRadius: cs.borderRadius,
          clipPath: cs.clipPath,
          childImgTransform: imgCs ? imgCs.transform : null,
          childImgFilter: imgCs ? imgCs.filter : null,
          childImgOpacity: imgCs ? imgCs.opacity : null,
        };
      });

    let probedCount = 0;
    for (const el of probeTargets) {
      if (probedCount >= 28) break;
      try {
        await el.scrollIntoViewIfNeeded().catch(() => {});
        const box = await el.boundingBox();
        if (!box || box.width < 18 || box.height < 18) continue;
        probedCount++;

        const before = await readHoverSnap(el);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
        await page.waitForTimeout(260);
        const during = await readHoverSnap(el);

        const diffs = {};
        for (const key of [
          "transform",
          "opacity",
          "filter",
          "bg",
          "color",
          "borderRadius",
          "clipPath",
          "childImgTransform",
          "childImgFilter",
          "childImgOpacity",
        ]) {
          if (before[key] !== during[key]) {
            diffs[key] = { from: before[key], to: during[key] };
          }
        }
        if (Object.keys(diffs).length > 0 && hoverDeltas.length < 20) {
          hoverDeltas.push({
            tag: before.tag,
            text: before.text,
            cls: before.cls,
            size: `${Math.round(box.width)}x${Math.round(box.height)}`,
            diffs,
          });
        }
      } catch {}
    }

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(phasesDir, "hover-probe.png") }).catch(() => {});
    await page.waitForTimeout(400);
  }

  // PASS 4: COLLECT TELEMETRY & HYDRATED DOM
  const hydratedDomHtml = await page.content();
  const runtimeTelemetry = await page
    .evaluate(() =>
      typeof window.__WUI_COLLECT_REA_TELEMETRY__ === "function"
        ? window.__WUI_COLLECT_REA_TELEMETRY__()
        : null
    )
    .catch(() => null);

  if (runtimeTelemetry) {
    runtimeTelemetry.interactionProbes = {
      parallaxLayers,
      stickyStacks: stickyStacks.slice(0, 16),
      hoverDeltas,
    };
  }

  await browser.close();

  if (runtimeTelemetry) {
    fs.writeFileSync(
      path.join(siteDir, "TELEMETRY_REPORT.json"),
      JSON.stringify(runtimeTelemetry, null, 2),
      "utf-8"
    );
    (runtimeTelemetry.shaders || []).forEach((sh, idx) => {
      const ext = sh.type === "VERTEX" ? "vert.glsl" : sh.type === "FRAGMENT" ? "frag.glsl" : "shader.glsl";
      fs.writeFileSync(
        path.join(shadersDir, `shader-${String(idx + 1).padStart(2, "0")}.${ext}`),
        sh.source || "",
        "utf-8"
      );
    });
    networkMap.runtimeTelemetry = {
      shadersCount: runtimeTelemetry.shaders?.length || 0,
      webglStats: runtimeTelemetry.webglStats,
      performance: runtimeTelemetry.performance,
      domMotionSignatures: runtimeTelemetry.domMotionSignatures,
      pageTransitions: runtimeTelemetry.pageTransitions,
      waapiCount: runtimeTelemetry.waapiCalls?.length || 0,
      entryMutationCount: runtimeTelemetry.entryMutations?.length || 0,
    };
  }

  // SAVE HTML SNAPSHOTS & NETWORK MAP
  onProgress({ stage: "saving_maps", message: "Saving network-map.json, shaders, and telemetry..." });
  fs.writeFileSync(path.join(siteDir, "raw-index.html"), rawServerHtml || hydratedDomHtml, "utf-8");
  fs.writeFileSync(path.join(siteDir, "hydrated-dom.html"), hydratedDomHtml, "utf-8");
  fs.writeFileSync(path.join(siteDir, "network-map.json"), JSON.stringify(networkMap, null, 2), "utf-8");

  // DEOBFUSCATE SCRIPTS & STYLES
  onProgress({ stage: "deobfuscating", message: "Formatting and analyzing JS/CSS bundles..." });
  let aggregatedJs = "";
  let aggregatedCss = "";

  for (const js of capturedJsFiles) {
    const code = js.buffer.toString("utf-8");
    if (code.length > 300) {
      const baseName = path.basename(js.relativeSubpath);
      const pretty = prettifyJs(code, 20000);
      fs.writeFileSync(path.join(deobfuscatedDir, `deobfuscated-${baseName}`), pretty, "utf-8");
      if (!baseName.includes("chunk") || aggregatedJs.length < 600000) {
        aggregatedJs += `\n// --- SOURCE: ${js.relativeSubpath} ---\n` + code;
      }
    }
  }

  for (const css of capturedCssFiles) {
    const code = css.buffer.toString("utf-8");
    if (code.length > 50) {
      const baseName = path.basename(css.relativeSubpath);
      const pretty = prettifyCss(code);
      fs.writeFileSync(path.join(deobfuscatedDir, `styles-${baseName}`), pretty, "utf-8");
      aggregatedCss += `\n/* --- SOURCE: ${css.relativeSubpath} --- */\n` + code;
    }
  }

  fs.writeFileSync(
    path.join(deobfuscatedDir, "deobfuscated-main.js"),
    prettifyJs(aggregatedJs || "// No script bundles captured"),
    "utf-8"
  );
  fs.writeFileSync(
    path.join(deobfuscatedDir, "styles.css"),
    prettifyCss(aggregatedCss || "/* No stylesheet bundles captured */"),
    "utf-8"
  );

  // RUN DUAL-ENGINE DEOBFUSCATOR
  onProgress({ stage: "analyzing", message: "Extracting Three.js, GSAP & Shader intelligence..." });
  const analysisResult = await deobfuscateFullSite(safeSlug, {
    url,
    jsSource: aggregatedJs,
    cssSource: aggregatedCss,
    htmlSource: hydratedDomHtml,
    runtimeTelemetry,
  });

  onProgress({
    stage: "complete",
    message: "Full-Site Mirror and Telemetry Analysis complete!",
    slug: safeSlug,
    totalAssets: networkMap.totalAssets,
    totalBytes: networkMap.totalBytes,
    engine: analysisResult?.mandatoryEngine,
  });

  return {
    slug: safeSlug,
    siteDir,
    networkMap,
    runtimeTelemetry: networkMap.runtimeTelemetry,
    mandatoryEngine: analysisResult?.mandatoryEngine,
    reportPath: analysisResult?.reportPath,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let targetUrl = "";
  let targetSlug = "";
  let isInteractive = false;
  let port = 4400;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--url" && args[i + 1]) targetUrl = args[++i];
    else if (a === "--slug" && args[i + 1]) targetSlug = args[++i];
    else if (a === "--interactive") isInteractive = true;
    else if (a === "--port" && args[i + 1]) port = parseInt(args[++i], 10) || 4400;
    else if (!targetUrl && a.startsWith("http")) targetUrl = a;
  }

  if (!targetUrl) {
    console.error("Usage: node scripts/rea-full-mirror.mjs --url <URL> [--slug <slug>] [--interactive] [--port 4400]");
    process.exit(1);
  }

  mirrorSite({ url: targetUrl, slug: targetSlug, isInteractive, port })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Mirror failed:", err);
      process.exit(1);
    });
}
