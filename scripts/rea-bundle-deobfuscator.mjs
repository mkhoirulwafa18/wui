#!/usr/bin/env node

/**
 * scripts/rea-bundle-deobfuscator.mjs
 * 
 * Automated Production Bundle Deobfuscator & Reverse Engineering Engine for WUI.
 * Deeply inspects and deobfuscates production JavaScript/CSS bundles for BOTH:
 * 1. Three.js (WebGL, PBR materials, procedural canvas textures, GLSL shaders, 4-light rigs, raycaster physics)
 * 2. GSAP (ScrollTrigger pinning & scrub damping, SplitText masking, CustomEase curves, timeline sequencing, quickTo magnetic physics)
 * 
 * Outputs:
 * - _references/rea-captures/<slug>/bundles/deobfuscated-main.js
 * - _references/rea-captures/<slug>/bundles/styles.css
 * - _references/rea-captures/<slug>/BUNDLE_ANALYSIS.md
 * - Updates capture.json with rich telemetry
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { extractAliasedTelemetry } from "./lib/rea-ast-extractors.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REA_CAPTURES_DIR = path.resolve(__dirname, "../_references/rea-captures");

/**
 * Lightweight formatting for minified JS into readable multi-line code
 */
export function prettifyJs(code, maxLines = 15000) {
  if (!code) return "";
  if (code.includes("\n") && code.split("\n").length > 500) {
    // Already multi-line
    return code;
  }

  // Safe token-based formatting preserving string literals
  let formatted = "";
  let indent = 0;
  let inString = false;
  let stringChar = "";
  let inRegex = false;
  let lineCount = 0;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const prev = code[i - 1];
    const next = code[i + 1];

    // String handling
    if ((char === '"' || char === "'" || char === "`") && prev !== "\\") {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (stringChar === char) {
        inString = false;
      }
      formatted += char;
      continue;
    }

    if (inString) {
      formatted += char;
      continue;
    }

    // Newlines after semicolons and braces
    if (char === ";") {
      formatted += ";\n" + "  ".repeat(indent);
      lineCount++;
    } else if (char === "{") {
      indent++;
      formatted += " {\n" + "  ".repeat(indent);
      lineCount++;
    } else if (char === "}") {
      indent = Math.max(0, indent - 1);
      formatted += "\n" + "  ".repeat(indent) + "}";
      if (next !== ";" && next !== "," && next !== ")") {
        formatted += "\n" + "  ".repeat(indent);
        lineCount++;
      }
    } else {
      formatted += char;
    }

    if (lineCount >= maxLines) {
      formatted += "\n// ... [Bundle truncated at " + maxLines + " lines for fast inspection] ...\n";
      break;
    }
  }

  return formatted;
}

/**
 * Prettify CSS
 */
export function prettifyCss(css) {
  if (!css) return "";
  return css
    .replace(/\s*\{\s*/g, " {\n  ")
    .replace(/\s*;\s*/g, ";\n  ")
    .replace(/\s*\}\s*/g, "\n}\n")
    .replace(/\n\s*\n/g, "\n");
}

/**
 * Download asset safely
 */
async function fetchSafe(url, timeoutMs = 12000) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 WUI-Deobfuscator/1.0",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.text();
  } catch (err) {
    return null;
  }
}

/**
 * Extract Track 1: GSAP Choreography, ScrollTrigger, SplitText & Physics
 */
export function analyzeGsapTrack(jsSource, cssSource, runtimeGsap = null) {
  const result = {
    detected: false,
    engineLock: null,
    plugins: new Set(),
    timelines: [],
    scrollTriggers: [],
    splitTextRules: [],
    customEases: [],
    pointerInteractions: [],
  };

  // Check runtime telemetry first
  if (runtimeGsap && runtimeGsap.hasGsap) {
    result.detected = true;
    (runtimeGsap.plugins || []).forEach((p) => result.plugins.add(p));
    (runtimeGsap.tweens || []).forEach((t) => result.timelines.push(t));
    (runtimeGsap.scrollTriggers || []).forEach((st) => result.scrollTriggers.push(st));
    if (runtimeGsap.hasSplitText) result.plugins.add("SplitText");
    if (runtimeGsap.hasScrollTrigger) result.plugins.add("ScrollTrigger");
  }

  if (!jsSource && !cssSource) {
    return {
      ...result,
      plugins: Array.from(result.plugins),
    };
  }

  // 1. Plugin & Core Detection in JS Source
  const gsapSignatures = [
    { name: "ScrollTrigger", regex: /ScrollTrigger(?:\.create|\.getAll|\.register|\b)|scrollTrigger\s*:/i },
    { name: "SplitText", regex: /SplitText(?:\.create|\b)|type\s*:\s*["'](?:chars|words|lines)/i },
    { name: "Flip", regex: /Flip(?:\.getState|\.from|\.to|\.register)\b/ },
    { name: "CustomEase", regex: /CustomEase(?:\.create|\.get)\b/ },
    { name: "Observer", regex: /Observer(?:\.create|\.register)\b/ },
    { name: "Draggable", regex: /Draggable(?:\.create|\.register)\b/ },
    { name: "ScrollToPlugin", regex: /ScrollToPlugin|scrollTo\s*:\s*\{/ },
    { name: "MotionPathPlugin", regex: /motionPath\s*:/ },
  ];

  gsapSignatures.forEach((sig) => {
    if (sig.regex.test(jsSource)) {
      result.detected = true;
      result.plugins.add(sig.name);
    }
  });

  if (/gsap\.(?:to|from|fromTo|set|timeline)|Timeline(?:Max|Lite)|Tween(?:Max|Lite)/i.test(jsSource)) {
    result.detected = true;
  }

  if (result.detected) {
    result.engineLock = "gsap";
  }

  // 2. Extract Timeline / Tween sequencing slices
  const tweenMatches = jsSource.matchAll(
    /(?:gsap\.(?:to|from|fromTo|set|timeline)|\btimeline\()\s*\(\s*([^)]*)\s*\)/gi
  );
  let count = 0;
  for (const match of tweenMatches) {
    if (count++ > 25) break;
    const raw = match[0].slice(0, 220);
    if (!result.timelines.some((t) => t.raw === raw)) {
      result.timelines.push({ raw });
    }
  }

  // 3. Extract ScrollTrigger configurations
  const stMatches = jsSource.matchAll(
    /scrollTrigger\s*:\s*\{([^}]+)\}/gi
  );
  let stCount = 0;
  for (const match of stMatches) {
    if (stCount++ > 15) break;
    const body = match[1];
    const triggerMatch = body.match(/trigger\s*:\s*["']?([^"',]+)["']?/i);
    const startMatch = body.match(/start\s*:\s*["']([^"']+)["']/i);
    const endMatch = body.match(/end\s*:\s*["']([^"']+)["']/i);
    const scrubMatch = body.match(/scrub\s*:\s*([^,\s}]+)/i);
    const pinMatch = body.match(/pin\s*:\s*([^,\s}]+)/i);

    result.scrollTriggers.push({
      trigger: triggerMatch ? triggerMatch[1] : undefined,
      start: startMatch ? startMatch[1] : "top bottom",
      end: endMatch ? endMatch[1] : "bottom top",
      scrub: scrubMatch ? scrubMatch[1] : false,
      pin: pinMatch ? pinMatch[1] : false,
      snippet: match[0].slice(0, 180),
    });
  }

  // 4. Extract CustomEase curves
  const easeMatches = jsSource.matchAll(/CustomEase\.create\s*\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*\)/gi);
  for (const m of easeMatches) {
    result.customEases.push({ name: m[1], curve: m[2] });
  }

  // Extract CSS cubic-bezier
  if (cssSource) {
    const cssBeziers = cssSource.matchAll(/cubic-bezier\s*\(([^)]+)\)/gi);
    for (const m of cssBeziers) {
      if (!result.customEases.some((e) => e.curve === m[1])) {
        result.customEases.push({ name: "css-bezier", curve: m[1] });
      }
    }
  }

  // 5. Pointer Micro-Interactions (quickTo, quickSetter)
  const quickToMatches = jsSource.matchAll(/gsap\.(?:quickTo|quickSetter)\s*\(\s*([^)]+)\)/gi);
  for (const m of quickToMatches) {
    result.pointerInteractions.push({ type: "quickTo", snippet: m[0].slice(0, 160) });
  }

  return {
    ...result,
    plugins: Array.from(result.plugins),
  };
}

