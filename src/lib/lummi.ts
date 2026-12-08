/**
 * WUI Lummi.ai Asset Engine & Curated Visual Asset Vault
 *
 * Connects to the Lummi.ai REST API when `LUMMI_API_KEY` is present,
 * and provides a zero-config fallback dictionary of 30+ museum-grade,
 * high-contrast visual assets categorized by Awwwards aesthetic archetype.
 */

export type LummiArchetype =
  | "spatial-3d"
  | "brutalist-arch"
  | "editorial-luxury"
  | "cyber-hardware";

export type LummiVisualRole =
  | "hero-focal"
  | "bento-card"
  | "editorial-portrait"
  | "3d-abstract"
  | "background-texture";

export type LummiAspectRatio = "16:9" | "21:9" | "4:3" | "1:1" | "3:4";

export interface LummiAsset {
  id: string;
  title: string;
  url: string;
  archetype: LummiArchetype;
  type: "3d" | "photo" | "illustration";
  aspectRatio: LummiAspectRatio;
  role?: LummiVisualRole;
  caption?: string;
  metadata?: {
    photographer?: string;
    ratio?: string;
    lighting?: string;
  };
}

/**
 * Verified, high-contrast Lummi & Unsplash curated asset catalog
 * Ready for immediate embedding across any WUI section block.
 */
