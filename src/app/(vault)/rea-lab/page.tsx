"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ExternalLink,
  RefreshCw,
  Search,
  Square,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVault } from "@/components/vault/vault-context";
import { ReaOmnibarDock } from "@/components/rea/ReaOmnibarDock";
import { ReaCaptureCard } from "@/components/rea/ReaCaptureCard";
import { ReaTelemetryDrawer } from "@/components/rea/ReaTelemetryDrawer";
import type {
  ReaActiveReplay,
  ReaCaptureItem,
  ReaCategoryOption,
  ReaMirrorSite,
  ReaStatusMessage,
} from "@/components/rea/types";
import {
  buildDecomposePrompt,
  buildStage1Prompt,
  buildStage2Prompt,
} from "@/lib/rea-prompts";
import type { ItemType, SectionTier, VaultCategory, WuiTheme } from "@/registry/schema";
import categoriesData from "@/registry/categories.json";

type GridFilter = "all" | "mirrors" | "section" | "primitive" | "template";

export default function ReaLabPage() {
  const { vaultTheme } = useVault();
  const isDark = vaultTheme === "dark";

  // Target metadata for new ingests (defaults to Original / Bespoke theme freedom)
  const [slug, setSlug] = useState("3d-pets");
  const [itemType, setItemType] = useState<ItemType>("section");
  const [category, setCategory] = useState<VaultCategory>("sections-layouts");
  const [tier, setTier] = useState<SectionTier>("pro");
  const [theme, setTheme] = useState<WuiTheme>("original");

  const [categories, setCategories] = useState<ReaCategoryOption[]>(
    (categoriesData as any[]).map((c) => ({
      slug: c.slug,
      label: c.label,
      group: c.group,
    }))
  );

  // Specimens & Full-Site Mirrors
  const [captures, setCaptures] = useState<ReaCaptureItem[]>([]);
  const [mirrors, setMirrors] = useState<ReaMirrorSite[]>([]);
  const [activeReplay, setActiveReplay] = useState<ReaActiveReplay | null>(null);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Grid filter & search
  const [gridFilter, setGridFilter] = useState<GridFilter>("all");
  const [gridSearch, setGridSearch] = useState("");

  // Per-card state
  const [targetNiches, setTargetNiches] = useState<Record<string, string>>({});
  const [snapVersions, setSnapVersions] = useState<Record<string, number>>({});
  const [snappingSlug, setSnappingSlug] = useState<string | null>(null);
  const [deobfuscatingSlug, setDeobfuscatingSlug] = useState<string | null>(null);
  const [replayingSlug, setReplayingSlug] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<ReaStatusMessage | null>(null);

  // Slide-over Telemetry & Asset Manifest Drawer
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    slug: string | null;
    isMirror: boolean;
    meta: { category: string; itemType: string; theme: string; engineLock: string };
  }>({
    open: false,
    slug: null,
    isMirror: false,
    meta: { category: "sections-layouts", itemType: "section", theme: "original", engineLock: "css" },
  });

  const fetchAll = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const [capRes, mirRes, catRes] = await Promise.all([
        fetch("/api/rea"),
        fetch("/api/rea/mirror"),
        fetch("/api/rea/categories"),
      ]);
      if (capRes.ok) {
        const d = await capRes.json();
        if (Array.isArray(d.captures)) setCaptures(d.captures);
      }
      if (mirRes.ok) {
        const d = await mirRes.json();
        if (Array.isArray(d.sites)) setMirrors(d.sites);
        setActiveReplay(d.activeReplay || null);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        if (Array.isArray(d.categories)) setCategories(d.categories);
      }
    } catch {
      // ignore transient poll errors
    } finally {
      if (showSpinner) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  useEffect(() => {
    if (!isAutoRefreshing) return;
    const id = setInterval(() => fetchAll(false), 5000);
    return () => clearInterval(id);
  }, [isAutoRefreshing, fetchAll]);

  const handleCreateCategory = async (label: string) => {
    const res = await fetch("/api/rea/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    const data = await res.json();
    if (res.ok && data.category) {
      if (Array.isArray(data.categories)) setCategories(data.categories);
      setCategory(data.category.slug);
      setBanner({ kind: "success", text: `Created category "${data.category.label}"` });
    }
  };

  const handleSnap = async (targetSlug: string) => {
    setSnappingSlug(targetSlug);
    setBanner(null);
    try {
      const res = await fetch("/api/rea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", slug: targetSlug }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Snapshot failed");
      setSnapVersions((prev) => ({ ...prev, [targetSlug]: Date.now() }));
      setBanner({ kind: "success", text: `Rendered fresh Retina snapshot for ${targetSlug}` });
      await fetchAll(false);
    } catch (err: any) {
      setBanner({ kind: "error", text: err?.message || "Snapshot failed" });
    } finally {
      setSnappingSlug(null);
    }
  };

  const handleDeobfuscate = async (targetSlug: string, isMirror: boolean) => {
    setDeobfuscatingSlug(targetSlug);
    setBanner(null);
    try {
      const res = await fetch(isMirror ? "/api/rea/mirror" : "/api/rea/deobfuscate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isMirror ? { action: "deobfuscate", slug: targetSlug } : { slug: targetSlug }
        ),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Deobfuscation failed");
      setBanner({
        kind: "success",
        text: `AST-aware deobfuscation completed for ${targetSlug} (${(data.engineLock || data.mandatoryEngine || "done").toUpperCase()})`,
      });
      await fetchAll(false);
    } catch (err: any) {
      setBanner({ kind: "error", text: err?.message || "Deobfuscation failed" });
    } finally {
      setDeobfuscatingSlug(null);
    }
  };

  const handleToggleReplay = async (targetSlug: string, currentlyReplaying: boolean) => {
    setReplayingSlug(targetSlug);
    setBanner(null);
    try {
      const res = await fetch("/api/rea/mirror", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: currentlyReplaying ? "stop-serve" : "serve",
          slug: targetSlug,
          port: 4400,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Replay toggle failed");
      setBanner({
        kind: "success",
        text: currentlyReplaying
          ? `Stopped local replay server for ${targetSlug}`
          : `Offline replay running at http://localhost:${data.port || 4400}`,
      });
      await fetchAll(false);
    } catch (err: any) {
      setBanner({ kind: "error", text: err?.message || "Replay toggle failed" });
    } finally {
      setReplayingSlug(null);
    }
  };

  const handleCopyPrompt = async (
    targetSlug: string,
    isMirror: boolean,
    stage: 1 | 2 | "decompose",
    meta: { category: string; itemType: string; theme: string; engineLock: string }
  ) => {
    let manifest = null;
    if (stage === 2) {
      try {
        const res = await fetch(
          `/api/rea/assets?slug=${encodeURIComponent(targetSlug)}&isMirror=${isMirror ? "1" : "0"}`
        );
        if (res.ok) {
          const json = await res.json();
          manifest = json.manifest || null;
        }
      } catch {}
    }

    const input = {
      slug: targetSlug,
      category: meta.category,
      itemType: meta.itemType,
      theme: meta.theme,
      engineLock: meta.engineLock,
      isMirror,
      targetNiche: targetNiches[targetSlug] || manifest?.targetNiche || "",
      assetManifest: manifest,
    };

    const promptText =
      stage === 1
        ? buildStage1Prompt(input)
        : stage === 2
        ? buildStage2Prompt(input)
        : buildDecomposePrompt(input);

    await navigator.clipboard.writeText(promptText);
    const key = `${targetSlug}:${stage}`;
    setCopiedKey(key);
    setBanner({
      kind: "success",
      text: `Copied ${stage === 1 ? "Stage 1 (1:1 Twin)" : stage === 2 ? "Stage 2 (Asset-Aware De-Clone)" : "Decompose Atoms"} prompt for ${targetSlug}`,
    });
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const openInspector = (targetSlug: string, isMirror: boolean) => {
    const mirrorMatch = isMirror ? mirrors.find((m) => m.slug === targetSlug) : undefined;
    const capMatch = !isMirror ? captures.find((c) => c.name === targetSlug) : undefined;
    const recs = capMatch?.engineRecommendation || [];
    const engineLock = isMirror
      ? mirrorMatch?.engineLock || "css"
      : capMatch?.hasWebGLCanvas && recs.includes("gsap")
      ? "three+gsap"
      : capMatch?.hasWebGLCanvas
      ? "three"
      : recs[0] || "css";

    setDrawerState({
      open: true,
      slug: targetSlug,
      isMirror,
      meta: {
        category: isMirror ? "templates" : String(capMatch?.category || "sections-layouts"),
        itemType: isMirror ? "template" : String(capMatch?.itemType || "section"),
        theme: isMirror ? "original" : String(capMatch?.defaultTheme || capMatch?.theme || "original"),
        engineLock,
      },
    });
  };

  // Unified filtered feed (mirrors + captures)
  const filteredItems = useMemo(() => {
    const q = gridSearch.trim().toLowerCase();
    const list: ({ kind: "mirror"; item: ReaMirrorSite; ts: string } | { kind: "capture"; item: ReaCaptureItem; ts: string })[] = [];

    if (gridFilter === "all" || gridFilter === "mirrors") {
      for (const m of mirrors) {
        if (q && !m.slug.toLowerCase().includes(q) && !(m.sourceUrl || "").toLowerCase().includes(q)) {
          continue;
        }
        list.push({ kind: "mirror", item: m, ts: m.mirroredAt || "" });
      }
    }

    if (gridFilter !== "mirrors") {
      for (const c of captures) {
        const normType =
          c.itemType === "resource" || c.itemType === "primitive"
            ? "primitive"
            : c.itemType === "template"
            ? "template"
            : "section";
        if (gridFilter !== "all" && normType !== gridFilter) continue;
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !String(c.category || "").toLowerCase().includes(q) &&
          !String(c.url || "").toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({ kind: "capture", item: c, ts: c.timestamp || "" });
      }
    }

    return list.sort((a, b) => b.ts.localeCompare(a.ts));
  }, [mirrors, captures, gridFilter, gridSearch]);

  const mutedCls = isDark ? "text-zinc-400" : "text-zinc-500";

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Compact Architectural Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
            <Activity className="w-3.5 h-3.5" />
            WUI Reverse Engineering Workbench // v2
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            REA Lab — Omnivore Telemetry & De-Clone Studio
          </h1>
          <p className={`mt-1 text-xs sm:text-sm max-w-2xl ${mutedCls}`}>
            Harvest live Awwwards sites, WebGL shaders, GSAP choreography, videos, code sandboxes, or Figma frames — then originalize every reference asset with zero clone artifacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeReplay && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <a
                href={activeReplay.url}
                target="_blank"
                rel="noreferrer"
                className="hover:underline inline-flex items-center gap-1"
              >
                {activeReplay.slug} :{activeReplay.port}
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => handleToggleReplay(activeReplay.slug, true)}
                className="p-0.5 rounded hover:bg-emerald-500/20"
                title="Stop replay server"
              >
                <Square className="w-3 h-3" />
              </button>
            </div>
          )}

          <div
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono ${
              isDark ? "border-zinc-800 bg-zinc-950 text-zinc-300" : "border-zinc-200 bg-white text-zinc-700"
            }`}
          >
            {captures.length} captures · {mirrors.length} mirrors
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => fetchAll(true)}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </header>

      {/* 5-Channel Omnivore Ingestion Dock */}
      <ReaOmnibarDock
        isDark={isDark}
        slug={slug}
        setSlug={setSlug}
        itemType={itemType}
        setItemType={setItemType}
        category={category}
        setCategory={setCategory}
        tier={tier}
        setTier={setTier}
        theme={theme}
        setTheme={setTheme}
        categories={categories}
        onCreateCategory={handleCreateCategory}
        isAutoRefreshing={isAutoRefreshing}
        setIsAutoRefreshing={setIsAutoRefreshing}
        onIngestComplete={async ({ slug: newSlug, isMirror, message }) => {
          setBanner({ kind: "success", text: message });
          setSnapVersions((prev) => ({ ...prev, [newSlug]: Date.now() }));
          await fetchAll(false);
          openInspector(newSlug, Boolean(isMirror));
        }}
      />

      {/* Global Inline Action Banner */}
      {banner && (
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs ${
            banner.kind === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {banner.kind === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {banner.text}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-[11px] font-mono opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Unified Specimens & Mirrors Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${captures.length + mirrors.length})` },
              { id: "mirrors", label: `Full Mirrors (${mirrors.length})` },
              { id: "section", label: "Sections" },
              { id: "primitive", label: "Primitives" },
              { id: "template", label: "Templates" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setGridFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                gridFilter === f.id
                  ? isDark
                    ? "bg-zinc-100 text-zinc-950"
                    : "bg-zinc-900 text-white"
                  : isDark
                  ? "bg-zinc-900/70 text-zinc-400 hover:text-zinc-100 border border-zinc-800/70"
                  : "bg-zinc-100 text-zinc-600 hover:text-zinc-900 border border-zinc-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedCls}`} />
          <input
            type="search"
            value={gridSearch}
            onChange={(e) => setGridSearch(e.target.value)}
            placeholder="Filter specimens by slug, URL, category..."
            className={`w-full h-9 pl-8 pr-3 rounded-xl border text-xs outline-none ${
              isDark
                ? "bg-zinc-950 border-zinc-800 text-zinc-100 placeholder:text-zinc-500"
                : "bg-white border-zinc-300 text-zinc-900 placeholder:text-zinc-400"
            }`}
          />
        </div>
      </div>

      {/* Specimens & Mirrors Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredItems.map((entry) => {
            const cardSlug = entry.kind === "mirror" ? entry.item.slug : entry.item.name;
            return (
              <ReaCaptureCard
                key={`${entry.kind}:${cardSlug}`}
                isDark={isDark}
                kind={entry.kind}
                capture={entry.kind === "capture" ? entry.item : undefined}
                mirror={entry.kind === "mirror" ? entry.item : undefined}
                snapVersion={snapVersions[cardSlug] || 0}
                targetNiche={targetNiches[cardSlug] || ""}
                onChangeTargetNiche={(val) =>
                  setTargetNiches((prev) => ({ ...prev, [cardSlug]: val }))
                }
                onInspect={openInspector}
                onCopyPrompt={handleCopyPrompt}
                onSnap={entry.kind === "capture" ? handleSnap : undefined}
                onDeobfuscate={handleDeobfuscate}
                onToggleReplay={entry.kind === "mirror" ? handleToggleReplay : undefined}
                isSnapping={snappingSlug === cardSlug}
                isDeobfuscating={deobfuscatingSlug === cardSlug}
                isTogglingReplay={replayingSlug === cardSlug}
                copiedKey={copiedKey}
              />
            );
          })}
        </div>
      ) : (
        <div
          className={`rounded-2xl border border-dashed p-12 text-center ${
            isDark ? "border-zinc-800 text-zinc-400" : "border-zinc-300 text-zinc-500"
          }`}
        >
          <p className="text-sm font-medium">No matching specimens yet.</p>
          <p className="text-xs mt-1">
            Paste any URL into the Smart Omnibar above, drop a video/screenshot, or press Alt+S with the WUI Clipper extension.
          </p>
        </div>
      )}

      {/* Deep Telemetry & Interactive Asset Manifest Drawer */}
      <ReaTelemetryDrawer
        isDark={isDark}
        open={drawerState.open}
        slug={drawerState.slug}
        isMirror={drawerState.isMirror}
        itemMeta={drawerState.meta}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
