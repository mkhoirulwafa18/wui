import { type NextRequest, NextResponse } from "next/server";
import { registry } from "@/registry";
import { getNormalizedItemType } from "@/registry/schema";
import { SITE_CONFIG } from "@/config/site";

export async function GET(request: NextRequest) {
  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
  ).replace(/\/$/, "");

  const primitives = registry.filter(
    (item) => getNormalizedItemType(item.itemType) === "primitive"
  );
  const sections = registry.filter(
    (item) => getNormalizedItemType(item.itemType) === "section"
  );
  const templates = registry.filter(
    (item) => getNormalizedItemType(item.itemType) === "template"
  );

  const formatItem = (item: (typeof registry)[number]) =>
    `- \`${item.name}\` — **${item.title}** (${item.engines.join(", ")}): ${
      item.description || ""
    } | Install: \`npx shadcn@latest add @wui/${item.name}\` | JSON: ${origin}/r/${item.name}.json`;

  const body = `# ${SITE_CONFIG.name} — Open-Source Motion Vault & shadcn Registry

> ${SITE_CONFIG.description}
> License: ${SITE_CONFIG.licenseName} (100% free for personal and commercial apps/websites)
> Repository: ${SITE_CONFIG.githubUrl}
> Documentation: ${origin}/vault/installation
> Sponsors & Support: ${origin}/sponsors

## Quick Setup (Once Per Project)

Add \`@wui\` to your project's \`components.json\`:

\`\`\`json
{
  "registries": {
    "@wui": "${origin}/r/{name}.json"
  }
}
\`\`\`

Install shared themes, font tokens, and optional Lenis smooth scroll once:

\`\`\`bash
npx shadcn@latest add @wui/setup
\`\`\`

Or install any block directly via URL without editing \`components.json\`:

\`\`\`bash
npx shadcn@latest add ${origin}/r/button-rollup.json
\`\`\`

## Registry Index

- Catalog JSON: ${origin}/r/index.json
- Base Setup JSON: ${origin}/r/setup.json
- Total Items: ${registry.length} (${primitives.length} primitives, ${sections.length} sections, ${templates.length} templates)

## Atomic Primitives (${primitives.length})

${primitives.map(formatItem).join("\n")}

## Composed Sections (${sections.length})

${sections.map(formatItem).join("\n")}

## Full-Page Templates (${templates.length})

${templates.map(formatItem).join("\n")}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