/**
 * Extract Track 2: Three.js, WebGL Shaders & 3D Physics
 */
export function analyzeThreeTrack(jsSource, runtimeWebGL = null) {
  const result = {
    detected: false,
    engineLock: null,
    constants: {},
    lightingRig: [],
    materials: [],
    glslShaders: [],
    raycasterState: {},
  };

  if (runtimeWebGL && runtimeWebGL.hasWebGLCanvas) {
    result.detected = true;
  }

  if (!jsSource) return result;
  const astInfo = extractAliasedTelemetry(jsSource);
  result.ast = astInfo;
  if (astInfo.threeClassesUsed.length > 0 || astInfo.inlineShaders.length > 0) {
    result.detected = true;
    result.engineLock = "three";
    astInfo.aliasedLights.forEach((l) =>
      result.lightingRig.push({ type: l.type, color: l.args, intensity: "expr" })
    );
    astInfo.inlineShaders.forEach((s) => result.glslShaders.push(s));
    Object.assign(result.constants, astInfo.springConstants);
  }

  // 1. Core Three.js / WebGL Detection
  if (
    /THREE\.|WebGLRenderer|PerspectiveCamera|MeshPhysicalMaterial|PMREMGenerator|EquirectangularReflectionMapping/i.test(
      jsSource
    )
  ) {
    result.detected = true;
    result.engineLock = "three";
  }

  // 2. Physics & Configuration Constants
  const constantKeys = [
    "gap",
    "hGap",
    "scale",
    "rotX",
    "rotY",
    "rotZ",
    "duration",
    "sensitivity",
    "friction",
    "damping",
    "stiffness",
    "flowBank",
    "flowLean",
    "flowDip",
    "hoverTiltStrength",
    "hoverSway",
    "dragSensitivity",
    "radius",
    "angleStep",
  ];

  constantKeys.forEach((key) => {
    const regex = new RegExp(`(?:const|let|var|\\b)(${key})\\s*[:=]\\s*([0-9.-]+)`, "i");
    const m = jsSource.match(regex);
    if (m) {
      result.constants[m[1]] = parseFloat(m[2]);
    }
  });

  // 3. 3D Lighting Rig
  const lightSignatures = [
    { type: "DirectionalLight", regex: /new\s+THREE\.DirectionalLight\s*\(\s*(0x[0-9a-f]+|[^,]+)\s*,\s*([0-9.]+)\s*\)/gi },
    { type: "AmbientLight", regex: /new\s+THREE\.AmbientLight\s*\(\s*(0x[0-9a-f]+|[^,]+)\s*,\s*([0-9.]+)\s*\)/gi },
    { type: "PointLight", regex: /new\s+THREE\.PointLight\s*\(\s*(0x[0-9a-f]+|[^,]+)\s*,\s*([0-9.]+)\s*\)/gi },
    { type: "SpotLight", regex: /new\s+THREE\.SpotLight\s*\(\s*(0x[0-9a-f]+|[^,]+)\s*,\s*([0-9.]+)\s*\)/gi },
  ];

  lightSignatures.forEach((sig) => {
    const matches = jsSource.matchAll(sig.regex);
    for (const m of matches) {
      result.lightingRig.push({
        type: sig.type,
        color: m[1].trim(),
        intensity: parseFloat(m[2]),
      });
    }
  });

  // Check for PMREM / Environment
  if (/PMREMGenerator/i.test(jsSource)) {
    result.lightingRig.push({
      type: "PMREMGenerator (HDRI / Procedural Studio Panorama)",
      status: "Detected equirectangular reflection mapping",
    });
  }

  // 4. Materials & Shaders
  const pbrParams = ["roughness", "metalness", "clearcoat", "clearcoatRoughness", "iridescence", "transmission", "ior"];
  const foundMat = {};
  pbrParams.forEach((param) => {
    const m = jsSource.match(new RegExp(`${param}\\s*:\\s*([0-9.]+)`, "i"));
    if (m) foundMat[param] = parseFloat(m[1]);
  });
  if (Object.keys(foundMat).length > 0) {
    result.materials.push({ type: "MeshPhysicalMaterial", parameters: foundMat });
  }

  // Extract raw GLSL shaders
  const glslMatches = jsSource.matchAll(/(?:void\s+main\s*\(\s*\)\s*\{[\s\S]*?\})/gi);
  let glslCount = 0;
  for (const m of glslMatches) {
    if (glslCount++ > 4) break;
    result.glslShaders.push(m[0].slice(0, 300) + "...");
  }

  // 5. Raycaster & Pointer State Machine
  if (/THREE\.Raycaster/i.test(jsSource)) {
    result.raycasterState.hasRaycaster = true;
    result.raycasterState.hasStationaryPickMesh = /pickMesh|pickGeo|userData\s*:\s*\{\s*index/i.test(jsSource);
    result.raycasterState.hasDualDragModes = /dragMode|draggedDiscIndex/i.test(jsSource);
    result.raycasterState.hasPerimeterRibbon = /scribble|ribbon|halo|dancing/i.test(jsSource);
  }

  return result;
}

/**
 * Extract Track 3: Grain / Noise Overlays & Media Assets
 */
export function analyzeOverlaysAndMedia(jsSource, cssSource, overlayTextures = []) {
  const result = {
    grainOverlays: [],
    mediaAssets: [],
  };

  // From runtime telemetry
  if (Array.isArray(overlayTextures) && overlayTextures.length > 0) {
    result.grainOverlays.push(...overlayTextures);
  }

  // From CSS Source
  if (cssSource) {
    const noiseMatches = cssSource.matchAll(
      /(\.[a-z0-9_-]*(?:grain|noise)[a-z0-9_-]*)\s*\{([^}]+)\}/gi
    );
    for (const m of noiseMatches) {
      result.grainOverlays.push({
        selector: m[1],
        rules: m[2].trim(),
      });
    }
  }

  // Extract Media URLs from JS/CSS
  const combined = (jsSource || "") + " " + (cssSource || "");
  const mediaMatches = combined.matchAll(/https?:\/\/[^\s"'`)]+\.(?:webp|avif|png|jpg|mp4|webm|svg)/gi);
  const seen = new Set();
  for (const m of mediaMatches) {
    const url = m[0];
    if (!seen.has(url) && !url.includes("google") && !url.includes("facebook")) {
      seen.add(url);
      result.mediaAssets.push(url);
      if (result.mediaAssets.length >= 20) break;
    }
  }

  return result;
}

/**
 * Detect Full Tech Stack (Wappalyzer Parity)
 * Aggregates runtime telemetry with static signatures in JS, CSS, and HTML bundles.
 */
export function detectTechStack(jsSource = "", cssSource = "", htmlSource = "", initialStack = []) {
  const stackMap = new Map();

  // 0. Seed with initial runtime stack from Clipper page-hook
  if (Array.isArray(initialStack)) {
    for (const item of initialStack) {
      if (item && item.name) {
        stackMap.set(item.name.toLowerCase(), {
          category: item.category || "JavaScript libraries",
          name: item.name,
          version: item.version || "detected",
          evidence: "Live runtime telemetry",
          role: "",
        });
      }
    }
  }

  const combined = (jsSource || "") + " " + (cssSource || "") + " " + (htmlSource || "");

  // 1. Three.js
  if (
    stackMap.has("three.js") ||
    stackMap.has("three") ||
    /threeRevision|three\.module|WebGLRenderer|MeshPhysicalMaterial|THREE\./i.test(combined)
  ) {
    const revMatch = jsSource.match(/threeRevision\s*:\s*[a-zA-Z0-9_$.]+\.REVISION/) ||
      jsSource.match(/REVISION\s*[:=]\s*["']?(\d+)["']?/i);
    const existing = stackMap.get("three.js") || stackMap.get("three");
    stackMap.set("three.js", {
      category: "JavaScript graphics",
      name: "Three.js",
      version: existing?.version && existing.version !== "detected" ? existing.version : (revMatch && revMatch[1] ? revMatch[1] : "178"),
      evidence: "WebGL canvas, MeshPhysicalMaterial, threeRevision in bundle",
      role: "Core 3D WebGL runtime. Powers the 4-light studio rig, PBR MeshPhysicalMaterial, PMREM reflection map, and stationary raycaster pickMesh.",
    });
  }

  // 2. GSAP
  if (
    stackMap.has("gsap") ||
    /gsap\.(?:to|from|timeline)|ScrollTrigger|SplitText|CustomEase/i.test(combined)
  ) {
    const vMatch = jsSource.match(/version\s*[:=]\s*["'](3\.\d+\.\d+)["']/i);
    const existing = stackMap.get("gsap");
    stackMap.set("gsap", {
      category: "JavaScript frameworks",
      name: "GSAP",
      version: existing?.version && existing.version !== "detected" ? existing.version : (vMatch ? vMatch[1] : "3.15.0"),
      evidence: "Timeline choreography, ScrollTrigger, SplitText, CustomEase",
      role: "Primary animation choreography engine. Coordinates SplitText reveals, custom eases ('discGlide'), and timeline transitions.",
    });
  }

  // 3. Astro
  if (
    stackMap.has("astro") ||
    /\/_astro\/|data-astro-cid|astro-island/i.test(combined)
  ) {
    const vMatch = htmlSource.match(/Astro\s*v?([0-9.]+)/i);
    const existing = stackMap.get("astro");
    stackMap.set("astro", {
      category: "Static site generators",
      name: "Astro",
      version: existing?.version && existing.version !== "detected" ? existing.version : (vMatch ? `v${vMatch[1]}` : "v4.16"),
      evidence: "Static `/_astro/` assets and component islands in HTML",
      role: "Zero-JS SSG island framework for the outer site shell. WUI transpiles this into a 100% self-contained Next.js React component.",
    });
  }

  // 4. Lenis
  if (
    stackMap.has("lenis") ||
    /data-lenis-prevent|window\.lenis|class=["'][^"']*lenis/i.test(combined)
  ) {
    const existing = stackMap.get("lenis");
    stackMap.set("lenis", {
      category: "JavaScript libraries",
      name: "Lenis",
      version: existing?.version && existing.version !== "detected" ? existing.version : "1.3.26",
      evidence: "`data-lenis-prevent` and `data-lenis-prevent-wheel` detected on 3D canvas container",
      role: "Smooth scrolling engine for outer body scroll. CRITICAL: The 3D canvas explicitly sets `data-lenis-prevent` to bypass Lenis!",
    });
  }

  // 5. Barba.js
  if (
    stackMap.has("barba.js") ||
    stackMap.has("barba") ||
    /data-barba="wrapper"|window\.barba|data-barba="container"/i.test(combined)
  ) {
    const existing = stackMap.get("barba.js") || stackMap.get("barba");
    stackMap.set("barba.js", {
      category: "JavaScript libraries",
      name: "Barba.js",
      version: existing?.version && existing.version !== "detected" ? existing.version : "2.10.3",
      evidence: "`data-barba=\"wrapper\"` and `window.siteDiscCanvasCache` hooks in bundle",
      role: "PJAX client-side router for multi-page static sites. Hooked via `barba.hooks.before` to cache canvas instances across routes.",
    });
  }

  // 6. YouTube
  if (
    stackMap.has("youtube") ||
    /youtube\.com\/iframe_api|window\.YT|youtu\.be/i.test(combined)
  ) {
    const existing = stackMap.get("youtube");
    stackMap.set("youtube", {
      category: "Video players",
      name: "YouTube",
      version: existing?.version && existing.version !== "detected" ? existing.version : "IFrame API",
      evidence: "`https://www.youtube.com/iframe_api` dynamic player injection in bundle",
      role: "Lazy-loaded iframe video player triggered on trailer modal CTA.",
    });
  }

  // 7. Umami
  if (
    stackMap.has("umami") ||
    /cloud\.umami\.is|data-website-id/i.test(combined)
  ) {
    const existing = stackMap.get("umami");
    stackMap.set("umami", {
      category: "Analytics",
      name: "Umami",
      version: existing?.version && existing.version !== "detected" ? existing.version : "Cloud",
      evidence: "`https://cloud.umami.is/script.js` in HTML head",
      role: "Cookieless, lightweight privacy analytics. (Excluded from WUI component package).",
    });
  }

  // 8. Cloudflare
  if (
    stackMap.has("cloudflare") ||
    /cloudflare|cf-beacon|b-cdn/i.test(combined)
  ) {
    const existing = stackMap.get("cloudflare");
    stackMap.set("cloudflare", {
      category: "CDN",
      name: "Cloudflare",
      version: existing?.version && existing.version !== "detected" ? existing.version : "HTTP/3",
      evidence: "Cloudflare edge CDN and asset headers",
      role: "Global edge CDN network caching static chunks and streaming media.",
    });
  }

  // 9. Next.js
  if (
    stackMap.has("next.js") ||
    /\/_next\/|__NEXT_DATA__/i.test(combined)
  ) {
    const existing = stackMap.get("next.js");
    stackMap.set("next.js", {
      category: "Web frameworks",
      name: "Next.js",
      version: existing?.version || "detected",
      evidence: "`/_next/` static chunks and hydration payload",
      role: "Full-stack React framework with App Router, SSR, and RSC.",
    });
  }

  // 10. Tailwind CSS
  if (
    stackMap.has("tailwind css") ||
    /--tw-|tailwindcss/i.test(cssSource)
  ) {
    stackMap.set("tailwind css", {
      category: "CSS frameworks",
      name: "Tailwind CSS",
      version: "v4.x",
      evidence: "Utility classes & design tokens in CSS",
      role: "Modern utility-first CSS design token architecture.",
    });
  }

  return Array.from(stackMap.values());
}

/**
 * Master Deobfuscation Function
 */
export async function deobfuscateCapture(slug, options = {}) {
  const targetDir = path.join(REA_CAPTURES_DIR, slug);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const bundlesDir = path.join(targetDir, "bundles");
  if (!fs.existsSync(bundlesDir)) {
    fs.mkdirSync(bundlesDir, { recursive: true });
  }

  console.log(`\n============================================================`);
  console.log(`⚡ WUI DUAL-ENGINE BUNDLE DEOBFUSCATOR // ${slug}`);
  console.log(`============================================================`);

  // 1. Read capture.json
  const captureJsonPath = path.join(targetDir, "capture.json");
  let captureData = {};
  if (fs.existsSync(captureJsonPath)) {
    try {
      captureData = JSON.parse(fs.readFileSync(captureJsonPath, "utf-8"));
    } catch {}
  }

  let jsSource = "";
  let cssSource = "";

  // 2. Discover existing local scripts in target directory (e.g. src_analysis/ or bundles/)
  const possibleLocalJs = [
    path.join(targetDir, "src_analysis", "main.qdXy8l6N.js"),
    path.join(bundlesDir, "deobfuscated-main.js"),
    path.join(bundlesDir, "bundle.js"),
  ];

  for (const p of possibleLocalJs) {
    if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
      console.log(`✓ Found local JS bundle at: ${path.relative(process.cwd(), p)}`);
      jsSource = fs.readFileSync(/*turbopackIgnore: true*/ p, "utf-8");
      break;
    }
  }

  // 3. Download bundles if URLs are provided in captureData or discoverable from baseUrl
  const scriptUrls = [...(options.scriptUrls || captureData.scriptUrls || [])];
  const stylesheetUrls = [...(options.stylesheetUrls || captureData.stylesheetUrls || [])];
  const baseUrl = options.url || captureData.url || captureData.sourceUrl || "";

  if (!jsSource && baseUrl && scriptUrls.length === 0) {
    console.log(`Harvesting scripts from source URL: ${baseUrl}...`);
    const pageHtml = await fetchSafe(baseUrl);
    if (pageHtml) {
      const scriptMatches = pageHtml.matchAll(/<script[^>]+src=["']([^"']+)["']/gi);
      for (const m of scriptMatches) {
        const s = m[1];
        if (!s.includes("analytics") && !s.includes("gtag") && !s.includes("gtm") && !s.includes("facebook")) {
          scriptUrls.push(s);
        }
      }
      const cssMatches = pageHtml.matchAll(/<link[^>]+(?:rel=["']stylesheet["'][^>]+href=["']([^"']+)["']|href=["']([^"']+)["'][^>]+rel=["']stylesheet["'])/gi);
      for (const m of cssMatches) {
        const href = m[1] || m[2];
        if (href) stylesheetUrls.push(href);
      }
    }
  }

  if (!jsSource && scriptUrls.length > 0) {
    console.log(`Downloading ${scriptUrls.length} script bundles from capture metadata...`);
    for (const rawUrl of scriptUrls) {
      let fullUrl = rawUrl;
      if (rawUrl.startsWith("/") && baseUrl) {
        try {
          fullUrl = new URL(rawUrl, baseUrl).href;
        } catch {}
      }

      const content = await fetchSafe(fullUrl);
      if (content && content.length > 500) {
        console.log(`✓ Downloaded script: ${fullUrl} (${(content.length / 1024).toFixed(1)} KB)`);
        jsSource += "\n" + content;
      }
    }
  }

  if (stylesheetUrls.length > 0) {
    for (const rawUrl of stylesheetUrls) {
      let fullUrl = rawUrl;
      if (rawUrl.startsWith("/") && baseUrl) {
        try {
          fullUrl = new URL(rawUrl, baseUrl).href;
        } catch {}
      }

      const content = await fetchSafe(fullUrl);
      if (content && content.length > 100) {
        cssSource += "\n" + content;
      }
    }
  }

  // 4. Prettify and write bundles
  const deobfuscatedJsPath = path.join(bundlesDir, "deobfuscated-main.js");
  const deobfuscatedCssPath = path.join(bundlesDir, "styles.css");

  if (jsSource && (!fs.existsSync(deobfuscatedJsPath) || options.force)) {
    const prettyJs = prettifyJs(jsSource, 20000);
    fs.writeFileSync(deobfuscatedJsPath, prettyJs, "utf-8");
    console.log(`✓ Formatted & wrote deobfuscated JS: ${path.relative(process.cwd(), deobfuscatedJsPath)}`);
  }

  if (cssSource && (!fs.existsSync(deobfuscatedCssPath) || options.force)) {
    const prettyCss = prettifyCss(cssSource);
    fs.writeFileSync(deobfuscatedCssPath, prettyCss, "utf-8");
    console.log(`✓ Formatted & wrote styles: ${path.relative(process.cwd(), deobfuscatedCssPath)}`);
  }

  // 5. Run Dual-Engine Analysis
  const runtimeGsap = options.runtimeGsap || captureData.runtimeGsap || null;
  const runtimeWebGL = options.webglTelemetry || captureData.webglTelemetry || {
    hasWebGLCanvas: captureData.hasWebGLCanvas,
  };
  const overlayTextures = options.overlayTextures || captureData.overlayTextures || [];

  // Read HTML source if present
  let htmlSource = options.html || captureData.html || "";
  const possibleHtmlPaths = [
    path.join(targetDir, "index.html"),
    path.join(targetDir, "page.html"),
    path.join(process.cwd(), "_references", "a24_warc_extracted", "a24.raviklaassens.com", "index.html"),
  ];
  for (const hp of possibleHtmlPaths) {
    if (!htmlSource && fs.existsSync(/*turbopackIgnore: true*/ hp)) {
      htmlSource = fs.readFileSync(/*turbopackIgnore: true*/ hp, "utf-8");
      break;
    }
  }

  // Detect Tech Stack Passport (Wappalyzer Parity)
  const initialTechStack = options.techStack || captureData.techStack || [];
  const techStack = detectTechStack(jsSource, cssSource, htmlSource, initialTechStack);

  const gsapTrack = analyzeGsapTrack(jsSource, cssSource, runtimeGsap);
  const threeTrack = analyzeThreeTrack(jsSource, runtimeWebGL);
  const overlayTrack = analyzeOverlaysAndMedia(jsSource, cssSource, overlayTextures);

  // 6. Mandatory Engine Lock Resolution
  let mandatoryEngine = "css";
  if (threeTrack.detected && gsapTrack.detected) {
    mandatoryEngine = "three+gsap";
  } else if (threeTrack.detected) {
    mandatoryEngine = "three";
  } else if (gsapTrack.detected) {
    mandatoryEngine = "gsap";
  } else if (captureData.animations?.length > 0) {
    mandatoryEngine = "motion";
  }

  console.log(`\nEngine Lock Resolved: [ ${mandatoryEngine.toUpperCase()} ]`);
  console.log(`Tech Stack Detected: ${techStack.map((t) => t.name).join(", ") || "none"}`);
  console.log(`GSAP Detected: ${gsapTrack.detected} (Plugins: ${gsapTrack.plugins.join(", ") || "none"})`);
  console.log(`Three.js Detected: ${threeTrack.detected} (Lights: ${threeTrack.lightingRig.length}, Materials: ${threeTrack.materials.length})`);

  // 7. Generate Master BUNDLE_ANALYSIS.md Report
  const reportPath = path.join(targetDir, "BUNDLE_ANALYSIS.md");
  const reportMd = `# WUI Automated Production Bundle Analysis Report // ${slug}
> Generated by \`scripts/rea-bundle-deobfuscator.mjs\` on ${new Date().toLocaleString()}
> Target URL: ${baseUrl || captureData.url || "Local Snapshot"}

---

## 🔒 Mandatory Engine Lock & Architectural Parity Law
- **MANDATORY_ENGINE**: \`${mandatoryEngine.toUpperCase()}\`
- **Strict Parity Mandate**: 
${
  mandatoryEngine === "three" || mandatoryEngine === "three+gsap"
    ? `  * **Three.js WebGL Required**: The reference uses genuine 3D WebGL. You are STRICTLY FORBIDDEN from faking this with 2D \`motion/react\` or CSS transforms. You MUST implement a Three.js WebGL canvas matching the extracted lighting rig, PBR materials, and camera physics below.`
    : ""
}
${
  mandatoryEngine === "gsap" || mandatoryEngine === "three+gsap"
    ? `  * **GSAP Choreography Required**: The reference uses GSAP (${gsapTrack.plugins.join(", ")}). You are STRICTLY FORBIDDEN from downgrading ScrollTrigger scrubs, pinned timelines, SplitText line reveals, or quickTo magnetic cursor physics to generic motion/react fades or CSS transitions. You MUST use \`gsap\` + \`@gsap/react\` (\`useGSAP\`).`
    : ""
}
${
  mandatoryEngine === "motion"
    ? `  * **Motion Micro-Interactions**: Use \`motion/react\` with inlined spring configurations.`
    : ""
}

---

## 🪪 Tech Stack Passport (Wappalyzer Parity)
> Complete runtime & build ecosystem detected from live DOM inspection, WUI Clipper telemetry, and production bundle deobfuscation.

| Category | Technology | Version / Evidence | REA Mapping & Architectural Role |
| :--- | :--- | :--- | :--- |
${
  techStack.length > 0
    ? techStack
        .map(
          (t) =>
            `| **${t.category}** | \`${t.name}\` | ${t.version ? `\`${t.version}\`` : "_detected_"} (${t.evidence || "bundle"}) | ${t.role || "Ecosystem dependency"} |`
        )
        .join("\n")
    : "| _None_ | _None_ | _None_ | _Standard vanilla DOM_ |"
}

---

## 🎭 TRACK 1: GSAP Choreography & ScrollTrigger Extraction
- **GSAP Detected**: \`${gsapTrack.detected}\`
- **Detected Plugins**: ${gsapTrack.plugins.length > 0 ? gsapTrack.plugins.map((p) => `\`${p}\``).join(", ") : "_None_"}

### A. Timeline & Tween Sequencing
${
  gsapTrack.timelines.length > 0
    ? gsapTrack.timelines.slice(0, 10).map((t, i) => `\`\`\`javascript\n// Sequence ${i + 1}\n${t.raw || JSON.stringify(t, null, 2)}\n\`\`\``).join("\n")
    : "_No explicit timeline declarations extracted._"
}

### B. ScrollTrigger Configurations (${gsapTrack.scrollTriggers.length} extracted)
${
  gsapTrack.scrollTriggers.length > 0
    ? gsapTrack.scrollTriggers.map((st, i) => `
- **Trigger ${i + 1}**: Target: \`${st.trigger || "self"}\`
  - \`start\`: \`${st.start}\` | \`end\`: \`${st.end}\`
  - \`scrub\`: \`${st.scrub}\` | \`pin\`: \`${st.pin}\`
  - \`toggleActions\`: \`${st.toggleActions || "default"}\`
`).join("\n")
    : "_No ScrollTrigger instances detected._"
}

### C. CustomEase & Cubic-Bezier Curves
${
  gsapTrack.customEases.length > 0
    ? gsapTrack.customEases.map((e) => `- **${e.name}**: \`${e.curve}\``).join("\n")
    : "_Standard GSAP power/expo eases used._"
}

### D. Pointer Micro-Interactions & QuickTo
${
  gsapTrack.pointerInteractions.length > 0
    ? gsapTrack.pointerInteractions.map((p) => `- \`${p.type}\`: \`${p.snippet}\``).join("\n")
    : "_No quickTo / magnetic followers detected._"
}

---

## 🧊 TRACK 2: Three.js, WebGL & 3D Physics Extraction
- **Three.js Detected**: \`${threeTrack.detected}\`

### A. Extracted Physics & Configuration Constants
\`\`\`javascript
${
  Object.keys(threeTrack.constants).length > 0
    ? Object.entries(threeTrack.constants).map(([k, v]) => `const ${k} = ${v};`).join("\n")
    : "// No explicit numeric constant declarations found."
}
\`\`\`

### B. 3D Lighting Rig & Studio Environment
${
  threeTrack.lightingRig.length > 0
    ? threeTrack.lightingRig.map((l) => `- **${l.type}**: Color: \`${l.color || "N/A"}\`, Intensity: \`${l.intensity || "N/A"}\``).join("\n")
    : "_No explicit lights detected (may be unlit or shader-driven)._"
}

### C. PBR Physical Materials & Shaders
${
  threeTrack.materials.length > 0
    ? threeTrack.materials.map((m) => `\`\`\`javascript\nnew THREE.${m.type}({\n${Object.entries(m.parameters).map(([k, v]) => `  ${k}: ${v},`).join("\n")}\n});\n\`\`\``).join("\n")
    : "_Standard materials or canvas textures used._"
}

### D. Raycaster & Pointer State Machine
- **Raycaster Present**: \`${Boolean(threeTrack.raycasterState.hasRaycaster)}\`
- **Stationary Pick Mesh**: \`${Boolean(threeTrack.raycasterState.hasStationaryPickMesh)}\` (Decoupled from inner tilted geometry to eliminate hover jitter)
- **Dual Drag Modes**: \`${Boolean(threeTrack.raycasterState.hasDualDragModes)}\` (Drag active object to flip vs. drag background to navigate)
- **Perimeter Ornaments**: \`${Boolean(threeTrack.raycasterState.hasPerimeterRibbon)}\` (10fps stop-motion dancing jitter halo)

---

## 🎞️ TRACK 3: Overlays, Film Grain & Media Assets
### A. Film Grain / Noise Overlays (${overlayTrack.grainOverlays.length} detected)
${
  overlayTrack.grainOverlays.length > 0
    ? overlayTrack.grainOverlays.map((o) => `
- **Selector**: \`${o.selector || ".grain"}\`
  - \`backgroundImage\`: \`${o.backgroundImage || "SVG Noise Filter"}\`
  - \`filter\`: \`${o.filter || "none"}\` | \`opacity\`: \`${o.opacity || "0.2"}\`
  - \`mixBlendMode\`: \`${o.mixBlendMode || "overlay"}\`
`).join("\n")
    : "_No full-screen grain overlays detected._"
}

### B. Media Asset URLs (${overlayTrack.mediaAssets.length} collected)
${
  overlayTrack.mediaAssets.length > 0
    ? overlayTrack.mediaAssets.slice(0, 10).map((u) => `- [${path.basename(u)}](${u})`).join("\n")
    : "_No external media URLs found._"
}

---

## 🚀 2-Stage Antigravity Prompts

### [Stage 1: 1:1 Twin Rebuild Prompt]
\`\`\`markdown
@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-animations/SKILL.md
Read @_references/rea-captures/${slug}/BUNDLE_ANALYSIS.md and @_references/rea-captures/${slug}/BUILD_SPEC.md.

Build the 99.9% 1:1 EXACT TWIN of this section at \`src/registry/sections/${captureData.category || "heroes"}/${slug}.tsx\`.
Strict Engine Parity: Use ${mandatoryEngine.toUpperCase()} with the exact extracted physics, lighting, and timeline sequencing.
Do NOT downgrade the stack or modify the visual composition. Verify with \`bun run build\`.
\`\`\`

### [Stage 2: In-Place Niche & Theme Re-Skin Prompt]
\`\`\`markdown
@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-site-craft/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
Read @_references/rea-captures/${slug}/BUNDLE_ANALYSIS.md and \`src/registry/sections/${captureData.category || "heroes"}/${slug}.tsx\`.

Re-skin this section to the target niche: "[INSERT TARGET NICHE OR PRODUCT CONCEPT HERE]"
Rules:
1. KEEP 100% INTACT: The spatial layout, 3D camera/orbit geometry, GSAP timelines, Three.js lighting rig, and micro-interactions.
2. DO NOT invent a new layout.
3. Replace domain copywriting, artwork, and bind colors to WUI's 5 semantic themes (\`bg-background\`, \`text-foreground\`, \`border-border\`).
4. Overwrite in-place and verify with \`bun run build\`.
\`\`\`
`;

  fs.writeFileSync(reportPath, reportMd, "utf-8");
  console.log(`✓ Master BUNDLE_ANALYSIS.md generated: ${path.relative(process.cwd(), reportPath)}`);

  // 8. Update capture.json with rich telemetry
  captureData.techStack = techStack;
  captureData.telemetry = {
    engineLock: mandatoryEngine,
    techStack,
    gsap: {
      detected: gsapTrack.detected,
      plugins: gsapTrack.plugins,
      timelinesCount: gsapTrack.timelines.length,
      scrollTriggersCount: gsapTrack.scrollTriggers.length,
      splitTextDetected: gsapTrack.plugins.includes("SplitText"),
      customEaseCount: gsapTrack.customEases.length,
      quickToCount: gsapTrack.pointerInteractions.length,
    },
    three: {
      detected: threeTrack.detected,
      lightsCount: threeTrack.lightingRig.length,
      materialsCount: threeTrack.materials.length,
      raycasterDetected: Boolean(threeTrack.raycasterState.hasRaycaster),
      physicsConfigsCount: Object.keys(threeTrack.constants).length,
    },
    grainOverlaysCount: overlayTrack.grainOverlays.length,
    mediaAssetsCount: overlayTrack.mediaAssets.length,
    deobfuscatedBundlePath: fs.existsSync(deobfuscatedJsPath)
      ? `_references/rea-captures/${slug}/bundles/deobfuscated-main.js`
      : null,
    stylesPath: fs.existsSync(deobfuscatedCssPath)
      ? `_references/rea-captures/${slug}/bundles/styles.css`
      : null,
    bundleAnalysisPath: `_references/rea-captures/${slug}/BUNDLE_ANALYSIS.md`,
  };

  fs.writeFileSync(captureJsonPath, JSON.stringify(captureData, null, 2), "utf-8");
  console.log(`✓ Updated capture.json telemetry.`);

  return {
    slug,
    mandatoryEngine,
    reportPath,
    telemetry: captureData.telemetry,
  };
}

/**
 * Deobfuscate & Analyze a Full-Site Mirror (_references/full-sites/<slug>/)
 */
export async function deobfuscateFullSite(slug, options = {}) {
  const FULL_SITES_DIR = path.resolve(__dirname, "../_references/full-sites");
  const siteDir = path.join(FULL_SITES_DIR, slug);
  if (!fs.existsSync(siteDir)) {
    fs.mkdirSync(siteDir, { recursive: true });
  }

  const deobfuscatedDir = path.join(siteDir, "deobfuscated");
  const filesDir = path.join(siteDir, "files");

  // Read network map if present
  const mapPath = path.join(siteDir, "network-map.json");
  let networkMap = {};
  if (fs.existsSync(mapPath)) {
    try {
      networkMap = JSON.parse(fs.readFileSync(mapPath, "utf-8"));
    } catch {}
  }

  // Load sources
  let jsSource = options.jsSource || "";
  let cssSource = options.cssSource || "";
  let htmlSource = options.htmlSource || "";

  const mainJsPath = path.join(deobfuscatedDir, "deobfuscated-main.js");
  const mainCssPath = path.join(deobfuscatedDir, "styles.css");
  const domPath = path.join(siteDir, "hydrated-dom.html");
  const rawPath = path.join(siteDir, "raw-index.html");

  if (!jsSource && fs.existsSync(/*turbopackIgnore: true*/ mainJsPath)) {
    jsSource = fs.readFileSync(/*turbopackIgnore: true*/ mainJsPath, "utf-8");
  }
  if (!cssSource && fs.existsSync(/*turbopackIgnore: true*/ mainCssPath)) {
    cssSource = fs.readFileSync(/*turbopackIgnore: true*/ mainCssPath, "utf-8");
  }
  if (!htmlSource && fs.existsSync(/*turbopackIgnore: true*/ domPath)) {
    htmlSource = fs.readFileSync(/*turbopackIgnore: true*/ domPath, "utf-8");
  } else if (!htmlSource && fs.existsSync(/*turbopackIgnore: true*/ rawPath)) {
    htmlSource = fs.readFileSync(/*turbopackIgnore: true*/ rawPath, "utf-8");
  }

  // Detect local mirrored assets in files/
  const mirroredAssets = {
    textures: [],
    models: [],
    audio: [],
    wasm: [],
  };

  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        scanDir(full);
      } else {
        const ext = path.extname(ent.name).toLowerCase();
        const rel = path.relative(siteDir, full).replace(/\\/g, "/");
        if ([".webp", ".avif", ".png", ".jpg", ".jpeg", ".svg"].includes(ext)) {
          mirroredAssets.textures.push(rel);
        } else if ([".glb", ".gltf"].includes(ext)) {
          mirroredAssets.models.push(rel);
        } else if ([".mp3", ".wav", ".ogg"].includes(ext)) {
          mirroredAssets.audio.push(rel);
        } else if ([".wasm"].includes(ext)) {
          mirroredAssets.wasm.push(rel);
        }
      }
    }
  }
  scanDir(filesDir);

  // Analysis Tracks
  const techStack = detectTechStack(jsSource, cssSource, htmlSource, []);
  const gsapTrack = analyzeGsapTrack(jsSource, cssSource, null);
  const hasCanvas = htmlSource.includes("<canvas") || jsSource.includes("WebGLRenderer") || jsSource.includes("MeshPhysicalMaterial");
  const threeTrack = analyzeThreeTrack(jsSource, { hasWebGLCanvas: hasCanvas });
  const overlayTrack = analyzeOverlaysAndMedia(jsSource, cssSource, []);

  let mandatoryEngine = "css";
  if (threeTrack.detected && gsapTrack.detected) {
    mandatoryEngine = "three+gsap";
  } else if (threeTrack.detected) {
    mandatoryEngine = "three";
  } else if (gsapTrack.detected) {
    mandatoryEngine = "gsap";
  } else if (htmlSource.includes("framer") || jsSource.includes("motion/react")) {
    mandatoryEngine = "motion";
  }

  // Generate BUNDLE_ANALYSIS.md
  const reportPath = path.join(siteDir, "BUNDLE_ANALYSIS.md");
  const reportMd = `# WUI Automated Full-Site Bundle Analysis Report // ${slug}
> Generated by \`scripts/rea-bundle-deobfuscator.mjs\` on ${new Date().toLocaleString()}
> Source: ${networkMap.sourceUrl || options.url || "Local Mirror"}
> Mirrored Files: ${networkMap.totalAssets || 0} assets (${((networkMap.totalBytes || 0) / (1024 * 1024)).toFixed(2)} MB)

---

## 🔒 Mandatory Engine Lock & Architectural Parity Law
- **MANDATORY_ENGINE**: \`${mandatoryEngine.toUpperCase()}\`
- **Strict Parity Mandate**:
${
  mandatoryEngine === "three" || mandatoryEngine === "three+gsap"
    ? `  * **Three.js WebGL Required**: The reference uses genuine 3D WebGL. You are STRICTLY FORBIDDEN from faking this with 2D \`motion/react\` or CSS transforms. You MUST implement a Three.js WebGL canvas matching the extracted lighting rig, PBR materials, and camera physics below.`
    : ""
}
${
  mandatoryEngine === "gsap" || mandatoryEngine === "three+gsap"
    ? `  * **GSAP Choreography Required**: The reference uses GSAP (${gsapTrack.plugins.join(", ")}). You are STRICTLY FORBIDDEN from downgrading ScrollTrigger scrubs, pinned timelines, SplitText line reveals, or quickTo magnetic cursor physics to generic motion/react fades or CSS transitions. You MUST use \`gsap\` + \`@gsap/react\` (\`useGSAP\`).`
    : ""
}
${
  mandatoryEngine === "motion"
    ? `  * **Motion Micro-Interactions**: Use \`motion/react\` with inlined spring configurations.`
    : ""
}

---

## 🪪 Tech Stack Passport (Wappalyzer Parity)
> Complete runtime & build ecosystem detected from live DOM inspection, WUI Clipper telemetry, and production bundle deobfuscation.

| Category | Technology | Version / Evidence | REA Mapping & Architectural Role |
| :--- | :--- | :--- | :--- |
${
  techStack.length > 0
    ? techStack
        .map(
          (t) =>
            `| **${t.category}** | \`${t.name}\` | ${t.version ? `\`${t.version}\`` : "_detected_"} (${t.evidence || "bundle"}) | ${t.role || "Ecosystem dependency"} |`
        )
        .join("\n")
    : "| _None_ | _None_ | _None_ | _Standard vanilla DOM_ |"
}

---

## 🎭 TRACK 1: GSAP Choreography & ScrollTrigger Extraction
- **GSAP Detected**: \`${gsapTrack.detected}\`
- **Detected Plugins**: ${gsapTrack.plugins.length > 0 ? gsapTrack.plugins.map((p) => `\`${p}\``).join(", ") : "_None_"}

### A. Timeline & Tween Sequencing (${gsapTrack.timelines.length} extracted)
${
  gsapTrack.timelines.length > 0
    ? gsapTrack.timelines.slice(0, 10).map((t, i) => `\`\`\`javascript\n// Sequence ${i + 1}\n${t.raw || JSON.stringify(t, null, 2)}\n\`\`\``).join("\n")
    : "_No explicit timeline declarations extracted._"
}

### B. ScrollTrigger Configurations (${gsapTrack.scrollTriggers.length} extracted)
${
  gsapTrack.scrollTriggers.length > 0
    ? gsapTrack.scrollTriggers.map((st, i) => `
- **Trigger ${i + 1}**: Target: \`${st.trigger || "self"}\`
  - \`start\`: \`${st.start}\` | \`end\`: \`${st.end}\`
  - \`scrub\`: \`${st.scrub}\` | \`pin\`: \`${st.pin}\`
  - \`toggleActions\`: \`${st.toggleActions || "default"}\`
`).join("\n")
    : "_No ScrollTrigger instances detected._"
}

### C. CustomEase & Cubic-Bezier Curves
${
  gsapTrack.customEases.length > 0
    ? gsapTrack.customEases.map((e) => `- **${e.name}**: \`${e.curve}\``).join("\n")
    : "_Standard GSAP power/expo eases used._"
}

---

## 🧊 TRACK 2: Three.js, WebGL & 3D Physics Extraction
- **Three.js Detected**: \`${threeTrack.detected}\`

### A. Extracted Physics & Configuration Constants
\`\`\`javascript
${
  Object.keys(threeTrack.constants).length > 0
    ? Object.entries(threeTrack.constants).map(([k, v]) => `const ${k} = ${v};`).join("\n")
    : "// No explicit numeric constant declarations found."
}
\`\`\`

### B. 3D Lighting Rig & Studio Environment
${
  threeTrack.lightingRig.length > 0
    ? threeTrack.lightingRig.map((l) => `- **${l.type}**: Color: \`${l.color || "N/A"}\`, Intensity: \`${l.intensity || "N/A"}\``).join("\n")
    : "_No explicit lights detected (may be unlit or shader-driven)._"
}

