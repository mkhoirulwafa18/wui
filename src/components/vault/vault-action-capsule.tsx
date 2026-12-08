"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Copy, Check, ChevronDown, ExternalLink, Lock } from "lucide-react";
import type { CodeViewerFile } from "@/components/shell/code-viewer";

export type PackageManager = "bun" | "pnpm" | "npm" | "yarn";

interface VaultActionCapsuleProps {
  slug: string;
  title: string;
  category: string;
  tier?: "free" | "pro";
  defaultTheme?: string;
  files: CodeViewerFile[];
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  isCodeLocked?: boolean;
  onUnlockClick?: () => void;
  isDark?: boolean;
}

function BunIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <path
        d="M19.5 13.5C19.5 17.5 16.5 20.5 12 20.5C7.5 20.5 4.5 17.5 4.5 13.5C4.5 9.5 8 5.5 12 5.5C16 5.5 19.5 9.5 19.5 13.5Z"
        fill="#FBF0DF"
        stroke="#4E3A2E"
        strokeWidth="1.5"
      />
      <circle cx="9.5" cy="13.5" r="1.2" fill="#4E3A2E" />
      <circle cx="14.5" cy="13.5" r="1.2" fill="#4E3A2E" />
      <ellipse cx="12" cy="15.5" rx="1" ry="0.6" fill="#F48FB1" />
      <path d="M7 10C8.5 7.5 10.5 6.5 12 6.5C13.5 6.5 15.5 7.5 17 10" stroke="#4E3A2E" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function NpmIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
      <path fill="#CB3837" d="M1 1h22v22H1z" />
      <path fill="#FFF" d="M5 5v14h7v-9h4v9h3V5z" />
    </svg>
  );
}

function PnpmIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="5.5" height="5.5" fill="#F69220" rx="0.5" />
      <rect x="9.25" y="2" width="5.5" height="5.5" fill="#F69220" rx="0.5" />
      <rect x="16.5" y="2" width="5.5" height="5.5" fill="#F69220" rx="0.5" />
      <rect x="9.25" y="9.25" width="5.5" height="5.5" fill="#F69220" rx="0.5" />
      <rect x="16.5" y="9.25" width="5.5" height="5.5" fill="#A0A0A0" rx="0.5" />
      <rect x="2" y="16.5" width="5.5" height="5.5" fill="#A0A0A0" rx="0.5" />
      <rect x="9.25" y="16.5" width="5.5" height="5.5" fill="#F69220" rx="0.5" />
      <rect x="16.5" y="16.5" width="5.5" height="5.5" fill="#A0A0A0" rx="0.5" />
    </svg>
  );
}

function YarnIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
      <path fill="#2C8EBB" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14.93c-.64.07-1.33.07-2 0V15h2v1.93zm2-3.93h-6v-2h6v2zm-6-4h6V7.07c-.64-.07-1.33-.07-2 0V8h-2V7.07c-.64.07-1.33.07-2 0V9z" />
    </svg>
  );
}

const PM_CONFIGS: Record<PackageManager, { label: string; icon: React.FC<{ className?: string }>; getCmd: (s: string) => string }> = {
  bun: {
    label: "bun",
    icon: BunIcon,
    getCmd: (s: string) => `bunx --bun shadcn@latest add @wui/${s}`,
  },
  pnpm: {
    label: "pnpm",
    icon: PnpmIcon,
    getCmd: (s: string) => `pnpm dlx shadcn@latest add @wui/${s}`,
  },
  npm: {
    label: "npm",
    icon: NpmIcon,
    getCmd: (s: string) => `npx shadcn@latest add @wui/${s}`,
  },
  yarn: {
    label: "yarn",
    icon: YarnIcon,
    getCmd: (s: string) => `npx shadcn@latest add @wui/${s}`,
  },
};

function toPascalCase(str: string): string {
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => word.toUpperCase())
    .replace(/[\s\-_]+/g, "");
}

