import fs from "fs/promises";
import path from "path";
import { launchReaBrowser } from "@/lib/rea-browser";

export interface ReaSnapshotOptions {
  outputDir: string;
  htmlCode?: string;
  cssCode?: string;
  jsCode?: string;
  tsxCode?: string;
  theme?: string;
  itemType?: "primitive" | "section" | "template";
}

function detectReactComponent(jsCode: string, tsxCode: string): boolean {
  const combined = (tsxCode || jsCode || "").trim();
  if (!combined) return false;
  return (
    Boolean(tsxCode) ||
    /export\s+default\s+function|import\s+React|from\s+["']react["']|<\w+[\s\S]*?>[\s\S]*?<\/\w+>/.test(
      combined
    )
  );
}

/**
 * Builds a modern standalone HTML sandbox with:
 * - ES module importmap (Three.js r186+, GSAP 3.15+, Lenis 1.3+)
 * - Global GSAP 3.15 + ScrollTrigger + Flip + CustomEase + Observer + Tailwind v4 Play CDN
 * - Optional React 19 + Babel standalone transform when single-file JSX/TSX is dropped
 */
function buildStandaloneHtml({
  htmlCode = "",
  cssCode = "",
  jsCode = "",
  tsxCode = "",
  theme = "original",
  itemType = "primitive",
}: {
  htmlCode?: string;
  cssCode?: string;
  jsCode?: string;
  tsxCode?: string;
  theme?: string;
  itemType?: string;
}): string {
  const isDark =
    theme === "obsidian" ||
    theme === "stone" ||
    theme === "cobalt" ||
    theme === "original";
  const bg =
    theme === "cream"
      ? "#F7F4EF"
      : theme === "alabaster"
      ? "#FFFFFF"
      : theme === "cobalt"
      ? "#071324"
      : theme === "stone"
      ? "#1C1917"
      : "#0B0B0C";
  const text = isDark ? "#F4F4F5" : "#141311";

  const isReact = detectReactComponent(jsCode, tsxCode);
  const reactSource = (tsxCode || jsCode || "")
    .replace(/^\s*["']use client["'];?\s*/m, "")
    .replace(/import\s+[\s\S]*?from\s+["'][^"']+["'];?/g, "");

  return `<!DOCTYPE html>
<html lang="en" data-wui-theme="${theme}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>WUI REA Lab v2 Sandbox</title>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;600;700&family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS v4 Play CDN -->
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>

  <!-- Modern GSAP 3.15 + Core Plugins -->
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/ScrollTrigger.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/Flip.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/Observer.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/CustomEase.min.js"></script>

  <!-- Lenis 1.3 Smooth Scroll -->
  <script src="https://cdn.jsdelivr.net/npm/lenis@1.3.28/dist/lenis.min.js"></script>

  <!-- Modern Three.js r186 Import Map -->
  <script type="importmap">
    {
      "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.186.1/examples/jsm/"
      }
    }
  </script>

  ${
    isReact
      ? `<script src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
         <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
         <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>`
      : ""
  }

  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      width: 100%;
      min-height: 100vh;
      margin: 0;
      padding: 0;
      background-color: ${bg};
      color: ${text};
      font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif;
      overflow-x: hidden;
      -webkit-font-smoothing: antialiased;
    }
    #specimen-root {
      width: 100%;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      ${itemType === "primitive" ? "padding: 2rem;" : ""}
    }
    ${cssCode}
  </style>
</head>
<body>
  <div id="specimen-root">${isReact ? "" : htmlCode}</div>

  <script type="module">
    import * as THREE from "three";
    window.THREE = THREE;
    if (window.gsap) {
      const plugins = [window.ScrollTrigger, window.Flip, window.Observer, window.CustomEase].filter(Boolean);
      if (plugins.length) window.gsap.registerPlugin(...plugins);
    }
    window.dispatchEvent(new CustomEvent("__wui_sandbox_ready__"));
  </script>

  ${
    isReact
      ? `<script id="__wui_tsx_source__" type="text/plain">${reactSource
          .replace(/<\/script>/gi, "<\\/script>")
          .replace(/^\s*["']use client["'];?\s*$/gm, "")
          .replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
          .replace(/export\s+default\s+/g, "const __DefaultExport = ")
          .replace(/export\s+(?=(?:const|let|var|function|class|type|interface)\b)/g, "")}</script>
        <script>
          let __reactMounted = false;
          function __mountReactSpecimen() {
            if (__reactMounted) return;
            if (!window.Babel || !window.React || !window.ReactDOM) {
              setTimeout(__mountReactSpecimen, 150);
              return;
            }
            __reactMounted = true;
            try {
              const rawCode = document.getElementById("__wui_tsx_source__").textContent || "";
              const wrapped = "function __buildSpecimen(React, ReactDOM, gsap, THREE) {\\nconst { useState, useEffect, useRef, useMemo, useCallback, Fragment } = React;\\n" + rawCode + "\\nreturn typeof __DefaultExport !== 'undefined' ? __DefaultExport : null;\\n}\\n__buildSpecimen;";
              const compiled = Babel.transform(wrapped, {
                filename: "specimen.tsx",
                presets: [["react", { runtime: "classic" }], "typescript"],
              }).code;
              const builder = eval(compiled);
              const Target = typeof builder === "function"
                ? builder(window.React, window.ReactDOM, window.gsap, window.THREE)
                : null;
              if (Target) {
                const root = ReactDOM.createRoot(document.getElementById("specimen-root"));
                root.render(React.createElement(Target));
              }
            } catch (err) {
              console.error("REA React Sandbox Error:", err);
            }
          }
          window.addEventListener("load", __mountReactSpecimen, { once: true });
          window.addEventListener("__wui_sandbox_ready__", __mountReactSpecimen, { once: true });
          setTimeout(__mountReactSpecimen, 250);
        </script>`
      : `<script>
          (function() {
            const _orig = EventTarget.prototype.addEventListener;
            EventTarget.prototype.addEventListener = function(type, listener, options) {
              if (type === "DOMContentLoaded" && document.readyState !== "loading") {
                setTimeout(() => { try { if (typeof listener === "function") listener.call(this, new Event("DOMContentLoaded")); } catch {} }, 0);
                return;
              }
              return _orig.call(this, type, listener, options);
            };
          })();

          let __ran = false;
          function __wuiRunSpecimen() {
            if (__ran) return;
            __ran = true;
            try {
              ${jsCode}
            } catch (err) {
              console.error("REA Specimen Script Error:", err);
            }
          }
          window.addEventListener("__wui_sandbox_ready__", __wuiRunSpecimen, { once: true });
          setTimeout(__wuiRunSpecimen, 400);
        </script>`
  }
</body>
</html>`;
}

/**
 * Renders raw HTML/CSS/JS or single-file TSX in system Chrome/Edge/Brave
 * via shared `launchReaBrowser()` and captures `desktop.png` + `element-crop.png`.
 */
export async function renderAndSaveReaSnapshot({
  outputDir,
  htmlCode = "",
  cssCode = "",
  jsCode = "",
  tsxCode = "",
  theme = "original",
  itemType = "primitive",
}: ReaSnapshotOptions): Promise<{ elementCrop: boolean; desktop: boolean; error?: string }> {
  let browser = null;
  const results: { elementCrop: boolean; desktop: boolean; error?: string } = {
    elementCrop: false,
    desktop: false,
  };

  try {
    const fullHtml = buildStandaloneHtml({
      htmlCode,
      cssCode,
      jsCode,
      tsxCode,
      theme,
      itemType,
    });

    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(path.join(outputDir, "preview.html"), fullHtml, "utf-8");

    browser = await launchReaBrowser({ headless: true });

    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1.5,
    });

    await page
      .setContent(fullHtml, { waitUntil: "networkidle", timeout: 15000 })
      .catch(() => {});
    await page.waitForTimeout(1200);

    const desktopPath = path.join(outputDir, "desktop.png");
    await page.screenshot({ path: desktopPath });
    results.desktop = true;

    const elementCropPath = path.join(outputDir, "element-crop.png");

    if (itemType === "primitive") {
      const specimenRoot = page.locator("#specimen-root");
      const children = specimenRoot.locator("> *");
      const childCount = await children.count();
      const targetLocator = childCount === 1 ? children.first() : specimenRoot;
      const bbox = await targetLocator.boundingBox().catch(() => null);

      if (
        bbox &&
        bbox.width > 24 &&
        bbox.height > 24 &&
        bbox.width <= 1280 &&
        bbox.height <= 800
      ) {
        await targetLocator.screenshot({ path: elementCropPath }).catch(async () => {
          await page.screenshot({
            path: elementCropPath,
            clip: { x: 240, y: 150, width: 800, height: 500 },
          });
        });
      } else {
        await page.screenshot({
          path: elementCropPath,
          clip: { x: 240, y: 150, width: 800, height: 500 },
        });
      }
    } else {
      await page.screenshot({
        path: elementCropPath,
        clip: { x: 0, y: 0, width: 1280, height: 800 },
      });
    }

    results.elementCrop = true;
  } catch (error: any) {
    console.error("[REA Snapshot Error]:", error);
    results.error = error?.message || String(error);
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }

  return results;
}
