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

/**
 * POST /api/rea/upload (REA v2)
 * Handles Smart Video Motion Analyzer recordings + Screenshot/Figma Vision Briefs.
 * Accepts BOTH `file` (singular) and `files` (plural), writes `element-crop.png` & `desktop.png`
 * thumbnails immediately so cards always display crisp visuals.
 */
export async function POST(request: Request) {
  if (!isAllowed(request)) {
    return NextResponse.json(
      { error: "Forbidden in production environment" },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();

    const slug = (
      (formData.get("slug") as string) || `media-capture-${Date.now()}`
    )
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .toLowerCase();

    const category = (formData.get("category") as string) || "scroll-animations";
    const itemType = (formData.get("itemType") as string) || "section";
    const tier = (formData.get("tier") as string) || "pro";
    const theme = (formData.get("theme") as string) || "original";
    const notes = (formData.get("notes") as string) || "";
    const mode = (formData.get("mode") as string) || "video";

    const storyboardBase64 = formData.get("storyboard") as string | null;
    const peakFrameBase64 = formData.get("peakFrame") as string | null;
    const framesJson = formData.get("frames") as string | null;
    const motionTelemetryJson = formData.get("motionTelemetry") as string | null;
    const visionBriefJson = formData.get("visionBrief") as string | null;

    const baseCaptureDir = path.join(
      process.cwd(),
      "_references",
      "rea-captures",
      slug
    );
    const mediaDir = path.join(baseCaptureDir, "media");
    const framesDir = path.join(mediaDir, "frames");
    await fs.mkdir(framesDir, { recursive: true });

    const savedFiles: { name: string; path: string; size: number; type: string }[] =
      [];

    // Accept both `file` and `files` fields cleanly
    const incomingFiles = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ];

    let firstImageBuffer: Buffer | null = null;
    for (const item of incomingFiles) {
      if (item && typeof item === "object" && "arrayBuffer" in item) {
        const file = item as File;
        const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = path.join(mediaDir, sanitizedName);
        const buffer = Buffer.from(await file.arrayBuffer());
        await fs.writeFile(filePath, buffer);

        if (!firstImageBuffer && file.type.startsWith("image/")) {
          firstImageBuffer = buffer;
        }

        savedFiles.push({
          name: sanitizedName,
          path: `_references/rea-captures/${slug}/media/${sanitizedName}`,
          size: file.size,
          type: file.type,
        });
      }
    }

    // Save composite annotated storyboard
    let storyboardPath: string | null = null;
    if (storyboardBase64 && storyboardBase64.startsWith("data:image")) {
      const raw = storyboardBase64.replace(/^data:image\/\w+;base64,/, "");
      const buf = Buffer.from(raw, "base64");
      await fs.writeFile(path.join(mediaDir, "video-storyboard.png"), buf);
      storyboardPath = `_references/rea-captures/${slug}/media/video-storyboard.png`;
    }

    // Save crisp card thumbnails (`element-crop.png` & `desktop.png`)
    if (peakFrameBase64 && peakFrameBase64.startsWith("data:image")) {
      const raw = peakFrameBase64.replace(/^data:image\/\w+;base64,/, "");
      const buf = Buffer.from(raw, "base64");
      await fs.writeFile(path.join(baseCaptureDir, "element-crop.png"), buf);
      await fs.writeFile(path.join(baseCaptureDir, "desktop.png"), buf);
    } else if (firstImageBuffer) {
      await fs.writeFile(
        path.join(baseCaptureDir, "element-crop.png"),
        firstImageBuffer
      );
      await fs.writeFile(
        path.join(baseCaptureDir, "desktop.png"),
        firstImageBuffer
      );
    }

    // Save individual smart keyframes
    let frameCount = 0;
    if (framesJson) {
      try {
        const framesArr: string[] = JSON.parse(framesJson);
        for (let i = 0; i < framesArr.length; i++) {
          const frameData = framesArr[i];
          if (typeof frameData === "string" && frameData.startsWith("data:image")) {
            const raw = frameData.replace(/^data:image\/\w+;base64,/, "");
            const frameFilename = `frame-${String(i + 1).padStart(2, "0")}.png`;
            await fs.writeFile(
              path.join(framesDir, frameFilename),
              Buffer.from(raw, "base64")
            );
            frameCount++;
          }
        }
      } catch {}
    }

    // Persist motion telemetry or vision brief JSON
    let parsedMotion: any = null;
    if (motionTelemetryJson) {
      try {
        parsedMotion = JSON.parse(motionTelemetryJson);
        await fs.writeFile(
          path.join(baseCaptureDir, "motion-telemetry.json"),
          JSON.stringify(parsedMotion, null, 2),
          "utf-8"
        );
      } catch {}
    }

    let parsedVision: any = null;
    if (visionBriefJson) {
      try {
        parsedVision = JSON.parse(visionBriefJson);
        await fs.writeFile(
          path.join(baseCaptureDir, "vision-brief.json"),
          JSON.stringify(parsedVision, null, 2),
          "utf-8"
        );
      } catch {}
    }

    // Write BUILD_SPEC.md
    const specContent = `# REA v2 ${
      mode === "vision" ? "Screenshot / Figma Vision Brief" : "Smart Video Motion Spec"
    } // \`${slug}\`

- **Granularity**: \`${itemType}\` | **Category**: \`${category}\` | **Tier**: \`${tier}\` | **Default Theme**: \`${theme}\`
${savedFiles
  .map((f) => `- **Uploaded File**: \`@${f.path}\` (${(f.size / 1024).toFixed(1)} KB, ${f.type})`)
  .join("\n")}
