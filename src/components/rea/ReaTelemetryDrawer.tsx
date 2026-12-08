"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Film,
  Cpu,
  Gauge,
  ShieldAlert,
  Save,
  Copy,
  Check,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AssetManifest, AssetManifestSlot, ReplacementTier } from "@/lib/rea-assets";
import { buildStage2Prompt } from "@/lib/rea-prompts";
import type { ReaDeepInspectionData } from "@/components/rea/types";

interface ReaTelemetryDrawerProps {
  isDark: boolean;
  open: boolean;
  slug: string | null;
  isMirror: boolean;
  itemMeta: { category: string; itemType: string; theme: string; engineLock: string };
  onClose: () => void;
}

type DrawerTab = "timeline" | "engines" | "perf" | "assets";

const TIER_OPTIONS: { value: ReplacementTier; label: string }[] = [
  { value: "local-procedural", label: "Tier 1 · Local / Procedural" },
  { value: "lummi-match", label: "Tier 2 · Lummi Match" },
  { value: "ai-brief", label: "Tier 3 · AI Image Brief" },
  { value: "keep-mechanic", label: "Keep Mechanic Only" },
];

export function ReaTelemetryDrawer({
  isDark,
  open,
  slug,
  isMirror,
  itemMeta,
  onClose,
}: ReaTelemetryDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("timeline");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ReaDeepInspectionData | null>(null);
  const [manifestDraft, setManifestDraft] = useState<AssetManifest | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSaveNote(null);

    fetch(`/api/rea/assets?slug=${encodeURIComponent(slug)}&isMirror=${isMirror ? "1" : "0"}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || "Failed to load inspection data");
        return json as ReaDeepInspectionData;
      })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setManifestDraft(payload.manifest);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Inspection load failed");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, slug, isMirror]);

  const videoSparkline = useMemo(() => {
    const series = data?.videoMotion?.energySeries;
    if (!Array.isArray(series) || !series.length) return "";
    const maxE = Math.max(0.01, ...series.map((p: any) => p.energy || 0));
    return series
      .map((p: any, i: number) => {
        const x = (i / Math.max(1, series.length - 1)) * 420;
        const y = 64 - ((p.energy || 0) / maxE) * 56;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [data]);

  if (!open || !slug) return null;

  const updateSlot = (id: string, patch: Partial<AssetManifestSlot>) => {
    setManifestDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        slots: prev.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      };
    });
  };

  const handleSaveManifest = async () => {
    if (!manifestDraft) return;
    setSaving(true);
    setSaveNote(null);
    try {
      const res = await fetch("/api/rea/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, isMirror, manifest: manifestDraft }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Save failed");
      setSaveNote("Saved ASSET_MANIFEST.json to disk.");
    } catch (err: any) {
      setSaveNote(`Error: ${err?.message || "Could not save manifest"}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyStage2WithManifest = () => {
    const prompt = buildStage2Prompt({
      slug,
      category: itemMeta.category,
      itemType: itemMeta.itemType,
      theme: itemMeta.theme,
      engineLock: itemMeta.engineLock,
      isMirror,
      targetNiche: manifestDraft?.targetNiche,
      assetManifest: manifestDraft,
    });
    navigator.clipboard.writeText(prompt);
    setCopiedId("stage2");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const panelBg = isDark
    ? "bg-zinc-950 border-zinc-800 text-zinc-100"
    : "bg-white border-zinc-200 text-zinc-900";
  const cardBg = isDark
    ? "bg-zinc-900/60 border-zinc-800"
    : "bg-zinc-50 border-zinc-200";
  const mutedCls = isDark ? "text-zinc-400" : "text-zinc-500";
  const inputCls = isDark
    ? "bg-zinc-950 border-zinc-800 text-zinc-100"
    : "bg-white border-zinc-300 text-zinc-900";

  const perf = data?.telemetry?.performance || {};
  const reducedMotion = data?.telemetry?.reducedMotionAudit;
  const webgl = data?.telemetry?.webgl || data?.telemetry?.webglStats || {};
  const gsapInfo = data?.telemetry?.gsap || {};
  const navInfo = data?.telemetry?.navigation || {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-xs"
      />

      {/* Slide-over panel */}
      <aside
        className={`relative z-10 w-full max-w-4xl h-full border-l flex flex-col shadow-2xl ${panelBg}`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
            isDark ? "border-zinc-800" : "border-zinc-200"
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-400">
                {isMirror ? "FULL MIRROR" : "SPECIMEN"}
              </span>
              <h2 className="text-base font-semibold tracking-tight truncate">{slug}</h2>
            </div>
            <p className={`text-xs mt-0.5 font-mono ${mutedCls}`}>
              Engine Lock: {itemMeta.engineLock.toUpperCase()} · {itemMeta.category} · theme:{itemMeta.theme}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-zinc-500/15 transition-colors"
            aria-label="Close telemetry drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div
          className={`px-5 py-2 border-b flex flex-wrap items-center gap-1.5 ${
            isDark ? "border-zinc-800 bg-zinc-900/40" : "border-zinc-200 bg-zinc-50"
          }`}
        >
          {(
            [
              { id: "timeline", label: "4-Phase Timeline", icon: <Film className="w-3.5 h-3.5" /> },
              { id: "engines", label: "Engines & Shaders", icon: <Cpu className="w-3.5 h-3.5" /> },
              { id: "perf", label: "Performance & A11y", icon: <Gauge className="w-3.5 h-3.5" /> },
              { id: "assets", label: "Asset Manifest (De-Clone)", icon: <ShieldAlert className="w-3.5 h-3.5" /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tab === item.id
                  ? isDark
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-white"
                  : mutedCls
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && (
            <div className="py-16 flex items-center justify-center gap-2 text-xs font-mono opacity-75">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading telemetry, shaders & asset manifest...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {!loading && !error && data && (
            <>
              {/* TAB 1: 4-PHASE TIMELINE */}
              {tab === "timeline" && (
                <div className="space-y-5">
                  {data.videoMotion && (
                    <div className={`p-4 rounded-xl border ${cardBg} space-y-2.5`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">Video Motion Energy Curve</span>
                        <span className={`text-xs font-mono ${mutedCls}`}>
                          {data.videoMotion.durationSec}s · Entry {data.videoMotion.estimatedEntryMs}ms · Active{" "}
                          {data.videoMotion.estimatedActiveMs}ms
                        </span>
                      </div>
                      <svg viewBox="0 0 420 70" className="w-full h-16 rounded-lg bg-zinc-950 p-1">
                        <polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={videoSparkline} />
                      </svg>
                      <p className={`text-xs font-mono ${mutedCls}`}>
                        Estimated Curve: {data.videoMotion.estimatedEasingProfile}
                      </p>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider mb-3 opacity-75">
                      Captured Motion Phases ({data.phases.length})
                    </h3>
                    {data.phases.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {data.phases.map((p) => (
                          <div key={p.name} className={`rounded-xl border overflow-hidden ${cardBg}`}>
                            <img
                              src={p.url}
                              alt={p.name}
                              className="w-full aspect-video object-cover object-top"
                            />
                            <div className="px-3 py-2 text-[11px] font-mono flex items-center justify-between">
                              <span>{p.name.replace(/\.\w+$/, "")}</span>
                              <a
                                href={p.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-400 hover:underline"
                              >
                                Full PNG
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className={`p-6 rounded-xl border text-center text-xs ${cardBg} ${mutedCls}`}>
                        No multi-phase screenshots found for this older capture. Re-run with Smart URL Omnibar to generate Entry / Scroll / Hover / Transition phase frames.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: ENGINES & SHADERS */}
              {tab === "engines" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      ["WebGL Contexts", webgl.contexts ?? 0],
                      ["GLSL Shaders", data?.telemetry?.shadersCount || data.shaders.length || webgl.shadersCount || 0],
                      ["WebGL Draw Calls", webgl.drawCalls ?? 0],
                      ["GSAP Pin Spacers", gsapInfo.pinSpacers ?? data?.telemetry?.pinSpacersCount ?? 0],
                      ["ScrollTriggers", gsapInfo.scrollTriggers?.length ?? 0],
                      ["Lenis Smooth", data.telemetry?.hasLenis ? "Detected" : "No"],
                      ["View Transitions", navInfo.hasViewTransitionApi || navInfo.viewTransitionCss ? "Yes" : "No"],
                      ["Transition Libs", (navInfo.routerLibs || []).join(", ") || "None"],
                    ].map(([label, val]) => (
                      <div key={String(label)} className={`p-3 rounded-xl border ${cardBg}`}>
                        <span className={`block text-[10px] uppercase tracking-wider ${mutedCls}`}>
                          {label}
                        </span>
                        <span className="mt-1 block text-sm font-mono font-semibold">{String(val)}</span>
                      </div>
                    ))}
                  </div>

                  {data.shaders.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-xs font-mono uppercase tracking-wider opacity-75">
                        Intercepted GLSL Shaders ({data.shaders.length})
                      </h3>
                      {data.shaders.map((sh) => (
                        <div key={sh.name} className={`rounded-xl border overflow-hidden ${cardBg}`}>
                          <div className="px-3 py-2 border-b border-zinc-800/70 flex items-center justify-between text-xs font-mono">
                            <span>{sh.name}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(sh.source);
                                setCopiedId(sh.name);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                            >
                              {copiedId === sh.name ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              Copy GLSL
                            </button>
                          </div>
                          <pre className="p-3 text-[11px] font-mono overflow-x-auto max-h-60 leading-relaxed">
                            {sh.source}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}

                  {data.bundleAnalysis && (
                    <div className={`rounded-xl border overflow-hidden ${cardBg}`}>
                      <div className="px-3 py-2 border-b border-zinc-800/70 text-xs font-mono">
                        BUNDLE_ANALYSIS.md (AST-Aware Deobfuscation Excerpt)
                      </div>
                      <pre className="p-3 text-[11px] font-mono whitespace-pre-wrap overflow-x-auto max-h-72 leading-relaxed">
                        {data.bundleAnalysis}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PERFORMANCE & A11Y */}
              {tab === "perf" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      ["Avg Frame Rate", perf.avgFps ? `${perf.avgFps} FPS` : "N/A"],
                      ["Min Frame Rate", perf.minFps ? `${perf.minFps} FPS` : "N/A"],
                      ["LCP", perf.lcpMs ? `${Math.round(perf.lcpMs)} ms` : "N/A"],
                      ["CLS", typeof perf.cls === "number" ? perf.cls.toFixed(4) : "N/A"],
                      ["Long Tasks (>50ms)", perf.longTasksCount ?? 0],
                      ["DOM Nodes / will-change", `${perf.domNodes ?? "—"} / ${perf.willChangeCount ?? 0}`],
                    ].map(([label, val]) => (
                      <div key={String(label)} className={`p-3.5 rounded-xl border ${cardBg}`}>
                        <span className={`block text-[10px] uppercase tracking-wider ${mutedCls}`}>
                          {label}
                        </span>
                        <span className="mt-1 block text-base font-mono font-semibold">{String(val)}</span>
                      </div>
                    ))}
                  </div>

                  <div className={`p-4 rounded-xl border ${cardBg} flex items-start gap-3`}>
                    {reducedMotion?.hiddenCount === 0 ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs space-y-1">
                      <div className="font-semibold">
                        Reduced-Motion Accessibility Audit (`prefers-reduced-motion: reduce`)
                      </div>
                      <p className={mutedCls}>
                        {reducedMotion
                          ? reducedMotion.hiddenCount === 0
                            ? "PASS — 0 elements remained trapped at opacity: 0 when reduced motion was emulated."
                            : `WARN — ${reducedMotion.hiddenCount} elements stayed hidden at opacity: 0 under reduced motion. WUI Clean Code Contract requires wrapping GSAP entry reveals inside gsap.matchMedia().`
                          : "Run a fresh Smart URL capture to evaluate prefers-reduced-motion safety automatically."}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: INTERACTIVE ASSET REPLACEMENT MANIFEST (ANTI-CLONE) */}
              {tab === "assets" && manifestDraft && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-xl border ${cardBg} space-y-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold">Target Niche & Anti-Clone Config</div>
                        <p className={`text-[11px] ${mutedCls}`}>
                          Overall Clone Risk:{" "}
                          <span className="font-mono uppercase font-semibold text-amber-400">
                            {manifestDraft.overallCloneRisk}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={saving}
                          onClick={handleSaveManifest}
                          className="h-8 text-xs gap-1.5"
                        >
                          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Save Manifest
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleCopyStage2WithManifest}
                          className="h-8 text-xs gap-1.5"
                        >
                          {copiedId === "stage2" ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Copy Stage 2 Prompt
                        </Button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={manifestDraft.targetNiche}
                      onChange={(e) =>
                        setManifestDraft({ ...manifestDraft, targetNiche: e.target.value })
                      }
                      placeholder="Target brand / niche (e.g. Nordic Architectural Acoustics Studio)"
                      className={`w-full h-9 px-3 rounded-lg border text-xs outline-none ${inputCls}`}
                    />
                    {saveNote && <p className="text-[11px] font-mono text-emerald-400">{saveNote}</p>}
                  </div>

                  {/* Proprietary Font Substitution Table */}
                  {manifestDraft.fontMap.length > 0 && (
                    <div className={`p-4 rounded-xl border ${cardBg} space-y-2`}>
                      <div className="text-xs font-semibold">Typography Substitution (Zero Proprietary Fonts)</div>
                      <div className="space-y-1.5">
                        {manifestDraft.fontMap.map((f, idx) => (
                          <div
                            key={`${f.original}-${idx}`}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-zinc-800/40 last:border-0"
                          >
                            <span className="font-mono">{f.original}</span>
                            <span className="text-emerald-400 font-semibold">→ {f.wuiReplacement}</span>
                            <span className={`text-[11px] ${mutedCls}`}>{f.reason}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Per-Slot Replacement List */}
                  <div className="space-y-3">
                    <div className="text-xs font-mono uppercase tracking-wider opacity-75">
                      Detected Reference Slots ({manifestDraft.slots.length})
                    </div>
                    {manifestDraft.slots.map((slot) => (
                      <div key={slot.id} className={`p-3.5 rounded-xl border space-y-2.5 ${cardBg}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-200 text-[10px] font-mono uppercase">
                              {slot.kind}
                            </span>
                            <span className="text-xs font-semibold truncate">{slot.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase ${
                                slot.cloneRisk === "high"
                                  ? "bg-rose-500/15 text-rose-400"
                                  : slot.cloneRisk === "medium"
                                  ? "bg-amber-500/15 text-amber-400"
                                  : "bg-emerald-500/15 text-emerald-400"
                              }`}
                            >
                              risk:{slot.cloneRisk}
                            </span>
                          </div>

                          <select
                            value={slot.tier}
                            onChange={(e) =>
                              updateSlot(slot.id, { tier: e.target.value as ReplacementTier })
                            }
                            className={`h-7 px-2 rounded-lg border text-[11px] outline-none ${inputCls}`}
                          >
                            {TIER_OPTIONS.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className={`text-[11px] font-mono truncate ${mutedCls}`}>
                          Original: {slot.originalRef}
                        </div>

                        {/* Quick picker when Tier 1 (Local Packs) or Tier 2 (Lummi) */}
                        {slot.tier === "local-procedural" && (
                          <div className="flex flex-wrap gap-1.5">
                            {data.localPacks.slice(0, 6).map((pack) => (
                              <button
                                key={pack.id}
                                type="button"
                                onClick={() => updateSlot(slot.id, { replacementValue: pack.url })}
                                className={`px-2 py-1 rounded-md border text-[10px] font-mono transition-colors ${
                                  slot.replacementValue === pack.url
                                    ? "border-sky-400 bg-sky-500/15 text-sky-300"
                                    : "border-zinc-800 hover:border-zinc-600"
                                }`}
                              >
                                {pack.label}
                              </button>
                            ))}
                          </div>
                        )}

                        {slot.tier === "lummi-match" && (
                          <div className="flex gap-2 overflow-x-auto pb-1">
                            {data.lummiCatalog.slice(0, 8).map((asset) => (
                              <button
                                key={asset.id}
                                type="button"
                                onClick={() => updateSlot(slot.id, { replacementValue: asset.url })}
                                className={`shrink-0 w-16 h-11 rounded-md overflow-hidden border-2 ${
                                  slot.replacementValue === asset.url
                                    ? "border-sky-400"
                                    : "border-transparent opacity-75 hover:opacity-100"
                                }`}
                                title={asset.title}
                              >
                                <img
                                  src={asset.url}
                                  alt={asset.title}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        <input
                          type="text"
                          value={slot.replacementValue}
                          onChange={(e) => updateSlot(slot.id, { replacementValue: e.target.value })}
                          placeholder="Replacement URL, procedural note, or original copy..."
                          className={`w-full h-8 px-2.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
                        />

                        {slot.tier === "ai-brief" && (
                          <textarea
                            rows={2}
                            value={slot.aiBrief || ""}
                            onChange={(e) => updateSlot(slot.id, { aiBrief: e.target.value })}
                            placeholder="Locked AI Image Regeneration prompt (composition, lighting, aspect ratio)..."
                            className={`w-full p-2 rounded-lg border text-xs outline-none ${inputCls}`}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
