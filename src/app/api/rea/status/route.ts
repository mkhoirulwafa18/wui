import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

function isAllowed(request: Request) {
  const host = request.headers.get("host") || "";
  const isLocalhost = host.includes("localhost") || host.includes("127.0.0.1") || host.startsWith("172.");
  const isDev = process.env.NODE_ENV !== "production" || process.env.WUI_ENABLE_REA === "true";
  return isLocalhost || isDev;
}

/**
 * GET /api/rea/status?slug=<slug>
 * Returns capture status and payload when native Chromium HUD completes capture
 */
export async function GET(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json({ error: "Forbidden in production environment" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "Missing 'slug' parameter" }, { status: 400 });
  }

  const captureDir = path.join(process.cwd(), "_references", "rea-captures", slug);
  const statusFile = path.join(captureDir, "status.json");
  const captureFile = path.join(captureDir, "capture.json");

  try {
    let hasStatus = false;
    let statusData: any = null;

    try {
      const statusContent = await fs.readFile(statusFile, "utf-8");
      statusData = JSON.parse(statusContent);
      hasStatus = true;
    } catch {}

    let captureData: any = null;
    try {
      const captureContent = await fs.readFile(captureFile, "utf-8");
      captureData = JSON.parse(captureContent);
    } catch {}

    return NextResponse.json({
      ready: hasStatus,
      status: statusData?.status || "pending",
      timestamp: statusData?.timestamp || null,
      capture: captureData,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
