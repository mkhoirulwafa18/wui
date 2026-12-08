"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Terminal,
  ChevronDown,
  ChevronUp,
  FileCode2,
  Lock,
  Sparkles,
  KeyRound,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { CodeViewerFile } from "@/components/shell/code-viewer";
import type { AnimationEngine, SectionTier } from "@/registry/schema";

export interface VaultInstallationSectionProps {
  slug: string;
  title: string;
  engines: AnimationEngine[];
  tier: SectionTier;
  cliCommand: string;
  files: CodeViewerFile[];
  isCodeLocked?: boolean;
  isLoadingCode?: boolean;
  onUnlockClick?: () => void;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  isDark: boolean;
}

type PackageManager = "pnpm" | "npm" | "bun";

const UTILS_CODE_SNIPPET = `import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}`;

export function VaultInstallationSection({
  slug,
  title,
  engines,
  tier,
  cliCommand,
  files,
  isCodeLocked = false,
  isLoadingCode = false,
  onUnlockClick,
  dependencies = [],
  devDependencies = [],
  registryDependencies = [],
  isDark,
}: VaultInstallationSectionProps) {
  const [pkgManager, setPkgManager] = useState<PackageManager>("pnpm");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [manualExpanded, setManualExpanded] = useState(false);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [codeExpanded, setCodeExpanded] = useState(false);

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  // Build CLI command per package manager
  const getCliCommand = (pm: PackageManager) => {
    switch (pm) {
      case "pnpm":
        return `pnpm dlx shadcn@latest add @wui/${slug}`;
      case "bun":
        return `bunx --bun shadcn@latest add @wui/${slug}`;
      case "npm":
      default:
        return `npx shadcn@latest add @wui/${slug}`;
    }
  };

  // Compile full dependencies list
  const requiredDeps = React.useMemo(() => {
    const list = new Set<string>(dependencies);

    // Engine-specific fallbacks if not already specified
    if (engines.includes("gsap")) {
      list.add("gsap");
      list.add("@gsap/react");
    }
    if (engines.includes("motion")) {
      list.add("motion");
    }
    if (engines.includes("three")) {
      list.add("three");
      list.add("@react-three/fiber");
      list.add("@react-three/drei");
    }
    list.add("clsx");
    list.add("tailwind-merge");
    list.add("lucide-react");

    return Array.from(list);
  }, [dependencies, engines]);

  const getDepsInstallCommand = (pm: PackageManager) => {
    const depsString = requiredDeps.join(" ");
    switch (pm) {
      case "pnpm":
        return `pnpm add ${depsString}`;
      case "bun":
        return `bun add ${depsString}`;
      case "npm":
      default:
        return `npm install ${depsString}`;
    }
  };

  const currentFile = files[activeFileIndex] || files[0];

  return (
    <section id="installation" className="scroll-mt-24 space-y-6">
      {/* Section Header */}
      <div className="space-y-1.5">
        <h2
          className={`text-2xl font-bold tracking-tight ${
            isDark ? "text-white" : "text-[#141311]"
          }`}
        >
          Add to your project
        </h2>
        <p
          className={`text-sm max-w-2xl leading-relaxed ${
            isDark ? "text-zinc-400" : "text-[#524E48]"
          }`}
        >
          Install with 1-click via the shadcn CLI or follow the manual 3-step setup to drop the self-contained component into your repository.
        </p>
      </div>

      {/* Primary CLI Command Box (Aceternity + Osmo Hybrid) */}
      <div
        className={`rounded-2xl border overflow-hidden transition-all duration-200 shadow-sm ${
          isDark
            ? "border-white/10 bg-[#121214]"
            : "border-[#DCD6C8] bg-[#FCFBF9]"
        }`}
      >
        {/* Terminal Header & Package Manager Switcher */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b text-xs font-mono transition-colors ${
            isDark
              ? "border-white/10 bg-zinc-950/80 text-zinc-400"
              : "border-[#DCD6C8] bg-[#F7F4EF]/90 text-[#524E48]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
            </div>
            <span className="font-semibold select-none flex items-center gap-1.5 pl-1">
              <Terminal className="h-3.5 w-3.5 text-emerald-500" />
              CLI Automatic Install
            </span>
          </div>

          {/* Package Manager Pills */}
          <div
            className={`flex items-center rounded-lg p-0.5 border ${
              isDark
                ? "border-white/10 bg-zinc-900"
                : "border-[#DCD6C8] bg-white shadow-xs"
            }`}
          >
            {(["pnpm", "npm", "bun"] as PackageManager[]).map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setPkgManager(pm)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md font-medium transition-colors cursor-pointer ${
                  pkgManager === pm
                    ? isDark
                      ? "bg-zinc-800 text-white font-semibold shadow-xs"
                      : "bg-[#EAE5DA] text-[#141311] font-semibold shadow-xs"
                    : isDark
                    ? "text-zinc-400 hover:text-white"
                    : "text-[#78716C] hover:text-[#141311]"
                }`}
              >
                {pm}
              </button>
            ))}
          </div>
        </div>

        {/* Command Display Bar */}
        <div className="relative flex items-center justify-between px-4 py-3.5 bg-[#0a0a0c] text-white">
          <div className="flex items-center gap-3 font-mono text-xs sm:text-sm overflow-x-auto py-1 pr-4">
            <span className="text-emerald-400 select-none font-bold">$</span>
            <code className="text-zinc-200 whitespace-nowrap">
              {getCliCommand(pkgManager)}
            </code>
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => copyToClipboard("cli", getCliCommand(pkgManager))}
            className="h-8 px-3 text-xs font-mono gap-1.5 shrink-0 rounded-lg bg-zinc-900 border border-zinc-700/80 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
            title="Copy CLI command to clipboard"
          >
            {copiedKey === "cli" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
                <span>Copy</span>
              </>
            )}
          </Button>
        </div>

        {/* CLI Guarantee Footer */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t text-[11px] font-mono transition-colors ${
            isDark
              ? "border-white/5 bg-zinc-950/50 text-zinc-500"
              : "border-[#DCD6C8]/60 bg-[#F7F4EF]/50 text-[#78716C]"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0" />
            Requires <code className="font-semibold">@wui</code> in{" "}
            <code className="font-semibold">components.json</code> —{" "}
            <Link
              href="/vault/installation"
              className="inline-flex items-center gap-1 text-emerald-500 hover:underline font-semibold"
            >
              <BookOpen className="h-3 w-3" />
              Installation Guide
            </Link>
          </span>
          <span className="text-[10px] uppercase tracking-wider font-semibold opacity-75">
            100% Free &amp; Open Source
          </span>
        </div>
      </div>

      {/* Manual Setup Accordion (Osmo Minimalist Style) */}
      <div
        className={`rounded-2xl border transition-all duration-200 ${
          isDark
            ? "border-white/10 bg-[#121214]"
            : "border-[#DCD6C8] bg-[#FCFBF9]"
        }`}
      >
        <button
          type="button"
          onClick={() => setManualExpanded(!manualExpanded)}
          className={`w-full flex items-center justify-between px-5 py-4 text-left cursor-pointer transition-colors ${
            manualExpanded
              ? isDark
                ? "border-b border-white/10"
                : "border-b border-[#DCD6C8]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`h-7 w-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${
                isDark
                  ? "bg-white/10 text-zinc-200"
                  : "bg-[#EAE5DA] text-[#141311]"
              }`}
            >
              M
            </div>
            <div>
              <h3
                className={`font-clash text-base font-normal tracking-tight ${
                  isDark ? "text-white" : "text-[#141311]"
                }`}
              >
                Manual Installation
              </h3>
              <p
                className={`text-xs ${
                  isDark ? "text-zinc-400" : "text-[#78716C]"
                }`}
              >
                3 simple steps to integrate manually into any Next.js 14+ or Vite project.
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-1 text-xs font-mono font-medium ${
              isDark ? "text-zinc-400" : "text-[#78716C]"
            }`}
          >
            <span>{manualExpanded ? "Collapse" : "Expand Steps"}</span>
            {manualExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
        </button>

        {manualExpanded && (
          <div className="p-5 sm:p-6 space-y-8">
            {/* Step 1: Install Dependencies */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500 font-mono text-xs font-bold">
                    1
                  </span>
                  <h4
                    className={`font-clash text-sm font-normal tracking-tight ${
                      isDark ? "text-white" : "text-[#141311]"
                    }`}
                  >
                    Install Required Dependencies
                  </h4>
                </div>
                <div className="flex items-center gap-1">
                  {(["pnpm", "npm", "bun"] as PackageManager[]).map((pm) => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => setPkgManager(pm)}
                      className={`px-2 py-0.5 text-[10px] font-mono rounded font-medium cursor-pointer ${
                        pkgManager === pm
                          ? isDark
                            ? "bg-zinc-800 text-white font-bold"
                            : "bg-[#EAE5DA] text-[#141311] font-bold"
                          : isDark
                          ? "text-zinc-500 hover:text-zinc-300"
                          : "text-[#78716C] hover:text-[#141311]"
                      }`}
                    >
                      {pm}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative flex items-center justify-between rounded-xl bg-[#0a0a0c] border border-zinc-800 px-4 py-2.5 text-xs font-mono">
                <div className="flex items-center gap-2.5 overflow-x-auto pr-2">
                  <span className="text-emerald-400 select-none font-bold">$</span>
                  <code className="text-zinc-200 whitespace-nowrap">
                    {getDepsInstallCommand(pkgManager)}
                  </code>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    copyToClipboard("deps", getDepsInstallCommand(pkgManager))
                  }
                  className="h-7 px-2.5 text-xs font-mono gap-1 shrink-0 rounded-md bg-zinc-900 border border-zinc-700/80 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
                >
                  {copiedKey === "deps" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 text-zinc-400" />
                  )}
                  <span className="text-[11px]">
                    {copiedKey === "deps" ? "Copied" : "Copy"}
                  </span>
                </Button>
              </div>
            </div>

            {/* Step 2: Utility Helper */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500 font-mono text-xs font-bold">
                    2
                  </span>
                  <h4
                    className={`font-clash text-sm font-normal tracking-tight ${
                      isDark ? "text-white" : "text-[#141311]"
                    }`}
                  >
                    Add Utility Helper (<code className="font-mono text-xs">src/lib/utils.ts</code>)
                  </h4>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => copyToClipboard("utils", UTILS_CODE_SNIPPET)}
                  className={`h-7 px-2.5 text-xs font-mono gap-1 rounded-md cursor-pointer border ${
                    isDark
                      ? "border-white/10 hover:bg-white/10 text-zinc-300"
                      : "border-[#DCD6C8] hover:bg-[#EAE5DA] text-[#141311]"
                  }`}
                >
                  {copiedKey === "utils" ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span className="text-[11px]">
                    {copiedKey === "utils" ? "Copied" : "Copy Code"}
                  </span>
                </Button>
              </div>

              <div className="rounded-xl bg-[#0a0a0c] border border-zinc-800 p-4 text-xs font-mono text-zinc-300 overflow-x-auto">
                <pre>
                  <code>{UTILS_CODE_SNIPPET}</code>
                </pre>
              </div>
            </div>

            {/* Step 3: Copy Component Source Code */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500 font-mono text-xs font-bold">
                    3
                  </span>
                  <h4
                    className={`font-clash text-sm font-normal tracking-tight ${
                      isDark ? "text-white" : "text-[#141311]"
                    }`}
                  >
                    Copy Component Source Code
                  </h4>
                </div>

                {!isCodeLocked && currentFile && (
                  <div className="flex items-center gap-2">
                    {/* File Tabs if multiple */}
                    {files.length > 1 && (
                      <div
                        className={`flex items-center rounded-lg p-0.5 border ${
                          isDark
                            ? "border-white/10 bg-zinc-900"
                            : "border-[#DCD6C8] bg-white"
                        }`}
                      >
                        {files.map((file, idx) => (
                          <button
                            key={file.name}
                            type="button"
                            onClick={() => setActiveFileIndex(idx)}
                            className={`px-2 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                              activeFileIndex === idx
                                ? isDark
                                  ? "bg-zinc-800 text-white font-semibold"
                                  : "bg-[#EAE5DA] text-[#141311] font-semibold"
                                : "text-zinc-500 hover:text-zinc-300"
                            }`}
                          >
                            {file.name}
                          </button>
                        ))}
                      </div>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        copyToClipboard(
                          `file-${activeFileIndex}`,
                          currentFile.code
                        )
                      }
                      className={`h-7 px-2.5 text-xs font-mono gap-1 rounded-md cursor-pointer border ${
                        isDark
                          ? "border-white/10 hover:bg-white/10 text-zinc-300"
                          : "border-[#DCD6C8] hover:bg-[#EAE5DA] text-[#141311]"
                      }`}
                    >
                      {copiedKey === `file-${activeFileIndex}` ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span className="text-[11px]">
                        {copiedKey === `file-${activeFileIndex}`
                          ? "Copied!"
                          : currentFile.name === "Usage.tsx"
                          ? "Copy Usage"
                          : "Copy Component"}
                      </span>
                    </Button>
                  </div>
                )}
              </div>

              {isCodeLocked ? (
                <div className="rounded-xl border border-amber-500/25 bg-[#0a0a0c] p-8 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <p className="text-sm font-semibold text-white">
                      Pro Source Locked
                    </p>
                    <p className="text-xs text-zinc-400">
                      Activate WUI Pro with your license token (or 1-click dev preview token) to view and copy the manual source files.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={onUnlockClick}
                    className="rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 text-white font-mono text-xs px-4 h-8 gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Unlock Pro Source</span>
                  </Button>
                </div>
              ) : isLoadingCode || !currentFile ? (
                <div className="rounded-xl border border-zinc-800 bg-[#0a0a0c] p-8 text-center text-xs font-mono text-zinc-400">
                  Loading Pro source from registry...
                </div>
              ) : (
                /* Component Code Viewer with Expand/Collapse */
                <div className="relative rounded-xl border border-zinc-800 bg-[#0a0a0c] overflow-hidden">
                  <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2 text-[11px] font-mono text-zinc-400 bg-zinc-950">
                    <span className="flex items-center gap-1.5">
                      <FileCode2 className="h-3.5 w-3.5 text-emerald-400" />
                      {currentFile.name === "Component.tsx"
                        ? `src/components/ui/${slug}.tsx (Pure Component)`
                        : currentFile.name === "Usage.tsx"
                        ? "Example Usage (Usage.tsx)"
                        : currentFile.name}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {currentFile.code.split("\n").length} lines
                    </span>
                  </div>

                  <div
                    className={`overflow-x-auto transition-all duration-300 ${
                      codeExpanded ? "max-h-none" : "max-h-[380px]"
                    }`}
                  >
                    {currentFile.highlightedHtml ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: currentFile.highlightedHtml,
                        }}
                        className="[&>pre]:p-4 [&>pre]:text-xs [&>pre]:font-mono [&>pre]:leading-relaxed [&>pre]:bg-transparent"
                      />
                    ) : (
                      <pre className="p-4 text-xs font-mono text-zinc-300 leading-relaxed">
                        <code>{currentFile.code}</code>
                      </pre>
                    )}
                  </div>

                  {/* Fade Overlay & Expand Toggle */}
                  {!codeExpanded && (
                    <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-[#0a0a0c] via-[#0a0a0c]/80 to-transparent flex items-end justify-center pb-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCodeExpanded(true)}
                        className="h-7 px-3 text-xs font-mono rounded-full bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200 cursor-pointer shadow-lg"
                      >
                        <ChevronDown className="h-3.5 w-3.5 mr-1" />
                        Expand Full Code ({currentFile.code.split("\n").length} lines)
                      </Button>
                    </div>
                  )}

                  {codeExpanded && (
                    <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-2 flex justify-center">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCodeExpanded(false)}
                        className="h-7 px-3 text-xs font-mono rounded-full text-zinc-400 hover:text-zinc-200 cursor-pointer"
                      >
                        <ChevronUp className="h-3.5 w-3.5 mr-1" />
                        Collapse Code
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
