#!/usr/bin/env node

/**
 * scripts/rea-mirror-server.mjs
 * 
 * Non-Destructive Runtime Network Shim & Local Replay Server for WUI Full-Site Mirrors
 * Serves 100% of offline Three.js WebGL scenes, GSAP animations, WASM decoders, and multi-CDN assets
 * using runtime request rewrites without corrupting minified JS bundles.
 */

import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FULL_SITES_DIR = path.resolve(__dirname, "../_references/full-sites");

/**
 * Common MIME Types map
 */
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".txt": "text/plain; charset=utf-8",
};

/**
 * Generates the non-destructive runtime interceptor shim script
 */
export function generateMirrorShim(port, sourceOrigin) {
  return `// WUI Runtime Network Interceptor & 3D Multi-CDN Replay Shim
(function() {
  if (window.__WUI_MIRROR_SHIM_ACTIVE__) return;
  window.__WUI_MIRROR_SHIM_ACTIVE__ = true;

  const REPLAY_PORT = "${port}";
  const REPLAY_ORIGIN = window.location.origin;
  const SOURCE_ORIGIN = "${sourceOrigin || ""}";

  function rewriteUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return rawUrl;
    if (rawUrl.startsWith("data:") || rawUrl.startsWith("blob:") || rawUrl.startsWith("javascript:")) return rawUrl;
    if (rawUrl.startsWith("/__wui")) return rawUrl;

    // Relative paths without leading slash
    let full = rawUrl;
    if (rawUrl.startsWith("./") || (!rawUrl.startsWith("/") && !rawUrl.startsWith("http://") && !rawUrl.startsWith("https://"))) {
      full = window.location.pathname.replace(/[^/]*$/, "") + rawUrl;
    }

    return REPLAY_ORIGIN + "/__wui_asset__?u=" + encodeURIComponent(full);
  }

  // 1. Hook window.fetch
  const originalFetch = window.fetch;
  window.fetch = function(input, init) {
    let url = input;
    if (typeof input === "string") {
      url = rewriteUrl(input);
    } else if (input instanceof Request) {
      url = new Request(rewriteUrl(input.url), input);
    } else if (input instanceof URL) {
      url = rewriteUrl(input.href);
    }
    return originalFetch.call(this, url, init);
  };

  // 2. Hook XMLHttpRequest
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url, ...args) {
    return originalOpen.call(this, method, rewriteUrl(url), ...args);
  };

  // 3. Hook Property Descriptors for DOM Image, Script, Media & Source Elements
  function hookSrcDescriptor(proto) {
    try {
      const desc = Object.getOwnPropertyDescriptor(proto, "src");
      if (!desc || !desc.set) return;
      Object.defineProperty(proto, "src", {
        get() { return desc.get.call(this); },
        set(val) {
          desc.set.call(this, rewriteUrl(val));
        },
        configurable: true,
        enumerable: true
      });
    } catch (e) {}
  }

  hookSrcDescriptor(HTMLImageElement.prototype);
  hookSrcDescriptor(HTMLScriptElement.prototype);
  hookSrcDescriptor(HTMLMediaElement.prototype);
  if (typeof HTMLSourceElement !== "undefined") hookSrcDescriptor(HTMLSourceElement.prototype);

  // 4. Hook Element.prototype.setAttribute
  const origSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, val) {
    if ((name === "src" || name === "href") && typeof val === "string" && !val.startsWith("#") && !val.startsWith("data:") && !val.startsWith("blob:")) {
      return origSetAttribute.call(this, name, rewriteUrl(val));
    }
    return origSetAttribute.call(this, name, val);
  };

  // 5. Hook Web Workers (Draco 3D decoders, KTX2, offscreen canvas)
  if (typeof window.Worker !== "undefined") {
    const OrigWorker = window.Worker;
    window.Worker = function(scriptUrl, options) {
      const targetUrl = rewriteUrl(scriptUrl);
      try {
        return new OrigWorker(targetUrl, options);
      } catch (err) {
        // If cross-origin worker security error occurs, create inline proxy blob
        const proxyBlob = new Blob([
          'importScripts("' + targetUrl + '");'
        ], { type: "application/javascript" });
        return new OrigWorker(URL.createObjectURL(proxyBlob), options);
      }
    };
  }

  // 6. Disable external tracking & analytics errors in offline mode
  window.umami = window.umami || { track: function() {} };
  window.gtag = window.gtag || function() {};
  window.ga = window.ga || function() {};

  console.log("⚡ [WUI Replay Shim] 100% Offline Network & Multi-CDN Interceptor Active on Port " + REPLAY_PORT);
})();
`;
}

