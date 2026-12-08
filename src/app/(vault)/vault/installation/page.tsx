"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useVault } from "@/components/vault/vault-context";
import { SITE_CONFIG } from "@/config/site";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Heart,
  Layers,
  Palette,
  Terminal,
  Cpu,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";

type PackageManager = "bun" | "pnpm" | "npm";

const THEME_PALETTES = [
  {
    id: "original",
    label: "Original",
    swatch: "bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-500",
    note: "Bespoke art direction per block",
  },
  {
    id: "obsidian",
    label: "Obsidian",
    swatch: "bg-[#09090b] border border-zinc-700",
    note: "#09090b / high-contrast dark",
  },
  {
    id: "alabaster",
    label: "Alabaster",
    swatch: "bg-[#ffffff] border border-zinc-300",
    note: "#ffffff / crisp Swiss light",
  },
  {
    id: "cream",
    label: "Cream",
    swatch: "bg-[#f7f4ef] border border-[#d6cfc2]",
    note: "#f7f4ef / terracotta editorial",
  },
  {
    id: "stone",
    label: "Stone",
    swatch: "bg-[#1c1917] border border-[#44403c]",
    note: "#1c1917 / warm charcoal slate",
  },
  {
    id: "cobalt",
    label: "Cobalt",
    swatch: "bg-[#071324] border border-[#1d467e]",
    note: "#071324 / technical blueprint",
  },
];

