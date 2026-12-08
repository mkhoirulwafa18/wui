import { chromium } from "playwright";
import fs from "fs";
import path from "path";

const OUT_DIR = path.resolve("public/references/covers");
const ARTIFACT_DIR = "C:/Users/user/.gemini/antigravity/brain/1061e08c-c41a-4f82-98a9-08d05912df16";

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

async function downloadFile(url, destPath) {
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  fs.writeFileSync(destPath, Buffer.from(buffer));
  console.log(`Saved ${destPath} (${buffer.byteLength} bytes)`);
}

async function run() {
  console.log("Starting album cover download...");
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // 1. Menari Dengan Bayangan (Apple Music 1200x1200bb)
  const menariUrl = "https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/2a/da/57/2ada5765-472f-3193-11a3-861db06da99d/cover.jpg/1200x1200bb.jpg";
  await downloadFile(menariUrl, path.join(OUT_DIR, "menari-dengan-bayangan.jpg"));
  await downloadFile(menariUrl, path.join(ARTIFACT_DIR, "ref_cover_menari_dengan_bayangan.jpg"));

  // 2. Selamat Datang di Ujung Dunia (Apple Music 1200x1200bb)
  const lombaUrl = "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/0e/70/11/0e701150-3cd4-72af-825d-315555ca7fc5/cover.jpg/1200x1200bb.jpg";
  await downloadFile(lombaUrl, path.join(OUT_DIR, "selamat-datang-di-ujung-dunia.jpg"));
  await downloadFile(lombaUrl, path.join(ARTIFACT_DIR, "ref_cover_selamat_datang_di_ujung_dunia.jpg"));

  // 3. Membangun & Menghancurkan (from Wikipedia page)
  console.log("Scraping Membangun & Menghancurkan cover from Wikipedia...");
  await page.goto("https://id.wikipedia.org/wiki/Membangun_%26_Menghancurkan", { waitUntil: "domcontentloaded" });
  const feastImgSrc = await page.locator(".infobox-image img, .infobox img").first().getAttribute("src");
  if (feastImgSrc) {
    const fullImgUrl = feastImgSrc.startsWith("//") ? "https:" + feastImgSrc : feastImgSrc;
    console.log("Feast Membangun img:", fullImgUrl);
    await downloadFile(fullImgUrl, path.join(OUT_DIR, "membangun-dan-menghancurkan.png"));
    await downloadFile(fullImgUrl, path.join(ARTIFACT_DIR, "ref_cover_membangun_dan_menghancurkan.png"));
  }

  // 4. Lagipula Hidup Akan Berakhir (from Wikipedia page)
  console.log("Scraping Lagipula Hidup Akan Berakhir cover from Wikipedia...");
  await page.goto("https://id.wikipedia.org/wiki/Lagipula_Hidup_Akan_Berakhir", { waitUntil: "domcontentloaded" });
  const lhSrc = await page.locator(".infobox-image img, .infobox img").first().getAttribute("src");
  if (lhSrc) {
    const fullImgUrl = lhSrc.startsWith("//") ? "https:" + lhSrc : lhSrc;
    console.log("Lagipula Hidup Akan Berakhir img:", fullImgUrl);
    await downloadFile(fullImgUrl, path.join(OUT_DIR, "lagipula-hidup-akan-berakhir.jpg"));
    await downloadFile(fullImgUrl, path.join(ARTIFACT_DIR, "ref_cover_lagipula_hidup_akan_berakhir.jpg"));
  }

  // 5. Multiverses (from Wikipedia page)
  console.log("Scraping Multiverses cover from Wikipedia...");
  await page.goto("https://id.wikipedia.org/wiki/Multiverses", { waitUntil: "domcontentloaded" });
  const multiSrc = await page.locator(".infobox-image img, .infobox img").first().getAttribute("src");
  if (multiSrc) {
    const fullImgUrl = multiSrc.startsWith("//") ? "https:" + multiSrc : multiSrc;
    console.log("Multiverses img:", fullImgUrl);
    await downloadFile(fullImgUrl, path.join(OUT_DIR, "multiverses.jpg"));
    await downloadFile(fullImgUrl, path.join(ARTIFACT_DIR, "ref_cover_multiverses.jpg"));
  }

  // 6. Abdi Lara Insani (from Wikipedia page)
  console.log("Scraping Abdi Lara Insani cover from Wikipedia...");
  await page.goto("https://id.wikipedia.org/wiki/Abdi_Lara_Insani", { waitUntil: "domcontentloaded" });
  const abdiSrc = await page.locator(".infobox-image img, .infobox img").first().getAttribute("src");
  if (abdiSrc) {
    const fullImgUrl = abdiSrc.startsWith("//") ? "https:" + abdiSrc : abdiSrc;
    console.log("Abdi Lara Insani img:", fullImgUrl);
    await downloadFile(fullImgUrl, path.join(OUT_DIR, "abdi-lara-insani.jpg"));
    await downloadFile(fullImgUrl, path.join(ARTIFACT_DIR, "ref_cover_abdi_lara_insani.jpg"));
  }

  await browser.close();
  console.log("Download complete!");
}

run().catch(err => {
  console.error("Error downloading covers:", err);
  process.exit(1);
});
