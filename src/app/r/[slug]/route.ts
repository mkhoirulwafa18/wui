import { type NextRequest, NextResponse } from "next/server";
import {
  loadRegistryItemPayload,
  loadSetupRegistryPayload,
} from "@/lib/registry-loader";
import { getRegistryItem } from "@/registry";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  const { slug } = await context.params;
  const cleanSlug = slug.replace(/\.json$/, "");

  if (cleanSlug === "setup") {
    const setupPayload = await loadSetupRegistryPayload();
    return NextResponse.json(setupPayload, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  const item = getRegistryItem(cleanSlug);

  if (!item) {
    return NextResponse.json(
      { error: "Not Found", message: `Registry item '${slug}' not found.` },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const assetOrigin = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/$/, "");

  const payload = await loadRegistryItemPayload(cleanSlug, { assetOrigin });

  if (!payload) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to assemble registry payload" },
      { status: 500, headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
