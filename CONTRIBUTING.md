# Contributing to WUI

Thank you for helping make **WUI** better! Every bug fix, accessibility upgrade, documentation tweak, and new motion block helps the entire React creative-dev community.

## Prerequisites

- **Bun** (`bun@1.3+`) or Node.js `20+`
- Familiarity with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and GSAP / Motion / Three.js.

## Local Setup

```bash
git clone https://github.com/mkhoirulwafa18/wui.git
cd wui
bun install
bun run dev
```

Open `http://localhost:3000/vault` to inspect the Vault and `http://localhost:3000/vault/installation` to test setup flows.

## Engineering Standards for Vault Blocks

1. **Zero Stack Downgrades**: Keep genuine Three.js WebGL as Three.js and GSAP `ScrollTrigger` / `SplitText` / `quickTo` as GSAP + `@gsap/react` (`useGSAP`).
2. **Single-File KISS Portability**: Every primitive and section should live in **one self-contained `.tsx` file** under `src/registry/resources/` or `src/registry/sections/` with zero hidden internal imports (`@/lib/gsap`, `@/lib/motion`, `_references/*`).
3. **Clean Demo Split**: Export the reusable component first, and place any showcase wrapper (`export function <Name>Demo`) below the `/** Interactive Specimen Viewport` marker so `extractPureComponentCode` strips it cleanly for `shadcn add`.
4. **Dual-Theme Support**: Preserve bespoke `original` palettes (`defaultTheme: "original"`) while cleanly adapting to WUI's 5 semantic themes (`obsidian`, `alabaster`, `cream`, `stone`, `cobalt`) via `[data-wui-theme="..."]` or semantic Tailwind tokens.
5. **Original Assets Only**: Never hotlink third-party copyright assets or leak `_references/`.

## Verification Before Opening a Pull Request

```bash
# 1. TypeScript check
bun x tsc --noEmit

# 2. Regenerate shadcn registry manifest if you added/edited items
bun run registry:manifest

# 3. Production build
bun run build
```

Verify your changes visually at desktop (`1440px`) and mobile (`375px`) viewports with **0 console or page errors**, and include a short clip or screenshot in your PR description.

## Issue & PR Etiquette

- Check existing issues before opening a duplicate.
- Keep PRs focused (one bug fix or one new block per PR).
- Follow [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
