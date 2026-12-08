#!/usr/bin/env node

/**
 * WUI Automated Playwright Section Two-Pass Retina Poster & Video Recorder
 * 
 * Architecture:
 *   Pass 1: Dedicated 2x Retina context (3840x2160 deviceScaleFactor: 2) capturing studio-staged "Hero Pose" poster.webp
 *   Pass 2: 60fps interaction video recorder capturing choreographed micro-interactions and transitions
 * 
 * Usage:
 *   node scripts/record-previews.mjs
 *   node scripts/record-previews.mjs --slug a24-heroe-01
 *   node scripts/record-previews.mjs --poster-only
 *   node scripts/record-previews.mjs --only-missing
 *   node scripts/record-previews.mjs --base-url http://localhost:3000
 */

import { launchReaBrowser } from "./lib/rea-browser.mjs";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const previewsRootDir = path.join(rootDir, "public", "previews");

// Parse CLI Flags
const args = process.argv.slice(2);
let targetSlug = null;
let onlyMissing = false;
let posterOnly = false;
let baseUrl = "http://localhost:3000";

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--slug" && args[i + 1]) {
    targetSlug = args[i + 1];
    i++;
  } else if (args[i] === "--only-missing") {
    onlyMissing = true;
  } else if (args[i] === "--poster-only") {
    posterOnly = true;
  } else if (args[i] === "--base-url" && args[i + 1]) {
    baseUrl = args[i + 1];
    i++;
  }
}

if (!fs.existsSync(previewsRootDir)) {
  fs.mkdirSync(previewsRootDir, { recursive: true });
}

// Load Registry Items from local /r/index.json or fallback
async function loadRegistryItems() {
  try {
    const res = await fetch(`${baseUrl}/r/index.json`);
    if (res.ok) {
      const text = await res.text();
      const clean = text.replace(/^\uFEFF/, "");
      const items = JSON.parse(clean);
      return items.map((it) => ({
        name: it.name,
        title: it.title || it.name,
        category: it.category || "heroes",
        tier: it.tier || "free",
        engines: it.engines || ["css"],
        level: it.level ?? 1,
        defaultTheme: it.defaultTheme || "obsidian",
        itemType: it.itemType || (it.category === "scenes" || it.engines?.includes("three") ? "scene" : "resource"),
        defaultZoom: it.defaultZoom || (it.itemType === "resource" ? 1.25 : 1),
        featuredSpan: it.featuredSpan || "half",
        previewChoreography: it.previewChoreography || inferChoreography(it),
      }));
    }
  } catch (err) {
    // Fallback to static registry parse
  }

  const indexPath = path.join(rootDir, "src", "registry", "index.ts");
  const code = fs.readFileSync(indexPath, "utf8");
  const items = [];
  const itemMatches =
    code.match(/name:\s*"([^"]+)"[\s\S]*?category:\s*"([^"]+)"[\s\S]*?defaultTheme:\s*"([^"]+)"/g) || [];

  for (const m of itemMatches) {
    const nameMatch = m.match(/name:\s*"([^"]+)"/);
    const catMatch = m.match(/category:\s*"([^"]+)"/);
    const themeMatch = m.match(/defaultTheme:\s*"([^"]+)"/);
    const choreoMatch = m.match(/previewChoreography:\s*"([^"]+)"/);
    const spanMatch = m.match(/featuredSpan:\s*"([^"]+)"/);
    if (nameMatch) {
      const name = nameMatch[1];
      const category = catMatch ? catMatch[1] : "heroes";
      const defaultTheme = themeMatch ? themeMatch[1] : "obsidian";
      const it = { name, category, defaultTheme };
      items.push({
        name,
        title: name,
        category,
        defaultTheme,
        featuredSpan: spanMatch ? spanMatch[1] : "half",
        engines: name.includes("shader") || name.includes("a24") ? ["three"] : ["motion"],
        previewChoreography: choreoMatch ? choreoMatch[1] : inferChoreography(it),
      });
    }
  }
  return items;
}

