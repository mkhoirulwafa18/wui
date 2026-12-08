import { chromium } from "playwright";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  console.log("Navigating to cream theme...");
  await page.goto("http://localhost:3000/view/a24-heroe-01?theme=cream", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(4000);

  // 1. Test Hovering ON the active center disc to trigger the scribble loop!
  console.log("Hovering ON active center disc to trigger animated scribble ribbon...");
  await page.mouse.move(1020, 520, { steps: 10 });
  await page.waitForTimeout(600); // Allow scribble to enter and animate

  const scribblePath = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16/a24_scribble_hover.png";
  await page.screenshot({ path: scribblePath, fullPage: false });
  console.log(`Saved scribble hover screenshot to ${scribblePath}`);

  // 2. Test 3D Disc Free Spin: flip center disc to show smoother dark obsidian back and soft anisotropic swirl
  console.log("Dragging ON center disc to flip 180 degrees and inspect smoother back face...");
  await page.mouse.move(1020, 520);
  await page.mouse.down();
  await page.mouse.move(480, 480, { steps: 20 });
  await page.waitForTimeout(300);

  const backSmoothPath = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16/a24_back_disc_smooth_swirl.png";
  await page.screenshot({ path: backSmoothPath, fullPage: false });
  console.log(`Saved smoother back disc swirl screenshot to ${backSmoothPath}`);

  // Release disc spin and wait for smooth spring return
  await page.mouse.up();
  await page.waitForTimeout(1400);

  // 3. Test Fluid, Feather-Light Carousel Dragging:
  console.log("Dragging OUTSIDE discs in upper canvas area (y=260) with direct 1:1 tracking...");
  await page.mouse.move(1200, 260);
  await page.mouse.down();
  await page.mouse.move(700, 260, { steps: 15 });
  await page.waitForTimeout(100);

  const fluidDragPath = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16/a24_carousel_fluid_drag.png";
  await page.screenshot({ path: fluidDragPath, fullPage: false });
  console.log(`Saved fluid drag screenshot to ${fluidDragPath}`);

  // Release drag and let snap settle
  await page.mouse.up();
  await page.waitForTimeout(1200);

  const settledPath = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16/a24_carousel_settled2.png";
  await page.screenshot({ path: settledPath, fullPage: false });
  console.log(`Saved settled screenshot to ${settledPath}`);

  await browser.close();
  console.log("Done all verifications successfully!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
