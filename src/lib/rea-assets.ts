import { WUI_CURATED_ASSETS, type LummiAsset } from "@/lib/lummi";

export type AssetKind = "image" | "svg-logo" | "3d-texture" | "font" | "brand-copy";
export type CloneRisk = "high" | "medium" | "low";
export type ReplacementTier =
  | "local-procedural"
  | "lummi-match"
  | "ai-brief"
  | "keep-mechanic";

export interface AssetManifestSlot {
  id: string;
  kind: AssetKind;
  originalRef: string;
  label: string;
  dimensions?: string;
  aspectRatio?: string;
  cloneRisk: CloneRisk;
  tier: ReplacementTier;
  replacementValue: string;
  aiBrief?: string;
  notes?: string;
}

export interface AssetManifest {
  slug: string;
  generatedAt: string;
  targetNiche: string;
  overallCloneRisk: CloneRisk;
  slots: AssetManifestSlot[];
  fontMap: { original: string; wuiReplacement: string; reason: string }[];
}

export interface LocalStudioPack {
  id: string;
  label: string;
  archetype: string;
  aspect: string;
  url: string;
}

export const LOCAL_WUI_STUDIO_ASSETS: LocalStudioPack[] = [
  { id: "local-arch-01", label: "Concrete Pavilion 01", archetype: "brutalist-arch", aspect: "16:10", url: "/art/sticky-cards/card_1.jpg" },
  { id: "local-arch-02", label: "Tactile Glass Material 02", archetype: "spatial-3d", aspect: "16:10", url: "/art/sticky-cards/card_2.jpg" },
  { id: "local-arch-03", label: "Precision Optics 03", archetype: "cyber-hardware", aspect: "16:10", url: "/art/sticky-cards/card_3.jpg" },
  { id: "local-arch-04", label: "Skylight Atrium 04", archetype: "editorial-luxury", aspect: "16:10", url: "/art/sticky-cards/card_4.jpg" },
  { id: "local-edit-01", label: "Greyloom Editorial Hero", archetype: "editorial-luxury", aspect: "16:9", url: "/art/greyloom/hero.jpg" },
  { id: "local-edit-02", label: "Greyloom Architectural Study", archetype: "brutalist-arch", aspect: "4:3", url: "/art/greyloom/about.jpg" },
  { id: "local-sculpt-01", label: "Bezier Sculpture 01", archetype: "spatial-3d", aspect: "4:5", url: "/art/hero-01.webp" },
  { id: "local-sculpt-02", label: "Fluted Glass Monolith 02", archetype: "spatial-3d", aspect: "4:5", url: "/art/hero-02.webp" },
  { id: "local-sculpt-03", label: "Kinetic Type Totem 03", archetype: "editorial-luxury", aspect: "4:5", url: "/art/hero-03.webp" },
  { id: "local-sculpt-04", label: "Topographic Silk 04", archetype: "spatial-3d", aspect: "4:5", url: "/art/hero-04.webp" },
  { id: "local-wardrobe-01", label: "Flight Bomber Cutout (Transparent)", archetype: "procedural-3d", aspect: "3:4", url: "/art/wardrobe/garment-01.png" },
  { id: "local-wardrobe-02", label: "Cable Knit Cutout (Transparent)", archetype: "procedural-3d", aspect: "3:4", url: "/art/wardrobe/garment-02.png" },
];

