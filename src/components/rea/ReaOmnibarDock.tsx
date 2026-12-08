"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Globe,
  Code2,
  Film,
  Image as ImageIcon,
  MousePointerClick,
  Sparkles,
  Upload,
  Check,
  Copy,
  Plus,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Layers,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeVideoMotion, type VideoMotionAnalysis } from "@/lib/rea-video-analyzer";
import { analyzeScreenshotBrief, type ImageVisionBrief } from "@/lib/rea-image-analyzer";
import {
  REA_THEME_OPTIONS,
  type ReaCategoryOption,
  type ReaDockTab,
  type ReaStatusMessage,
} from "@/components/rea/types";
import type { ItemType, SectionTier, VaultCategory, WuiTheme } from "@/registry/schema";

interface ReaOmnibarDockProps {
  isDark: boolean;
  slug: string;
  setSlug: (v: string) => void;
  itemType: ItemType;
  setItemType: (v: ItemType) => void;
  category: VaultCategory;
  setCategory: (v: VaultCategory) => void;
  tier: SectionTier;
  setTier: (v: SectionTier) => void;
  theme: WuiTheme;
  setTheme: (v: WuiTheme) => void;
  categories: ReaCategoryOption[];
  onCreateCategory: (label: string) => Promise<void>;
  isAutoRefreshing: boolean;
  setIsAutoRefreshing: (v: boolean) => void;
  onIngestComplete: (info: { slug: string; isMirror?: boolean; message: string }) => Promise<void>;
}

type DetectedStrategy =
  | "direct-video"
  | "github-repo"
  | "sandbox-embed"
  | "full-mirror"
  | "live-capture";

function previewClassifyUrl(url: string, override: "auto" | "capture" | "mirror"): DetectedStrategy {
  if (override === "mirror") return "full-mirror";
  if (override === "capture") return "live-capture";
  const lower = url.toLowerCase();
  if (/\.(mp4|webm|mov)(\?|$)/i.test(lower)) return "direct-video";
  if (/github\.com\/[^/]+\/[^/]+/i.test(lower)) return "github-repo";
  if (/cuedesign\.space|codepen\.io|codesandbox\.io|stackblitz\.com|tympanus\.net\/codrops/i.test(lower)) {
    return "sandbox-embed";
  }
  return "live-capture";
}