${storyboardPath ? `- **Annotated Motion Storyboard**: \`@${storyboardPath}\` (${frameCount} smart keyframes)` : ""}

${
  parsedMotion
    ? `## Smart Video Motion Telemetry
- **Duration**: \`${parsedMotion.durationSec}s\`
- **Estimated Entry Start**: \`${parsedMotion.estimatedEntryMs}ms\`
- **Active Motion Window**: \`${parsedMotion.estimatedActiveMs}ms\`
- **Estimated Easing Profile**: \`${parsedMotion.estimatedEasingProfile}\`
`
    : ""
}
${
  parsedVision
    ? `## Extracted Visual Palette & Layout Brief
- **Dimensions**: \`${parsedVision.width}×${parsedVision.height}\` (${parsedVision.aspectRatio}) | **Mood**: \`${parsedVision.mood}\`
- **Palette Tokens**: Ground \`${parsedVision.palette?.ground}\`, Surface \`${parsedVision.palette?.surface}\`, Ink \`${parsedVision.palette?.ink}\`, Accent \`${parsedVision.palette?.accent}\`
`
    : ""
}
${notes.trim() ? `## Motion & Art Direction Notes\n${notes.trim()}\n` : ""}
`;

    await fs.writeFile(
      path.join(baseCaptureDir, "BUILD_SPEC.md"),
      specContent,
      "utf-8"
    );

    // Update capture.json
    const captureJsonPath = path.join(baseCaptureDir, "capture.json");
    let captureData: any = {
      name: slug,
      mode,
      itemType,
      category,
      tier,
      theme,
      defaultTheme: theme,
      timestamp: new Date().toISOString(),
      recommendedLevel: storyboardPath ? 2 : 1,
      engineRecommendation: storyboardPath ? ["gsap"] : ["motion"],
      elementCrop: `_references/rea-captures/${slug}/element-crop.png`,
      desktopScreenshot: `_references/rea-captures/${slug}/desktop.png`,
    };

    try {
      const existing = JSON.parse(await fs.readFile(captureJsonPath, "utf-8"));
      captureData = { ...existing, ...captureData };
    } catch {}

    captureData.savedMedia = savedFiles;
    captureData.storyboardPath = storyboardPath;
    captureData.frameCount = frameCount;
    captureData.notes = notes;
    if (parsedMotion) captureData.videoMotion = parsedMotion;
    if (parsedVision) captureData.visionBrief = parsedVision;

    await fs.writeFile(
      captureJsonPath,
      JSON.stringify(captureData, null, 2),
      "utf-8"
    );

    return NextResponse.json({
      ok: true,
      success: true,
      slug,
      savedFiles,
      storyboardPath,
      frameCount,
      specPath: `_references/rea-captures/${slug}/BUILD_SPEC.md`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: `Upload failed: ${err.message}` },
      { status: 500 }
    );
  }
}