const PROPRIETARY_FONT_MAP: Record<string, { replacement: string; reason: string }> = {
  "pp neue montreal": { replacement: "Geist", reason: "Clean neo-grotesque parity, locally bundled via next/font" },
  "neue montreal": { replacement: "Geist", reason: "Clean neo-grotesque parity, zero external license" },
  "neue haas": { replacement: "Geist", reason: "Swiss grotesque metrics parity" },
  "gt america": { replacement: "Bricolage Grotesque", reason: "Expressive editorial display sans, locally bundled" },
  "founders grotesk": { replacement: "Bricolage Grotesque", reason: "Tight display neo-grotesque parity" },
  "sohne": { replacement: "Geist", reason: "Clean UI/editorial sans parity" },
  "suisse": { replacement: "Geist", reason: "High-precision Swiss sans parity" },
  "canela": { replacement: "Instrument Serif", reason: "High-contrast editorial display serif, locally bundled" },
  "editorial new": { replacement: "Instrument Serif", reason: "Signature italic editorial serif parity" },
  "pp editorial": { replacement: "Instrument Serif", reason: "Editorial serif parity, zero license cost" },
  "garamond": { replacement: "Cormorant Garamond", reason: "Classic book serif, locally bundled" },
  "druk": { replacement: "Clash Display", reason: "Bold condensed impact display parity" },
};

export function inferAspectLabel(width = 0, height = 0): string {
  if (!width || !height) return "16:10";
  const r = width / height;
  if (r > 1.9) return "21:9";
  if (r > 1.45) return "16:9";
  if (r > 1.15) return "4:3";
  if (r > 0.85) return "1:1";
  return "3:4";
}

