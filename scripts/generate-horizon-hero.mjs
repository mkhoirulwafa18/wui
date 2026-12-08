import fs from "fs";
import path from "path";
import { chromium } from "playwright";
import sharp from "sharp";

const OUTPUT_DIR = path.resolve(process.cwd(), "public/art/hero-horizon");
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

async function generateLayers() {
  console.log("🎨 [generate-horizon-hero] Launching browser to render painterly layers...");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 2,
  });

  // 1. Generate Left Cloud Layer (Transparent)
  console.log("  ☁️ Rendering cloud-layer-left...");
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { width: 1920px; height: 1080px; background: transparent; overflow: hidden; }
          svg { width: 100%; height: 100%; }
        </style>
      </head>
      <body>
        <svg viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="cloudGlowL" cx="380" cy="540" r="420" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.82" />
              <stop offset="45%" stop-color="#FBF9F2" stop-opacity="0.55" />
              <stop offset="75%" stop-color="#E7EEF4" stop-opacity="0.25" />
              <stop offset="100%" stop-color="#D7E6F0" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="cloudWarmL" cx="420" cy="500" r="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF8E7" stop-opacity="0.75" />
              <stop offset="60%" stop-color="#FDF4DC" stop-opacity="0.35" />
              <stop offset="100%" stop-color="#FDF4DC" stop-opacity="0" />
            </radialGradient>
            <filter id="softBlurL" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="16" />
            </filter>
          </defs>
          <g filter="url(#softBlurL)">
            <ellipse cx="320" cy="540" rx="340" ry="140" fill="url(#cloudGlowL)" />
            <ellipse cx="440" cy="510" rx="280" ry="160" fill="url(#cloudWarmL)" />
            <circle cx="280" cy="490" r="160" fill="url(#cloudGlowL)" />
            <circle cx="520" cy="530" r="140" fill="url(#cloudWarmL)" />
            <ellipse cx="220" cy="560" rx="200" ry="90" fill="url(#cloudGlowL)" />
          </g>
        </svg>
      </body>
    </html>
  `);

  const leftCloudPng = path.join(OUTPUT_DIR, "cloud-layer-left.png");
  await page.screenshot({ path: leftCloudPng, omitBackground: true });
  await sharp(leftCloudPng)
    .webp({ quality: 90, alphaQuality: 90 })
    .toFile(path.join(OUTPUT_DIR, "cloud-layer-left.webp"));
  if (fs.existsSync(leftCloudPng)) fs.unlinkSync(leftCloudPng);

  // 2. Generate Right Cloud Layer (Transparent)
  console.log("  ☁️ Rendering cloud-layer-right...");
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { width: 1920px; height: 1080px; background: transparent; overflow: hidden; }
          svg { width: 100%; height: 100%; }
        </style>
      </head>
      <body>
        <svg viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="cloudGlowR" cx="1520" cy="550" r="440" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85" />
              <stop offset="40%" stop-color="#FFF9ED" stop-opacity="0.6" />
              <stop offset="70%" stop-color="#E8EEF3" stop-opacity="0.25" />
              <stop offset="100%" stop-color="#D7E6F0" stop-opacity="0" />
            </radialGradient>
            <radialGradient id="cloudWarmR" cx="1460" cy="520" r="300" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF5DE" stop-opacity="0.8" />
              <stop offset="55%" stop-color="#FDF0D0" stop-opacity="0.4" />
              <stop offset="100%" stop-color="#FDF0D0" stop-opacity="0" />
            </radialGradient>
            <filter id="softBlurR" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="18" />
            </filter>
          </defs>
          <g filter="url(#softBlurR)">
            <ellipse cx="1540" cy="560" rx="360" ry="150" fill="url(#cloudGlowR)" />
            <circle cx="1420" cy="510" r="180" fill="url(#cloudWarmR)" />
            <circle cx="1620" cy="520" r="170" fill="url(#cloudGlowR)" />
            <ellipse cx="1740" cy="570" rx="220" ry="110" fill="url(#cloudWarmR)" />
          </g>
        </svg>
      </body>
    </html>
  `);

  const rightCloudPng = path.join(OUTPUT_DIR, "cloud-layer-right.png");
  await page.screenshot({ path: rightCloudPng, omitBackground: true });
  await sharp(rightCloudPng)
    .webp({ quality: 90, alphaQuality: 90 })
    .toFile(path.join(OUTPUT_DIR, "cloud-layer-right.webp"));
  if (fs.existsSync(rightCloudPng)) fs.unlinkSync(rightCloudPng);

  // 3. Generate Foreground Framing Trees & Hills (Transparent)
  console.log("  🌲 Rendering foreground-trees...");
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { width: 1920px; height: 1080px; background: transparent; overflow: hidden; }
          svg { width: 100%; height: 100%; }
        </style>
      </head>
      <body>
        <svg viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="hillGradL" x1="0" y1="900" x2="350" y2="1080" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#365C40" />
              <stop offset="100%" stop-color="#28442E" />
            </linearGradient>
            <linearGradient id="hillGradR" x1="1500" y1="900" x2="1920" y2="1080" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#3C6646" />
              <stop offset="100%" stop-color="#2A4832" />
            </linearGradient>
          </defs>

          {/* Left Foreground Pine Silhouettes */}
          <g opacity="0.95">
            {/* Left Pine 1 */}
            <path d="M50 780 L18 870 H82 Z" fill="#203825" />
            <path d="M50 830 L10 930 H90 Z" fill="#1C3220" />
            <path d="M50 880 L0 1000 H100 Z" fill="#182C1C" />
            {/* Left Pine 2 */}
            <path d="M120 820 L92 900 H148 Z" fill="#25402B" />
            <path d="M120 870 L82 960 H158 Z" fill="#203825" />
            <path d="M120 920 L70 1030 H170 Z" fill="#1C3220" />
            {/* Left Grassy Knoll */}
            <path d="M-50 1080 C 100 960, 260 970, 380 1080 Z" fill="url(#hillGradL)" />
          </g>

          {/* Right Foreground Pine Silhouettes */}
          <g opacity="0.95">
            {/* Right Pine 1 */}
            <path d="M1850 790 L1818 880 H1882 Z" fill="#223C27" />
            <path d="M1850 840 L1808 940 H1892 Z" fill="#1E3523" />
            <path d="M1850 890 L1798 1010 H1902 Z" fill="#1A2F1F" />
            {/* Right Pine 2 */}
            <path d="M1780 830 L1752 910 H1808 Z" fill="#26432D" />
            <path d="M1780 880 L1742 970 H1818 Z" fill="#223C27" />
            <path d="M1780 930 L1730 1040 H1830 Z" fill="#1E3523" />
            {/* Right Grassy Knoll */}
            <path d="M1540 1080 C 1660 970, 1820 960, 1970 1080 Z" fill="url(#hillGradR)" />
          </g>
        </svg>
      </body>
    </html>
  `);

  const fgPng = path.join(OUTPUT_DIR, "foreground-trees.png");
  await page.screenshot({ path: fgPng, omitBackground: true });
  await sharp(fgPng)
    .webp({ quality: 90, alphaQuality: 90 })
    .toFile(path.join(OUTPUT_DIR, "foreground-trees.webp"));
  if (fs.existsSync(fgPng)) fs.unlinkSync(fgPng);

  await browser.close();
  console.log("✅ [generate-horizon-hero] All hero horizon assets generated in public/art/hero-horizon/!");
}

generateLayers().catch((err) => {
  console.error("Error generating hero layers:", err);
  process.exit(1);
});
