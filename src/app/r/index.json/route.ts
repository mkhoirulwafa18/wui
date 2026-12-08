import { NextResponse } from "next/server";
import { registry } from "@/registry";

export async function GET() {
  const catalog = registry.map((item) => ({
    name: item.name,
    title: item.title,
    description: item.description,
    type: item.type,
    itemType: item.itemType,
    category: item.category,
    tier: item.tier,
    engines: item.engines,
    level: item.level,
    defaultTheme: item.defaultTheme,
    featuredSpan: item.featuredSpan || "half",
    previewChoreography: item.previewChoreography,
    defaultZoom: item.defaultZoom,
    composedOf: item.composedOf,
    usedInScenes: item.usedInScenes,
    controls: item.controls,
    registryDependencies: item.registryDependencies,
  }));

  return NextResponse.json(catalog, {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