function inferChoreography(item) {
  if (item.previewChoreography) return item.previewChoreography;
  const name = item.name.toLowerCase();
  if (name === "a24-heroe-01" || name.includes("disc") || name.includes("music-hero")) {
    return "drag-carousel";
  }
  if (name === "hero-parallax-showcase-01" || name === "bento-card-stack-01") {
    return "scroll-scrub";
  }
  if (
    (item.engines && item.engines.includes("three")) ||
    item.category === "headers" ||
    item.category === "cta" ||
    name.includes("shader") ||
    name.includes("kinetic") ||
    name.includes("editorial")
  ) {
    return "hover-orbit";
  }
  return "hover-cards";
}

// ============================================================================
// PASS 1: HIGH-DPI RETINA "MONEY SHOT" THUMBNAIL (deviceScaleFactor: 2)
// ============================================================================
async function recordPass1RetinaPoster(browser, item, sectionDir) {
  const posterPath = path.join(sectionDir, "poster.webp");
  const slug = item.name;
  const choreo = item.previewChoreography;
  const theme = item.defaultTheme || "obsidian";
  const isResource = item.itemType === "resource";
  const zoom = item.defaultZoom || (isResource ? 1.25 : 1);

  console.log(`  📸 [Pass 1] Staging 2x Retina Money Shot (${choreo}, theme: ${theme}, type: ${item.itemType || "scene"})...`);

  const isHeavyWebGL = item.engines && item.engines.includes("three");
  const viewport = isResource ? { width: 900, height: 560 } : { width: 1920, height: 1080 };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: isHeavyWebGL ? 1 : 2,
  });

  const page = await context.newPage();
  const url = `${baseUrl}/view/${slug}?theme=${theme}${isResource ? `&zoom=${zoom}` : ""}`;

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });

    // Wait for fonts & image decoding with 2.5s safety timeout
    await page.evaluate(async () => {
      const waitFonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
      const waitImgs = Promise.all(
        Array.from(document.querySelectorAll("img")).map((img) =>
          img.complete ? Promise.resolve() : img.decode().catch(() => {})
        )
      );
      await Promise.race([
        Promise.all([waitFonts, waitImgs]),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    });

    // Allow GSAP SplitText, Motion entrance springs, and WebGL shaders to settle
    await page.waitForTimeout(1300);

    // Stage the "Hero Pose"
    if (isResource) {
      await page.mouse.move(450, 280, { steps: 10 });
      await page.waitForTimeout(400);
    } else if (choreo === "drag-carousel") {
      // Smoothly glide mouse directly over the center active disc (960, 490) to bloom the scribble ribbon
      await page.mouse.move(960, 490, { steps: 20 });
      await page.waitForTimeout(700);
    } else if (choreo === "hover-orbit") {
      // Glide mouse across center focal canvas (960, 540 -> 1120, 440) and hold 300ms
      await page.mouse.move(960, 540);
      await page.waitForTimeout(100);
      await page.mouse.move(1120, 440, { steps: 12 });
      await page.waitForTimeout(300);
    } else if (choreo === "scroll-scrub") {
      // Smoothly wheel-scroll 220px into pinned timeline so cards are dynamically staggered
      for (let i = 0; i < 6; i++) {
        await page.mouse.wheel(0, 40);
        await page.waitForTimeout(35);
      }
      await page.waitForTimeout(400);
    } else {
      // "hover-cards": Move mouse onto primary feature cell (680, 520) or across pixel mosaic
      if (slug.includes("footer-test")) {
        for (let x = 600; x <= 1300; x += 100) {
          await page.mouse.move(x, 920);
          await page.waitForTimeout(20);
        }
      } else {
        await page.mouse.move(680, 520, { steps: 8 });
      }
      await page.waitForTimeout(300);
    }

    // Capture Retina 2x screenshot
    await page.screenshot({
      path: posterPath,
      type: "webp",
      quality: 94,
    });
  } catch (err) {
    console.warn(`  ⚠️ Pass 1 error on ${slug}:`, err.message);
  } finally {
    await page.close();
    await context.close();
  }
}

