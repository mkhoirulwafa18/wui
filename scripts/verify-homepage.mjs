import { chromium } from "playwright";

async function verifyHomepage() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();

  console.log("Navigating to http://localhost:3000/ ...");
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  // 1. Hero top fold
  await page.screenshot({
    path: "public/previews/verification-homepage-hero.png",
    fullPage: false,
  });
  console.log("Captured verification-homepage-hero.png");

  // 2. Scroll to Osmo Toolkit Fan
  const fanSection = page.locator("#osmo-toolkit");
  if (await fanSection.count() > 0) {
    await fanSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: "public/previews/verification-homepage-fan.png",
      fullPage: false,
    });
    console.log("Captured verification-homepage-fan.png");
  }

  // 3. Scroll to Pro Scene Recipes
  const recipesSection = page.locator("#scene-recipes");
  if (await recipesSection.count() > 0) {
    await recipesSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: "public/previews/verification-homepage-recipes.png",
      fullPage: false,
    });
    console.log("Captured verification-homepage-recipes.png");
  }

  // 4. Scroll to Pricing
  const pricingSection = page.locator("#all-access");
  if (await pricingSection.count() > 0) {
    await pricingSection.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: "public/previews/verification-homepage-pricing.png",
      fullPage: false,
    });
    console.log("Captured verification-homepage-pricing.png");
  }

  // 5. Full page
  await page.screenshot({
    path: "public/previews/verification-homepage-full.png",
    fullPage: true,
  });
  console.log("Captured verification-homepage-full.png");

  await browser.close();
  console.log("Done verification!");
}

verifyHomepage().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
