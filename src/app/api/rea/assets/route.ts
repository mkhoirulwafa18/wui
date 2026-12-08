import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import {
  buildAssetManifestFromCapture,
  LOCAL_WUI_STUDIO_ASSETS,
  getDeduplicatedLummiAssets,
  type AssetManifest,
} from "@/lib/rea-assets";

function isAllowed(request: Request) {
  const host = request.headers.get("host") || "";
  const isLocalhost =
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    host.startsWith("172.");
  const isDev =
    process.env.NODE_ENV !== "production" ||
    process.env.WUI_ENABLE_REA === "true";
  return isLocalhost || isDev;
}

function getCaptureRoot(slug: string, isMirror: boolean) {
  const safeSlug = slug.replace(/[^a-zA-Z0-9_-]/g, "-").toLowerCase();
  return path.join(
    process.cwd(),
    "_references",
    isMirror ? "full-sites" : "rea-captures",
    safeSlug
  );
}

/**
 * GET /api/rea/assets?slug=<slug>&isMirror=<0|1>
 * Returns deep telemetry, extracted GLSL shaders, phase screenshots,
 * and the interactive Asset Replacement Manifest (auto-building one if absent).
 */
export async function GET(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const isMirror = searchParams.get("isMirror") === "1";

    if (!slug) {
      return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    }

    const dir = getCaptureRoot(slug, isMirror);
    const mediaPrefix = isMirror ? `/api/rea/media/_mirrors/${slug}` : `/api/rea/media/${slug}`;

    // 1. Read capture.json or network-map.json
    let captureJson: any = {};
    try {
      const raw = await fs.readFile(
        path.join(dir, isMirror ? "network-map.json" : "capture.json"),
        "utf-8"
      );
      captureJson = JSON.parse(raw);
    } catch {}

    // 2. Read TELEMETRY_REPORT.json
    let telemetry: any = null;
    try {
      telemetry = JSON.parse(
        await fs.readFile(path.join(dir, "TELEMETRY_REPORT.json"), "utf-8")
      );
    } catch {
      telemetry = captureJson.runtimeTelemetry || null;
    }

    // 3. Read motion-telemetry.json (if video capture)
    let videoMotion: any = null;
    try {
      videoMotion = JSON.parse(
        await fs.readFile(path.join(dir, "motion-telemetry.json"), "utf-8")
      );
    } catch {}

    // 4. List phase screenshots
    const phases: { name: string; url: string }[] = [];
    try {
      const entries = await fs.readdir(path.join(dir, "phases"));
      for (const f of entries.sort()) {
        if (/\.(png|jpg|webp)$/i.test(f)) {
          phases.push({ name: f, url: `${mediaPrefix}/phases/${f}` });
        }
      }
    } catch {}

    // 5. Read dumped GLSL shaders
    const shaders: { name: string; source: string }[] = [];
    try {
      const entries = await fs.readdir(path.join(dir, "shaders"));
      for (const f of entries.sort().slice(0, 12)) {
        if (f.endsWith(".glsl")) {
          const src = await fs.readFile(path.join(dir, "shaders", f), "utf-8");
          shaders.push({ name: f, source: src });
        }
      }
    } catch {}

    // 6. Read or auto-generate ASSET_MANIFEST.json
    const manifestPath = path.join(dir, "ASSET_MANIFEST.json");
    let manifest: AssetManifest;
    try {
      manifest = JSON.parse(await fs.readFile(manifestPath, "utf-8"));
    } catch {
      manifest = buildAssetManifestFromCapture(slug, captureJson);
      try {
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
      } catch {}
    }

    // 7. Read BUNDLE_ANALYSIS.md excerpt if present
    let bundleAnalysis = "";
    try {
      bundleAnalysis = (
        await fs.readFile(path.join(dir, "BUNDLE_ANALYSIS.md"), "utf-8")
      ).slice(0, 12000);
    } catch {}

    return NextResponse.json({
      ok: true,
      slug,
      isMirror,
      telemetry,
      videoMotion,
      phases,
      shaders,
      manifest,
      bundleAnalysis,
      localPacks: LOCAL_WUI_STUDIO_ASSETS,
      lummiCatalog: getDeduplicatedLummiAssets(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/rea/assets
 * Persists edited Asset Replacement Manifest slots & target niche directly to disk.
 */
export async function POST(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { slug, isMirror = false, manifest } = body as {
      slug: string;
      isMirror?: boolean;
      manifest: AssetManifest;
    };

    if (!slug || !manifest) {
      return NextResponse.json(
        { error: "slug and manifest are required" },
        { status: 400 }
      );
    }

    const dir = getCaptureRoot(slug, Boolean(isMirror));
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
      path.join(dir, "ASSET_MANIFEST.json"),
      JSON.stringify(manifest, null, 2),
      "utf-8"
    );

    return NextResponse.json({ ok: true, slug, manifest });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