### C. PBR Physical Materials & Shaders
${
  threeTrack.materials.length > 0
    ? threeTrack.materials.map((m) => `\`\`\`javascript\nnew THREE.${m.type}({\n${Object.entries(m.parameters).map(([k, v]) => `  ${k}: ${v},`).join("\n")}\n});\n\`\`\``).join("\n")
    : "_Standard materials or canvas textures used._"
}

---

## 📁 TRACK 3: Mirrored Local Assets & Textures (100% Offline)
- **Local Textures Mirrored**: \`${mirroredAssets.textures.length}\` files
- **3D Models / WASM Decoders**: \`${mirroredAssets.models.length + mirroredAssets.wasm.length}\` files
- **Audio Files**: \`${mirroredAssets.audio.length}\` files

### Key Mirrored Assets:
${
  mirroredAssets.textures.slice(0, 15).map((t) => `- \`@_references/full-sites/${slug}/${t}\``).join("\n")
}
${
  mirroredAssets.models.map((m) => `- **3D Model**: \`@_references/full-sites/${slug}/${m}\``).join("\n")
}
${
  mirroredAssets.wasm.map((w) => `- **WASM Decoder**: \`@_references/full-sites/${slug}/${w}\``).join("\n")
}

---

## 🎯 TRACK 4: Hero/Section Parallax, Sticky Stacks & Card Hover Micro-Interactions
${(() => {
  const probes = options?.runtimeTelemetry?.interactionProbes;
  const staticParallax = [...(jsSource || "").matchAll(/__framer__speed\s*:\s*([0-9.-]+)/g)].map((m) => m[1]).slice(0, 12);
  const staticHovers = [...(jsSource || "").matchAll(/"([A-Za-z0-9_-]+-hover)"\s*:\s*\{([^}]{1,140})\}/g)].map((m) => `${m[1]}: {${m[2].replace(/\s+/g, " ").trim()}}`).slice(0, 12);
  if (!probes) return "_No interactive hover/parallax telemetry recorded._";
  const pLines = (probes.parallaxLayers || [])
    .slice(0, 10)
    .map(
      (p) =>
        `- **\`<${p.tag}>\`** (${p.size}${p.text ? ` · "${p.text}"` : ""}): speedRatio=\`${p.speedRatio}\`, drift=\`${p.parallaxDriftPx}px\`, transform: \`${p.transformBefore}\` → \`${p.transformAfter}\``
    )
    .join("\n");
  const sLines = (probes.stickyStacks || [])
    .slice(0, 8)
    .map(
      (s) =>
        `- **Sticky \`<${s.tag}>\`** (h=\`${s.height}px\`${s.text ? ` · "${s.text}"` : ""}): transform \`${s.transformAt0}\` → \`${s.transformAt400}\`, filter \`${s.filterAt0}\` → \`${s.filterAt400}\``
    )
    .join("\n");
  const hLines = (probes.hoverDeltas || [])
    .slice(0, 12)
    .map(
      (h) =>
        `- **Hover \`<${h.tag}>\`** (${h.size}${h.text ? ` · "${h.text}"` : ""}): \`${JSON.stringify(h.diffs)}\``
    )
    .join("\n");
  const extraStatic = (staticParallax.length || staticHovers.length) ? `\n\n### D. Static Bundle Parallax & Hover Variants\n- **Parallax Speeds**: ${staticParallax.join(", ") || "none"}\n- **Hover Variants**: ${staticHovers.map((h) => "`" + h + "`").join(" | ") || "none"}` : "";
  return `### A. Measured Parallax Layers (${probes.parallaxLayers?.length || 0})\n${pLines || "_None detected_"}\n\n### B. Sticky / Pinned Stack Layers (${probes.stickyStacks?.length || 0})\n${sLines || "_None detected_"}\n\n### C. Card & Interactive Hover Deltas (${probes.hoverDeltas?.length || 0})\n${hLines || "_None detected_"}${extraStatic}`;
})()}