// ============================================================================
// PASS 2: 60FPS CHOREOGRAPHED INTERACTION VIDEO (preview.webm)
// ============================================================================
async function recordPass2ChoreographyVideo(browser, item, sectionDir) {
  const finalVideoPath = path.join(sectionDir, "preview.webm");
  const slug = item.name;
  const choreo = item.previewChoreography;
  const theme = item.defaultTheme || "obsidian";
  const isResource = item.itemType === "resource";
  const zoom = item.defaultZoom || (isResource ? 1.25 : 1);

  console.log(`  🎬 [Pass 2] Recording 60fps interaction choreography (${choreo}, type: ${item.itemType || "scene"})...`);

  const url = `${baseUrl}/view/${slug}?theme=${theme}${isResource ? `&zoom=${zoom}` : ""}`;

  // 1. Pre-warm the route in an unrecorded page to avoid Next dev cold-start compilation recording
  const warmupPage = await browser.newPage();
  try {
    await warmupPage.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    await warmupPage.evaluate(async () => {
      if (document.fonts) await document.fonts.ready.catch(() => {});
    });
    await warmupPage.waitForTimeout(200);
  } catch {}
  await warmupPage.close();

  const tempDir = path.join(sectionDir, "temp_rec");
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

  const viewport = isResource ? { width: 900, height: 560 } : { width: 1440, height: 810 };
  const videoSize = isResource ? { width: 900, height: 560 } : { width: 1280, height: 720 };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: tempDir,
      size: videoSize,
    },
  });

  // Hide cursor completely for pristine preview video (cursor overlay removed)
  await context.addInitScript(() => {
    const style = document.createElement("style");
    style.id = "__wui_hide_cursor";
    style.textContent = `* { cursor: none !important; }`;
    (document.head || document.documentElement).appendChild(style);
  });

  const recStartTime = Date.now();
  const page = await context.newPage();

  let trimOffset = 0;

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForSelector("#wui-preview-root", { timeout: 5000 }).catch(() => {});

    // Calculate exact navigation and hydration delay to trim off blank prelude
    const mountTime = Date.now();
    trimOffset = Math.max(0, (mountTime - recStartTime) / 1000 - 0.05);

    // Synthetic Choreography Script: 900x560 for resources, 1440x810 for scenes
    if (isResource) {
      await page.waitForTimeout(600);
      await page.mouse.move(300, 280);
      await page.waitForTimeout(100);
      await page.mouse.move(450, 280, { steps: 15 });
      await page.waitForTimeout(600);
      for (let i = 0; i < 24; i++) {
        const t = (i / 24) * Math.PI * 2;
        const x = 450 + Math.sin(t) * 90;
        const y = 280 + Math.cos(t) * 45;
        await page.mouse.move(x, y);
        await page.waitForTimeout(20);
      }
      await page.mouse.move(450, 280, { steps: 10 });
      await page.waitForTimeout(800);
      const clickable = await page.$("button, [data-cursor]");
      if (clickable) {
        const box = await clickable.boundingBox();
        if (box) {
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
          await page.waitForTimeout(400);
        }
      }
      await page.waitForTimeout(500);
    } else if (choreo === "drag-carousel") {
      // 1. Initial settle so all textures, shaders, and fonts are ready (prevents startup hitch)
      await page.waitForTimeout(1600);

      // 2. Smoothly glide cursor to center disc and bloom scribble ribbon
      await page.mouse.move(720, 395, { steps: 25 });
      await page.waitForTimeout(700);

      // 3. Gentle circular hover to showcase scribble ribbon and subtle tilt
      await page.mouse.move(755, 375, { steps: 20 });
      await page.waitForTimeout(250);
      await page.mouse.move(695, 415, { steps: 20 });
      await page.waitForTimeout(350);

      // 4. Move to right side to begin carousel drag
      await page.mouse.move(980, 400, { steps: 25 });
      await page.waitForTimeout(100);
      await page.mouse.down();
      await page.waitForTimeout(80);

      // Smooth sinusoidal interpolated drag over 45 frames (zero jumping or stepping)
      for (let i = 0; i < 45; i++) {
        const p = i / 45;
        const ease = Math.sin((p * Math.PI) / 2);
        const curX = 980 - ease * 440;
        await page.mouse.move(curX, 400);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
      await page.waitForTimeout(1200);

      // 5. Hover newly settled center disc to bloom scribble ribbon on new album
      await page.mouse.move(720, 395, { steps: 20 });
      await page.waitForTimeout(1200);
    } else if (choreo === "scroll-scrub") {
      // Smoothly wheel-scroll down 1600px over 45 frames, pause 350ms, scroll back up
      await page.mouse.move(720, 405, { steps: 4 });
      for (let i = 0; i < 24; i++) {
        await page.mouse.wheel(0, 65);
        await page.waitForTimeout(22);
      }
      await page.waitForTimeout(350);
      for (let i = 0; i < 24; i++) {
        await page.mouse.wheel(0, -65);
        await page.waitForTimeout(22);
      }
      await page.waitForTimeout(400);
    } else if (choreo === "hover-orbit") {
      // Smoothly trace a figure-8 orbit across viewport and primary CTA over 65 frames
      for (let i = 0; i < 36; i++) {
        const t = (i / 36) * Math.PI * 2;
        const x = 720 + Math.sin(t) * 280;
        const y = 405 + Math.sin(t * 2) * 120;
        await page.mouse.move(x, y);
        await page.waitForTimeout(25);
      }
      // Hover primary CTA button if visible
      const cta = await page.$("button, a[href*='blocks']");
      if (cta) {
        const box = await cta.boundingBox();
        if (box) {
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
          await page.waitForTimeout(300);
        }
      }
      await page.waitForTimeout(400);
    } else {
      // "hover-cards": Specialized choreography for aperture zoom and grid items
      if (slug === "image-zoom-on-hover") {
        // Allow entrance animation to unfold smoothly for 1.1s
        await page.waitForTimeout(1100);

        // Smoothly glide mouse across Card 1 (Monolith Slabs) to demonstrate aperture zoom & quickTo tracking
        await page.mouse.move(420, 380, { steps: 8 });
        await page.waitForTimeout(200);
        await page.mouse.move(720, 350, { steps: 12 });
        await page.waitForTimeout(250);
        await page.mouse.move(1020, 400, { steps: 12 });
        await page.waitForTimeout(300);

        // Smoothly glide down to Card 2 (Kinetic Viewport)
        await page.mouse.move(460, 650, { steps: 10 });
        await page.waitForTimeout(300);

        // Smoothly glide across to Card 3 (Spatial Geometry)
        await page.mouse.move(960, 650, { steps: 10 });
        await page.waitForTimeout(400);
      } else {
        await page.mouse.move(400, 360, { steps: 5 });
        await page.waitForTimeout(250);
        await page.mouse.move(720, 360, { steps: 5 });
        await page.waitForTimeout(250);
        await page.mouse.move(1040, 360, { steps: 5 });
        await page.waitForTimeout(250);

        const toggle = await page.$('button[role="switch"], [data-billing-toggle], [data-tab]');
        if (toggle) {
          const box = await toggle.boundingBox();
          if (box) {
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
            await page.waitForTimeout(100);
            await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
            await page.waitForTimeout(400);
          }
        }

        if (slug.includes("footer-test")) {
          for (let x = 200; x <= 1240; x += 80) {
            await page.mouse.move(x, 680);
            await page.waitForTimeout(18);
          }
        }
        await page.waitForTimeout(400);
      }
    }

    await page.waitForTimeout(400);
    const videoObj = page.video();
    await page.close();

    if (videoObj) {
      const generatedPath = await videoObj.path();
      const rawTempPath = path.join(sectionDir, "preview_raw.webm");
      if (fs.existsSync(generatedPath)) {
        if (fs.existsSync(rawTempPath)) fs.unlinkSync(rawTempPath);
        fs.renameSync(generatedPath, rawTempPath);

        // Compress with FFmpeg VP9 (resolve system or playwright binary with 60fps CFR) and trim any blank navigation prelude
        const pwFfmpeg = path.join(process.env.LOCALAPPDATA || "", "ms-playwright", "ffmpeg-1013", "ffmpeg-win64.exe");
        const ffmpegBin = fs.existsSync(pwFfmpeg) ? `"${pwFfmpeg}"` : "ffmpeg";
        const trimParam = trimOffset > 0.08 ? `-ss ${trimOffset.toFixed(2)}` : "";
        try {
          execSync(
            `${ffmpegBin} -y -i "${rawTempPath}" ${trimParam} -r 60 -c:v libvpx-vp9 -b:v 1400k -crf 26 -an "${finalVideoPath}"`,
            { stdio: "ignore" }
          );
          if (fs.existsSync(rawTempPath)) fs.unlinkSync(rawTempPath);
        } catch {
          if (fs.existsSync(rawTempPath) && !fs.existsSync(finalVideoPath)) {
            fs.renameSync(rawTempPath, finalVideoPath);
          }
        }
      }
    }
  } catch (err) {
    console.warn(`  ⚠️ Pass 2 error on ${slug}:`, err.message);
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
    await context.close();
  }
}

