import fs from "fs/promises";
import path from "path";
import { codeToHtml } from "shiki";
import { getRegistryItem, registry } from "@/registry";
import type {
  RegistryFile,
  ShadcnRegistryItemPayload,
  WuiRegistryItem,
} from "@/registry/schema";

/**
 * Converts a hyphen-separated slug to PascalCase component name
 */
export function toPascalCase(str: string): string {
  return str
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => word.toUpperCase())
    .replace(/[\s\-_]+/g, "");
}

/**
 * Detects the primary exported component symbol from pure source code.
 */
export function detectPrimaryExportName(
  code: string,
  fallbackName: string
): string {
  const defaultDecl = code.match(/export\s+default\s+function\s+([A-Za-z_$][\w$]*)/);
  if (defaultDecl) return defaultDecl[1];

  const defaultIdent = code.match(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?/);
  if (defaultIdent && !defaultIdent[1].endsWith("Demo")) {
    return defaultIdent[1];
  }

  const namedExports = [
    ...code.matchAll(/export\s+(?:function|const)\s+([A-Z][\w$]*)/g),
  ]
    .map((m) => m[1])
    .filter((name) => !name.endsWith("Demo"));

  if (namedExports.includes(fallbackName)) return fallbackName;
  if (namedExports.length > 0) return namedExports[namedExports.length - 1];
  return fallbackName;
}

/**
 * Rewrites local `/art/...` asset paths to absolute URLs when serving outside WUI.
 */
