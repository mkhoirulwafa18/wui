import { NextResponse } from "next/server";
import {
  WUI_CURATED_ASSETS,
  getCuratedAssetsByCategory,
  searchLummiAssets,
  type LummiArchetype,
} from "@/lib/lummi";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const archetype = searchParams.get("archetype") as LummiArchetype | null;
  const query = searchParams.get("q");
  const type = searchParams.get("type") as "3d" | "photo" | "illustration" | null;

  if (archetype) {
    const assets = getCuratedAssetsByCategory(archetype);
    return NextResponse.json({ assets, total: assets.length });
  }

  if (query) {
    const assets = await searchLummiAssets(query, type || undefined);
    return NextResponse.json({ assets, total: assets.length });
  }

  return NextResponse.json({
    assets: WUI_CURATED_ASSETS,
    total: WUI_CURATED_ASSETS.length,
  });
}