async function recordSection(browser, item, index, total) {
  const slug = item.name;
  const sectionDir = path.join(previewsRootDir, slug);
  if (!fs.existsSync(sectionDir)) {
    fs.mkdirSync(sectionDir, { recursive: true });
  }

  const posterPath = path.join(sectionDir, "poster.webp");
  const videoPath = path.join(sectionDir, "preview.webm");

  const hasPoster = fs.existsSync(posterPath);
  const hasVideo = fs.existsSync(videoPath);

  if (onlyMissing && hasPoster && (posterOnly || hasVideo)) {
    console.log(`[${index + 1}/${total}] ⏩ Skipping ${slug} (already recorded)`);
    return;
  }

  console.log(`\n============================================================`);
  console.log(`[${index + 1}/${total}] 🎯 Processing: ${slug} (${item.title})`);
  console.log(`============================================================`);

  // Pass 1: Retina Poster Shot
  if (!onlyMissing || !hasPoster) {
    await recordPass1RetinaPoster(browser, item, sectionDir);
  }

  // Pass 2: 60fps Video Choreography
  if (!posterOnly) {
    if (!onlyMissing || !hasVideo) {
      // Keep flagship a24-heroe-01 if already high-fidelity unless forced
      if (slug === "a24-heroe-01" && hasVideo && !targetSlug) {
        console.log(`  ✨ [Pass 2] Preserving existing high-fidelity showcase video for a24-heroe-01`);
      } else {
        await recordPass2ChoreographyVideo(browser, item, sectionDir);
      }
    }
  }

  const pSize = fs.existsSync(posterPath)
    ? (fs.statSync(posterPath).size / 1024).toFixed(0) + " KB"
    : "missing";
  const vSize = fs.existsSync(videoPath)
    ? (fs.statSync(videoPath).size / 1024).toFixed(0) + " KB"
    : "skipped";

  console.log(`  ✅ Done ${slug} -> poster: ${pSize}, video: ${vSize}`);
}

