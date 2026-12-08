import { NextResponse } from "next/server";
import { deobfuscateCapture } from "../../../../../scripts/rea-bundle-deobfuscator.mjs";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * POST /api/rea/deobfuscate
 * Triggers deep dual-engine bundle deobfuscation for Three.js and GSAP
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { slug } = body;

    if (!slug) {
      return NextResponse.json(
        { ok: false, error: "Missing required slug" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
    const result = await deobfuscateCapture(safeSlug, { force: true });

    return NextResponse.json(
      {
        ok: true,
        slug: safeSlug,
        engineLock: result.mandatoryEngine,
        telemetry: result.telemetry,
        reportPath: `_references/rea-captures/${safeSlug}/BUNDLE_ANALYSIS.md`,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: `Deobfuscation failed: ${err.message}` },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
