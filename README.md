<div align="center">
  <br />
  <h1>WUI — Open-Source Motion Vault</h1>
  <p>
    <strong>51 single-file React 19 &amp; Tailwind CSS v4 primitives, GSAP scroll sections, Three.js WebGL shaders, and full-page templates.</strong><br />
    100% free &amp; open source. Copy directly into your codebase via the <code>shadcn</code> CLI.
  </p>
  <p>
    <a href="https://github.com/mkhoirulwafa18/wui/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/mkhoirulwafa18/wui?style=flat&logo=github&label=Stars&color=27272a&labelColor=18181b"></a>
    <a href="./LICENSE.md"><img alt="License: MIT + Commons Clause" src="https://img.shields.io/badge/License-MIT%20%2B%20Commons%20Clause-27272a?style=flat&labelColor=18181b"></a>
    <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-27272a?style=flat&logo=nextdotjs&labelColor=18181b">
    <img alt="React 19" src="https://img.shields.io/badge/React-19-27272a?style=flat&logo=react&labelColor=18181b">
    <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4-27272a?style=flat&logo=tailwindcss&labelColor=18181b">
  </p>
  <p>
    <a href="#quick-start"><strong>Quick Start</strong></a> ·
    <a href="#whats-inside"><strong>What's Inside</strong></a> ·
    <a href="#mcp--ai-agents"><strong>MCP &amp; AI</strong></a> ·
    <a href="#sponsors--support"><strong>Sponsors</strong></a> ·
    <a href="./CONTRIBUTING.md"><strong>Contributing</strong></a>
  </p>
  <br />
</div>

---

## Why WUI?

- **Zero Stack Downgrades**: Genuine Three.js WebGL2 shaders, Verlet cloth physics, and GSAP (`useGSAP`, `ScrollTrigger`, `SplitText`, `quickTo`)—never fake CSS approximations.
- **Single-File Portability**: Every primitive and section installs as clean, self-contained TypeScript source you own outright.
- **Dual-Theme Freedom**: Every block preserves its bespoke `original` art direction and adapts cleanly across 5 semantic palettes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`) via `data-wui-theme`.
- **100% Free & Open**: No paywalls, no account login walls, no license tokens required.

---

## What's Inside

| Tier | Count | Highlights |
| :--- | ---: | :--- |
| **Atomic Primitives** | 18 | Magnetic & Liquid Pill Buttons, SplitText Line/Mask Reveals, Pixel Mosaic Hover, WebGL Pixel Reveal, Orbital & Curtain Preloaders, Velocity Marquee |
| **Composed Sections** | 30 | Living Koi Sanctuary WebGL2 Hero, 3D Spatial Shoe Finder Dome, 3D Batik Verlet Cloth Carousel, 3D Puffy Wordmark, Sticky Grid Scroll, Wardrobe Rack 3D, Editorial Commerce |
| **Full-Page Templates** | 3 | Editorial Shop Catalog, Creative Studio Flagship, 3D Interactive Pets Template |
| **Interactive Tools** | 2 | **Page Studio** (visual multi-section composer) & **Easings Lab** (GSAP/CSS/Motion physics tester) |

---

## Quick Start

### 1. Register `@wui` in `components.json`

```json
{
  "registries": {
    "@wui": "https://wui.wafastarz.site/r/{name}.json"
  }
}
```

*(Testing locally? Point `@wui` to `http://localhost:3000/r/{name}.json`.)*

### 2. Install Base Themes & Utilities Once

```bash
bunx --bun shadcn@latest add @wui/setup
# or
npx shadcn@latest add @wui/setup
```

This adds WUI's 5 semantic `[data-wui-theme]` palettes, font tokens, `lib/utils.ts`, and `LenisSmoothScroll` once per project.

### 3. Add Any Vault Block

```bash
npx shadcn@latest add @wui/button-rollup
npx shadcn@latest add @wui/hero-koi-sanctuary
npx shadcn@latest add @wui/section-sticky-grid-scroll
```

---

## MCP & AI Agents

WUI supports both the official **shadcn MCP server** and **`/llms.txt`**:

1. Add `@wui` to your project's `components.json`.
2. Add the shadcn MCP server to `.mcp.json` (Cursor, Claude Code, VS Code, or Antigravity):

```json
{
  "mcpServers": {
    "shadcn": {
      "command": "npx",
      "args": ["shadcn@latest", "mcp"]
    }
  }
}
```

3. Point any AI coding agent to `/llms.txt` for a complete catalog of all 51 blocks and install commands.

---

## Running Locally

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) to browse the homepage and [http://localhost:3000/vault](http://localhost:3000/vault) for the full interactive Vault.

### Useful Scripts

```bash
bun x tsc --noEmit           # TypeScript verification
bun run build                # Production Turbopack build
bun run registry:manifest    # Regenerate root registry.json for shadcn directory
bun run lint                 # Biome lint & format check
```

---

## Sponsors & Support

WUI is 100% free and open source. Donations and studio sponsors help cover domain, preview hosting, and continuous updates.

- **One-time tip**: Support via Ko-fi or GitHub Sponsors (configure links in [`src/config/site.ts`](src/config/site.ts) and [`.github/FUNDING.yml`](.github/FUNDING.yml)).
- **Corporate Sponsors**: Visit `/sponsors` to feature your logo in this README and on all 51+ Vault pages.

---

## Contributing

Contributions, bug fixes, accessibility improvements, and new open-source motion blocks are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) before opening a pull request.

## Attribution & Credits

Some WUI blocks draw high-level motion inspiration from creative engineering studies (such as Codrops tutorials and editorial webcraft) and are rebuilt from scratch in React 19, TypeScript, Tailwind CSS v4, and original assets. If you believe an inspiration deserves explicit credit, please open an issue.

## License

Licensed under [**MIT + Commons Clause**](LICENSE.md) — free for personal and commercial applications, client websites, and products. You may not resell or redistribute WUI components themselves as a competing UI kit or template pack.
