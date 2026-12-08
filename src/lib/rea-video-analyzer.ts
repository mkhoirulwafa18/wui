"use client";

export interface VideoMotionKeyframe {
  index: number;
  timeSec: number;
  phase: "entry" | "peak" | "hold" | "exit" | "sample";
  motionEnergy: number;
  dataUrl: string;
}

export interface VideoMotionAnalysis {
  fileName: string;
  durationSec: number;
  width: number;
  height: number;
  estimatedEntryMs: number;
  estimatedActiveMs: number;
  estimatedEasingProfile: string;
  peakFrameDataUrl: string;
  storyboardDataUrl: string;
  keyframes: VideoMotionKeyframe[];
  energySeries: { t: number; energy: number }[];
}

/**
 * Smart Video & Screen-Recording Motion Analyzer (REA v2)
 *
 * Scans video frames via Canvas pixel-diff luminance delta to isolate:
 * - Motion Start (Entry)
 * - Peak Velocity frames
 * - Mid-Hold / Active transition states
 * - Motion Settle (Exit)
 * Compiles a 4x3 annotated motion storyboard with embedded energy sparkline & ms timestamps.
 */
export async function analyzeVideoMotion(
  videoFile: File,
  onProgress?: (msg: string) => void
): Promise<VideoMotionAnalysis> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    const objectUrl = URL.createObjectURL(videoFile);
    video.src = objectUrl;

    const cleanup = () => URL.revokeObjectURL(objectUrl);

    video.onloadedmetadata = async () => {
      try {
        const duration = Math.max(0.2, video.duration || 1);
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;

        // Pass 1: Low-res luminance motion-energy scan (up to 36 samples)
        const scanCount = Math.min(36, Math.max(14, Math.round(duration * 6)));
        const scanCanvas = document.createElement("canvas");
        scanCanvas.width = 96;
        scanCanvas.height = Math.max(54, Math.round((vh / vw) * 96));
        const scanCtx = scanCanvas.getContext("2d", { willReadFrequently: true })!;

        const energySeries: { t: number; energy: number }[] = [];
        let prevLuma: Float32Array | null = null;

        const seekTo = async (t: number) => {
          video.currentTime = Math.min(duration - 0.02, Math.max(0, t));
          await new Promise<void>((res) => {
            const onSeeked = () => {
              video.removeEventListener("seeked", onSeeked);
              res();
            };
            video.addEventListener("seeked", onSeeked);
          });
        };

        for (let i = 0; i < scanCount; i++) {
          const t = (duration * i) / Math.max(1, scanCount - 1);
          onProgress?.(`Scanning motion energy (${i + 1}/${scanCount})...`);
          await seekTo(t);
          scanCtx.drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);
          const data = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height).data;
          const pixels = scanCanvas.width * scanCanvas.height;
          const luma = new Float32Array(pixels);
          let diffSum = 0;
          for (let p = 0; p < pixels; p++) {
            const lum = (data[p * 4] * 0.3 + data[p * 4 + 1] * 0.59 + data[p * 4 + 2] * 0.11) / 255;
            luma[p] = lum;
            if (prevLuma) diffSum += Math.abs(lum - prevLuma[p]);
          }
          const energy = prevLuma ? Number(((diffSum / pixels) * 100).toFixed(2)) : 0;
          energySeries.push({ t: Number(t.toFixed(2)), energy });
          prevLuma = luma;
        }

        // Identify Entry, Peak Velocity, Mid-Hold, and Exit timestamps
        const maxEnergy = Math.max(0.01, ...energySeries.map((e) => e.energy));
        const activeThresh = maxEnergy * 0.22;
        const firstActive = energySeries.find((e) => e.energy >= activeThresh) || energySeries[1];
        const lastActive =
          [...energySeries].reverse().find((e) => e.energy >= activeThresh) ||
          energySeries[energySeries.length - 1];
        const peakSample = energySeries.reduce(
          (best, cur) => (cur.energy > best.energy ? cur : best),
          energySeries[0]
        );

        const peakRatio =
          lastActive.t > firstActive.t
            ? (peakSample.t - firstActive.t) / (lastActive.t - firstActive.t)
            : 0.3;
        const estimatedEasingProfile =
          peakRatio < 0.35
            ? "expo.out / power4.out (fast launch, silky settle)"
            : peakRatio > 0.65
            ? "power3.in (accelerating exit)"
            : "power3.inOut / scrub-coupled (symmetric velocity)";

        // Choose 12 smart keyframe timestamps combining motion bursts + uniform coverage
        const picked = new Map<number, { t: number; phase: VideoMotionKeyframe["phase"]; energy: number }>();
        const addPick = (t: number, phase: VideoMotionKeyframe["phase"], energy: number) => {
          const bucket = Math.round(t * 20);
          if (!picked.has(bucket)) picked.set(bucket, { t, phase, energy });
        };

        addPick(0.02, "entry", energySeries[0]?.energy || 0);
        addPick(firstActive.t, "entry", firstActive.energy);
        addPick(peakSample.t, "peak", peakSample.energy);
        addPick(lastActive.t, "exit", lastActive.energy);

        // Add top-energy burst frames
        const sortedByEnergy = [...energySeries].sort((a, b) => b.energy - a.energy);
        for (const s of sortedByEnergy) {
          if (picked.size >= 8) break;
          addPick(s.t, "peak", s.energy);
        }
        // Fill remaining slots up to 12 evenly across duration
        for (let i = 0; i < 12 && picked.size < 12; i++) {
          const t = (duration * (i + 0.5)) / 12;
          const nearest = energySeries.reduce((a, b) =>
            Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a
          );
          addPick(t, i > 8 ? "exit" : "hold", nearest.energy);
        }

        const chosen = Array.from(picked.values())
          .sort((a, b) => a.t - b.t)
          .slice(0, 12);

        // Pass 2: Render crisp 400px keyframes
        const frameW = 400;
        const frameH = Math.round((vh / vw) * frameW) || 225;
        const frameCanvas = document.createElement("canvas");
        frameCanvas.width = frameW;
        frameCanvas.height = frameH;
        const frameCtx = frameCanvas.getContext("2d")!;

        const keyframes: VideoMotionKeyframe[] = [];
        for (let i = 0; i < chosen.length; i++) {
          onProgress?.(`Capturing keyframe ${i + 1}/${chosen.length} (${chosen[i].t.toFixed(2)}s)...`);
          await seekTo(chosen[i].t);
          frameCtx.drawImage(video, 0, 0, frameW, frameH);
          keyframes.push({
            index: i,
            timeSec: chosen[i].t,
            phase: chosen[i].phase,
            motionEnergy: chosen[i].energy,
            dataUrl: frameCanvas.toDataURL("image/png"),
          });
        }

        // Compile 4x3 annotated storyboard with motion energy sparkline
        onProgress?.("Compiling annotated motion storyboard...");
        const cols = 4;
        const rows = 3;
        const pad = 18;
        const gap = 12;
        const headerH = 92;
        const sbW = pad * 2 + cols * frameW + (cols - 1) * gap;
        const sbH = headerH + pad * 2 + rows * frameH + (rows - 1) * gap;

        const sbCanvas = document.createElement("canvas");
        sbCanvas.width = sbW;
        sbCanvas.height = sbH;
        const sbCtx = sbCanvas.getContext("2d")!;

        sbCtx.fillStyle = "#0B0B0C";
        sbCtx.fillRect(0, 0, sbW, sbH);
        sbCtx.fillStyle = "#F4F2ED";
        sbCtx.font = "bold 18px monospace";
        sbCtx.fillText(`WUI REA v2 MOTION STORYBOARD // ${videoFile.name}`, pad, 34);
        sbCtx.fillStyle = "#A1A1AA";
        sbCtx.font = "13px monospace";
        sbCtx.fillText(
          `DURATION: ${duration.toFixed(2)}s  •  EST. CURVE: ${estimatedEasingProfile}`,
          pad,
          56
        );

        // Draw motion-energy sparkline bar in header
        const sparkX = pad;
        const sparkY = 66;
        const sparkW = sbW - pad * 2;
        const sparkH = 18;
        sbCtx.fillStyle = "#18181B";
        sbCtx.fillRect(sparkX, sparkY, sparkW, sparkH);
        sbCtx.strokeStyle = "#E8664A";
        sbCtx.lineWidth = 2;
        sbCtx.beginPath();
        energySeries.forEach((pt, idx) => {
          const x = sparkX + (idx / Math.max(1, energySeries.length - 1)) * sparkW;
          const y = sparkY + sparkH - (pt.energy / maxEnergy) * (sparkH - 4) - 2;
          if (idx === 0) sbCtx.moveTo(x, y);
          else sbCtx.lineTo(x, y);
        });
        sbCtx.stroke();

        for (let i = 0; i < keyframes.length; i++) {
          const kf = keyframes[i];
          const col = i % cols;
          const row = Math.floor(i / cols);
          const x = pad + col * (frameW + gap);
          const y = headerH + pad + row * (frameH + gap);

          const img = new Image();
          img.src = kf.dataUrl;
          await new Promise((res) => { img.onload = () => res(null); });
          sbCtx.drawImage(img, x, y, frameW, frameH);

          // Timestamp + phase pill overlay
          sbCtx.fillStyle = "rgba(11,11,12,0.82)";
          sbCtx.fillRect(x + 8, y + 8, 162, 24);
          sbCtx.fillStyle = kf.phase === "peak" ? "#E8664A" : "#F4F2ED";
          sbCtx.font = "bold 12px monospace";
          sbCtx.fillText(
            `${Math.round(kf.timeSec * 1000)}ms • ${kf.phase.toUpperCase()}`,
            x + 15,
            y + 24
          );
        }

        const peakKf =
          keyframes.find((k) => k.phase === "peak") ||
          keyframes[Math.floor(keyframes.length / 2)] ||
          keyframes[0];

        cleanup();
        resolve({
          fileName: videoFile.name,
          durationSec: Number(duration.toFixed(2)),
          width: vw,
          height: vh,
          estimatedEntryMs: Math.round(firstActive.t * 1000),
          estimatedActiveMs: Math.round(Math.max(250, (lastActive.t - firstActive.t) * 1000)),
          estimatedEasingProfile,
          peakFrameDataUrl: peakKf.dataUrl,
          storyboardDataUrl: sbCanvas.toDataURL("image/png"),
          keyframes,
          energySeries,
        });
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = (e) => {
      cleanup();
      reject(e);
    };
  });
}