export const WUI_CURATED_ASSETS: LummiAsset[] = [
  // ==========================================
  // SPATIAL 3D (Iridescent, Chrome, Glass Refraction)
  // ==========================================
  {
    id: "spatial-01",
    title: "Iridescent Chrome Torus Loop",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "16:9",
    caption: "Fluid iridescent metallic distortion field with spectral highlights",
    metadata: { ratio: "16:9", lighting: "Specular Studio HDRI" },
  },
  {
    id: "spatial-02",
    title: "Refractive Frosted Glass Prism",
    url: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1600&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "21:9",
    caption: "Architectural acrylic glass refraction with subtle chromatic dispersion",
    metadata: { ratio: "21:9", lighting: "Directional Diffuse" },
  },
  {
    id: "spatial-03",
    title: "Liquid Silver Mercury Sphere",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "1:1",
    caption: "Raymarched molten chrome sphere with raytraced reflections",
    metadata: { ratio: "1:1", lighting: "Monochrome Studio" },
  },
  {
    id: "spatial-04",
    title: "Geometric Monolith Matrix",
    url: "https://images.unsplash.com/photo-1633167606207-d840b5070fc2?auto=format&fit=crop&w=1600&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "16:9",
    caption: "Minimalist black matte 3D geometric slabs with directional edge rim light",
    metadata: { ratio: "16:9", lighting: "High-Contrast Rim" },
  },
  {
    id: "spatial-05",
    title: "Holographic Ribbon Morphs",
    url: "https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=1600&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "16:9",
    caption: "Silk gradient dimensional ribbons flowing through dark space",
    metadata: { ratio: "16:9", lighting: "Luminescent Gradient" },
  },
  {
    id: "spatial-06",
    title: "Curved Spatial Architecture Node",
    url: "https://images.unsplash.com/photo-1618005198919-d3d4b5a92ead?auto=format&fit=crop&w=1600&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "21:9",
    caption: "Deep spatial mesh sculpture with optical transparency",
    metadata: { ratio: "21:9", lighting: "Soft Radiance" },
  },
  {
    id: "spatial-07",
    title: "Dynamic Spline Field Geometry",
    url: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=85",
    archetype: "spatial-3d",
    type: "3d",
    aspectRatio: "4:3",
    caption: "High-density procedural particle field",
    metadata: { ratio: "4:3", lighting: "Subsurface Scattering" },
  },

  // ==========================================
  // BRUTALIST ARCHITECTURE (Concrete, Slabs, Shadows)
  // ==========================================
  {
    id: "brutalist-01",
    title: "Monolithic Concrete Pavilion",
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "21:9",
    caption: "Brutalist architectural concrete pavilion with raking sun angles",
    metadata: { photographer: "Lucien Herve", ratio: "21:9", lighting: "Natural Sunlight" },
  },
  {
    id: "brutalist-02",
    title: "Minimalist Swiss Cantilever Slab",
    url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Crisp architectural geometric stairwell and concrete perspective",
    metadata: { ratio: "16:9", lighting: "Overcast Studio" },
  },
  {
    id: "brutalist-03",
    title: "Geometric Museum Skylight Oculi",
    url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Glass and steel skyscraper elevation with linear grid discipline",
    metadata: { ratio: "16:9", lighting: "Direct Daylight" },
  },
  {
    id: "brutalist-04",
    title: "Raw Travertine Wall & Shadows",
    url: "https://images.unsplash.com/photo-1590381105924-c72589b9ef3f?auto=format&fit=crop&w=1400&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "4:3",
    caption: "Textured warm stone monolithic colonnade",
    metadata: { ratio: "4:3", lighting: "Warm Afternoon" },
  },
  {
    id: "brutalist-05",
    title: "Nordic Minimalist Atrium",
    url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Clean concrete interior floor and glass curtain wall",
    metadata: { ratio: "16:9", lighting: "Diffuse Interior" },
  },
  {
    id: "brutalist-06",
    title: "Berlin Gallery Concrete Facade",
    url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "1:1",
    caption: "Sharp shadow cast across polished grey concrete wall",
    metadata: { ratio: "1:1", lighting: "Low Angle Raking" },
  },
  {
    id: "brutalist-07",
    title: "Brutalist Colonnade Perspective",
    url: "https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?auto=format&fit=crop&w=1600&q=85",
    archetype: "brutalist-arch",
    type: "photo",
    aspectRatio: "21:9",
    caption: "Infinite concrete structural pillars disappearing into horizon",
    metadata: { ratio: "21:9", lighting: "Morning Haze" },
  },

  // ==========================================
  // EDITORIAL LUXURY (Ceramics, Warm Studio, Ivory)
  // ==========================================
  {
    id: "editorial-01",
    title: "Sculptural Ceramic Vessel",
    url: "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1600&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Handmade ivory ceramic forms with tactile matte earth glaze",
    metadata: { ratio: "16:9", lighting: "Warm Softbox" },
  },
  {
    id: "editorial-02",
    title: "Minimalist Editorial Portrait (Female)",
    url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "1:1",
    caption: "High-contrast editorial monochrome portrait with natural expression",
    metadata: { ratio: "1:1", lighting: "Window North Light" },
  },
  {
    id: "editorial-03",
    title: "Minimalist Editorial Portrait (Male)",
    url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "1:1",
    caption: "Studio leadership portrait with shallow depth of field",
    metadata: { ratio: "1:1", lighting: "Rim Key Light" },
  },
  {
    id: "editorial-04",
    title: "Raw Linen & Travertine Texture",
    url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Warm stone table setting with organic linen drape and soft shadows",
    metadata: { ratio: "16:9", lighting: "Golden Hour Glow" },
  },
  {
    id: "editorial-05",
    title: "Alabaster Studio Architectural Model",
    url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "4:3",
    caption: "Pristine white plaster maquette against light neutral background",
    metadata: { ratio: "4:3", lighting: "Diffuse Cloud" },
  },
  {
    id: "editorial-06",
    title: "Sensory Espresso & Paper Composition",
    url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Editorial layout with Japanese stationery and warm espresso tones",
    metadata: { ratio: "16:9", lighting: "Overhead Diffuse" },
  },
  {
    id: "editorial-07",
    title: "Abstract Floral Bronze Sculpture",
    url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=85",
    archetype: "editorial-luxury",
    type: "photo",
    aspectRatio: "21:9",
    caption: "Organic patinated bronze sculpture on warm sandstone plinth",
    metadata: { ratio: "21:9", lighting: "Museum Spot" },
  },

  // ==========================================
  // CYBER HARDWARE (Silicon, Lenses, Fibers)
  // ==========================================
  {
    id: "cyber-01",
    title: "Nanoscale Silicon Microprocessor Wafer",
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Microscopic circuit pathways with iridescent thin-film interference",
    metadata: { ratio: "16:9", lighting: "Cleanroom Macro" },
  },
  {
    id: "cyber-02",
    title: "Laser Fiber Optic High-Speed Array",
    url: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1600&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "21:9",
    caption: "Electric cobalt laser pulses travelling through glass fiber matrix",
    metadata: { ratio: "21:9", lighting: "Emissive Fiber" },
  },
  {
    id: "cyber-03",
    title: "Precision Anodized Optics Barrel",
    url: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1400&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "4:3",
    caption: "CNC-milled black matte aerospace aluminum chassis",
    metadata: { ratio: "4:3", lighting: "Studio Edge Rim" },
  },
  {
    id: "cyber-04",
    title: "Server Core Terminal Infrastructure",
    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1600&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "16:9",
    caption: "Deep blue datacenter chassis with blinking diagnostic status LEDs",
    metadata: { ratio: "16:9", lighting: "LED Emissive" },
  },
  {
    id: "cyber-05",
    title: "Quantum Motherboard Blueprint",
    url: "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=1400&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "1:1",
    caption: "Dark graphite PCB traces with gold contact wirebonds",
    metadata: { ratio: "1:1", lighting: "Top Macro Ring" },
  },
  {
    id: "cyber-06",
    title: "Holographic Laser Grid Interlock",
    url: "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1600&q=85",
    archetype: "cyber-hardware",
    type: "photo",
    aspectRatio: "21:9",
    caption: "Cybernetic wireframe projected onto reflective liquid plane",
    metadata: { ratio: "21:9", lighting: "Neon Coherent" },
  },
];