/**
 * Starts the Replay Server for a Mirrored Site
 */
export function startMirrorServer({ slug, port = 4400, onReady = () => {} }) {
  const siteDir = path.join(FULL_SITES_DIR, slug);
  if (!fs.existsSync(siteDir)) {
    throw new Error(`Mirror directory not found for slug "${slug}" at: ${siteDir}`);
  }

  const networkMapPath = path.join(siteDir, "network-map.json");
  let networkMap = { assets: {}, relativeMap: {} };
  if (fs.existsSync(networkMapPath)) {
    try {
      networkMap = JSON.parse(fs.readFileSync(networkMapPath, "utf-8"));
    } catch (e) {
      console.warn("Could not parse network-map.json:", e);
    }
  }

  const filesDir = path.join(siteDir, "files");
  const rawHtmlPath = path.join(siteDir, "raw-index.html");
  const domHtmlPath = path.join(siteDir, "hydrated-dom.html");

  let baseHtml = "";
  if (fs.existsSync(rawHtmlPath)) {
    baseHtml = fs.readFileSync(rawHtmlPath, "utf-8");
  } else if (fs.existsSync(domHtmlPath)) {
    baseHtml = fs.readFileSync(domHtmlPath, "utf-8");
  } else {
    baseHtml = `<!DOCTYPE html><html><head><title>${slug} Replay</title></head><body><h1>Replay for ${slug}</h1></body></html>`;
  }

  const parsedSourceUrl = networkMap.sourceUrl ? new URL(networkMap.sourceUrl) : null;
  const sourceOrigin = parsedSourceUrl ? parsedSourceUrl.origin : "";

  // Prepare Injected Root HTML with Shim at the VERY TOP of <head>
  const shimTag = `<script src="/__wui-mirror-shim.js"></script>`;
  let injectedHtml = baseHtml;

  // Remove any base tags that would break relative resolution
  injectedHtml = injectedHtml.replace(/<base[^>]*>/gi, "");

  if (injectedHtml.includes("<head>")) {
    injectedHtml = injectedHtml.replace("<head>", `<head>\n  ${shimTag}`);
  } else if (injectedHtml.includes("<head ")) {
    injectedHtml = injectedHtml.replace(/(<head[^>]*>)/i, `$1\n  ${shimTag}`);
  } else {
    injectedHtml = `${shimTag}\n${injectedHtml}`;
  }

  // Pre-index files on disk for fast 4th-level fallback resolution
  const fileDiskMap = new Map();
  function indexDiskFiles(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        indexDiskFiles(full);
      } else {
        const basename = path.basename(ent.name).toLowerCase();
        fileDiskMap.set(basename, full);
      }
    }
  }
  indexDiskFiles(filesDir);

  const server = http.createServer((req, res) => {
    // Permissive CORS Headers
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, HEAD");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "unsafe-none");
    res.setHeader("Cache-Control", "public, max-age=31536000");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedReqUrl = new URL(req.url, `http://localhost:${port}`);
    const pathname = parsedReqUrl.pathname;

    // 1. Root / Document Request
    if (pathname === "/" || pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(injectedHtml);
      return;
    }

    // 2. Mirror Shim Request
    if (pathname === "/__wui-mirror-shim.js") {
      const shimCode = generateMirrorShim(port, sourceOrigin);
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
      res.end(shimCode);
      return;
    }

    // 3. Asset Resolution (either via /__wui_asset__?u=... or standard path)
    let requestedAssetUrl = "";
    if (pathname === "/__wui_asset__") {
      requestedAssetUrl = parsedReqUrl.searchParams.get("u") || "";
    } else {
      requestedAssetUrl = pathname + parsedReqUrl.search;
    }

    // Resolve Asset Record across 4 Fallback Levels
    let resolvedRecord = null;
    let resolvedFullPath = "";

    // Level 1: Exact URL match
    if (networkMap.assets[requestedAssetUrl]) {
      resolvedRecord = networkMap.assets[requestedAssetUrl];
    }

    // Level 2: Relative with search query match
    if (!resolvedRecord && networkMap.relativeMap[requestedAssetUrl]) {
      const full = networkMap.relativeMap[requestedAssetUrl];
      resolvedRecord = networkMap.assets[full];
    }

    // Level 3: Relative path without search query
    let reqPathOnly = requestedAssetUrl;
    try {
      if (requestedAssetUrl.startsWith("http")) {
        reqPathOnly = new URL(requestedAssetUrl).pathname;
      } else {
        reqPathOnly = requestedAssetUrl.split("?")[0];
      }
    } catch {}

    if (!resolvedRecord && networkMap.relativeMap[reqPathOnly]) {
      const full = networkMap.relativeMap[reqPathOnly];
      resolvedRecord = networkMap.assets[full];
    }

    // If record found, check file existence
    if (resolvedRecord && resolvedRecord.localRelativePath) {
      const candidatePath = path.join(siteDir, resolvedRecord.localRelativePath);
      if (fs.existsSync(candidatePath)) {
        resolvedFullPath = candidatePath;
      }
    }

    // Level 4: Direct disk lookup by basename
    if (!resolvedFullPath) {
      const targetBase = path.basename(reqPathOnly).toLowerCase();
      if (fileDiskMap.has(targetBase)) {
        resolvedFullPath = fileDiskMap.get(targetBase);
      }
    }

    // Serve Resolved Asset
    if (resolvedFullPath && fs.existsSync(resolvedFullPath)) {
      try {
        const buffer = fs.readFileSync(resolvedFullPath);
        let ct = resolvedRecord?.contentType || "";
        if (!ct || ct.includes("octet-stream")) {
          const ext = path.extname(resolvedFullPath).toLowerCase();
          ct = MIME_TYPES[ext] || "application/octet-stream";
        }

        res.writeHead(200, {
          "Content-Type": ct,
          "Content-Length": buffer.length,
        });
        res.end(buffer);
        return;
      } catch (err) {
        console.error(`Error reading ${resolvedFullPath}:`, err);
      }
    }

    // SPA Fallback: If HTML is requested for an unknown subpath, serve root HTML
    const acceptHeader = req.headers["accept"] || "";
    if (acceptHeader.includes("text/html") && !pathname.includes(".")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(injectedHtml);
      return;
    }

    // 404 Not Found
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end(`[WUI Replay Server] 404 Not Found: ${requestedAssetUrl}`);
  });

  server.listen(port, () => {
    console.log(`\n============================================================`);
    console.log(`⚡ WUI FULL-SITE REPLAY SERVER ONLINE!`);
    console.log(`============================================================`);
    console.log(`Site Slug:   ${slug}`);
    console.log(`Replay URL:  http://localhost:${port}`);
    console.log(`Directory:   ${path.relative(process.cwd(), siteDir)}`);
    console.log(`Assets:      ${Object.keys(networkMap.assets).length} indexed in network-map.json`);
    console.log(`============================================================\n`);
    onReady({ port, slug, server });
  });

  return {
    server,
    port,
    slug,
    stop: () => new Promise((resolve) => server.close(resolve)),
  };
}

// CLI Execution Support
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let slug = "";
  let port = 4400;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--slug" && args[i + 1]) {
      slug = args[++i];
    } else if (a === "--port" && args[i + 1]) {
      port = parseInt(args[++i], 10) || 4400;
    } else if (!slug && !a.startsWith("-")) {
      slug = a;
    }
  }

  if (!slug) {
    console.error("❌ Usage: node scripts/rea-mirror-server.mjs --slug <slug> [--port 4400]");
    process.exit(1);
  }

  try {
    startMirrorServer({ slug, port });
  } catch (err) {
    console.error("❌ Failed to start replay server:", err.message);
    process.exit(1);
  }
}