export function VaultActionCapsule({
  slug,
  title,
  category,
  tier = "free",
  defaultTheme = "obsidian",
  files,
  dependencies = [],
  isCodeLocked = false,
  onUnlockClick,
  isDark = true,
}: VaultActionCapsuleProps) {
  const [selectedPm, setSelectedPm] = useState<PackageManager>("bun");
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Restore preferred PM from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("wui_pm") as PackageManager | null;
      if (saved && PM_CONFIGS[saved]) {
        setSelectedPm(saved);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  const handleSelectPm = (pm: PackageManager) => {
    setSelectedPm(pm);
    setMenuOpen(false);
    try {
      localStorage.setItem("wui_pm", pm);
    } catch {
      // Ignore localStorage errors
    }
  };

  const handleCopyCmd = () => {
    const cmd = PM_CONFIGS[selectedPm].getCmd(slug);
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2000);
  };

  const handleCopyPrompt = () => {
    if (isCodeLocked) {
      onUnlockClick?.();
      return;
    }

    const componentFile = files.find(
      (f) => f.name.toLowerCase().includes("component") || f.name.toLowerCase().includes(slug)
    ) || files[0];
    const usageFile = files.find((f) => f.name.toLowerCase().includes("usage")) || files[1];

    const componentCode = componentFile?.code || "// Component code unavailable";
    const usageCode = usageFile?.code || `import { ${toPascalCase(slug)} } from "@/components/ui/${slug}";\n\nexport default function Demo() {\n  return <${toPascalCase(slug)} />;\n}`;
    const deps = dependencies.length > 0 ? dependencies.join(", ") : "clsx, tailwind-merge";
    const primaryCmd = PM_CONFIGS[selectedPm].getCmd(slug);
    const pascalName = toPascalCase(slug);

    const promptText = `# ${title}

A ${category} React component from WUI. Add it to this project so it works and looks exactly like the source below.

## Fastest path

If this project has a \`components.json\` (shadcn), run \`${primaryCmd}\`.
If the command succeeds, only fix import paths to match this project and skip to **Check**. If it fails or there is no \`components.json\`, build it by hand as below.

## Build it

- Stack: React with TypeScript and Tailwind CSS v4.
- Install: ${deps}. Use this project's package manager.
- Create this file, in this project's usual place for components:
  - \`components/ui/${slug}.tsx\`
- Keep these exports and their names: \`${pascalName}\`. Other code imports them.
- It imports \`cn\` from \`@/lib/utils\` (clsx + tailwind-merge, so a caller's \`className\` overrides the defaults). Use the project's helper if it has one; otherwise create it: \`export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }\`.
- Imports that start with \`@/\` use the shadcn alias. Rewrite them to this project's alias, and keep the file layout consistent with its conventions (location, naming, formatting).
- Keep \`"use client"\` at the top in Next.js App Router projects (it uses state, effects or browser APIs). In other setups it is harmless.
- Style with the Tailwind utilities exactly as written. They are the design: do not swap them for other values, inline styles or a CSS file.

## Use it

The example below shows how to render it. Put it on a page to see it working:
- \`components/${slug}-demo.tsx\`

## Check

- It type-checks and the page renders with no console errors.
- It looks and behaves like the source in light and dark mode.
- Tell me every place where you had to do something differently from the source, and why.

## Source

The reference implementation. Copy it as-is, then apply only the changes listed above.

### \`components/${slug}-demo.tsx\`

\`\`\`tsx
${usageCode.trim()}
\`\`\`

### \`components/ui/${slug}.tsx\`

\`\`\`tsx
${componentCode.trim()}
\`\`\`
`;

    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const ActivePmIcon = PM_CONFIGS[selectedPm].icon;

  return (
    <div
      className={`inline-flex items-center rounded-xl border p-1 text-xs font-mono transition-colors shadow-sm ${
        isDark
          ? "border-white/10 bg-[#141414] text-zinc-300"
          : "border-[#DCD6C8] bg-white text-[#141311]"
      }`}
    >
      {/* 1. Package Manager & CLI Command Segment */}
      <div ref={menuRef} className="relative flex items-center">
        {/* Copy CLI Trigger */}
        <button
          type="button"
          onClick={handleCopyCmd}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
            isDark ? "hover:bg-white/10 text-zinc-200" : "hover:bg-black/5 text-[#141311]"
          }`}
          title={`Copy command: ${PM_CONFIGS[selectedPm].getCmd(slug)}`}
        >
          <ActivePmIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="font-semibold text-[11px] truncate max-w-[150px] sm:max-w-[200px]">
            @wui/{slug}
          </span>
          {copiedCmd ? (
            <Check className="h-3 w-3 text-emerald-400 shrink-0 ml-0.5" />
          ) : (
            <Copy className="h-3 w-3 opacity-50 shrink-0 ml-0.5" />
          )}
        </button>

        {/* Dropdown Chevron */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className={`flex items-center justify-center h-7 w-6 rounded-md transition-colors cursor-pointer ${
            isDark
              ? "hover:bg-white/10 text-zinc-400 hover:text-white"
              : "hover:bg-black/5 text-[#524E48] hover:text-[#141311]"
          }`}
          title="Select package manager"
          aria-expanded={menuOpen}
        >
          <ChevronDown className={`h-3 w-3 transition-transform ${menuOpen ? "rotate-180" : ""}`} />
        </button>

        {/* Dropdown Menu */}
        {menuOpen && (
          <div
            className={`absolute left-0 top-full mt-2 w-36 rounded-xl border p-1 shadow-2xl z-50 text-xs font-mono ${
              isDark
                ? "border-white/15 bg-[#181818] text-zinc-200"
                : "border-[#DCD6C8] bg-white text-[#141311]"
            }`}
          >
            {(["npm", "pnpm", "yarn", "bun"] as const).map((pm) => {
              const conf = PM_CONFIGS[pm];
              const Icon = conf.icon;
              const isSelected = selectedPm === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  onClick={() => handleSelectPm(pm)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected
                      ? isDark
                        ? "bg-white/10 text-white font-semibold"
                        : "bg-black/5 text-[#141311] font-semibold"
                      : isDark
                      ? "hover:bg-white/5 text-zinc-400 hover:text-zinc-200"
                      : "hover:bg-black/5 text-[#524E48] hover:text-[#141311]"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5" />
                    <span className="capitalize">{conf.label}</span>
                  </div>
                  {isSelected && <Check className="h-3 w-3 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Hairline Divider */}
      <div className={`h-4 w-px mx-1 ${isDark ? "bg-white/10" : "bg-[#DCD6C8]"}`} />

      {/* 2. Copy Prompt Button */}
      <button
        type="button"
        onClick={handleCopyPrompt}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
          isCodeLocked
            ? isDark
              ? "hover:bg-amber-500/15 text-amber-300"
              : "hover:bg-amber-50 text-amber-700"
            : copiedPrompt
            ? isDark
              ? "bg-emerald-500/20 text-emerald-400 font-semibold"
              : "bg-emerald-500/15 text-emerald-600 font-semibold"
            : isDark
            ? "hover:bg-white/10 text-zinc-200"
            : "hover:bg-black/5 text-[#141311]"
        }`}
        title={
          isCodeLocked
            ? `Unlock WUI ${tier.toUpperCase()} to copy AI implementation prompt`
            : "Copy complete, all-in-one AI implementation prompt"
        }
      >
        {isCodeLocked ? (
          <>
            <Lock className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-[11px]">Unlock Prompt</span>
          </>
        ) : copiedPrompt ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-semibold text-[11px]">Copied prompt!</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 opacity-70" />
            <span className="font-semibold text-[11px]">Copy prompt</span>
          </>
        )}
      </button>

      {/* Hairline Divider */}
      <div className={`h-4 w-px mx-1 ${isDark ? "bg-white/10" : "bg-[#DCD6C8]"}`} />

      {/* 3. Direct Canvas Pop-out Button */}
      <Link
        href={`/view/${slug}?theme=${defaultTheme}`}
        target="_blank"
        rel="noreferrer"
        className={`flex items-center justify-center h-7 w-7 rounded-lg transition-colors cursor-pointer ${
          isDark
            ? "hover:bg-white/10 text-zinc-400 hover:text-white"
            : "hover:bg-black/5 text-[#524E48] hover:text-[#141311]"
        }`}
        title="Open direct isolated canvas in new tab"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export default VaultActionCapsule;
