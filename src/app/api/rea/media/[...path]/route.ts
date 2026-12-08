import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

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

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".json": "application/json",
  ".md": "text/markdown",
  ".glsl": "text/plain",
};

interface RouteParams {
  params: Promise<{ path: string[] }>;
}

/**
 * GET /api/rea/media/[...path]
 * Serves screenshots, phase frames, storyboards, videos & shaders from both
 * `_references/rea-captures/` and `_references/full-sites/` (via `_mirrors/...` prefix).
 */
export async function GET(request: Request, { params }: RouteParams) {
  if (!isAllowed(request)) {
    return NextResponse.json(
      { error: "Forbidden in production environment" },
      { status: 403 }
    );
  }

  const { path: rawSegments } = await params;
  if (!rawSegments || rawSegments.length === 0) {
    return NextResponse.json({ error: "File path missing" }, { status: 400 });
  }

  const isMirror = rawSegments[0] === "_mirrors";
  const segments = isMirror ? rawSegments.slice(1) : rawSegments;
  const baseDir = path.join(
    process.cwd(),
    "_references",
    isMirror ? "full-sites" : "rea-captures"
  );

  const primaryPath = path.resolve(baseDir, ...segments);
  if (!primaryPath.startsWith(baseDir)) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // Smart fallback chain when requesting card thumbnail (`element-crop.png`)
  const candidates = [primaryPath];
  if (segments.length === 2 && segments[1] === "element-crop.png") {
    candidates.push(
      path.resolve(baseDir, segments[0], "desktop.png"),
      path.resolve(baseDir, segments[0], "media", "video-storyboard.png"),
      path.resolve(baseDir, segments[0], "phases", "entry-03-settled.png")
    );
  }

  for (const candidate of candidates) {
    if (!candidate.startsWith(baseDir)) continue;
    try {
      const stat = await fs.stat(candidate);
      if (!stat.isFile()) continue;
      const ext = path.extname(candidate).toLowerCase();
      const contentType = MIME_MAP[ext] || "application/octet-stream";
      const fileBuffer = await fs.readFile(candidate);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": stat.size.toString(),
          "Cache-Control": "no-cache",
        },
      });
    } catch {}
  }

  const ext = path.extname(primaryPath).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
    try {
      const placeholderPath = path.join(
        process.cwd(),
        "public",
        "art",
        "wui-placeholder-card.svg"
      );
      const placeholderBuffer = await fs.readFile(placeholderPath);
      return new NextResponse(placeholderBuffer, {
        status: 200,
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "no-cache",
        },
      });
    } catch {}
  }

  return NextResponse.json({ error: "File not found" }, { status: 404 });
}