function slugifyHostname(urlStr: string): string {
  try {
    const parsed = new URL(urlStr.trim());
    return parsed.hostname
      .replace(/^www\./, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .toLowerCase()
      .replace(/^-+|-+$/g, "");
  } catch {
    return "";
  }
}

const DEFAULT_HTML = `<button class="wui-kinetic-cta">
  <span class="cta-track">
    <span class="cta-label">EXPLORE ARCHIVE</span>
    <span class="cta-label cta-clone">OPEN SPECIMEN</span>
  </span>
  <span class="cta-dot"></span>
</button>`;

const DEFAULT_CSS = `body {
  display: grid;
  place-items: center;
  min-height: 100vh;
  background: #0a0a0c;
  color: #f4f4f5;
  font-family: system-ui, sans-serif;
}
.wui-kinetic-cta {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 14px 26px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,0.18);
  background: rgba(255,255,255,0.06);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
  cursor: pointer;
}
.cta-track { display: inline-flex; flex-direction: column; height: 16px; overflow: hidden; }
.cta-label { line-height: 16px; transition: transform 0.45s cubic-bezier(0.23,1,0.32,1); }
.wui-kinetic-cta:hover .cta-label { transform: translateY(-16px); }
.cta-dot { width: 8px; height: 8px; border-radius: 999px; background: #c84b31; }`;

const DEFAULT_JS = `gsap.from(".wui-kinetic-cta", {
  y: 20,
  opacity: 0,
  duration: 0.85,
  ease: "expo.out"
});`;

const DEFAULT_TSX = `import React from "react";

export default function KineticBadgeSpecimen() {
  return (
    <div className="min-h-screen w-full bg-[#09090b] text-zinc-100 flex items-center justify-center p-10">
      <div className="max-w-md w-full rounded-2xl border border-white/10 bg-zinc-950 p-8 shadow-2xl">
        <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">Specimen // 01</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">Architectural Precision</h2>
        <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
          Drop any single-file React / Tailwind v4 component here to auto-render and generate WUI Stage 1 & 2 blueprints.
        </p>
      </div>
    </div>
  );
}`;

export function ReaOmnibarDock({
  isDark,
  slug,
  setSlug,
  itemType,
  setItemType,
  category,
  setCategory,
  tier,
  setTier,
  theme,
  setTheme,
  categories,
  onCreateCategory,
  isAutoRefreshing,
  setIsAutoRefreshing,
  onIngestComplete,
}: ReaOmnibarDockProps) {
  const [activeTab, setActiveTab] = useState<ReaDockTab>("url");
  const [status, setStatus] = useState<ReaStatusMessage | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Channel 1: Smart URL Omnibar
  const [urlInput, setUrlInput] = useState("https://jelly.krisyang.dev/");
  const [urlStrategy, setUrlStrategy] = useState<"auto" | "capture" | "mirror">("auto");
  const [selectorInput, setSelectorInput] = useState("header, section, main, [data-section], #root, body");
  const [captureTransitions, setCaptureTransitions] = useState(false);
  const [isInteractiveMirror, setIsInteractiveMirror] = useState(false);

  // Channel 2: Code Sandbox
  const [codeFormat, setCodeFormat] = useState<"web" | "tsx">("web");
  const [htmlCode, setHtmlCode] = useState(DEFAULT_HTML);
  const [cssCode, setCssCode] = useState(DEFAULT_CSS);
  const [jsCode, setJsCode] = useState(DEFAULT_JS);
  const [tsxCode, setTsxCode] = useState(DEFAULT_TSX);

  // Channel 3: Video Motion Analyzer
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoAnalysis, setVideoAnalysis] = useState<VideoMotionAnalysis | null>(null);
  const [videoProgress, setVideoProgress] = useState("");

  // Channel 4: Vision Brief
  const visionInputRef = useRef<HTMLInputElement | null>(null);
  const [visionFile, setVisionFile] = useState<File | null>(null);
  const [visionBrief, setVisionBrief] = useState<ImageVisionBrief | null>(null);
  const [visionNotes, setVisionNotes] = useState("");

  // Channel 5: Clipper
  const [copiedExtPath, setCopiedExtPath] = useState(false);

  // New category inline input
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState("");

  const detectedKind = useMemo(
    () => previewClassifyUrl(urlInput, urlStrategy),
    [urlInput, urlStrategy]
  );

  const strategyMeta: Record<DetectedStrategy, { label: string; hint: string; tone: string }> = {
    "live-capture": {
      label: "4-Phase Live Capture",
      hint: "Pre-boot WebGL/GSAP hooks + Entry/Scroll/Hover screenshots + Asset Manifest",
      tone: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    },
    "full-mirror": {
      label: "Full-Site Offline Mirror",
      hint: "Multi-CDN asset capture + GLSL shader dumps + offline replay server + AST deobfuscator",
      tone: "text-sky-400 border-sky-500/30 bg-sky-500/10",
    },
    "sandbox-embed": {
      label: "Sandbox / Demo Embed",
      hint: "CodePen / CueDesign / Codrops interactive capture + shader & timeline telemetry",
      tone: "text-violet-400 border-violet-500/30 bg-violet-500/10",
    },
    "github-repo": {
      label: "GitHub Repository",
      hint: "Repository inspection + dependency & motion mechanics extraction",
      tone: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    },
    "direct-video": {
      label: "Direct Video Stream",
      hint: "Downloads .mp4/.webm directly into capture media folder",
      tone: "text-rose-400 border-rose-500/30 bg-rose-500/10",
    },
  };

  // --- Handlers ---
  const handleUrlIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setIsBusy(true);
    setStatus({
      kind: "info",
      text:
        detectedKind === "full-mirror"
          ? "Launching Chrome & running 4-phase full-site offline mirror + shader/AST extraction..."
          : "Launching Chrome with pre-boot WebGL/GSAP telemetry hooks & 4-phase capture...",
    });

    try {
      const targetSlug = slug.trim() || slugifyHostname(urlInput) || `rea-${Date.now()}`;
      const res = await fetch("/api/rea/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: urlInput.trim(),
          slug: targetSlug,
          strategy: urlStrategy,
          selector: selectorInput.trim() || undefined,
          category,
          itemType,
          tier,
          theme,
          captureTransitions,
          isInteractive: isInteractiveMirror,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const isMirror = data.detectedKind === "full-mirror";
      const summary = isMirror
        ? `Mirrored ${data.slug} (${data.totalAssets ?? 0} assets · Engine: ${(data.mandatoryEngine || "css").toUpperCase()})`
        : `Captured ${data.slug} via ${data.detectedKind}`;
      setStatus({ kind: "success", text: summary });
      await onIngestComplete({ slug: data.slug, isMirror, message: summary });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "URL ingestion failed" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCodeIngest = async () => {
    setIsBusy(true);
    setStatus({
      kind: "info",
      text: "Compiling sandbox (Three.js r186 · GSAP 3.15 · Lenis · Tailwind v4) & rendering Retina preview...",
    });
    try {
      const targetSlug = (slug.trim() || `code-specimen-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-");

      const res = await fetch("/api/rea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "code",
          slug: targetSlug,
          name: targetSlug,
          category,
          itemType,
          tier,
          theme,
          htmlCode: codeFormat === "web" ? htmlCode : "",
          cssCode: codeFormat === "web" ? cssCode : "",
          jsCode: codeFormat === "web" ? jsCode : "",
          tsxCode: codeFormat === "tsx" ? tsxCode : "",
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Sandbox ingest failed (${res.status})`);
      }
      const msg = `Saved & rendered ${targetSlug} (${codeFormat.toUpperCase()} sandbox)`;
      setStatus({ kind: "success", text: msg });
      await onIngestComplete({ slug: targetSlug, isMirror: false, message: msg });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Code sandbox ingestion failed" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSelectVideo = async (file: File | null) => {
    if (!file) return;
    setVideoFile(file);
    setVideoAnalysis(null);
    setStatus({ kind: "info", text: `Analyzing motion energy curve in ${file.name}...` });
    try {
      const analysis = await analyzeVideoMotion(file, (msg) => setVideoProgress(msg));
      setVideoAnalysis(analysis);
      setVideoProgress("");
      const baseSlug = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
      if (baseSlug) setSlug(baseSlug);
      setStatus({
        kind: "success",
        text: `Analyzed ${analysis.durationSec}s · ${analysis.keyframes.length} keyframes · ${analysis.estimatedEasingProfile}`,
      });
    } catch (err: any) {
      setVideoProgress("");
      setStatus({ kind: "error", text: `Video analysis error: ${err?.message || "Could not decode video"}` });
    }
  };

  const handleUploadVideo = async () => {
    if (!videoFile || !videoAnalysis) return;
    setIsBusy(true);
    setStatus({ kind: "info", text: "Uploading video, 4x3 motion storyboard, peak frame & motion telemetry..." });
    try {
      const targetSlug = (slug.trim() || `video-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-");

      const fd = new FormData();
      fd.append("slug", targetSlug);
      fd.append("mode", "video");
      fd.append("category", category);
      fd.append("itemType", itemType);
      fd.append("tier", tier);
      fd.append("theme", theme);
      fd.append("file", videoFile);
      fd.append("storyboard", videoAnalysis.storyboardDataUrl);
      fd.append("peakFrame", videoAnalysis.peakFrameDataUrl);
      fd.append(
        "frames",
        JSON.stringify(videoAnalysis.keyframes.slice(0, 6).map((k) => k.dataUrl))
      );
      fd.append(
        "motionTelemetry",
        JSON.stringify({
          fileName: videoAnalysis.fileName,
          durationSec: videoAnalysis.durationSec,
          width: videoAnalysis.width,
          height: videoAnalysis.height,
          estimatedEntryMs: videoAnalysis.estimatedEntryMs,
          estimatedActiveMs: videoAnalysis.estimatedActiveMs,
          estimatedEasingProfile: videoAnalysis.estimatedEasingProfile,
          energySeries: videoAnalysis.energySeries,
          keyframes: videoAnalysis.keyframes.map(({ dataUrl: _omit, ...rest }) => rest),
        })
      );

      const res = await fetch("/api/rea/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      const msg = `Uploaded video motion specimen ${targetSlug}`;
      setStatus({ kind: "success", text: msg });
      await onIngestComplete({ slug: targetSlug, isMirror: false, message: msg });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Video upload failed" });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSelectVisionImage = async (file: File | null) => {
    if (!file) return;
    setVisionFile(file);
    setStatus({ kind: "info", text: `Extracting color palette & aspect tokens from ${file.name}...` });
    try {
      const brief = await analyzeScreenshotBrief(file);
      setVisionBrief(brief);
      const baseSlug = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
      if (baseSlug) setSlug(baseSlug);
      setStatus({
        kind: "success",
        text: `Extracted ${brief.mood} palette (${brief.width}×${brief.height} · ${brief.aspectRatio})`,
      });
    } catch (err: any) {
      setStatus({ kind: "error", text: `Image analysis error: ${err?.message || "Invalid image"}` });
    }
  };

  const handleUploadVision = async () => {
    if (!visionFile || !visionBrief) return;
    setIsBusy(true);
    setStatus({ kind: "info", text: "Saving screenshot vision brief & palette specification..." });
    try {
      const targetSlug = (slug.trim() || `vision-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-");

      const fd = new FormData();
      fd.append("slug", targetSlug);
      fd.append("mode", "vision");
      fd.append("category", category);
      fd.append("itemType", itemType);
      fd.append("tier", tier);
      fd.append("theme", theme);
      fd.append("file", visionFile);
      fd.append(
        "visionBrief",
        JSON.stringify({
          fileName: visionBrief.fileName,
          width: visionBrief.width,
          height: visionBrief.height,
          aspectRatio: visionBrief.aspectRatio,
          mood: visionBrief.mood,
          palette: visionBrief.palette,
          notes: visionNotes.trim(),
        })
      );

      const res = await fetch("/api/rea/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      const msg = `Saved screenshot vision brief ${targetSlug}`;
      setStatus({ kind: "success", text: msg });
      await onIngestComplete({ slug: targetSlug, isMirror: false, message: msg });
    } catch (err: any) {
      setStatus({ kind: "error", text: err?.message || "Vision brief upload failed" });
    } finally {
      setIsBusy(false);
    }
  };

  const surfaceCls = isDark
    ? "bg-zinc-950/90 border-zinc-800/80 text-zinc-100"
    : "bg-white border-zinc-200 text-zinc-900";
  const inputCls = isDark
    ? "bg-zinc-900/90 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-500"
    : "bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-700";
  const mutedCls = isDark ? "text-zinc-400" : "text-zinc-500";

  const tabs: { id: ReaDockTab; label: string; icon: React.ReactNode; sub: string }[] = [
    { id: "url", label: "Smart URL", icon: <Globe className="w-3.5 h-3.5" />, sub: "Site · Mirror · Sandbox · Repo" },
    { id: "code", label: "Code Sandbox", icon: <Code2 className="w-3.5 h-3.5" />, sub: "HTML/CSS/JS · TSX" },
    { id: "video", label: "Video Motion", icon: <Film className="w-3.5 h-3.5" />, sub: "Energy Curve · 4x3 Sheet" },
    { id: "vision", label: "Vision Brief", icon: <ImageIcon className="w-3.5 h-3.5" />, sub: "Figma / Screenshot" },
    { id: "clipper", label: "Live Clipper", icon: <MousePointerClick className="w-3.5 h-3.5" />, sub: "Alt+S · Multi-State REC" },
  ];

  // Build SVG path for video motion sparkline
  const sparklinePoints = useMemo(() => {
    if (!videoAnalysis?.energySeries?.length) return "";
    const pts = videoAnalysis.energySeries;
    const maxE = Math.max(0.01, ...pts.map((p) => p.energy));
    return pts
      .map((p, i) => {
        const x = (i / Math.max(1, pts.length - 1)) * 280;
        const y = 44 - (p.energy / maxE) * 38;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [videoAnalysis]);

  return (
    <section
      className={`rounded-2xl border overflow-hidden shadow-sm transition-colors ${surfaceCls}`}
    >
      {/* 5-Channel Tab Bar */}
      <div
        className={`flex flex-wrap items-center gap-1 p-2 border-b ${
          isDark ? "border-zinc-800/80 bg-zinc-900/50" : "border-zinc-200 bg-zinc-50"
        }`}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatus(null);
              }}
              className={`group flex items-center gap-2 px-3 py-2 rounded-xl text-left transition-transform duration-150 active:scale-[0.98] ${
                active
                  ? isDark
                    ? "bg-zinc-100 text-zinc-950 font-semibold shadow-sm"
                    : "bg-zinc-900 text-white font-semibold shadow-sm"
                  : isDark
                  ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70"
                  : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60"
              }`}
            >
              {tab.icon}
              <span className="text-xs tracking-tight">{tab.label}</span>
              <span
                className={`hidden xl:inline text-[10px] font-normal ${
                  active ? (isDark ? "text-zinc-600" : "text-zinc-300") : mutedCls
                }`}
              >
                {tab.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Shared Target Metadata Strip */}
      <div
        className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 px-4 py-3 border-b ${
          isDark ? "border-zinc-800/70 bg-zinc-950/60" : "border-zinc-200/80 bg-zinc-50/50"
        }`}
      >
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label className={`block text-[10px] uppercase tracking-wider font-medium mb-1 ${mutedCls}`}>
            Specimen Slug
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. 3d-pets or hero-aurora"
            className={`w-full h-8 px-2.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] uppercase tracking-wider font-medium mb-1 ${mutedCls}`}>
            Granularity
          </label>
          <select
            value={itemType}
            onChange={(e) => setItemType(e.target.value as ItemType)}
            className={`w-full h-8 px-2 rounded-lg border text-xs outline-none ${inputCls}`}
          >
            <option value="primitive">Primitive</option>
            <option value="section">Section</option>
            <option value="template">Full Template</option>
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className={`text-[10px] uppercase tracking-wider font-medium ${mutedCls}`}>
              Category
            </label>
            <button
              type="button"
              onClick={() => setShowNewCat((s) => !s)}
              className="text-[10px] text-sky-400 hover:underline inline-flex items-center gap-0.5"
            >
              <Plus className="w-2.5 h-2.5" /> New
            </button>
          </div>
          {showNewCat ? (
            <div className="flex gap-1">
              <input
                type="text"
                value={newCatLabel}
                onChange={(e) => setNewCatLabel(e.target.value)}
                placeholder="Audio FX"
                className={`w-full h-8 px-2 rounded-lg border text-xs outline-none ${inputCls}`}
              />
              <Button
                type="button"
                size="sm"
                className="h-8 px-2 text-xs"
                onClick={async () => {
                  if (!newCatLabel.trim()) return;
                  await onCreateCategory(newCatLabel.trim());
                  setNewCatLabel("");
                  setShowNewCat(false);
                }}
              >
                Add
              </Button>
            </div>
          ) : (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as VaultCategory)}
              className={`w-full h-8 px-2 rounded-lg border text-xs outline-none ${inputCls}`}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className={`block text-[10px] uppercase tracking-wider font-medium mb-1 ${mutedCls}`}>
            Tier
          </label>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as SectionTier)}
            className={`w-full h-8 px-2 rounded-lg border text-xs outline-none ${inputCls}`}
          >
            <option value="pro">Pro (Awwwards)</option>
            <option value="free">Free Tier</option>
          </select>
        </div>

        <div>
          <label className={`block text-[10px] uppercase tracking-wider font-medium mb-1 ${mutedCls}`}>
            Default Theme
          </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as WuiTheme)}
            className={`w-full h-8 px-2 rounded-lg border text-xs outline-none ${inputCls}`}
          >
            {REA_THEME_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Channel Body */}
      <div className="p-4 sm:p-5">
        {/* CHANNEL 1: SMART URL OMNIBAR */}
        {activeTab === "url" && (
          <form onSubmit={handleUrlIngest} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Globe className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedCls}`} />
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUrlInput(val);
                    const inferred = slugifyHostname(val);
                    if (inferred) setSlug(inferred);
                  }}
                  placeholder="Paste any Awwwards URL, WebGL site, CueDesign/CodePen sandbox, GitHub repo, or .mp4..."
                  className={`w-full h-11 pl-9 pr-3 rounded-xl border text-sm outline-none ${inputCls}`}
                />
              </div>
              <Button
                type="submit"
                disabled={isBusy}
                className="h-11 px-5 rounded-xl text-xs font-semibold gap-2 active:scale-[0.98]"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Harvesting...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    {detectedKind === "full-mirror" ? "Run Full Mirror" : "Harvest Telemetry"}
                  </>
                )}
              </Button>
            </div>

            {/* Auto-classification + Strategy Override Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${strategyMeta[detectedKind].tone}`}
                >
                  <Layers className="w-3 h-3" />
                  {strategyMeta[detectedKind].label}
                </span>
                <span className={`text-xs ${mutedCls}`}>{strategyMeta[detectedKind].hint}</span>
              </div>

              <div
                className={`inline-flex items-center rounded-lg p-0.5 border text-[11px] ${
                  isDark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-zinc-100"
                }`}
              >
                {(
                  [
                    { id: "auto", label: "Auto" },
                    { id: "capture", label: "4-Phase Capture" },
                    { id: "mirror", label: "Full Mirror" },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setUrlStrategy(mode.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      urlStrategy === mode.id
                        ? isDark
                          ? "bg-zinc-100 text-zinc-950 font-semibold"
                          : "bg-zinc-900 text-white font-semibold"
                        : mutedCls
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Advanced Options */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="md:col-span-2">
                <label className={`block text-[10px] uppercase tracking-wider font-medium mb-1 ${mutedCls}`}>
                  Target CSS Selector (used in 4-Phase Capture)
                </label>
                <input
                  type="text"
                  value={selectorInput}
                  onChange={(e) => setSelectorInput(e.target.value)}
                  className={`w-full h-8 px-2.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
                />
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={captureTransitions}
                    onChange={(e) => setCaptureTransitions(e.target.checked)}
                    className="rounded border-zinc-600"
                  />
                  <span>Capture Page Transitions (click internal link)</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isInteractiveMirror}
                    onChange={(e) => setIsInteractiveMirror(e.target.checked)}
                    className="rounded border-zinc-600"
                  />
                  <span>Interactive Mirror (visible Chrome window)</span>
                </label>
              </div>
            </div>
          </form>
        )}

        {/* CHANNEL 2: UNIVERSAL CODE & COMPONENT SANDBOX */}
        {activeTab === "code" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`inline-flex items-center rounded-lg p-0.5 border text-xs ${
                  isDark ? "border-zinc-800 bg-zinc-900" : "border-zinc-200 bg-zinc-100"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCodeFormat("web")}
                  className={`px-3 py-1 rounded-md ${
                    codeFormat === "web"
                      ? isDark
                        ? "bg-zinc-100 text-zinc-950 font-semibold"
                        : "bg-zinc-900 text-white font-semibold"
                      : mutedCls
                  }`}
                >
                  HTML + CSS + JS (3-Pane)
                </button>
                <button
                  type="button"
                  onClick={() => setCodeFormat("tsx")}
                  className={`px-3 py-1 rounded-md ${
                    codeFormat === "tsx"
                      ? isDark
                        ? "bg-zinc-100 text-zinc-950 font-semibold"
                        : "bg-zinc-900 text-white font-semibold"
                      : mutedCls
                  }`}
                >
                  Single-File React / TSX
                </button>
              </div>

              <Button
                type="button"
                disabled={isBusy}
                onClick={handleCodeIngest}
                className="h-9 px-4 rounded-xl text-xs font-semibold gap-2 active:scale-[0.98]"
              >
                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Render & Save Specimen
              </Button>
            </div>

            {codeFormat === "web" ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-[10px] uppercase tracking-wider font-mono mb-1 ${mutedCls}`}>
                    HTML
                  </label>
                  <textarea
                    value={htmlCode}
                    onChange={(e) => setHtmlCode(e.target.value)}
                    rows={8}
                    spellCheck={false}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono leading-relaxed outline-none resize-y ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] uppercase tracking-wider font-mono mb-1 ${mutedCls}`}>
                    CSS (Tailwind v4 Ready)
                  </label>
                  <textarea
                    value={cssCode}
                    onChange={(e) => setCssCode(e.target.value)}
                    rows={8}
                    spellCheck={false}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono leading-relaxed outline-none resize-y ${inputCls}`}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] uppercase tracking-wider font-mono mb-1 ${mutedCls}`}>
                    JS (GSAP 3.15 · Three r186 · Lenis)
                  </label>
                  <textarea
                    value={jsCode}
                    onChange={(e) => setJsCode(e.target.value)}
                    rows={8}
                    spellCheck={false}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono leading-relaxed outline-none resize-y ${inputCls}`}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className={`block text-[10px] uppercase tracking-wider font-mono mb-1 ${mutedCls}`}>
                  Single-File React / TSX Component (Rendered Live via Babel + Tailwind v4 Play CDN)
                </label>
                <textarea
                  value={tsxCode}
                  onChange={(e) => setTsxCode(e.target.value)}
                  rows={10}
                  spellCheck={false}
                  className={`w-full p-3 rounded-xl border text-xs font-mono leading-relaxed outline-none resize-y ${inputCls}`}
                />
              </div>
            )}
          </div>
        )}

        {/* CHANNEL 3: SMART VIDEO & SCREEN-RECORDING MOTION ANALYZER */}
        {activeTab === "video" && (
          <div className="space-y-4">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => handleSelectVideo(e.target.files?.[0] || null)}
            />
            <div
              onClick={() => videoInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSelectVideo(e.dataTransfer.files?.[0] || null);
              }}
              className={`cursor-pointer rounded-xl border border-dashed p-6 text-center transition-colors ${
                isDark
                  ? "border-zinc-700 hover:border-zinc-500 bg-zinc-900/40"
                  : "border-zinc-300 hover:border-zinc-500 bg-zinc-50"
              }`}
            >
              <Upload className={`w-6 h-6 mx-auto mb-2 ${mutedCls}`} />
              <p className="text-sm font-medium">
                {videoFile ? videoFile.name : "Drop an .mp4, .webm, or .mov motion recording"}
              </p>
              <p className={`text-xs mt-1 ${mutedCls}`}>
                {videoProgress ||
                  "Automatically computes luminance motion-energy curve, isolates Entry / Peak / Hold / Exit keyframes, estimates easing curve, and builds a 4×3 storyboard."}
              </p>
            </div>

            {videoAnalysis && (
              <div
                className={`rounded-xl border p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 ${
                  isDark ? "border-zinc-800 bg-zinc-900/50" : "border-zinc-200 bg-zinc-50"
                }`}
              >
                <div className="space-y-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400">
                    Motion Energy Telemetry
                  </div>
                  <svg viewBox="0 0 280 50" className="w-full h-14 rounded-lg bg-zinc-950 p-1">
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      points={sparklinePoints}
                    />
                  </svg>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-zinc-800/70 px-2.5 py-1.5">
                      <span className={`block text-[10px] ${mutedCls}`}>Entry Onset</span>
                      <span className="font-mono font-semibold">{videoAnalysis.estimatedEntryMs}ms</span>
                    </div>
                    <div className="rounded-lg border border-zinc-800/70 px-2.5 py-1.5">
                      <span className={`block text-[10px] ${mutedCls}`}>Active Span</span>
                      <span className="font-mono font-semibold">{videoAnalysis.estimatedActiveMs}ms</span>
                    </div>
                  </div>
                  <p className={`text-[11px] font-mono ${mutedCls}`}>
                    Est. Ease: {videoAnalysis.estimatedEasingProfile}
                  </p>
                  <Button
                    type="button"
                    disabled={isBusy}
                    onClick={handleUploadVideo}
                    className="w-full h-9 rounded-xl text-xs font-semibold gap-2"
                  >
                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Save Video & Storyboard to Lab
                  </Button>
                </div>

                <div className="lg:col-span-2">
                  <div className="text-[11px] font-mono uppercase tracking-wider mb-2 opacity-70">
                    Compiled 4×3 Annotated Storyboard
                  </div>
                  <img
                    src={videoAnalysis.storyboardDataUrl}
                    alt="Annotated video motion storyboard"
                    className="w-full rounded-lg border border-zinc-800 object-cover max-h-60"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* CHANNEL 4: SCREENSHOT / FIGMA FRAME VISION BRIEF */}
        {activeTab === "vision" && (
          <div className="space-y-4">
            <input
              ref={visionInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleSelectVisionImage(e.target.files?.[0] || null)}
            />
            <div
              onClick={() => visionInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSelectVisionImage(e.dataTransfer.files?.[0] || null);
              }}
              className={`cursor-pointer rounded-xl border border-dashed p-6 text-center transition-colors ${
                isDark
                  ? "border-zinc-700 hover:border-zinc-500 bg-zinc-900/40"
                  : "border-zinc-300 hover:border-zinc-500 bg-zinc-50"
              }`}
            >
              <ImageIcon className={`w-6 h-6 mx-auto mb-2 ${mutedCls}`} />
              <p className="text-sm font-medium">
                {visionFile ? visionFile.name : "Drop a Figma export, Dribbble shot, or website screenshot"}
              </p>
              <p className={`text-xs mt-1 ${mutedCls}`}>
                Auto-extracts Ground / Surface / Ink / Accent color tokens, dark/light polarity, and generates a structured Vision BUILD_SPEC.
              </p>
            </div>

            {visionBrief && (
              <div
                className={`rounded-xl border p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 ${
                  isDark ? "border-zinc-800 bg-zinc-900/50" : "border-zinc-200 bg-zinc-50"
                }`}
              >
                <div>
                  <img
                    src={visionBrief.dataUrl}
                    alt="Dropped visual brief"
                    className="w-full max-h-48 object-cover rounded-lg border border-zinc-800"
                  />
                </div>
                <div className="lg:col-span-2 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        ["Ground", visionBrief.palette.ground],
                        ["Surface", visionBrief.palette.surface],
                        ["Ink", visionBrief.palette.ink],
                        ["Accent", visionBrief.palette.accent],
                      ] as const
                    ).map(([label, hex]) => (
                      <div
                        key={label}
                        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-zinc-800/70 text-xs font-mono"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ background: hex }}
                        />
                        <span className={mutedCls}>{label}</span>
                        <span>{hex}</span>
                      </div>
                    ))}
                    <span className="text-xs font-mono opacity-70">
                      {visionBrief.width}×{visionBrief.height} ({visionBrief.aspectRatio} · {visionBrief.mood})
                    </span>
                  </div>

                  <textarea
                    value={visionNotes}
                    onChange={(e) => setVisionNotes(e.target.value)}
                    rows={3}
                    placeholder="Optional motion choreography notes (e.g. 'Sticky left column with right image scrub + SplitText headline mask reveal on load')..."
                    className={`w-full p-2.5 rounded-xl border text-xs outline-none ${inputCls}`}
                  />

                  <Button
                    type="button"
                    disabled={isBusy}
                    onClick={handleUploadVision}
                    className="h-9 px-4 rounded-xl text-xs font-semibold gap-2"
                  >
                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Save Vision Brief to Lab
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CHANNEL 5: LIVE WUI CLIPPER EXTENSION */}
        {activeTab === "clipper" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
            <div className="lg:col-span-2 space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold">
                <Terminal className="w-4 h-4 text-sky-400" />
                WUI Live Clipper Extension v2 (Brave / Chrome)
              </div>
              <p className={`text-xs leading-relaxed ${mutedCls}`}>
                Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-100 font-mono text-[10px]">Alt+S</kbd>{" "}
                on any live Awwwards site to summon the floating HUD. Click{" "}
                <span className="font-mono text-rose-400 font-semibold">● REC</span> to capture live hover,
                click, and scroll DOM/transform mutations + WebGL shaders before clipping directly into this feed.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1.5"
                  onClick={() => {
                    navigator.clipboard.writeText("e:\\PROJECTS\\web\\wui\\tools\\wui-clipper");
                    setCopiedExtPath(true);
                    setTimeout(() => setCopiedExtPath(false), 1800);
                  }}
                >
                  {copiedExtPath ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedExtPath ? "Copied Extension Path" : "Copy Unpacked Extension Folder"}
                </Button>
                <span className={`text-[11px] font-mono ${mutedCls}`}>
                  brave://extensions → Developer Mode → Load Unpacked
                </span>
              </div>
            </div>

            <div className="flex lg:justify-end">
              <button
                type="button"
                onClick={() => setIsAutoRefreshing(!isAutoRefreshing)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  isAutoRefreshing
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : isDark
                    ? "border-zinc-800 bg-zinc-900 text-zinc-400"
                    : "border-zinc-200 bg-zinc-100 text-zinc-600"
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isAutoRefreshing ? "animate-spin" : ""}`} />
                {isAutoRefreshing ? "Live Feed Polling (5s)" : "Polling Paused"}
              </button>
            </div>
          </div>
        )}

        {/* Inline Status Banner (zero alert() dialogs) */}
        {status && (
          <div
            className={`mt-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${
              status.kind === "error"
                ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                : status.kind === "success"
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-sky-500/40 bg-sky-500/10 text-sky-400"
            }`}
          >
            {status.kind === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : status.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
            )}
            <span className="leading-snug">{status.text}</span>
          </div>
        )}
      </div>
    </section>
  );
}