async function main() {
  console.log("============================================================");
  console.log(" WUI TWO-PASS RETINA POSTER & VIDEO RECORDER");
  console.log("============================================================");
  console.log(`Base URL:     ${baseUrl}`);
  console.log(`Target:       ${targetSlug || "ALL SECTIONS"}`);
  console.log(`Poster Only:  ${posterOnly}`);
  console.log(`Only Missing: ${onlyMissing}`);
  console.log("============================================================\n");

  const items = await loadRegistryItems();
  let queue = items;

  if (targetSlug) {
    queue = items.filter((it) => it.name === targetSlug);
    if (queue.length === 0) {
      console.error(`❌ Error: Section "${targetSlug}" not found in registry!`);
      process.exit(1);
    }
  }

  const browser = await launchReaBrowser({
    headless: true,
    ...(fs.existsSync("C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe") ? { executablePath: "C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe" } : {}),
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--use-gl=angle",
      "--use-angle=d3d11",
      "--enable-gpu-rasterization",
      "--enable-zero-copy",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--no-sandbox",
    ],
  });

  try {
    for (let i = 0; i < queue.length; i++) {
      await recordSection(browser, queue[i], i, queue.length);
    }
    console.log("\n🎉 All previews processed successfully!");
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("❌ Recorder error:", err);
  process.exit(1);
});