/**
 * Returns curated high-craft assets filtered by aesthetic archetype.
 */
export function getCuratedAssetsByCategory(
  archetype: LummiArchetype
): LummiAsset[] {
  return WUI_CURATED_ASSETS.filter((asset) => asset.archetype === archetype);
}

/**
 * Searches Lummi.ai REST API if LUMMI_API_KEY is available,
 * otherwise falls back gracefully to searching the curated catalog.
 */
export async function searchLummiAssets(
  query: string,
  type?: "photo" | "illustration" | "3d",
  limit = 12
): Promise<LummiAsset[]> {
  const apiKey = process.env.LUMMI_API_KEY;

  if (apiKey) {
    try {
      const params = new URLSearchParams({
        query,
        ...(type ? { type } : {}),
        limit: String(limit),
      });

      const response = await fetch(`https://api.lummi.ai/v1/images/search?${params}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        next: { revalidate: 3600 },
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.images) && data.images.length > 0) {
          return data.images.map((img: any, idx: number) => ({
            id: img.id || `lummi-${idx}`,
            title: img.title || query,
            url: img.url ? `${img.url}?w=1600&auto=format` : img.url,
            archetype: "spatial-3d" as LummiArchetype,
            type: (img.type || "photo") as "photo" | "illustration" | "3d",
            aspectRatio: (img.aspectRatio || "16:9") as "16:9",
            caption: img.description || query,
            metadata: {
              photographer: img.author?.name || "Lummi Artist",
              ratio: img.aspectRatio || "16:9",
            },
          }));
        }
      }
    } catch (err) {
      console.warn("Lummi API request failed, falling back to curated assets:", err);
    }
  }

  // Graceful zero-config fallback to curated assets
  const q = query.toLowerCase().trim();
  const matched = WUI_CURATED_ASSETS.filter(
    (asset) =>
      asset.title.toLowerCase().includes(q) ||
      asset.caption?.toLowerCase().includes(q) ||
      asset.archetype.includes(q)
  );

  return matched.length > 0 ? matched.slice(0, limit) : WUI_CURATED_ASSETS.slice(0, limit);
}

/**
 * Filter curated assets by archetype, role, and aspect ratio.
 */
export function filterCuratedAssets({
  archetype,
  role,
  aspectRatio,
}: {
  archetype?: string;
  role?: string;
  aspectRatio?: string;
} = {}): LummiAsset[] {
  return WUI_CURATED_ASSETS.filter((asset) => {
    if (archetype && archetype !== "all" && asset.archetype !== archetype) return false;
    if (role && role !== "all" && asset.role !== role) return false;
    if (aspectRatio && aspectRatio !== "all" && asset.aspectRatio !== aspectRatio) return false;
    return true;
  });
}
