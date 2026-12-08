import React from "react";
import { registry } from "@/registry";
import { getNormalizedItemType } from "@/registry/schema";
import {
  AwwwardsHero,
  type HeroSpecimen,
} from "@/components/marketing/awwwards-hero";
import { MotionManifesto } from "@/components/marketing/motion-manifesto";
import {
  CuratedVaultShowcase,
  type CuratedVaultCard,
} from "@/components/marketing/curated-vault-showcase";
import {
  VelocityReelStrip,
  type ReelStripItem,
} from "@/components/marketing/velocity-reel-strip";
import { ArchitectureSpotlight } from "@/components/marketing/architecture-spotlight";
import { AccessTiers } from "@/components/marketing/access-tiers";
import { EditorialFooter } from "@/components/marketing/editorial-footer";

export const metadata = {
  title: "WUI — Creative Developer Motion Vault | GSAP, Three.js & Lenis",
  description:
    "Single-file React blocks powered by GSAP, Three.js, Motion, and Lenis. Copy directly into Next.js and Tailwind CSS v4 with zero runtime lock-in.",
};

const HERO_SPECIMEN_SLUGS: { slug: string; label: string; engineLabel: string }[] =
  [
    {
      slug: "hero-vinyl-showcase",
      label: "3D Disc Archive",
      engineLabel: "Three.js PBR + GSAP Velocity",
    },
    {
      slug: "section-perspective-showcase",
      label: "Perspective Scroll",
      engineLabel: "GSAP ScrollTrigger + Lenis",
    },
    {
      slug: "section-portfolio-backdrop-index",
      label: "Backdrop Index",
      engineLabel: "GSAP Choreography + Crossfade",
    },
    {
      slug: "footer-kinetic-agency",
      label: "Kinetic Footer",
      engineLabel: "GSAP SplitText + Roll-Up",
    },
  ];

const CURATED_SLUGS = [
  "hero-vinyl-showcase",
  "section-perspective-showcase",
  "section-portfolio-backdrop-index",
  "button-liquid-pill",
  "section-brand-marquee-grid",
  "footer-kinetic-agency",
  "button-rollup",
  "text-split-mask",
  "hover-pixel-mosaic",
  "section-projects-parallax",
  "scroll-split-tilt",
  "preloader-curtain",
];

const REEL_SLUGS = [
  "section-projects-parallax",
  "section-awards-hover",
  "section-team-marquee",
  "section-services-stack",
  "section-portfolio-filter-grid",
  "shop-editorial-catalog",
  "menu-side-sheet",
  "image-curtain-reveal",
  "scroll-split-tilt",
  "text-copy-reveal",
];

function formatCategoryLabel(category: string): string {
  return category
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function HomePage() {
  const totalCount = registry.length;
  const freeCount = registry.filter((item) => item.tier === "free").length;
  const proCount = registry.filter((item) => item.tier === "pro").length;
  const sectionCount = registry.filter((item) => {
    const t = getNormalizedItemType(item.itemType);
    return t === "section" || t === "template";
  }).length;

  const bySlug = new Map(registry.map((item) => [item.name, item]));

  const heroSpecimens: HeroSpecimen[] = HERO_SPECIMEN_SLUGS.map((entry) => {
    const found = bySlug.get(entry.slug);
    return {
      slug: entry.slug,
      label: entry.label,
      title: found?.title || entry.label,
      engineLabel: entry.engineLabel,
      video: `/previews/${entry.slug}/preview.webm`,
      poster: `/previews/${entry.slug}/poster.webp`,
    };
  });

  const curatedItems: CuratedVaultCard[] = CURATED_SLUGS.map((slug) =>
    bySlug.get(slug)
  )
    .filter((item): item is (typeof registry)[number] => Boolean(item))
    .map((item) => ({
      slug: item.name,
      title: item.title,
      description: item.description || "",
      kind: getNormalizedItemType(item.itemType),
      tier: item.tier,
      engines: item.engines,
      video: `/previews/${item.name}/preview.webm`,
      poster: `/previews/${item.name}/poster.webp`,
    }));

  const reelItems: ReelStripItem[] = REEL_SLUGS.map((slug) => bySlug.get(slug))
    .filter((item): item is (typeof registry)[number] => Boolean(item))
    .map((item) => ({
      slug: item.name,
      title: item.title,
      categoryLabel: formatCategoryLabel(String(item.category)),
      poster: `/previews/${item.name}/poster.webp`,
    }));

  return (
    <div className="relative flex flex-col min-h-screen bg-[#0B0B0C] text-[#F2F2F0] selection:bg-[#C84B31] selection:text-white">
      <AwwwardsHero totalCount={totalCount} specimens={heroSpecimens} />

      <MotionManifesto
        totalCount={totalCount}
        freeCount={freeCount}
        sectionCount={sectionCount}
      />

      <CuratedVaultShowcase items={curatedItems} totalCount={totalCount} />

      <VelocityReelStrip items={reelItems} />

      <ArchitectureSpotlight />

      <AccessTiers
        totalCount={totalCount}
        freeCount={freeCount}
        proCount={proCount}
      />

      <EditorialFooter totalCount={totalCount} />
    </div>
  );
}
