#!/usr/bin/env node
/**
 * Generates a shadcn-compliant root `registry.json` manifest from `src/registry/index.ts`.
 * Conforms to https://ui.shadcn.com/schema/registry.json (flat items, no inline `content`)
 * so WUI can be validated with `npx shadcn@latest registry validate ./registry.json`
 * and submitted to the official shadcn/ui Registry Directory (`apps/v4/registry/directory.json`).
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const INDEX_PATH = path.join(ROOT, "src", "registry", "index.ts");
const OUTPUT_PATH = path.join(ROOT, "registry.json");

const homepage = (process.env.NEXT_PUBLIC_SITE_URL || "https://wui.wafastarz.site").replace(
  /\/$/,
  ""
);

const indexSource = fs.readFileSync(INDEX_PATH, "utf-8");

// Parse item entries cleanly from rawRegistry array in src/registry/index.ts
const itemRegex =
  /\{\s*name:\s*"([^"]+)",\s*title:\s*"([^"]+)",\s*description:\s*(?:"([^"]*)"|\r?\n\s*"([^"]*)"),[\s\S]*?itemType:\s*"([^"]+)",[\s\S]*?file:\s*"([^"]+)"/g;

const items = [
  {
    name: "setup",
    type: "registry:item",
    title: "WUI Base Setup & Themes",
    description:
      "One-time WUI project foundation: 5 semantic palettes, display font tokens, Lenis + GSAP ScrollTrigger sync, and cn() utility.",
    dependencies: ["lenis", "gsap", "clsx", "tailwind-merge"],
    files: [
      {
        path: "src/components/shell/lenis-smooth-scroll.tsx",
        type: "registry:component",
        target: "components/wui/lenis-smooth-scroll.tsx",
      },
      {
        path: "src/lib/utils.ts",
        type: "registry:lib",
        target: "lib/utils.ts",
      },
    ],
  },
];

const seen = new Set(["setup"]);
let match;

while ((match = itemRegex.exec(indexSource)) !== null) {
  const [, name, title, descInline, descNextLine, itemType, filePath] = match;
  if (seen.has(name)) continue;
  seen.add(name);

  const isPrimitive = itemType === "primitive" || itemType === "resource";
  const isTemplate = itemType === "template";
  const targetDir = isPrimitive ? "ui" : isTemplate ? "templates" : "sections";
  const fileName = path.basename(filePath);

  const absFile = path.join(ROOT, filePath);
  const src = fs.existsSync(absFile) ? fs.readFileSync(absFile, "utf-8") : "";

  const deps = new Set();
  const devDeps = new Set();
  const regDeps = new Set();

  if (src.includes("lucide-react")) deps.add("lucide-react");
  if (src.includes('"motion/react"') || src.includes("'motion/react'")) deps.add("motion");
  if (src.includes('"gsap"') || src.includes("'gsap'") || src.includes("@gsap/react")) {
    deps.add("gsap");
    deps.add("@gsap/react");
  }
  if (src.includes('"three"') || src.includes("'three'")) {
    deps.add("three");
    devDeps.add("@types/three");
  }
  if (src.includes("@/components/ui/button")) regDeps.add("button");
  if (src.includes("@/components/ui/badge")) regDeps.add("badge");

  items.push({
    name,
    type: isPrimitive ? "registry:ui" : "registry:block",
    title,
    description: (descInline ?? descNextLine ?? "").trim(),
    ...(deps.size > 0 ? { dependencies: Array.from(deps) } : {}),
    ...(devDeps.size > 0 ? { devDependencies: Array.from(devDeps) } : {}),
    ...(regDeps.size > 0 ? { registryDependencies: Array.from(regDeps) } : {}),
    files: [
      {
        path: filePath,
        type: isPrimitive ? "registry:ui" : "registry:block",
        target: `components/${targetDir}/${fileName}`,
      },
    ],
  });
}

const manifest = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: "wui",
  homepage,
  items,
};

fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
console.log(`Generated registry.json with ${items.length} items (${items.length - 1} vault blocks + setup).`);
