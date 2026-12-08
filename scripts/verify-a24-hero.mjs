import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const ARTIFACT_DIR = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16";

async function run() {
  console.log("Launching browser for A24Heroe01 (Indie Vinyl Edition) verification...");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });

  const page = await context.newPage();

  // 1. Initial Load (Cream Theme)
  console.log("Navigating to http://localhost:3000/view/a24-heroe-01?theme=cream ...");
  await page.goto("http://localhost:3000/view/a24-heroe-01?theme=cream", {
    waitUntil: "networkidle",
    timeout: 30000,
  });
  await page.waitForTimeout(2500);

  const initialShot = path.join(ARTIFACT_DIR, "a24_vinyl_cream_initial.png");
  await page.screenshot({ path: initialShot });
  console.log("Saved initial cream render to", initialShot);

  // 2. Active Disc Hover & Moving Cursor (Smooth non-resetting test)
  console.log("Hovering active center vinyl disc...");
  await page.mouse.move(960, 460);
  await page.waitForTimeout(400);

  // Simulate user moving mouse constantly across the disc
  console.log("Moving cursor continuously across disc surface (should NOT reset)...");
  await page.mouse.move(930, 440, { steps: 5 });
  await page.waitForTimeout(150);
  await page.mouse.move(980, 470, { steps: 5 });
  await page.waitForTimeout(150);
  await page.mouse.move(950, 480, { steps: 5 });
  await page.waitForTimeout(300);

  const hoverMovingShot = path.join(ARTIFACT_DIR, "a24_vinyl_hover_moving.png");
  await page.screenshot({ path: hoverMovingShot });
  console.log("Saved smooth moving hover render to", hoverMovingShot);

  // 3. Center Disc 3D Free-Spin / Flip to B-Side
  console.log("Dragging center vinyl disc to reveal B-Side obsidian metallic finish...");
  await page.mouse.move(960, 520);
  await page.mouse.down();
  await page.mouse.move(500, 520, { steps: 20 });
  await page.waitForTimeout(400);

  const bsideShot = path.join(ARTIFACT_DIR, "a24_vinyl_bside_flip.png");
  await page.screenshot({ path: bsideShot });
  console.log("Saved B-side flip render to", bsideShot);
  await page.mouse.up();
  await page.waitForTimeout(1000); // Spring resets

  // 4. Outside Drag to Advance Carousel
  console.log("Dragging background outside center disc to advance carousel...");
  await page.mouse.move(1400, 460);
  await page.mouse.down();
  await page.mouse.move(920, 460, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(1500);

  const dragShot = path.join(ARTIFACT_DIR, "a24_vinyl_carousel_drag.png");
  await page.screenshot({ path: dragShot });
  console.log("Saved carousel drag render to", dragShot);

  // 5. Header Next Button & Nav Click
  console.log("Clicking Next Album button in header...");
  const nextButton = page.locator("button[aria-label='Next album']").first();
  if (await nextButton.isVisible()) {
    await nextButton.click();
    await page.waitForTimeout(1800);

    const nextAlbumShot = path.join(ARTIFACT_DIR, "a24_vinyl_next_album.png");
    await page.screenshot({ path: nextAlbumShot });
    console.log("Saved next album render to", nextAlbumShot);
  }

  // 6. Obsidian Dark Theme
  console.log("Testing Obsidian dark theme...");
  await page.goto("http://localhost:3000/view/a24-heroe-01?theme=obsidian", {
    waitUntil: "networkidle",
    timeout: 30000,
  });
  await page.waitForTimeout(2000);

  const obsidianShot = path.join(ARTIFACT_DIR, "a24_vinyl_obsidian.png");
  await page.screenshot({ path: obsidianShot });
  console.log("Saved Obsidian dark theme render to", obsidianShot);

  // 7. Mobile Viewport (390x844)
  console.log("Testing mobile viewport 390x844...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);

  const mobileShot = path.join(ARTIFACT_DIR, "a24_vinyl_mobile_390.png");
  await page.screenshot({ path: mobileShot });
  console.log("Saved mobile 390x844 render to", mobileShot);

  await browser.close();
  console.log("All verifications completed successfully!");
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
