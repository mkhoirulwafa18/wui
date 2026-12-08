"use client";

export interface ImageVisionBrief {
  fileName: string;
  width: number;
  height: number;
  aspectRatio: string;
  mood: "dark" | "light";
  palette: {
    ground: string;
    surface: string;
    ink: string;
    accent: string;
  };
  dataUrl: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Extracts dominant palette tokens (ground, surface, ink, accent), aspect ratio,
 * and dark/light mood from a dropped screenshot or Figma frame.
 */
export async function analyzeScreenshotBrief(file: File): Promise<ImageVisionBrief> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const w = img.naturalWidth || 1280;
        const h = img.naturalHeight || 800;

        const c = document.createElement("canvas");
        c.width = 96;
        c.height = Math.max(54, Math.round((h / w) * 96));
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, c.width, c.height);

        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        const buckets = new Map<string, { r: number; g: number; b: number; count: number; sat: number; lum: number }>();

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          const existing = buckets.get(key);
          if (existing) {
            existing.count++;
          } else {
            buckets.set(key, { r: qr, g: qg, b: qb, count: 1, sat, lum });
          }
        }

        const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
        const ground = sorted[0] || { r: 14, g: 14, b: 16, lum: 0.05, sat: 0 };
        const mood: "dark" | "light" = ground.lum < 0.45 ? "dark" : "light";

        const surface =
          sorted.find((c, idx) => idx > 0 && Math.abs(c.lum - ground.lum) > 0.06 && Math.abs(c.lum - ground.lum) < 0.35) ||
          sorted[1] ||
          ground;

        const ink =
          sorted.find((c) => Math.abs(c.lum - ground.lum) > 0.5) ||
          (mood === "dark" ? { r: 244, g: 242, b: 237 } : { r: 18, g: 18, b: 17 });

        const accent =
          sorted
            .filter((c) => c.sat > 0.35 && c.count > 4)
            .sort((a, b) => b.sat * Math.log(b.count + 1) - a.sat * Math.log(a.count + 1))[0] ||
          { r: 200, g: 75, b: 49 };

        const r = w / h;
        const aspectRatio =
          r > 1.9 ? "21:9" : r > 1.45 ? "16:9" : r > 1.15 ? "4:3" : r > 0.85 ? "1:1" : "3:4";

        resolve({
          fileName: file.name,
          width: w,
          height: h,
          aspectRatio,
          mood,
          palette: {
            ground: rgbToHex(ground.r, ground.g, ground.b),
            surface: rgbToHex(surface.r, surface.g, surface.b),
            ink: rgbToHex(ink.r, ink.g, ink.b),
            accent: rgbToHex(accent.r, accent.g, accent.b),
          },
          dataUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
