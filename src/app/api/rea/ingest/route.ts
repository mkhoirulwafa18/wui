import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { runReaCapture } from "@/../scripts/rea-capture.mjs";
import { mirrorSite } from "@/../scripts/rea-full-mirror.mjs";
import { buildAssetManifestFromCapture } from "@/lib/rea-assets";

const CAPTURES_DIR = path.join(process.cwd(), "_references", "rea-captures");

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

export type DetectedUrlKind =
  | "full-mirror"
  | "live-capture"
  | "sandbox-embed"
  | "github-repo"
  | "direct-video";

function classifyUrl(urlStr: string, preferMirror = false): DetectedUrlKind {
  const lower = urlStr.toLowerCase();
  if (/\.(mp4|webm|mov)(\?|$)/i.test(lower)) return "direct-video";
  if (/github\.com\/[^/]+\/[^/]+/i.test(lower)) return "github-repo";
  if (
    /cuedesign\.space|codepen\.io|codesandbox\.io|stackblitz\.com|tympanus\.net\/codrops/i.test(
      lower
    )
  ) {
    return preferMirror ? "full-mirror" : "sandbox-embed";
  }
  return preferMirror ? "full-mirror" : "live-capture";
}

/**
 * POST /api/rea/ingest
 * Smart URL Omnibar auto-router supporting Live Sites, Full Mirrors,
 * Interactive Sandboxes (CodePen/CueDesign/Codrops), GitHub Repos, and Direct Videos.
 */
export async function POST(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json(
      { error: "Forbidden in production environment" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const {
      url,
      slug,
      strategy = "auto", // "auto" | "capture" | "mirror"
      selector = "header, section, main, [data-section], #root, body",
      category = "sections-layouts",
      itemType = "section",
      tier = "pro",
      theme = "original",
      captureTransitions = false,
      isInteractive = false,
    } = body;

    if (!url || !/^https?:\/\//i.test(url.trim())) {
      return NextResponse.json(
        { error: "Please provide a valid http(s):// URL." },
        { status: 400 }
      );
    }

    const cleanUrl = url.trim();
    const parsedUrl = new URL(cleanUrl);
    const inferredSlug = (
      slug ||
      parsedUrl.hostname.replace(/^www\./, "").replace(/[^a-zA-Z0-9_-]/g, "-")
    )
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const detectedKind =
      strategy === "mirror"
        ? "full-mirror"
        : strategy === "capture"
        ? "live-capture"
        : classifyUrl(cleanUrl, false);

    // 1. Direct Video URL Download
    if (detectedKind === "direct-video") {
      const targetDir = path.join(CAPTURES_DIR, inferredSlug);
      const mediaDir = path.join(targetDir, "media");
      await fs.mkdir(mediaDir, { recursive: true });

      const res = await fetch(cleanUrl);
      if (!res.ok) {
        throw new Error(`Could not download video (${res.status})`);
      }
      const ext = path.extname(parsedUrl.pathname) || ".mp4";
      const fileName = `reference${ext}`;
      const buf = Buffer.from(await res.arrayBuffer());
      await fs.writeFile(path.join(mediaDir, fileName), buf);

      const captureData = {
        name: inferredSlug,
        url: cleanUrl,
        mode: "direct-video",
        itemType,
        category,
        tier,
        theme,
        defaultTheme: theme,
        timestamp: new Date().toISOString(),
        recommendedLevel: 2,
        engineRecommendation: ["gsap"],
        savedMedia: [
          {
            name: fileName,
            path: `_references/rea-captures/${inferredSlug}/media/${fileName}`,
            size: buf.length,
            type: res.headers.get("content-type") || "video/mp4",
          },
        ],
      };

      await fs.writeFile(
        path.join(targetDir, "capture.json"),
        JSON.stringify(captureData, null, 2),
        "utf-8"
      );

      return NextResponse.json({
        ok: true,
        detectedKind,
        slug: inferredSlug,
        result: captureData,
      });
    }

    // 2. Full-Site Offline Mirror (4-Phase Telemetry + Multi-CDN Harvester)
    if (detectedKind === "full-mirror") {
      const mirrorRes = await mirrorSite({
        url: cleanUrl,
        slug: inferredSlug,
        isInteractive: Boolean(isInteractive),
        port: 4400,
      });

      return NextResponse.json({
        ok: true,
        detectedKind,
        slug: mirrorRes.slug,
        totalAssets: mirrorRes.networkMap.totalAssets,
        totalBytes: mirrorRes.networkMap.totalBytes,
        mandatoryEngine: mirrorRes.mandatoryEngine,
        runtimeTelemetry: mirrorRes.runtimeTelemetry,
      });
    }

    // 3. GitHub Repo / Live Capture / Sandbox Embed (CodePen / CueDesign / Codrops)
    const captureRes = await runReaCapture({
      url: cleanUrl,
      selector,
      name: inferredSlug,
      category,
      itemType,
      tier,
      theme,
      githubRepoUrl: detectedKind === "github-repo" ? cleanUrl : null,
      captureTransitions: Boolean(captureTransitions),
    });

    // Auto-generate Anti-Clone Asset Replacement Manifest
    const manifest = buildAssetManifestFromCapture(inferredSlug, captureRes);
    await fs.writeFile(
      path.join(CAPTURES_DIR, inferredSlug, "ASSET_MANIFEST.json"),
      JSON.stringify(manifest, null, 2),
      "utf-8"
    );

    return NextResponse.json({
      ok: true,
      detectedKind,
      slug: inferredSlug,
      result: captureRes,
      manifest,
    });
  } catch (err: any) {
    console.error("[POST /api/rea/ingest] Error:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Ingestion failed" },
      { status: 500 }
    );
  }
}