export function rewriteArtAssetUrls(code: string, assetOrigin?: string): string {
  if (!assetOrigin) return code;
  const origin = assetOrigin.replace(/\/$/, "");
  return code
    .replace(/(["'`])\/art\//g, `$1${origin}/art/`);
}

/**
 * Extracts strictly the pure component code, removing any Interactive Specimen Viewport
 * or Demo wrappers, ensuring zero boilerplate for developers using shadcn add or the Code tab.
 */
export function extractPureComponentCode(
  rawCode: string,
  componentName: string
): string {
  let marker = rawCode.search(
    /\/\*\*\s*\r?\n\s*\*\s*Interactive Specimen Viewport/i
  );
  if (marker === -1) {
    marker = rawCode.search(/export function \w+Demo\s*\(/);
  }

  let pure = marker !== -1 ? rawCode.slice(0, marker).trimEnd() : rawCode;

  // Remove trailing "export default ...Demo;"
  pure = pure.replace(/export default \w+Demo;?\s*$/, "").trimEnd();

  // Defense-in-depth: strip any unused @/registry/... imports left behind after slicing *Demo
  pure = pure.replace(
    /^import\s+\{([^}]+)\}\s+from\s+["']@\/registry\/[^"']+["'];?\r?\n?/gm,
    (fullLine, specifiers: string) => {
      const rest = pure.replace(fullLine, "");
      const names = specifiers
        .split(",")
        .map((s) => s.trim().split(/\s+as\s+/).pop()?.trim())
        .filter(Boolean) as string[];
      const anyUsed = names.some((n) => new RegExp(`\\b${n}\\b`).test(rest));
      return anyUsed ? fullLine : "";
    }
  );

  // If there is no default export, append clean default export for the detected component
  if (!/export\s+default\s+/.test(pure)) {
    const primaryName = detectPrimaryExportName(pure, componentName);
    pure += `\n\nexport default ${primaryName};\n`;
  }

  return pure;
}

/**
 * Generates a clean, copy-pasteable usage example for any WUI component
 */
export function generateUsageCode(
  item: WuiRegistryItem,
  pureCode?: string
): string {
  const componentName = pureCode
    ? detectPrimaryExportName(pureCode, toPascalCase(item.name))
    : toPascalCase(item.name);
  const isPrimitive = item.itemType === "primitive" || item.itemType === "resource";
  const targetDir = isPrimitive
    ? "ui"
    : item.itemType === "template"
    ? "templates"
    : "sections";
  const fileStem = path.basename(item.file, path.extname(item.file));

  if (item.name === "button-rollup") {
    return `"use client";

import { ButtonRollup } from "@/components/ui/button-rollup";

export default function Example() {
  return (
    <ButtonRollup
      label="Explore Collection"
      hoverLabel="View Archives"
      variant="primary"
    />
  );
}`;
  }

  if (item.name === "button-magnetic") {
    return `"use client";

import { ButtonMagnetic } from "@/components/ui/button-magnetic";

export default function Example() {
  return (
    <ButtonMagnetic
      label="Primary Magnetic Action"
      radius={140}
      strength={0.35}
    />
  );
}`;
  }

  if (item.name === "hover-pixel-mosaic") {
    return `"use client";

import { HoverPixelMosaic } from "@/components/ui/hover-pixel-mosaic";

export default function Example() {
  return (
    <div className="max-w-2xl mx-auto rounded-xl overflow-hidden border">
      <HoverPixelMosaic rows={9} cols={22} decayMs={900} />
    </div>
  );
}`;
  }

  if (item.name === "preloader-curtain") {
    return `"use client";

import { PreloaderCurtain } from "@/components/ui/preloader-curtain";

export default function Example() {
  return <PreloaderCurtain duration={2.2} columns={5} />;
}`;
  }

  if (item.name === "marquee-velocity") {
    return `"use client";

import { MarqueeVelocity } from "@/components/ui/marquee-velocity";

export default function Example() {
  return <MarqueeVelocity baseSpeed={1.2} reverse={false} />;
}`;
  }

  if (item.name === "text-split-mask") {
    return `"use client";

import { TextSplitMask } from "@/components/ui/text-split-mask";

export default function Example() {
  return (
    <TextSplitMask
      text="Architectural Volume & Kinetic Momentum"
      variant="3d-rise"
    />
  );
}`;
  }

  const propsSnippet = item.controls
    ? "\n" +
      Object.entries(item.controls)
        .slice(0, 3)
        .map(([k, def]) => {
          if (def.type === "slider") return `      ${k}={${def.defaultValue}}`;
          if (def.type === "boolean") return `      ${k}={${def.defaultValue}}`;
          if (def.type === "text") return `      ${k}="${def.defaultValue}"`;
          return `      ${k}={${JSON.stringify(def.defaultValue)}}`;
        })
        .join("\n")
    : "";

  return `"use client";

import { ${componentName} } from "@/components/${targetDir}/${fileStem}";

export default function Example() {
  return (
    <div className="flex items-center justify-center p-8">
      <${componentName}${propsSnippet ? propsSnippet + "\n    " : " "} />
    </div>
  );
}`;
}

/**
 * Highlights raw source code using Shiki server-side
 */
export async function highlightCode(
  code: string,
  lang: "tsx" | "ts" = "tsx"
): Promise<string> {
  try {
    return await codeToHtml(code, {
      lang,
      theme: "github-dark-default",
    });
  } catch (err) {
    console.error("Shiki syntax highlighting error:", err);
    return `<pre><code>${code}</code></pre>`;
  }
}

/**
 * Reads a file from the workspace filesystem safely
 */
async function readFileSafe(relativePath: string): Promise<string> {
  const cleanRelative = relativePath.startsWith("src/")
    ? relativePath.slice(4)
    : relativePath;
  const fullPath = path.join(process.cwd(), "src", cleanRelative);
  return await fs.readFile(fullPath, "utf-8");
}

function getTargetSubdir(item: WuiRegistryItem): "ui" | "templates" | "sections" {
  const isPrimitive = item.itemType === "primitive" || item.itemType === "resource";
  if (isPrimitive) return "ui";
  if (item.itemType === "template") return "templates";
  return "sections";
}

function getTargetPath(item: WuiRegistryItem): string {
  return `components/${getTargetSubdir(item)}/${path.basename(item.file)}`;
}

async function collectDependenciesFromCode(
  code: string,
  dependencies: Set<string>,
  devDependencies: Set<string>,
  registryDependencies: Set<string>,
  extraFiles: Map<string, RegistryFile>
) {
  if (code.includes("lucide-react")) {
    dependencies.add("lucide-react");
  }

  if (
    code.includes('"motion/react"') ||
    code.includes("'motion/react'") ||
    code.includes('"motion"') ||
    code.includes("'motion'")
  ) {
    dependencies.add("motion");
  }

  if (
    code.includes('"gsap"') ||
    code.includes("'gsap'") ||
    code.includes('"@gsap/react"') ||
    code.includes("'@gsap/react'")
  ) {
    dependencies.add("gsap");
    dependencies.add("@gsap/react");
  }

  if (
    code.includes('"three"') ||
    code.includes("'three'") ||
    code.includes("@react-three")
  ) {
    dependencies.add("three");
    devDependencies.add("@types/three");

    if (code.includes("@react-three/fiber")) {
      dependencies.add("@react-three/fiber");
    }
    if (code.includes("@react-three/drei")) {
      dependencies.add("@react-three/drei");
    }
  }

  if (code.includes('"lenis"') || code.includes("'lenis'") || code.includes("lenis/react")) {
    dependencies.add("lenis");
  }

  if (code.includes("clsx")) {
    dependencies.add("clsx");
  }
  if (code.includes("tailwind-merge")) {
    dependencies.add("tailwind-merge");
  }

  if (code.includes("@/lib/utils") && !extraFiles.has("lib/utils.ts")) {
    try {
      const utilsCode = await readFileSafe("src/lib/utils.ts");
      extraFiles.set("lib/utils.ts", {
        path: "src/lib/utils.ts",
        content: utilsCode,
        type: "registry:lib",
        target: "lib/utils.ts",
      });
      dependencies.add("clsx");
      dependencies.add("tailwind-merge");
    } catch {
      // ignore
    }
  }

  if (code.includes("@/components/ui/button")) {
    registryDependencies.add("button");
  }
  if (code.includes("@/components/ui/badge")) {
    registryDependencies.add("badge");
  }

  if (code.includes("@/lib/motion") && !extraFiles.has("lib/motion.ts")) {
    try {
      const motionCode = await readFileSafe("src/lib/motion.ts");
      extraFiles.set("lib/motion.ts", {
        path: "src/lib/motion.ts",
        content: motionCode,
        type: "registry:lib",
        target: "lib/motion.ts",
      });
      dependencies.add("motion");
    } catch {
      // ignore
    }
  }

  if (code.includes("@/lib/gsap") && !extraFiles.has("lib/gsap.ts")) {
    try {
      const gsapCode = await readFileSafe("src/lib/gsap.ts");
      extraFiles.set("lib/gsap.ts", {
        path: "src/lib/gsap.ts",
        content: gsapCode,
        type: "registry:lib",
        target: "lib/gsap.ts",
      });
      dependencies.add("gsap");
      dependencies.add("@gsap/react");
    } catch {
      // ignore
    }
  }

  if (
    (code.includes("@/lib/three-helpers") ||
      code.includes("@/components/canvas/three-scene-shell")) &&
    !extraFiles.has("lib/three-helpers.ts")
  ) {
    try {
      const threeHelpersCode = await readFileSafe("src/lib/three-helpers.ts");
      extraFiles.set("lib/three-helpers.ts", {
        path: "src/lib/three-helpers.ts",
        content: threeHelpersCode,
        type: "registry:lib",
        target: "lib/three-helpers.ts",
      });

      const threeShellCode = await readFileSafe(
        "src/components/canvas/three-scene-shell.tsx"
      );
      extraFiles.set("components/canvas/three-scene-shell.tsx", {
        path: "src/components/canvas/three-scene-shell.tsx",
        content: threeShellCode,
        type: "registry:component",
        target: "components/canvas/three-scene-shell.tsx",
      });

      dependencies.add("three");
      dependencies.add("@react-three/fiber");
      dependencies.add("@react-three/drei");
      devDependencies.add("@types/three");
    } catch {
      // ignore
    }
  }
}

async function resolvePureRegistryFile(
  item: WuiRegistryItem,
  visitedFiles: Set<string>,
  bundledRegistryFiles: Map<string, RegistryFile>,
  extraFiles: Map<string, RegistryFile>,
  dependencies: Set<string>,
  devDependencies: Set<string>,
  registryDependencies: Set<string>,
  assetOrigin?: string
): Promise<string> {
  const rawCode = await readFileSafe(item.file);
  const componentName = toPascalCase(item.name);
  let pureCode = extractPureComponentCode(rawCode, componentName);
  pureCode = rewriteArtAssetUrls(pureCode, assetOrigin);

  for (const dep of item.dependencies ?? []) dependencies.add(dep);
  for (const devDep of item.devDependencies ?? []) devDependencies.add(devDep);
  for (const regDep of item.registryDependencies ?? []) registryDependencies.add(regDep);

  // Resolve any internal @/registry/... cross-imports (e.g. templates importing WUI sections)
  const crossImportMatches = [
    ...pureCode.matchAll(/from\s+["'](@\/registry\/([^"']+))["']/g),
  ];
  for (const match of crossImportMatches) {
    const fullImportPath = match[1];
    const relRegistryPath = match[2];
    const targetItem = registry.find((candidate) => {
      const noExt = candidate.file.replace(/\.(tsx|ts)$/, "");
      return noExt === `src/registry/${relRegistryPath}`;
    });

    if (targetItem) {
      const targetDir = getTargetSubdir(targetItem);
      const fileStem = path.basename(
        targetItem.file,
        path.extname(targetItem.file)
      );
      const portableImport = `@/components/${targetDir}/${fileStem}`;
      pureCode = pureCode.split(fullImportPath).join(portableImport);

      if (!visitedFiles.has(targetItem.file)) {
        visitedFiles.add(targetItem.file);
        await resolvePureRegistryFile(
          targetItem,
          visitedFiles,
          bundledRegistryFiles,
          extraFiles,
          dependencies,
          devDependencies,
          registryDependencies,
          assetOrigin
        );
      }
    }
  }

  await collectDependenciesFromCode(
    pureCode,
    dependencies,
    devDependencies,
    registryDependencies,
    extraFiles
  );

  const isPrimitive = item.itemType === "primitive" || item.itemType === "resource";
  const targetPath = getTargetPath(item);
  bundledRegistryFiles.set(targetPath, {
    path: item.file,
    content: pureCode,
    type: isPrimitive ? "registry:ui" : "registry:block",
    target: targetPath,
  });

  return pureCode;
}

export interface LoadRegistryPayloadOptions {
  assetOrigin?: string;
}

/**
 * Loads a registry block by slug, dynamically detects dependencies, and outputs a clean portable payload
 * STRICTLY THE COMPONENT ONLY (Zero demo wrappers, zero fake marketing cards).
 */
export async function loadSetupRegistryPayload(): Promise<ShadcnRegistryItemPayload> {
  const lenisCode = await readFileSafe("src/components/shell/lenis-smooth-scroll.tsx");
  const utilsCode = await readFileSafe("src/lib/utils.ts");

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "setup",
    type: "registry:item" as unknown as ShadcnRegistryItemPayload["type"],
    title: "WUI Base Setup & Themes",
    description:
      "One-time WUI project foundation: 5 semantic palettes (obsidian, alabaster, cream, stone, cobalt), display font tokens, Lenis + GSAP ScrollTrigger sync, and cn() utility.",
    dependencies: ["lenis", "gsap", "clsx", "tailwind-merge"],
    devDependencies: [],
    registryDependencies: [],
    files: [
      {
        path: "src/components/shell/lenis-smooth-scroll.tsx",
        content: lenisCode,
        type: "registry:component",
        target: "components/wui/lenis-smooth-scroll.tsx",
      },
      {
        path: "src/lib/utils.ts",
        content: utilsCode,
        type: "registry:lib",
        target: "lib/utils.ts",
      },
    ],
    cssVars: {
      theme: {
        "font-clash": "'Clash Display', var(--font-geist-sans), sans-serif",
        "font-satoshi": "'Satoshi', var(--font-geist-sans), sans-serif",
        "font-cabinet": "'Cabinet Grotesk', var(--font-geist-sans), sans-serif",
        "font-general": "'General Sans', var(--font-geist-sans), sans-serif",
        "font-display-sans": "var(--font-bricolage), var(--font-geist-sans), sans-serif",
      },
    },
    css: {
      '[data-wui-theme="obsidian"], [data-wui-theme="original"]': {
        "--background": "#09090b",
        "--foreground": "#fafafa",
        "--card": "#121215",
        "--card-foreground": "#fafafa",
        "--popover": "#121215",
        "--popover-foreground": "#fafafa",
        "--primary": "#ffffff",
        "--primary-foreground": "#09090b",
        "--secondary": "#27272a",
        "--secondary-foreground": "#fafafa",
        "--muted": "#18181b",
        "--muted-foreground": "#a1a1aa",
        "--accent": "#27272a",
        "--accent-foreground": "#fafafa",
        "--border": "#27272a",
        "--input": "#27272a",
        "--ring": "#d4d4d8",
        "color-scheme": "dark",
      },
      '[data-wui-theme="alabaster"]': {
        "--background": "#ffffff",
        "--foreground": "#09090b",
        "--card": "#ffffff",
        "--card-foreground": "#09090b",
        "--popover": "#ffffff",
        "--popover-foreground": "#09090b",
        "--primary": "#09090b",
        "--primary-foreground": "#ffffff",
        "--secondary": "#f4f4f5",
        "--secondary-foreground": "#18181b",
        "--muted": "#f4f4f5",
        "--muted-foreground": "#64748b",
        "--accent": "#f4f4f5",
        "--accent-foreground": "#09090b",
        "--border": "#e4e4e7",
        "--input": "#e4e4e7",
        "--ring": "#18181b",
        "color-scheme": "light",
      },
      '[data-wui-theme="cream"]': {
        "--background": "#f7f4ef",
        "--foreground": "#1c1917",
        "--card": "#ede8df",
        "--card-foreground": "#1c1917",
        "--popover": "#ede8df",
        "--popover-foreground": "#1c1917",
        "--primary": "#9a3412",
        "--primary-foreground": "#fafaf9",
        "--secondary": "#e2dad0",
        "--secondary-foreground": "#292524",
        "--muted": "#e5dfd5",
        "--muted-foreground": "#78716c",
        "--accent": "#ded6ca",
        "--accent-foreground": "#1c1917",
        "--border": "#d6cfc2",
        "--input": "#d6cfc2",
        "--ring": "#9a3412",
        "color-scheme": "light",
      },
      '[data-wui-theme="stone"]': {
        "--background": "#1c1917",
        "--foreground": "#f5f5f4",
        "--card": "#292524",
        "--card-foreground": "#f5f5f4",
        "--popover": "#292524",
        "--popover-foreground": "#f5f5f4",
        "--primary": "#f5f5f4",
        "--primary-foreground": "#1c1917",
        "--secondary": "#332f2c",
        "--secondary-foreground": "#f5f5f4",
        "--muted": "#24201e",
        "--muted-foreground": "#a8a29e",
        "--accent": "#332f2c",
        "--accent-foreground": "#f5f5f4",
        "--border": "#44403c",
        "--input": "#44403c",
        "--ring": "#a8a29e",
        "color-scheme": "dark",
      },
      '[data-wui-theme="cobalt"]': {
        "--background": "#071324",
        "--foreground": "#f0f6fc",
        "--card": "#0d213f",
        "--card-foreground": "#f0f6fc",
        "--popover": "#0d213f",
        "--popover-foreground": "#f0f6fc",
        "--primary": "#3b82f6",
        "--primary-foreground": "#ffffff",
        "--secondary": "#132f57",
        "--secondary-foreground": "#e0edfd",
        "--muted": "#0b1a30",
        "--muted-foreground": "#7fa1c9",
        "--accent": "#16396b",
        "--accent-foreground": "#f0f6fc",
        "--border": "#1d467e",
        "--input": "#1d467e",
        "--ring": "#3b82f6",
        "color-scheme": "dark",
      },
      ".ease-out-expo": {
        "transition-timing-function": "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      "html.lenis, html.lenis body": {
        height: "auto",
      },
      ".lenis.lenis-smooth": {
        "scroll-behavior": "auto !important",
      },
    },
  } as ShadcnRegistryItemPayload;
}

export async function loadRegistryItemPayload(
  rawSlug: string,
  options: LoadRegistryPayloadOptions = {}
): Promise<ShadcnRegistryItemPayload | null> {
  // Normalize slug (e.g., "hero-disc-arc-01.json" -> "hero-vinyl-showcase")
  const slug = rawSlug.replace(/\.json$/, "");
  const item: WuiRegistryItem | undefined = getRegistryItem(slug);

  if (!item) {
    return null;
  }

  const dependencies = new Set<string>();
  const devDependencies = new Set<string>();
  const registryDependencies = new Set<string>();
  const visitedFiles = new Set<string>([item.file]);
  const bundledRegistryFiles = new Map<string, RegistryFile>();
  const extraFiles = new Map<string, RegistryFile>();

  await resolvePureRegistryFile(
    item,
    visitedFiles,
    bundledRegistryFiles,
    extraFiles,
    dependencies,
    devDependencies,
    registryDependencies,
    options.assetOrigin
  );

  const primaryTarget = getTargetPath(item);
  const primaryFile = bundledRegistryFiles.get(primaryTarget)!;
  const secondaryFiles = Array.from(bundledRegistryFiles.entries())
    .filter(([target]) => target !== primaryTarget)
    .map(([, file]) => file);
  const helperLibFiles = Array.from(extraFiles.values());

  const isPrimitive = item.itemType === "primitive" || item.itemType === "resource";

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: item.name,
    type: isPrimitive ? "registry:ui" : "registry:block",
    title: item.title,
    description: item.description,
    dependencies: Array.from(dependencies),
    devDependencies: Array.from(devDependencies),
    registryDependencies: Array.from(registryDependencies),
    files: [primaryFile, ...secondaryFiles, ...helperLibFiles],
    tier: item.tier,
    category: item.category,
    engines: item.engines,
    level: item.level,
    defaultTheme: item.defaultTheme,
  };
}

/**
 * Loads the raw component code for client preview tabs
 */
export async function loadRawSectionCode(
  rawSlug: string
): Promise<string | null> {
  const slug = rawSlug.replace(/\.json$/, "");
  const item = getRegistryItem(slug);
  if (!item) return null;
  return await readFileSafe(item.file);
}

/**
 * Loads the pure component code and usage example, pre-highlighted with Shiki
 */
export async function loadSectionWithHelpers(rawSlug: string) {
  const slug = rawSlug.replace(/\.json$/, "");
  const item = getRegistryItem(slug);
  if (!item) return null;

  const payload = await loadRegistryItemPayload(rawSlug);
  if (!payload) return null;

  const pureComponentCode = payload.files[0]?.content || "";
  const usageCode = generateUsageCode(item, pureComponentCode);

  const [highlightedPureHtml, highlightedUsageHtml] = await Promise.all([
    highlightCode(pureComponentCode, "tsx"),
    highlightCode(usageCode, "tsx"),
  ]);

  const helperFiles = await Promise.all(
    payload.files
      .filter((f) => f.path !== item.file)
      .map(async (f) => {
        const name = f.target ? path.basename(f.target) : path.basename(f.path);
        const lang = name.endsWith(".tsx") ? "tsx" : "ts";
        const content = f.content || "";
        const highlightedHtml = await highlightCode(content, lang);
        return {
          path: f.path,
          name,
          code: content,
          highlightedHtml,
          language: lang,
        };
      })
  );

  const files = [
    {
      name: "Component.tsx",
      code: pureComponentCode,
      highlightedHtml: highlightedPureHtml,
      language: "tsx",
    },
    {
      name: "Usage.tsx",
      code: usageCode,
      highlightedHtml: highlightedUsageHtml,
      language: "tsx",
    },
    ...helperFiles,
  ];

  return {
    sectionCode: pureComponentCode,
    highlightedSectionHtml: highlightedPureHtml,
    usageCode,
    highlightedUsageHtml,
    helperFiles,
    files,
    payload,
  };
}

/**
 * Loads only non-source metadata (dependencies & usage example) for Pro-gated pages
 * so static HTML/RSC payloads never leak Pro component source code before unlock.
 */
export async function loadRegistryItemMetadata(rawSlug: string) {
  const slug = rawSlug.replace(/\.json$/, "");
  const item = getRegistryItem(slug);
  if (!item) return null;

  const payload = await loadRegistryItemPayload(rawSlug);
  if (!payload) return null;

  const pureComponentCode = payload.files[0]?.content || "";
  const usageCode = generateUsageCode(item, pureComponentCode);

  return {
    dependencies: payload.dependencies,
    devDependencies: payload.devDependencies,
    registryDependencies: payload.registryDependencies,
    usageCode,
  };
}