export default function VaultInstallationPage() {
  const { vaultTheme, setSupportModalOpen } = useVault();
  const isDark = vaultTheme === "dark";

  const [pm, setPm] = useState<PackageManager>("bun");
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const componentsJsonSnippet = `{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "css": "src/app/globals.css",
    "baseColor": "zinc",
    "cssVariables": true
  },
  "registries": {
    "@wui": "${origin}/r/{name}.json"
  }
}`;

  const getCmd = (slug: string) => {
    if (pm === "bun") return `bunx --bun shadcn@latest add @wui/${slug}`;
    if (pm === "pnpm") return `pnpm dlx shadcn@latest add @wui/${slug}`;
    return `npx shadcn@latest add @wui/${slug}`;
  };

  const getDirectUrlCmd = (slug: string) => {
    if (pm === "bun") return `bunx --bun shadcn@latest add ${origin}/r/${slug}.json`;
    if (pm === "pnpm") return `pnpm dlx shadcn@latest add ${origin}/r/${slug}.json`;
    return `npx shadcn@latest add ${origin}/r/${slug}.json`;
  };

  const fontsLayoutSnippet = `// src/app/layout.tsx — Optional once-per-project display fonts (Fontshare)
<head>
  <link
    rel="stylesheet"
    href="https://api.fontshare.com/v2/css?f[]=clash-display@200,300,400,500,600,700&f[]=satoshi@300,400,500,700&f[]=cabinet-grotesk@300,400,500,700&f[]=general-sans@300,400,500,600&display=swap"
  />
</head>`;

  const lenisUsageSnippet = `// src/app/layout.tsx (or a marketing wrapper)
import { LenisSmoothScroll } from "@/components/wui/lenis-smooth-scroll";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LenisSmoothScroll />
      {children}
    </>
  );
}`;

  const mcpConfigSnippet = `{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}`;

  const cardClass = isDark
    ? "border-white/10 bg-[#141414]"
    : "border-[#DCD6C8] bg-[#FCFBF9]";

  const codeShellClass =
    "rounded-xl bg-[#0a0a0c] border border-zinc-800 text-zinc-200 font-mono text-xs overflow-hidden";

  return (
    <div
      className={`relative flex-1 flex flex-col min-h-screen pb-24 transition-colors duration-200 ${
        isDark ? "bg-[#0e0e0e] text-[#f4f4f5]" : "bg-[#F6F3EC] text-[#141311]"
      }`}
    >
      {/* Top Bar */}
      <header
        className={`relative z-10 border-b backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 ${
          isDark
            ? "border-white/[0.08] bg-[#0e0e0e]/85"
            : "border-[#DCD6C8] bg-[#F6F3EC]/90"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className={`h-8 px-2.5 rounded-full text-xs font-mono gap-1.5 ${
                isDark
                  ? "text-zinc-400 hover:text-white hover:bg-white/10"
                  : "text-[#524E48] hover:text-[#141311] hover:bg-black/5"
              }`}
            >
              <Link href="/vault">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>The Vault</span>
              </Link>
            </Button>
            <span className={isDark ? "text-zinc-600" : "text-[#A8A29E]"}>/</span>
            <span className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              Installation &amp; Setup
            </span>
          </div>

          <div
            className={`flex items-center rounded-lg p-0.5 border ${
              isDark ? "border-white/10 bg-zinc-900" : "border-[#DCD6C8] bg-white"
            }`}
          >
            {(["bun", "pnpm", "npm"] as PackageManager[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPm(item)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md cursor-pointer transition-colors ${
                  pm === item
                    ? isDark
                      ? "bg-zinc-800 text-white font-semibold"
                      : "bg-[#EAE5DA] text-[#141311] font-semibold"
                    : isDark
                    ? "text-zinc-400 hover:text-white"
                    : "text-[#78716C] hover:text-[#141311]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Guide Content */}
      <main className="relative z-10 w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
        {/* Hero */}
        <section className="space-y-4 border-b pb-8 border-current/10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-mono font-semibold">
            <BookOpen className="h-3.5 w-3.5" />
            <span>100% OPEN SOURCE • ZERO TOKENS • ZERO BLOAT</span>
          </div>
          <h1 className="font-clash text-3xl sm:text-5xl font-normal tracking-tight leading-[1.08]">
            Install WUI Vault
          </h1>
          <p
            className={`text-sm sm:text-base max-w-2xl leading-relaxed ${
              isDark ? "text-zinc-400" : "text-[#524E48]"
            }`}
          >
            All 51 primitives, WebGL shaders, GSAP scenes, and full-page templates are free and open source under{" "}
            <strong>{SITE_CONFIG.licenseName}</strong>. Configure{" "}
            <code className="font-mono text-xs">@wui</code> and run{" "}
            <code className="font-mono text-xs">@wui/setup</code>{" "}
            <strong>once</strong> per project so adding multiple blocks never duplicates CSS tokens or smooth-scroll setup.
          </p>
        </section>

        {/* Step 1: Configure components.json */}
        <section className={`rounded-2xl border p-6 space-y-4 ${cardClass}`}>
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold">
              1
            </span>
            <div>
              <h2 className="font-clash text-xl font-normal">
                Register <code className="font-mono text-base">@wui</code> in{" "}
                <code className="font-mono text-base">components.json</code>
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
                If your project does not have <code className="font-mono">components.json</code> yet, run{" "}
                <code className="font-mono">npx shadcn@latest init</code> first.
              </p>
            </div>
          </div>

          <div className={codeShellClass}>
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950 text-[11px] text-zinc-400">
              <span>components.json</span>
              <button
                type="button"
                onClick={() => copyText("components-json", componentsJsonSnippet)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
              >
                {copiedKey === "components-json" ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 overflow-x-auto leading-relaxed">
              <code>{componentsJsonSnippet}</code>
            </pre>
          </div>
        </section>

        {/* Step 2: One-time @wui/setup */}
        <section className={`rounded-2xl border p-6 space-y-4 ${cardClass}`}>
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold">
              2
            </span>
            <div>
              <h2 className="font-clash text-xl font-normal">
                Run One-Time Base Setup (<code className="font-mono text-base">@wui/setup</code>)
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
                Installs WUI&apos;s 5 semantic theme palettes into{" "}
                <code className="font-mono">globals.css</code>, font utility variables,{" "}
                <code className="font-mono">lib/utils.ts</code>, and{" "}
                <code className="font-mono">LenisSmoothScroll</code> once.
              </p>
            </div>
          </div>

          <div className={codeShellClass}>
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2.5 overflow-x-auto pr-3">
                <span className="text-emerald-400 font-bold select-none">$</span>
                <code className="whitespace-nowrap">{getCmd("setup")}</code>
              </div>
              <button
                type="button"
                onClick={() => copyText("setup-cmd", getCmd("setup"))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer shrink-0"
              >
                {copiedKey === "setup-cmd" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedKey === "setup-cmd" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className={codeShellClass}>
              <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950 text-[11px] text-zinc-400">
                <span>Optional: Display Fonts (layout.tsx)</span>
                <button
                  type="button"
                  onClick={() => copyText("fonts-snippet", fontsLayoutSnippet)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                >
                  {copiedKey === "fonts-snippet" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedKey === "fonts-snippet" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-4 overflow-x-auto leading-relaxed text-[11px]">
                <code>{fontsLayoutSnippet}</code>
              </pre>
            </div>

            <div className={codeShellClass}>
              <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950 text-[11px] text-zinc-400">
                <span>Optional: Lenis + ScrollTrigger Sync</span>
                <button
                  type="button"
                  onClick={() => copyText("lenis-snippet", lenisUsageSnippet)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                >
                  {copiedKey === "lenis-snippet" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedKey === "lenis-snippet" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-4 overflow-x-auto leading-relaxed text-[11px]">
                <code>{lenisUsageSnippet}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* Step 3: Add Any Block */}
        <section className={`rounded-2xl border p-6 space-y-4 ${cardClass}`}>
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 font-mono text-xs font-bold">
              3
            </span>
            <div>
              <h2 className="font-clash text-xl font-normal">
                Add Any Primitive, Section, or Template
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
                Every item installs as clean TypeScript into{" "}
                <code className="font-mono">components/ui/</code>,{" "}
                <code className="font-mono">components/sections/</code>, or{" "}
                <code className="font-mono">components/templates/</code>—no API keys needed.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className={codeShellClass}>
              <div className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2.5 overflow-x-auto pr-3">
                  <span className="text-emerald-400 font-bold select-none">$</span>
                  <code className="whitespace-nowrap">{getCmd("hero-koi-sanctuary")}</code>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("add-block", getCmd("hero-koi-sanctuary"))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer shrink-0"
                >
                  {copiedKey === "add-block" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{copiedKey === "add-block" ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <p className={`text-[11px] font-mono ${isDark ? "text-zinc-500" : "text-[#78716C]"}`}>
              Trying without editing <code className="font-semibold">components.json</code>? Direct URL installs work too:{" "}
              <code className="text-emerald-500">{getDirectUrlCmd("button-rollup")}</code>
            </p>
          </div>
        </section>

        {/* Theming Section */}
        <section className={`rounded-2xl border p-6 space-y-4 ${cardClass}`}>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-clash text-xl font-normal">
                Dual-Theme Engine (<code className="font-mono text-base">data-wui-theme</code>)
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
                Blocks preserve their bespoke <code className="font-mono">original</code> art direction by default and adapt instantly when wrapped in any of WUI&apos;s 5 semantic palettes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {THEME_PALETTES.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl border p-3 flex items-center gap-3 ${
                  isDark ? "border-white/10 bg-white/[0.02]" : "border-[#DCD6C8] bg-white"
                }`}
              >
                <span className={`h-6 w-6 rounded-full shrink-0 ${t.swatch}`} />
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold truncate">{t.label}</div>
                  <div className={`text-[10px] truncate ${isDark ? "text-zinc-500" : "text-[#78716C]"}`}>
                    {t.note}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MCP Server & AI Workflow */}
        <section
          id="mcp"
          className={`scroll-mt-24 rounded-2xl border p-6 space-y-4 ${cardClass}`}
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-clash text-xl font-normal">
                MCP Server &amp; AI Coding Agents (<code className="font-mono text-base">/llms.txt</code>)
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
                Once <code className="font-mono">@wui</code> is in <code className="font-mono">components.json</code>, enable the official shadcn MCP server so Cursor, Claude Code, VS Code, or Antigravity can search and install WUI blocks directly—or feed them{" "}
                <Link href="/llms.txt" target="_blank" className="text-sky-400 hover:underline font-mono">
                  /llms.txt
                </Link>
                .
              </p>
            </div>
          </div>

          <div className={codeShellClass}>
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-950 text-[11px] text-zinc-400">
              <span>.mcp.json / mcp_config.json</span>
              <button
                type="button"
                onClick={() => copyText("mcp-json", mcpConfigSnippet)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
              >
                {copiedKey === "mcp-json" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedKey === "mcp-json" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-4 overflow-x-auto">
              <code>{mcpConfigSnippet}</code>
            </pre>
          </div>
        </section>

        {/* Open Source Support Strip */}
        <section className={`rounded-2xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${cardClass}`}>
          <div className="space-y-1">
            <h2 className="font-clash text-xl font-normal">
              Keep WUI Free &amp; Maintained
            </h2>
            <p className={`text-xs max-w-xl ${isDark ? "text-zinc-400" : "text-[#524E48]"}`}>
              WUI is maintained independently as an open-source project. Star the repo, contribute a PR, or sponsor hosting costs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => setSupportModalOpen(true)}
              className="rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white font-mono text-xs px-4 h-9 gap-1.5 cursor-pointer"
            >
              <Heart className="h-3.5 w-3.5" />
              <span>Support WUI</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              asChild
              className={`rounded-full font-mono text-xs px-4 h-9 gap-1.5 ${
                isDark ? "border-white/15 bg-white/5 text-white hover:bg-white/10" : "border-[#DCD6C8]"
              }`}
            >
              <a href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
                <Github className="h-3.5 w-3.5" />
                <span>GitHub</span>
              </a>
            </Button>
          </div>
        </section>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <Link
            href="/vault"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold px-5 h-10 transition-colors"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Explore All 51 Blocks</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            href="/vault/easings"
            className={`inline-flex items-center gap-2 rounded-full border px-5 h-10 font-mono text-xs transition-colors ${
              isDark
                ? "border-white/15 hover:bg-white/5 text-zinc-300"
                : "border-[#DCD6C8] hover:bg-black/5 text-[#141311]"
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Open Easings Lab</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