export function mapReferenceFont(fontFamily: string): {
  original: string;
  wuiReplacement: string;
  reason: string;
} {
  const clean = fontFamily.replace(/['"]/g, "").trim();
  const lower = clean.toLowerCase();
  for (const [needle, entry] of Object.entries(PROPRIETARY_FONT_MAP)) {
    if (lower.includes(needle)) {
      return { original: clean, wuiReplacement: entry.replacement, reason: entry.reason };
    }
  }
  if (/serif|garamond|playfair|didot|bodoni/i.test(lower)) {
    return { original: clean, wuiReplacement: "Instrument Serif", reason: "Locally bundled WUI editorial serif" };
  }
  if (/mono|code|courier/i.test(lower)) {
    return { original: clean, wuiReplacement: "Geist Mono", reason: "Locally bundled WUI monospace (code only)" };
  }
  return { original: clean, wuiReplacement: "Bricolage Grotesque / Geist", reason: "Zero-fallback locally bundled WUI sans pair" };
}

export function getDeduplicatedLummiAssets(): LummiAsset[] {
  const seen = new Set<string>();
  return WUI_CURATED_ASSETS.filter((asset) => {
    if (seen.has(asset.url)) return false;
    seen.add(asset.url);
    return true;
  });
}

export function buildAssetManifestFromCapture(
  slug: string,
  capture: any,
  targetNiche = "WUI Architectural Digital Studio"
): AssetManifest {
  const slots: AssetManifestSlot[] = [];
  const lummiPool = getDeduplicatedLummiAssets();

  // 1. Images from DOM capture OR Full-Site Mirror network-map.json assets
  const domImgs: { src: string; alt?: string; width?: number; height?: number; isTexture?: boolean }[] =
    capture?.desktop?.images || capture?.images || [];
  const mirrorImgs: { src: string; alt?: string; width?: number; height?: number; isTexture?: boolean }[] = [];
  if (capture?.assets && typeof capture.assets === "object" && !Array.isArray(capture.assets)) {
    for (const [assetUrl, info] of Object.entries<any>(capture.assets)) {
      const ct = String(info?.contentType || "").toLowerCase();
      if (ct.startsWith("image/") || /\.(png|jpe?g|webp|avif|hdr|exr|ktx2|glb|gltf)(\?|$)/i.test(assetUrl)) {
        const baseName = assetUrl.split("/").pop()?.split("?")[0] || assetUrl;
        mirrorImgs.push({
          src: assetUrl,
          alt: baseName,
          isTexture: /tex|texture|env|matcap|hdr|exr|glb|gltf|\.png/i.test(assetUrl),
        });
      }
    }
  }
  const imgs = domImgs.length > 0 ? domImgs : mirrorImgs;

  imgs.slice(0, 12).forEach((img, idx) => {
    const aspect = inferAspectLabel(img.width, img.height);
    const localPick = LOCAL_WUI_STUDIO_ASSETS[idx % LOCAL_WUI_STUDIO_ASSETS.length];
    const lummiPick =
      lummiPool.find((a) => a.aspectRatio === aspect) ||
      lummiPool[idx % lummiPool.length];
    const isCutout = Boolean(img.isTexture) || /\.png(\?|$)/i.test(img.src);

    slots.push({
      id: `img-${idx + 1}`,
      kind: isCutout ? "3d-texture" : "image",
      originalRef: img.src,
      label: img.alt?.trim() || `Reference Media #${idx + 1}`,
      dimensions: img.width && img.height ? `${img.width}×${img.height}` : undefined,
      aspectRatio: aspect,
      cloneRisk: "high",
      tier: isCutout ? "local-procedural" : "lummi-match",
      replacementValue: isCutout ? localPick.url : lummiPick.url,
      aiBrief: `Editorial studio visual for "${targetNiche}", aspect ${aspect}, clean architectural lighting, zero brand logos or text, cohesive with WUI obsidian/stone palette.`,
      notes: isCutout
        ? "Transparent cutout or 3D texture — prefer procedural Canvas/GLSL or local cutout PNG."
        : "Replace reference photo with archetype-matched editorial visual.",
    });
  });

  // 2. Inline SVG brand marks / illustrations
  const svgs: { id?: string; className?: string; width?: number; height?: number }[] =
    capture?.desktop?.svgs || [];
  const brandSvgs = svgs.filter((s) => (s.width || 0) >= 36 && (s.height || 0) >= 20).slice(0, 4);
  brandSvgs.forEach((svg, idx) => {
    slots.push({
      id: `svg-${idx + 1}`,
      kind: "svg-logo",
      originalRef: svg.id ? `#${svg.id}` : svg.className || `Inline SVG #${idx + 1}`,
      label: `Vector Graphic / Logo #${idx + 1}`,
      dimensions: svg.width && svg.height ? `${svg.width}×${svg.height}` : undefined,
      cloneRisk: "high",
      tier: "local-procedural",
      replacementValue: "Replace with original WUI geometric SVG mark or Lucide icon",
      notes: "Never copy third-party brand wordmarks or custom copyrighted emblems verbatim.",
    });
  });

  // 3. Brand Copy & Headline slots
  const headlines = (capture?.desktop?.typography || [])
    .filter((t: any) => ["h1", "h2", "h3"].includes(t.tag) && t.text)
    .slice(0, 4);
  headlines.forEach((h: any, idx: number) => {
    slots.push({
      id: `copy-${idx + 1}`,
      kind: "brand-copy",
      originalRef: h.text,
      label: `<${h.tag}> Headline Copy #${idx + 1}`,
      cloneRisk: "medium",
      tier: "local-procedural",
      replacementValue: `Rewrite in "${targetNiche}" voice matching ${h.text.split(/\s+/).length}-word cadence`,
      notes: `Preserve word count and line breaks (${h.fontSize}, weight ${h.fontWeight}).`,
    });
  });

  // 4. Font de-cloning map
  const rawFonts: string[] = Array.from(
    new Set(
      [
        ...(capture?.desktop?.fonts || []),
        ...(capture?.desktop?.typography || []).map((t: any) => t.fontFamily),
      ].filter(Boolean)
    )
  ).slice(0, 6);

  const fontMap = rawFonts.map(mapReferenceFont);

  const overallCloneRisk: CloneRisk = slots.some((s) => s.cloneRisk === "high")
    ? "high"
    : slots.some((s) => s.cloneRisk === "medium")
    ? "medium"
    : "low";

  return {
    slug,
    generatedAt: new Date().toISOString(),
    targetNiche,
    overallCloneRisk,
    slots,
    fontMap,
  };
}
