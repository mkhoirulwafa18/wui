import { NextResponse } from "next/server";
import fs from "fs/promises";
import fsSync from "fs";
import path from "path";
import { mirrorSite } from "../../../../../scripts/rea-full-mirror.mjs";
import { startMirrorServer } from "../../../../../scripts/rea-mirror-server.mjs";
import { deobfuscateFullSite } from "../../../../../scripts/rea-bundle-deobfuscator.mjs";

const FULL_SITES_DIR = path.join(process.cwd(), "_references", "full-sites");

// Module-level state for active replay server
let activeReplayServer: any = null;
let activeReplaySlug: string | null = null;
let activeReplayPort: number = 4400;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * GET /api/rea/mirror
 * Lists all mirrored full-sites and current replay server status
 */
export async function GET() {
  try {
    await fs.mkdir(FULL_SITES_DIR, { recursive: true });
    const entries = await fs.readdir(FULL_SITES_DIR, { withFileTypes: true });

    const sites = [];
    for (const ent of entries) {
      if (ent.isDirectory()) {
        const siteSlug = ent.name;
        const mapPath = path.join(FULL_SITES_DIR, siteSlug, "network-map.json");
        const analysisPath = path.join(FULL_SITES_DIR, siteSlug, "BUNDLE_ANALYSIS.md");

        let mapData: any = {};
        let hasAnalysis = false;

        try {
          if (fsSync.existsSync(mapPath)) {
            mapData = JSON.parse(await fs.readFile(mapPath, "utf-8"));
          }
        } catch {}

        try {
          hasAnalysis = fsSync.existsSync(analysisPath);
        } catch {}

        sites.push({
          slug: siteSlug,
          sourceUrl: mapData.sourceUrl || "",
          mirroredAt: mapData.mirroredAt || "",
          totalAssets: mapData.totalAssets || 0,
          totalBytes: mapData.totalBytes || 0,
          primaryHost: mapData.primaryHost || "",
          engineLock: mapData.telemetry?.engineLock || "css",
          techStack: mapData.telemetry?.techStack || [],
          telemetry: mapData.telemetry || null,
          hasAnalysis,
          isReplaying: activeReplaySlug === siteSlug,
          replayPort: activeReplaySlug === siteSlug ? activeReplayPort : null,
        });
      }
    }

    sites.sort((a, b) => (b.mirroredAt || "").localeCompare(a.mirroredAt || ""));

    return NextResponse.json({
      sites,
      activeReplay: activeReplaySlug
        ? {
            slug: activeReplaySlug,
            port: activeReplayPort,
            url: `http://localhost:${activeReplayPort}`,
          }
        : null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/rea/mirror
 * Starts mirroring, starts replay server, or triggers deobfuscation
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action = "mirror", url, slug, isInteractive = false, port = 4400 } = body;

    // Action 1: Mirror Site
    if (action === "mirror" || action === "start") {
      if (!url) {
        return NextResponse.json({ error: "Target URL is required" }, { status: 400 });
      }

      const safeSlug = (slug || new URL(url).hostname.replace(/[^a-zA-Z0-9_-]/g, "-"))
        .toLowerCase()
        .replace(/[^a-zA-Z0-9_-]/g, "-");

      const result = await mirrorSite({
        url,
        slug: safeSlug,
        isInteractive: Boolean(isInteractive),
        port,
      });

      return NextResponse.json({
        ok: true,
        slug: result.slug,
        totalAssets: result.networkMap.totalAssets,
        totalBytes: result.networkMap.totalBytes,
        mandatoryEngine: result.mandatoryEngine,
      });
    }

    // Action 2: Launch Local Replay Server
    if (action === "serve" || action === "launch") {
      const targetSlug = slug || activeReplaySlug;
      if (!targetSlug) {
        return NextResponse.json({ error: "Site slug is required to launch replay server" }, { status: 400 });
      }

      // Stop previous instance if running
      if (activeReplayServer) {
        try {
          await activeReplayServer.stop();
        } catch {}
        activeReplayServer = null;
        activeReplaySlug = null;
      }

      const serverPort = port || 4400;
      activeReplayServer = startMirrorServer({
        slug: targetSlug,
        port: serverPort,
      });
      activeReplaySlug = targetSlug;
      activeReplayPort = serverPort;

      return NextResponse.json({
        ok: true,
        slug: targetSlug,
        port: serverPort,
        replayUrl: `http://localhost:${serverPort}`,
      });
    }

    // Action 3: Stop Replay Server
    if (action === "stop-serve") {
      if (activeReplayServer) {
        try {
          await activeReplayServer.stop();
        } catch {}
        activeReplayServer = null;
        activeReplaySlug = null;
      }
      return NextResponse.json({ ok: true });
    }

    // Action 4: Re-Analyze & Deobfuscate
    if (action === "deobfuscate") {
      if (!slug) {
        return NextResponse.json({ error: "Site slug is required" }, { status: 400 });
      }
      const res = await deobfuscateFullSite(slug);
      return NextResponse.json({ ok: true, ...res });
    }

    return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    console.error("[POST /api/rea/mirror] Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