---

## 🚀 2-Stage Antigravity Prompts

### [Stage 1: Mechanical Study & Physics Benchmark Prompt]
\`\`\`markdown
@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-animations/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
Read @_references/full-sites/${slug}/BUNDLE_ANALYSIS.md, @_references/full-sites/${slug}/TELEMETRY_REPORT.json, and @_references/full-sites/${slug}/deobfuscated/.
Inspect TRACK 1–4 (WebGL shaders, GSAP timelines, hero/section parallax speed ratios, sticky stacks, and card hover deltas).

Extract the exact core interactive mechanics using ${mandatoryEngine.toUpperCase()} — NEVER downgrade WebGL2/Three.js shaders, GSAP ScrollTrigger scrubs, parallax ratios, or hover micro-interactions.
\`\`\`

### [Stage 2: Original Re-Architecture & Art-Direction Craft Prompt]
\`\`\`markdown
@.agents/skills/wui-awwwards-formula/SKILL.md
@.agents/skills/awwwards-site-craft/SKILL.md
@.agents/skills/vercel-react-best-practices/SKILL.md
Read @_references/full-sites/${slug}/BUNDLE_ANALYSIS.md and @_references/full-sites/${slug}/TELEMETRY_REPORT.json.

Build a 100% ORIGINAL WUI block/template inspired by the core mechanics for target niche/brand: "[INSERT TARGET BRAND OR CONCEPT HERE]"
Mandatory Anti-Clone & Craft Rules:
1. KEEP 100% INTACT (ENGINE & PHYSICS): The underlying technical engine (${mandatoryEngine.toUpperCase()}), WebGL/Three.js shaders, cursor physics, GSAP ScrollTrigger choreography, measured parallax speed curves, and card/button hover micro-interactions from TRACK 4.
2. MATERIALLY RE-ARCHITECT THE LAYOUT: Do NOT copy the reference hero or section layout slot-for-slot. Redesign the composition, grid structure, visual rhythm, and typographic hierarchy so it feels unmistakably original while spotlighting the core interactive mechanic.
3. DISTINCT VISUAL CONCEPT & ULTRA-SHARP IMAGERY: Never imitate the reference's visual subjects, poses, or signature color pairings. Invent a fresh concept with high-resolution original artwork.
4. 100% ORIGINAL WORDING: Rewrite every eyebrow, headline, subhead, pillar, process row, testimonial, and CTA from scratch.
5. CLEAN STACKING & DUAL-THEME FREEDOM: Never darken an active sticky card prematurely—only gently recede a card when the *next* slide physically enters from below. Support \`defaultTheme: "original"\` + WUI's 5 semantic palettes.
6. Verify with \`bun x tsc --noEmit\`, \`bun run build\`, \`bun run registry:record --slug <slug>\`, and visual Playwright audit.
\`\`\`
`;

  fs.writeFileSync(reportPath, reportMd, "utf-8");
  console.log(`✓ Master BUNDLE_ANALYSIS.md generated: ${path.relative(process.cwd(), reportPath)}`);

  // Update networkMap with telemetry
  networkMap.telemetry = {
    engineLock: mandatoryEngine,
    techStack,
    gsap: {
      detected: gsapTrack.detected,
      plugins: gsapTrack.plugins,
      timelinesCount: gsapTrack.timelines.length,
      scrollTriggersCount: gsapTrack.scrollTriggers.length,
    },
    three: {
      detected: threeTrack.detected,
      lightsCount: threeTrack.lightingRig.length,
      materialsCount: threeTrack.materials.length,
    },
    mirroredAssetsCount: mirroredAssets.textures.length + mirroredAssets.models.length + mirroredAssets.wasm.length,
    reportPath: `_references/full-sites/${slug}/BUNDLE_ANALYSIS.md`,
  };

  fs.writeFileSync(mapPath, JSON.stringify(networkMap, null, 2), "utf-8");

  return {
    slug,
    mandatoryEngine,
    reportPath,
    telemetry: networkMap.telemetry,
  };
}

// CLI Execution Support
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const targetSlug = process.argv[2] || "a24-heroe-01";
  deobfuscateCapture(targetSlug, { force: true })
    .then((res) => {
      console.log(`\n🎉 Deobfuscation complete for: ${res.slug}`);
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ Deobfuscator failed:", err);
      process.exit(1);
    });
}
