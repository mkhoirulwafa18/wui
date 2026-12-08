import { HeroVinylShowcase } from "@/registry/sections/heroes/hero-vinyl-showcase";
import { PricingEditorial } from "@/registry/sections/pricing/pricing-editorial";
import { TestimonialsEditorial } from "@/registry/sections/testimonials/testimonials-editorial";
import { CtaImageZoom } from "@/registry/sections/cta/cta-image-zoom";
import { FooterPixelMosaic } from "@/registry/sections/footers/footer-pixel-mosaic";
import { ListExclusionZoom } from "@/registry/sections/lists/list-exclusion-zoom";
import { ListAwardsShutter } from "@/registry/sections/lists/list-awards-shutter";
import { TeamMagneticCards } from "@/registry/sections/about/team-magnetic-cards";
import { HeroOrbitalIntro } from "@/registry/sections/heroes/hero-orbital-intro";
import { SectionStickyCards } from "@/registry/sections/about/section-sticky-cards";
import { NavbarStickyExpand } from "@/registry/sections/headers/navbar-sticky-expand";
import { SectionProjectsParallax } from "@/registry/sections/gallery/section-projects-parallax";
import { SectionAwardsHover } from "@/registry/sections/lists/section-awards-hover";
import { SectionTeamMarquee } from "@/registry/sections/about/section-team-marquee";
import { FooterKineticAgency } from "@/registry/sections/footers/footer-kinetic-agency";
import { SectionBrandMarqueeGrid } from "@/registry/sections/lists/section-brand-marquee-grid";
import { SectionServicesStack } from "@/registry/sections/about/section-services-stack";
import { SectionProductDetails } from "@/registry/sections/shop/section-product-details";
import { SectionCartWishlist } from "@/registry/sections/shop/section-cart-wishlist";
import { SectionCheckoutEditorial } from "@/registry/sections/shop/section-checkout-editorial";
import { SectionPerspectiveShowcase } from "@/registry/sections/gallery/section-perspective-showcase";
import { SectionPortfolioBackdropIndex } from "@/registry/sections/gallery/section-portfolio-backdrop-index";
import { SectionPortfolioFilterGrid } from "@/registry/sections/gallery/section-portfolio-filter-grid";
import { SectionStickyCircledIndex } from "@/registry/sections/lists/section-sticky-circled-index";
import { SectionWardrobeRack3D } from "@/registry/sections/gallery/section-wardrobe-rack-3d";
import { HeroPuffyWordmark3D } from "@/registry/sections/heroes/hero-puffy-wordmark-3d";
import { HeroKoiSanctuary } from "@/registry/sections/heroes/hero-koi-sanctuary";
import { SectionBatikClothCarousel } from "@/registry/sections/gallery/section-batik-cloth-carousel";
import { SectionSpatialShoeFinder } from "@/registry/sections/gallery/section-spatial-shoe-finder";
import { SectionStickyGridScroll } from "@/registry/sections/gallery/section-sticky-grid-scroll";

// Standalone Atomic Resources (Osmo Creative Vault Primitives)
import { ButtonRollupDemo } from "@/registry/resources/buttons/button-rollup";
import { ButtonMagneticDemo } from "@/registry/resources/buttons/button-magnetic";
import { ButtonLiquidPillDemo } from "@/registry/resources/buttons/button-liquid-pill";
import { HoverPixelMosaicDemo } from "@/registry/resources/cursor-animations/hover-pixel-mosaic";
import { TextSplitMaskDemo } from "@/registry/resources/text-animations/text-split-mask";
import { TextCopyRevealDemo } from "@/registry/resources/text-animations/text-copy-reveal";
import { CounterTickerDemo } from "@/registry/resources/text-animations/counter-ticker";
import { PreloaderCurtainDemo } from "@/registry/resources/loaders-intros/preloader-curtain";
import { PreloaderOrbitalDemo } from "@/registry/resources/loaders-intros/preloader-orbital";
import { MarqueeVelocityDemo } from "@/registry/resources/sliders-marquees/marquee-velocity";
import { MenuFlowingDemo } from "@/registry/resources/navigations-menus/menu-flowing";
import { MenuSideSheetDemo } from "@/registry/resources/navigations-menus/menu-side-sheet";
import { HoverShutterRowDemo } from "@/registry/resources/hover-interactions/hover-shutter-row";
import { ScrollStickyDeckDemo } from "@/registry/resources/scroll-animations/scroll-sticky-deck";
import { CardProductEditorialDemo } from "@/registry/resources/gallery-images/card-product-editorial";
import { ImageCurtainRevealDemo } from "@/registry/resources/scroll-animations/image-curtain-reveal";
import { ImagePixelRevealDemo } from "@/registry/resources/scroll-animations/image-pixel-reveal";
import { ScrollSplitTiltDemo } from "@/registry/resources/scroll-animations/scroll-split-tilt";
import { ImageChromaticLensDemo } from "@/registry/resources/visual-effects/image-chromatic-lens";
import { TextScrubStatementDemo } from "@/registry/resources/text-animations/text-scrub-statement";
import { NavFloatingPillDemo } from "@/registry/sections/headers/nav-floating-pill";
import { SectionFlipPillars } from "@/registry/sections/about/section-flip-pillars";
import { SectionShowreelExpansion } from "@/registry/sections/cta/section-showreel-expansion";
import { SectionCurtainWipeCta } from "@/registry/sections/cta/section-curtain-wipe-cta";
import { HoverLookbookCardDemo } from "@/registry/resources/hover-interactions/hover-lookbook-card";
import { SectionLookbookHover } from "@/registry/sections/gallery/section-lookbook-hover";

// Full-Page Templates
import { TemplateCreativeStudioDemo } from "@/registry/templates/template-creative-studio";
import { ShopEditorialCatalog } from "@/registry/templates/shop-editorial-catalog";
import { ThreeDPetsTemplate } from "@/registry/templates/3d-pets";
import { TemplateGenerativeStudio } from "@/registry/templates/template-generative-studio";

import categoriesJson from "@/registry/categories.json";

import {
  type WuiRegistryItem,
  type SectionCategory,
  type VaultCategory,
  type VaultCategoryMeta,
  type ItemType,
  type NormalizedItemType,
  type PreviewChoreography,
  getNormalizedItemType,
} from "@/registry/schema";

const rawRegistry: WuiRegistryItem[] = [
  // ==========================================================================
  // TIER 1: ATOMIC PRIMITIVES & COMPONENTS (Modular Creative Primitives)
  // ==========================================================================
  {
    name: "button-rollup",
    title: "Roll-Up Button",
    description:
      "Atelier North dual-label vertical roll-up pill button with cubic-bezier translation and synchronized diagonal shoot-through arrow.",
    type: "registry:block",
    itemType: "primitive",
    category: "buttons",
    categories: ["buttons", "hover-interactions"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "stone",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: ButtonRollupDemo,
    file: "src/registry/resources/buttons/button-rollup.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      label: {
        type: "text",
        label: "Resting Label",
        defaultValue: "Initialize Stack",
      },
      hoverLabel: {
        type: "text",
        label: "Hover Rollup Label",
        defaultValue: "Deploy to Cloud",
      },
      duration: {
        type: "slider",
        label: "Rollup Duration",
        min: 0.2,
        max: 1.5,
        step: 0.05,
        defaultValue: 0.5,
        unit: "s",
      },
      showArrow: {
        type: "boolean",
        label: "Diagonal Shoot Arrow",
        defaultValue: true,
      },
      variant: {
        type: "select",
        label: "Button Variant",
        options: [
          { label: "Primary (Solid)", value: "primary" },
          { label: "Secondary (Card)", value: "secondary" },
          { label: "Outline (Border)", value: "outline" },
          { label: "Ghost (Subtle)", value: "ghost" },
        ],
        defaultValue: "primary",
      },
    },
  },
  {
    name: "button-magnetic",
    title: "Magnetic Button",
    description:
      "Spring-damped GSAP quickTo magnetic button wrapper with proximity gravitational attraction and internal label counter-parallax.",
    type: "registry:block",
    itemType: "primitive",
    category: "buttons",
    categories: ["buttons", "cursor-animations", "hover-interactions"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: ButtonMagneticDemo,
    file: "src/registry/resources/buttons/button-magnetic.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      label: {
        type: "text",
        label: "Button Label",
        defaultValue: "Primary Magnetic CTA",
      },
      radius: {
        type: "slider",
        label: "Proximity Radius",
        min: 60,
        max: 300,
        step: 10,
        defaultValue: 150,
        unit: "px",
      },
      strength: {
        type: "slider",
        label: "Magnetic Strength",
        min: 0.1,
        max: 0.8,
        step: 0.05,
        defaultValue: 0.4,
      },
      textStrength: {
        type: "slider",
        label: "Text Counter-Parallax",
        min: 0.0,
        max: 0.5,
        step: 0.02,
        defaultValue: 0.18,
      },
      variant: {
        type: "select",
        label: "Button Style",
        options: [
          { label: "Primary (Solid)", value: "primary" },
          { label: "Secondary (Card)", value: "secondary" },
          { label: "Ghost (Subtle)", value: "ghost" },
        ],
        defaultValue: "primary",
      },
    },
  },
  {
    name: "hover-pixel-mosaic",
    title: "Pixel Mosaic",
    description:
      "High-density SVG/canvas pixel grid that lights up and disperses with localized mouse proximity decay, ideal for footers and interactive hero backdrops.",
    type: "registry:block",
    itemType: "primitive",
    category: "hover-interactions",
    categories: ["hover-interactions", "cursor-animations", "gimmicks"],
    tier: "free",
    engines: ["motion"],
    level: 1,
    defaultTheme: "obsidian",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: HoverPixelMosaicDemo,
    file: "src/registry/resources/cursor-animations/hover-pixel-mosaic.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      cols: {
        type: "slider",
        label: "Grid Columns",
        min: 8,
        max: 28,
        step: 2,
        defaultValue: 20,
      },
      rows: {
        type: "slider",
        label: "Grid Rows",
        min: 4,
        max: 14,
        step: 1,
        defaultValue: 8,
      },
      decayMs: {
        type: "slider",
        label: "Decay Persistence",
        min: 300,
        max: 2000,
        step: 100,
        defaultValue: 800,
        unit: "ms",
      },
      colorScheme: {
        type: "select",
        label: "Color Profile",
        options: [
          { label: "Matrix Cyber (Emerald)", value: "emerald" },
          { label: "Technical Blueprint (Cobalt)", value: "cobalt" },
          { label: "Warm Editorial (Amber)", value: "amber" },
          { label: "Chromatic Violet (Bloom)", value: "violet" },
          { label: "Neon Crimson (Heat)", value: "crimson" },
          { label: "Atelier Obsidian (Mono)", value: "monochrome" },
        ],
        defaultValue: "emerald",
      },
      cellShape: {
        type: "select",
        label: "Cell Geometry",
        options: [
          { label: "Square Matrix", value: "square" },
          { label: "Subtle Rounded", value: "rounded" },
          { label: "Pill Dispersal", value: "pill" },
        ],
        defaultValue: "square",
      },
      glowIntensity: {
        type: "select",
        label: "Glow Intensity",
        options: [
          { label: "Neon Hyper-Glow", value: "neon" },
          { label: "Vibrant Core", value: "vibrant" },
          { label: "Subtle Flat", value: "subtle" },
        ],
        defaultValue: "vibrant",
      },
    },
  },
  {
    name: "text-split-mask",
    title: "Masked Text Reveal",
    description:
      "Awwwards-grade typography entrance that splits lines, words, or characters with zero-layout-shift overflow masks and staggered upward momentum.",
    type: "registry:block",
    itemType: "primitive",
    category: "text-animations",
    categories: ["text-animations", "scroll-animations"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cream",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: TextSplitMaskDemo,
    file: "src/registry/resources/text-animations/text-split-mask.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on Load (Mount)", value: "load" },
          { label: "Animate on View (Scroll)", value: "view" },
        ],
        defaultValue: "load",
      },
      text: {
        type: "text",
        label: "Headline Copy",
        defaultValue: "Atmospheric Kinetic Momentum",
      },
      variant: {
        type: "select",
        label: "Motion Variant",
        options: [
          { label: "3D Spatial Rise", value: "3d-rise" },
          { label: "Scale-Y Unmask", value: "scale-y" },
          { label: "Blur Rise Lift", value: "blur-rise" },
          { label: "Slide Left Sweep", value: "slide-left" },
        ],
        defaultValue: "3d-rise",
      },
      splitBy: {
        type: "select",
        label: "Split Kinematics",
        options: [
          { label: "Words", value: "words" },
          { label: "Characters", value: "chars" },
        ],
        defaultValue: "words",
      },
      fontWeight: {
        type: "select",
        label: "Font Weight",
        options: [
          { label: "Bold (700)", value: "bold" },
          { label: "Extra Bold (800)", value: "extrabold" },
          { label: "Black (900)", value: "black" },
          { label: "Semi Bold (600)", value: "semibold" },
        ],
        defaultValue: "bold",
      },
      fontFamily: {
        type: "select",
        label: "Font Family",
        options: [
          { label: "Display", value: "display" },
          { label: "Sans", value: "sans" },
          { label: "Serif", value: "serif" },
          { label: "Mono", value: "mono" },
        ],
        defaultValue: "display",
      },
      duration: {
        type: "slider",
        label: "Slide Duration",
        min: 0.3,
        max: 2.4,
        step: 0.05,
        defaultValue: 1.0,
        unit: "s",
      },
      stagger: {
        type: "slider",
        label: "Unit Stagger",
        min: 0.01,
        max: 0.15,
        step: 0.005,
        defaultValue: 0.045,
        unit: "s",
      },
      ease: {
        type: "select",
        label: "Kinetic Easing",
        options: [
          { label: "Power4 (Snappy)", value: "power4.out" },
          { label: "Expo (Smooth)", value: "expo.out" },
          { label: "Back (Elastic)", value: "back.out(1.7)" },
          { label: "Circ (Decel)", value: "circ.out" },
        ],
        defaultValue: "power4.out",
      },
      perspective: {
        type: "slider",
        label: "3D Perspective",
        min: 400,
        max: 1800,
        step: 50,
        defaultValue: 1000,
        unit: "px",
      },
    },
  },
  {
    name: "text-copy-reveal",
    title: "Line Copy Reveal",
    description:
      "Universal Awwwards-style text reveal component. Wraps headings, paragraphs, or compound layout blocks, splits them into overflow-clipped lines with automatic text-indent preservation, and triggers on scroll.",
    type: "registry:block",
    itemType: "primitive",
    category: "text-animations",
    categories: ["text-animations", "utilities-scripts", "scroll-animations"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cream",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: TextCopyRevealDemo,
    file: "src/registry/resources/text-animations/text-copy-reveal.tsx",
    registryDependencies: ["button"],
    defaultZoom: 1,
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on Load (Mount)", value: "load" },
          { label: "Animate on View (Scroll)", value: "view" },
        ],
        defaultValue: "load",
      },

      headline: {
        type: "text",
        label: "Editorial Headline",
        defaultValue: "We craft identities and digital experiences for the bold.",
      },
      duration: {
        type: "slider",
        label: "Line Duration",
        min: 0.4,
        max: 2.4,
        step: 0.05,
        defaultValue: 1.0,
        unit: "s",
      },
      stagger: {
        type: "slider",
        label: "Line Stagger",
        min: 0.02,
        max: 0.25,
        step: 0.01,
        defaultValue: 0.08,
        unit: "s",
      },
      delay: {
        type: "slider",
        label: "Delay",
        min: 0,
        max: 1.0,
        step: 0.05,
        defaultValue: 0,
        unit: "s",
      },
      ease: {
        type: "select",
        label: "Kinetic Easing",
        options: [
          { label: "Power4 (Snappy)", value: "power4.out" },
          { label: "Expo (Smooth)", value: "expo.out" },
          { label: "Back (Elastic)", value: "back.out(1.7)" },
          { label: "Circ (Decel)", value: "circ.out" },
        ],
        defaultValue: "power4.out",
      },
    },
  },
  {
    name: "counter-ticker",
    title: "Number Ticker",
    description:
      "Awwwards-grade numeric ticker primitive with physical spring overshoot digit rolling, SVG dynamic motion blur, compact metric notation, comma separators, and direct 60fps text updates.",
    type: "registry:block",
    itemType: "primitive",
    category: "text-animations",
    categories: ["text-animations", "loaders-intros", "utilities-scripts"],
    tier: "free",
    engines: ["motion"],
    level: 2,
    defaultTheme: "stone",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: CounterTickerDemo,
    file: "src/registry/resources/text-animations/counter-ticker.tsx",
    registryDependencies: ["button"],
    defaultZoom: 1,
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on Load (Mount)", value: "load" },
          { label: "Animate on View (Scroll)", value: "view" },
        ],
        defaultValue: "load",
      },

      value: {
        type: "slider",
        label: "Target Value",
        min: 10,
        max: 5000000,
        step: 50,
        defaultValue: 100,
      },
      duration: {
        type: "slider",
        label: "Count Duration",
        min: 0.5,
        max: 4.5,
        step: 0.1,
        defaultValue: 2.2,
        unit: "s",
      },
      mode: {
        type: "select",
        label: "Motion Engine",
        options: [
          { label: "Rolling Columns (Motion Blur)", value: "roll" },
          { label: "Direct Number Interpolation", value: "count" },
        ],
        defaultValue: "roll",
      },
      format: {
        type: "select",
        label: "Metric Format",
        options: [
          { label: "Standard (Delimited)", value: "standard" },
          { label: "Compact Metric (K/M/B)", value: "compact" },
        ],
        defaultValue: "standard",
      },
      easing: {
        type: "select",
        label: "Kinetic Easing",
        options: [
          { label: "Spring (Elastic Overshoot)", value: "spring" },
          { label: "Expo (Ultra Fast)", value: "expo" },
          { label: "EaseOut (Smooth Decel)", value: "easeOut" },
          { label: "Linear", value: "linear" },
        ],
        defaultValue: "spring",
      },
      decimals: {
        type: "slider",
        label: "Decimals",
        min: 0,
        max: 3,
        step: 1,
        defaultValue: 0,
      },
      prefix: {
        type: "select",
        label: "Prefix",
        options: [
          { label: "None", value: "" },
          { label: "Dollar ($)", value: "$" },
          { label: "Euro (€)", value: "€" },
          { label: "Plus (+)", value: "+" },
          { label: "Tilde (~)", value: "~" },
        ],
        defaultValue: "",
      },
      suffix: {
        type: "select",
        label: "Suffix",
        options: [
          { label: "Percent (%)", value: "%" },
          { label: "Plus (+)", value: "+" },
          { label: "k (Thousand)", value: "k" },
          { label: "M (Million)", value: "M" },
          { label: "ms (Latency)", value: "ms" },
          { label: "None", value: "" },
        ],
        defaultValue: "%",
      },
      fontFamily: {
        type: "select",
        label: "Font Family",
        options: [
          { label: "Display", value: "display" },
          { label: "Mono", value: "mono" },
          { label: "Sans", value: "sans" },
        ],
        defaultValue: "display",
      },
      fontWeight: {
        type: "select",
        label: "Font Weight",
        options: [
          { label: "Bold (700)", value: "bold" },
          { label: "Extra Bold (800)", value: "extrabold" },
          { label: "Black (900)", value: "black" },
          { label: "Semi Bold (600)", value: "semibold" },
        ],
        defaultValue: "bold",
      },
      separator: {
        type: "select",
        label: "Delimiter",
        options: [
          { label: "Comma (,)", value: "," },
          { label: "Dot (.)", value: "." },
          { label: "Space ( )", value: " " },
          { label: "None", value: "" },
        ],
        defaultValue: ",",
      },
    },
  },
  {
    name: "preloader-curtain",
    title: "Curtain Preloader",
    description:
      "Osmo & Awwwards-style kinetic percentage preloader with vertical column curtain wipe, high-inertia easing, and complete unmount cleanup.",
    type: "registry:block",
    itemType: "primitive",
    category: "loaders-intros",
    categories: ["loaders-intros", "page-transitions", "visual-effects"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: PreloaderCurtainDemo,
    file: "src/registry/resources/loaders-intros/preloader-curtain.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      columns: {
        type: "slider",
        label: "Curtain Columns",
        min: 3,
        max: 9,
        step: 2,
        defaultValue: 5,
      },
      duration: {
        type: "slider",
        label: "Count Duration",
        min: 1.0,
        max: 4.0,
        step: 0.2,
        defaultValue: 2.2,
        unit: "s",
      },
      targetNumber: {
        type: "slider",
        label: "Target Number",
        min: 10,
        max: 100,
        step: 10,
        defaultValue: 100,
      },
      stagger: {
        type: "slider",
        label: "Column Stagger",
        min: 0.02,
        max: 0.2,
        step: 0.01,
        defaultValue: 0.08,
        unit: "s",
      },
      curtainDirection: {
        type: "select",
        label: "Curtain Direction",
        options: [
          { label: "Collapse Up", value: "up" },
          { label: "Collapse Down", value: "down" },
        ],
        defaultValue: "up",
      },
      curtainColor: {
        type: "select",
        label: "Curtain Color",
        options: [
          { label: "Foreground Contrast", value: "foreground" },
          { label: "Obsidian Black", value: "obsidian" },
          { label: "Zinc Slate", value: "slate" },
          { label: "Cream Warm", value: "cream" },
          { label: "Cobalt Blue", value: "cobalt" },
          { label: "Emerald Cyber", value: "emerald" },
        ],
        defaultValue: "foreground",
      },
      subtitle: {
        type: "text",
        label: "Status Subtitle",
        defaultValue: "INITIALIZING ARCHIVAL VAULT",
      },
    },
  },
  {
    name: "preloader-orbital",
    title: "Orbital Preloader",
    description:
      "Max Milkin-inspired kinetic SVG concentric orbital typography preloader. 8 elastic breathing textPaths wrapped around rotating orbits with a centered numeric countdown.",
    type: "registry:block",
    itemType: "primitive",
    category: "loaders-intros",
    categories: ["loaders-intros", "text-animations", "utilities-scripts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "stone",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: PreloaderOrbitalDemo,
    file: "src/registry/resources/loaders-intros/preloader-orbital.tsx",
    registryDependencies: ["button"],
    composedOf: ["counter-ticker"],
    defaultZoom: 1,
    controls: {
      duration: {
        type: "slider",
        label: "Countdown Duration",
        min: 1.5,
        max: 6.0,
        step: 0.5,
        defaultValue: 3.6,
        unit: "s",
      },
      counterFont: {
        type: "select",
        label: "Counter Font",
        options: [
          { label: "Mono (Precision)", value: "mono" },
          { label: "Sans (Modern)", value: "sans" },
          { label: "Display (Clash)", value: "display" },
        ],
        defaultValue: "mono",
      },
      counterSize: {
        type: "select",
        label: "Counter Size",
        options: [
          { label: "Small (3xl)", value: "sm" },
          { label: "Medium (5xl)", value: "md" },
          { label: "Large (7xl)", value: "lg" },
        ],
        defaultValue: "md",
      },
    },
  },
  {
    name: "marquee-velocity",
    title: "Velocity Marquee",
    description:
      "Continuous dual-track horizontal ribbon with ScrollTrigger scroll velocity coupling, inertia boost, and hover dampening.",
    type: "registry:block",
    itemType: "primitive",
    category: "sliders-marquees",
    categories: ["sliders-marquees", "text-animations"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cobalt",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: MarqueeVelocityDemo,
    file: "src/registry/resources/sliders-marquees/marquee-velocity.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      baseSpeed: {
        type: "slider",
        label: "Base Speed",
        min: 0.2,
        max: 4.0,
        step: 0.1,
        defaultValue: 1.1,
      },
      reverse: {
        type: "boolean",
        label: "Reverse Direction",
        defaultValue: false,
      },
      pauseOnHover: {
        type: "boolean",
        label: "Decelerate on Hover",
        defaultValue: true,
      },
    },
  },
    {
    name: "menu-flowing",
    title: "Flowing Menu",
    description:
      "Interactive menu navigation with momentum-coupled continuous marquee unmasking, cursor velocity push, dynamic clip-path bands, and spring magnetic physics.",
    type: "registry:block",
    itemType: "primitive",
    category: "navigations-menus",
    categories: ["navigations-menus", "hover-interactions", "sliders-marquees"],
    tier: "free",
    engines: ["css"],
    level: 1,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: MenuFlowingDemo,
    file: "src/registry/resources/navigations-menus/menu-flowing.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      preset: {
        type: "select",
        label: "Design Preset",
        options: [
          { label: "Editorial (Italic Serif)", value: "editorial" },
          { label: "Liquid (Flowing)", value: "liquid" },
          { label: "Snappy (Modern Swiss)", value: "snappy" },
          { label: "Gentle (Slow Float)", value: "gentle" },
          { label: "Brutalist (Raw HUD)", value: "brutalist" },
          { label: "Minimal (Calm Craft)", value: "minimal" },
        ],
        defaultValue: "editorial",
        description: "Curated motion & typographic presets matching different design aesthetics.",
      },
      typography: {
        type: "select",
        label: "Typography Style",
        options: [
          { label: "Editorial Serif (Instrument/Cormorant)", value: "editorial" },
          { label: "Modern Swiss Sans (Satoshi)", value: "sans" },
          { label: "Technical Mono (Geist Mono)", value: "mono" },
          { label: "Monumental Display (Cinzel/Cormorant)", value: "display" },
          { label: "Neo-Grotesque (Clash Display)", value: "clash" },
        ],
        defaultValue: "editorial",
        description: "Switch typography style to break away from generic bold display fonts.",
      },
      direction: {
        type: "select",
        label: "Marquee Direction",
        options: [
          { label: "Left", value: "left" },
          { label: "Right", value: "right" },
          { label: "Alternate", value: "alternate" },
        ],
        defaultValue: "left",
      },
      align: {
        type: "select",
        label: "Alignment",
        options: [
          { label: "Center", value: "center" },
          { label: "Left", value: "left" },
        ],
        defaultValue: "center",
      },
      imageShape: {
        type: "select",
        label: "Image Shape",
        options: [
          { label: "Pill (Curved)", value: "pill" },
          { label: "Rounded (3:2)", value: "rounded" },
          { label: "Circle (1:1)", value: "circle" },
        ],
        defaultValue: "pill",
      },
      speed: {
        type: "slider",
        label: "Marquee Velocity",
        min: 20,
        max: 200,
        step: 5,
        defaultValue: 60,
        unit: "px/s",
      },
      followCursor: {
        type: "slider",
        label: "Cursor Push Weight",
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.4,
      },
      duration: {
        type: "slider",
        label: "Spring Duration",
        min: 0.1,
        max: 1.5,
        step: 0.05,
        defaultValue: 0.5,
        unit: "s",
      },
      stretch: {
        type: "slider",
        label: "Vertical Stretch",
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.6,
      },
      magnet: {
        type: "slider",
        label: "Magnetic Snapping",
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.25,
      },
      bandInset: {
        type: "slider",
        label: "Band Inset",
        min: 0,
        max: 28,
        step: 2,
        defaultValue: 0,
        unit: "px",
      },
      bandRadius: {
        type: "slider",
        label: "Band Corner Radius",
        min: 0,
        max: 36,
        step: 2,
        defaultValue: 0,
        unit: "px",
      },
      dividers: {
        type: "boolean",
        label: "Hairline Dividers",
        defaultValue: true,
      },
      carryContent: {
        type: "boolean",
        label: "Carry Content Band",
        defaultValue: false,
      },
      dimInactive: {
        type: "boolean",
        label: "Dim Inactive Rows",
        defaultValue: false,
      },
      showIndex: {
        type: "boolean",
        label: "Show Numeric Index",
        defaultValue: true,
      },
      showArrow: {
        type: "boolean",
        label: "Show Arrow Glyphs",
        defaultValue: true,
      },
      showMeta: {
        type: "boolean",
        label: "Show Metadata Tag",
        defaultValue: true,
      },
      marqueeBgColor: {
        type: "color",
        label: "Marquee Ribbon Color",
        defaultValue: "#ffffff",
      },
      marqueeTextColor: {
        type: "color",
        label: "Marquee Text Color",
        defaultValue: "#120f17",
      },
    },
  },
  {
    name: "hover-shutter-row",
    title: "Directional Shutter",
    description:
      "Henri Heymans-inspired 3-deck vertical kinetic shutter row that tracks cursor entry vector and rolls content seamlessly up or down with zero layout shift.",
    type: "registry:block",
    itemType: "primitive",
    category: "hover-interactions",
    categories: ["hover-interactions", "cursor-animations", "lists"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: HoverShutterRowDemo,
    file: "src/registry/resources/hover-interactions/hover-shutter-row.tsx",
    registryDependencies: [],
    defaultZoom: 1.25,
    controls: {
      primaryLeft: {
        type: "text",
        label: "Resting Title",
        defaultValue: "Site of the day",
      },
      primaryRight: {
        type: "text",
        label: "Resting Accolade",
        defaultValue: "Awwwards SOTD",
      },
      hoverLeft: {
        type: "text",
        label: "Hover Title",
        defaultValue: "Sun Eater Studios",
      },
      hoverRight: {
        type: "text",
        label: "Hover Action",
        defaultValue: "Explore Project ↗",
      },
      height: {
        type: "slider",
        label: "Row Height",
        min: 54,
        max: 110,
        step: 2,
        defaultValue: 86,
        unit: "px",
      },
      duration: {
        type: "slider",
        label: "Slide Duration",
        min: 0.2,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.38,
        unit: "s",
      },
    },
  },
  {
    name: "scroll-sticky-deck",
    title: "Sticky Cards Deck",
    description:
      "Codegrid-inspired sticky pinning deck with progressive depth scaling (1 -> 0.75), alternating perspective tilt (±4.5°), and z-depth overlay dimming on scroll.",
    type: "registry:block",
    itemType: "primitive",
    category: "scroll-animations",
    categories: ["scroll-animations", "sections-layouts", "gallery-images"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "half",
    previewChoreography: "scroll-scrub",
    component: ScrollStickyDeckDemo,
    file: "src/registry/resources/scroll-animations/scroll-sticky-deck.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      scaleDownRatio: {
        type: "slider",
        label: "Scale Down Ratio",
        min: 0.1,
        max: 0.4,
        step: 0.02,
        defaultValue: 0.22,
      },
      rotationDeg: {
        type: "slider",
        label: "Alternating Tilt",
        min: 1,
        max: 10,
        step: 0.5,
        defaultValue: 4.5,
        unit: "deg",
      },
      maxDim: {
        type: "slider",
        label: "Max Overlay Dim",
        min: 0.2,
        max: 0.9,
        step: 0.05,
        defaultValue: 0.6,
      },
    },
  },
  {
    name: "cta-image-zoom",
    title: "Image Zoom CTA",
    description:
      "Awwwards-grade interactive image zoom CTA with dual-axis aperture parallax, magnetic cursor badge, and GSAP quickTo tracking.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "hover-interactions", "gallery-images", "cta"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "alabaster",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: CtaImageZoom,
    file: "src/registry/sections/cta/cta-image-zoom.tsx",
    registryDependencies: ["button", "badge"],
    composedOf: ["button-magnetic", "text-split-mask"],
    defaultZoom: 1,
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "button-liquid-pill",
    title: "Liquid Dome Pill Button",
    description:
      "Editorial pill border button featuring an 800ms rising circular ink dome fill, dual-text vertical label roll, and modern GSAP bounce.out entrance.",
    type: "registry:block",
    itemType: "primitive",
    category: "buttons",
    categories: ["buttons", "hover-interactions"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: ButtonLiquidPillDemo,
    file: "src/registry/resources/buttons/button-liquid-pill.tsx",
    registryDependencies: [],
    usedInScenes: ["section-projects-parallax"],
    defaultZoom: 1,
    controls: {
      label: {
        type: "text",
        label: "Button Label",
        defaultValue: "See All Services",
      },
      hoverLabel: {
        type: "text",
        label: "Hover Roll Label",
        defaultValue: "See All Services",
      },
      variant: {
        type: "select",
        label: "Style Variant",
        options: [
          { label: "Outline Border", value: "outline" },
          { label: "Solid Inverted", value: "solid" },
        ],
        defaultValue: "outline",
      },
      size: {
        type: "select",
        label: "Size",
        options: [
          { label: "Large (76px)", value: "lg" },
          { label: "Medium (60px)", value: "md" },
          { label: "Small (46px)", value: "sm" },
        ],
        defaultValue: "lg",
      },
      bounceOnEnter: {
        type: "boolean",
        label: "GSAP Bounce Entrance",
        defaultValue: true,
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on Load (Mount)", value: "load" },
          { label: "Animate on View (Scroll)", value: "view" },
        ],
        defaultValue: "load",
      },
    },
  },
  {
    name: "menu-side-sheet",
    title: "Editorial Right Pane Sheet",
    description:
      "Slide-over studio navigation drawer triggered by a clip-path 2-bar sweep button with GSAP expo.out staggered entry, accordion links, 4-up lookbook gallery, contact underlines, and social pills.",
    type: "registry:block",
    itemType: "primitive",
    category: "navigations-menus",
    categories: ["navigations-menus", "overlays-popovers"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: MenuSideSheetDemo,
    file: "src/registry/resources/navigations-menus/menu-side-sheet.tsx",
    registryDependencies: [],
    usedInScenes: ["navbar-sticky-expand"],
    defaultZoom: 1,
    controls: {
      brandName: {
        type: "text",
        label: "Studio Wordmark",
        defaultValue: "WUI.",
      },
      headline: {
        type: "text",
        label: "Greeting Headline",
        defaultValue: "Hello There!",
      },
      email: {
        type: "text",
        label: "Contact Email",
        defaultValue: "hello@studio.design",
      },
      phone: {
        type: "text",
        label: "Phone Number",
        defaultValue: "+ 4 20 7700 1007",
      },
      defaultOpen: {
        type: "boolean",
        label: "Open Drawer on Mount",
        defaultValue: true,
      },
    },
  },
  {
    name: "card-product-editorial",
    title: "Editorial Product Card",
    description:
      "Tactile luxury storefront card featuring subtle portrait zoom, right-rail quick actions (Add to Cart, Quick View, Wishlist) with directional tooltips, and a gliding Marcellus Shop Now CTA bar.",
    type: "registry:block",
    itemType: "primitive",
    category: "gallery-images",
    categories: ["gallery-images", "hover-interactions"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: CardProductEditorialDemo,
    file: "src/registry/resources/gallery-images/card-product-editorial.tsx",
    registryDependencies: [],
    usedInScenes: ["shop-editorial-catalog"],
    defaultZoom: 1,
    controls: {
      title: {
        type: "text",
        label: "Product Title",
        defaultValue: "Weekender Soda Runner",
      },
      category: {
        type: "text",
        label: "Category Label",
        defaultValue: "Footwear",
      },
      price: {
        type: "slider",
        label: "Price ($)",
        min: 40,
        max: 900,
        step: 10,
        defaultValue: 248,
        unit: "$",
      },
      badge: {
        type: "text",
        label: "Badge Tag",
        defaultValue: "New",
      },
      ctaLabel: {
        type: "text",
        label: "Hover CTA Label",
        defaultValue: "Shop Now",
      },
    },
  },
  {
    name: "image-curtain-reveal",
    title: "Curtain Image Reveal",
    description:
      "Counter-translating GSAP curtain wipe where the overflow mask glides across while the inner photograph counter-slides and scales down in lockstep, paired with a full 2-column portfolio applied specimen.",
    type: "registry:block",
    itemType: "primitive",
    category: "gallery-images",
    categories: ["gallery-images", "scroll-animations", "hover-interactions"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: ImageCurtainRevealDemo,
    file: "src/registry/resources/scroll-animations/image-curtain-reveal.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      direction: {
        type: "select",
        label: "Reveal Wipe Direction",
        options: [
          { label: "From Left", value: "left" },
          { label: "From Right", value: "right" },
          { label: "From Top", value: "top" },
          { label: "From Bottom", value: "bottom" },
        ],
        defaultValue: "left",
      },
      duration: {
        type: "slider",
        label: "Wipe Duration",
        min: 0.6,
        max: 2.5,
        step: 0.1,
        defaultValue: 1.4,
        unit: "s",
      },
      initialScale: {
        type: "slider",
        label: "Inner Image Scale",
        min: 1.0,
        max: 1.8,
        step: 0.05,
        defaultValue: 1.45,
        unit: "x",
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on Load (Mount)", value: "load" },
          { label: "Animate on View (Scroll)", value: "view" },
        ],
        defaultValue: "load",
      },
    },
  },
  {
    name: "image-pixel-reveal",
    title: "WebGL Pixel Image Reveal",
    description:
      "Three.js GLSL stochastic pixel-grid image reveal driven by GSAP ScrollTrigger. Quantizes square mosaic blocks along a randomized frontier band before resolving into the full-resolution photograph.",
    type: "registry:block",
    itemType: "primitive",
    category: "scroll-animations",
    categories: ["scroll-animations", "gallery-images", "3d-webgl", "visual-effects"],
    tier: "pro",
    engines: ["three", "gsap"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: ImagePixelRevealDemo,
    file: "src/registry/resources/scroll-animations/image-pixel-reveal.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      direction: {
        type: "select",
        label: "Sweep Direction",
        options: [
          { label: "Top to Bottom", value: "top" },
          { label: "Bottom to Top", value: "bottom" },
          { label: "Left to Right", value: "left" },
          { label: "Right to Left", value: "right" },
        ],
        defaultValue: "top",
      },
      pixelSize: {
        type: "slider",
        label: "Pixel Cell Size",
        min: 8,
        max: 48,
        step: 2,
        defaultValue: 20,
        unit: "px",
      },
      bandHeight: {
        type: "slider",
        label: "Frontier Band Height",
        min: 0.08,
        max: 0.45,
        step: 0.02,
        defaultValue: 0.2,
      },
      duration: {
        type: "slider",
        label: "Reveal Duration",
        min: 0.6,
        max: 3.0,
        step: 0.1,
        defaultValue: 1.6,
        unit: "s",
      },
      pixelColor: {
        type: "select",
        label: "Pixel Block Color",
        options: [
          { label: "Auto (Theme Ink)", value: "auto" },
          { label: "Charcoal (#242424)", value: "#242424" },
          { label: "Pure Black (#09090b)", value: "#09090b" },
          { label: "Gallery White (#fafafa)", value: "#fafafa" },
          { label: "Terracotta (#9a3412)", value: "#9a3412" },
          { label: "Electric Cobalt (#3b82f6)", value: "#3b82f6" },
        ],
        defaultValue: "auto",
      },
      monochrome: {
        type: "boolean",
        label: "Archival Monochrome",
        defaultValue: false,
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "On Load (Mount)", value: "load" },
          { label: "On View (ScrollTrigger)", value: "view" },
          { label: "Scroll Scrub (Applied)", value: "scrub" },
        ],
        defaultValue: "load",
      },
    },
  },
  {
    name: "scroll-split-tilt",
    title: "Pinned Split-Tilt Frames",
    description:
      "Pinned GSAP ScrollTrigger scrub that parts two opposing-tilt flanking photographs outward to unveil centered Marcellus editorial typography, project CTA, and an iridescent gradient divider.",
    type: "registry:block",
    itemType: "primitive",
    category: "scroll-animations",
    categories: ["scroll-animations", "gallery-images"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: ScrollSplitTiltDemo,
    file: "src/registry/resources/scroll-animations/scroll-split-tilt.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      tiltAngle: {
        type: "slider",
        label: "Opposing Tilt Angle",
        min: 0,
        max: 8,
        step: 0.5,
        defaultValue: 2,
        unit: "°",
      },
      spreadDistance: {
        type: "slider",
        label: "Inward Travel Distance",
        min: 80,
        max: 420,
        step: 20,
        defaultValue: 240,
        unit: "px",
      },
    },
  },

  // ==========================================================================
  // TIER 2: COMPOSED SECTIONS & SCENES (1920x1080 Blueprints)
  // ==========================================================================
  {
    name: "section-sticky-grid-scroll",
    title: "Sticky Aperture Grid Scroll",
    description:
      "Editorial remake of Codrops' Sticky Grid Scroll engineered with GSAP ScrollTrigger. Twelve architectural monograph plates cascade across three opposing columns, zoom and part laterally/vertically into a sculptural aperture, and reveal playable display typography with 4 curated font voices, live headline inputs, accent treatments, and scroll choreography controls.",
    type: "registry:block",
    itemType: "section",
    category: "scroll-animations",
    categories: ["scroll-animations", "gallery-images", "sections-layouts", "text-animations"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionStickyGridScroll,
    file: "src/registry/sections/gallery/section-sticky-grid-scroll.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      fontVoice: {
        type: "select",
        label: "Display Typeface",
        options: [
          { label: "Cormorant Editorial", value: "cormorant" },
          { label: "Syne Brutalist", value: "syne" },
          { label: "Instrument Condensed", value: "instrument" },
          { label: "Playfair Contrast", value: "playfair" },
        ],
        defaultValue: "cormorant",
      },
      typeTreatment: {
        type: "select",
        label: "Accent Treatment",
        options: [
          { label: "Mixed Italic", value: "mixed-italic" },
          { label: "Outline Stroke", value: "outline-accent" },
          { label: "Uppercase Tight", value: "uppercase-tight" },
        ],
        defaultValue: "mixed-italic",
      },
      headlineTop: {
        type: "text",
        label: "Headline Line 1",
        defaultValue: "Spatial",
      },
      headlineAccent: {
        type: "text",
        label: "Headline Line 2",
        defaultValue: "Aperture",
      },
      plateAspect: {
        type: "select",
        label: "Plate Aspect Ratio",
        options: [
          { label: "Square (1:1)", value: "square" },
          { label: "Portrait (4:5)", value: "portrait" },
          { label: "Cinema (16:10)", value: "cinema" },
        ],
        defaultValue: "square",
      },
      zoomScale: {
        type: "slider",
        label: "Aperture Zoom",
        min: 1.5,
        max: 2.6,
        step: 0.05,
        defaultValue: 2.1,
        unit: "x",
      },
      columnSpread: {
        type: "slider",
        label: "Column Parting Spread",
        min: 20,
        max: 65,
        step: 2,
        defaultValue: 44,
        unit: "%",
      },
      staggerEach: {
        type: "slider",
        label: "Column Stagger",
        min: 0.02,
        max: 0.14,
        step: 0.01,
        defaultValue: 0.06,
        unit: "s",
      },
      scrubInertia: {
        type: "slider",
        label: "Scrub Inertia",
        min: 0.4,
        max: 2.0,
        step: 0.1,
        defaultValue: 0.9,
        unit: "s",
      },
      showPrelude: {
        type: "boolean",
        label: "Architectural Prelude",
        defaultValue: false,
      },
    },
  },
  {
    name: "section-spatial-shoe-finder",
    title: "Spatial Footwear Dome 3D",
    description:
      "Codrops-grade 3D WebGL spherical dome footwear explorer showcasing 56 original studio sneakers across 4 silhouettes. Engineered with parabolic curvature flattening on zoom, HoloCard breathing & diagonal sheen GLSL shaders, Ashima Simplex topographic isoline background shader, Z-depth + Y-spread staggered collection transitions, live 2D dot-grid minimap, saved collection drawer, and a collapsible 29-parameter Studio Tuner HUD.",
    type: "registry:block",
    itemType: "section",
    category: "gallery-images",
    categories: ["gallery-images", "sections-layouts", "3d-webgl", "filter-sorting"],
    tier: "pro",
    engines: ["three", "motion"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "drag-carousel",
    component: SectionSpatialShoeFinder,
    file: "src/registry/sections/gallery/section-spatial-shoe-finder.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      curvatureStrength: {
        type: "slider",
        label: "Dome Curvature",
        min: 0,
        max: 0.2,
        step: 0.005,
        defaultValue: 0.06,
      },
      rotationStrength: {
        type: "slider",
        label: "Normal Tilt Strength",
        min: 0,
        max: 5,
        step: 0.1,
        defaultValue: 0,
      },
      zoomOut: {
        type: "slider",
        label: "Overview Zoom Z",
        min: 18,
        max: 55,
        step: 1,
        defaultValue: 31,
      },
      bgOpacity: {
        type: "slider",
        label: "Topography Opacity",
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.45,
      },
      bgScale: {
        type: "slider",
        label: "Topography Scale",
        min: 1,
        max: 10,
        step: 0.5,
        defaultValue: 3,
      },
      tunerOpenByDefault: {
        type: "boolean",
        label: "Open 29-Param Tuner",
        defaultValue: false,
      },
    },
  },
  {
    name: "section-batik-cloth-carousel",
    title: "Batik Cloth Carousel 3D",
    description:
      "Awwwards/Codrops-grade diagonal 3D WebGL cloth gallery showcasing 6 archival Indonesian Batik Tulis textiles (Parang Rusak, Mega Mendung, Kawung, Sekar Jagad, Tujuh Rupa, Gentongan). Powered by real-time 19×25 XPBD Verlet cloth physics, warp-and-weft woven thread normal shaders, grazing silk sheen, pointer fabric brushing, and GSAP click-to-lift monograph inspection.",
    type: "registry:block",
    itemType: "section",
    category: "gallery-images",
    categories: ["gallery-images", "sections-layouts", "3d-webgl", "sliders-marquees"],
    tier: "pro",
    engines: ["three", "gsap"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "drag-carousel",
    component: SectionBatikClothCarousel,
    file: "src/registry/sections/gallery/section-batik-cloth-carousel.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      windStrength: {
        type: "slider",
        label: "Studio Breeze",
        min: 0,
        max: 2,
        step: 0.1,
        defaultValue: 0.85,
      },
      clothStiffness: {
        type: "slider",
        label: "Fabric Starch (Silk -> Cotton)",
        min: 0.5,
        max: 1.6,
        step: 0.05,
        defaultValue: 1.0,
      },
      weaveIntensity: {
        type: "slider",
        label: "Woven Thread Relief & Sheen",
        min: 0,
        max: 1.5,
        step: 0.1,
        defaultValue: 1.0,
      },
      autoDrift: {
        type: "slider",
        label: "Ribbon Auto-Drift",
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.25,
      },
      showChrome: {
        type: "boolean",
        label: "Gallery Chrome & Index",
        defaultValue: true,
      },
    },
  },
  {
    name: "hero-koi-sanctuary",
    title: "Living Koi Sanctuary Hero",
    description:
      "Hybrid WebGL2 living koi pond fusing real-time 2D wave-equation water refraction, 10-node spine-chain Nishikigoi physics, floating lily pads, animated Cat Paw splash, and a 5-style GLSL shader switcher (Glass Water, ASCII Mosaic, Sumi-e Ink Wash, Editorial Bayer Dither, Blueprint) with radial ripple wipe transitions and sub-surface wordmark color-bleed.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "3d-webgl", "backgrounds", "gimmicks"],
    tier: "pro",
    engines: ["three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: HeroKoiSanctuary,
    file: "src/registry/sections/heroes/hero-koi-sanctuary.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      renderMode: {
        type: "select",
        label: "Render Style",
        options: [
          { label: "Living Glass Water", value: "water" },
          { label: "ASCII Mosaic", value: "ascii" },
          { label: "Sumi-e Ink Wash", value: "sumi-ink" },
          { label: "Editorial Bayer Dither", value: "dither" },
          { label: "Cyanotype Blueprint", value: "blueprint" },
        ],
        defaultValue: "water",
      },
      overlayMode: {
        type: "select",
        label: "Center Overlay",
        options: [
          { label: "Custom Wordmark", value: "wordmark" },
          { label: "Live Clock & Date", value: "clock" },
          { label: "Pure Ambient Pond", value: "none" },
        ],
        defaultValue: "wordmark",
      },
      title: {
        type: "text",
        label: "Wordmark Headline",
        defaultValue: "WUI STUDIO",
      },
      subtitle: {
        type: "text",
        label: "Editorial Subtitle",
        defaultValue: "Still Waters · Interactive Craft",
      },
      koiCount: {
        type: "slider",
        label: "Koi School Size",
        min: 4,
        max: 16,
        step: 1,
        defaultValue: 10,
      },
      clickAction: {
        type: "select",
        label: "Left-Click Action",
        options: [
          { label: "Cat Paw Splash", value: "cat-paw" },
          { label: "Serene Water Ripple", value: "ripple" },
          { label: "Drop Food Pellets", value: "feed" },
        ],
        defaultValue: "cat-paw",
      },
      lilyPads: {
        type: "boolean",
        label: "Lily Pads & Petals",
        defaultValue: true,
      },
      rain: {
        type: "boolean",
        label: "Ambient Raindrops",
        defaultValue: true,
      },
      cellScale: {
        type: "slider",
        label: "ASCII / Dither Cell Scale",
        min: 0.7,
        max: 1.6,
        step: 0.05,
        defaultValue: 1.0,
      },
      enableAudio: {
        type: "boolean",
        label: "Water Plops & Chimes",
        defaultValue: true,
      },
      showOverlay: {
        type: "boolean",
        label: "Studio HUD Controls",
        defaultValue: true,
      },
    },
  },
  {
    name: "hero-puffy-wordmark-3d",
    title: "Puffy 3D Wordmark Hero",
    description:
      "Interactive soft-body 3D inflatable typography hero sculpted via procedural SDF dual-contouring and 6-substep polar-decomposition physics. Customize any 1–2 line wordmark live, swap Silicone/Foil/Corduroy/Jelly PBR finishes, tilt the shadowbox, and magnetically Snap Align letters back into formation.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "3d-webgl", "text-animations", "gimmicks"],
    tier: "pro",
    engines: ["three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: HeroPuffyWordmark3D,
    file: "src/registry/sections/heroes/hero-puffy-wordmark-3d.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      text: {
        type: "text",
        label: "Wordmark Text",
        defaultValue: "WUI STUDIO",
      },
      finish: {
        type: "select",
        label: "Material Finish",
        options: [
          { label: "Matte Silicone", value: "silicone" },
          { label: "Mylar Foil Balloon", value: "foil" },
          { label: "Ribbed Corduroy", value: "corduroy" },
          { label: "Translucent Jelly", value: "gummy" },
        ],
        defaultValue: "silicone",
      },
      colorway: {
        type: "select",
        label: "Letter Colorway",
        options: [
          { label: "Atelier Sculpture", value: "atelier" },
          { label: "Swiss Monochrome", value: "monochrome" },
          { label: "Technical Blueprint", value: "blueprint" },
          { label: "Tactile Candy", value: "candy" },
        ],
        defaultValue: "atelier",
      },
      stiffness: {
        type: "slider",
        label: "Soft-Body Stiffness",
        min: 0.14,
        max: 0.44,
        step: 0.02,
        defaultValue: 0.26,
      },
      subtitle: {
        type: "text",
        label: "Editorial Subtitle",
        defaultValue:
          "Tactile soft-body typography sculpted in real-time WebGL. Drag, squish, tilt the shadowbox, or type your own wordmark live.",
      },
      ctaLabel: {
        type: "text",
        label: "Primary CTA Label",
        defaultValue: "Explore Archive",
      },
      enableAudio: {
        type: "boolean",
        label: "Tactile Web Audio",
        defaultValue: true,
      },
      showOverlay: {
        type: "boolean",
        label: "Editorial Hero HUD",
        defaultValue: true,
      },
    },
  },
  {
    name: "hero-vinyl-showcase",
    title: "Vinyl Disc Hero",
    description:
      "Awwwards SOTD-grade 3D cradle carousel featuring 10-disc symmetrical arc, two-pass depth isolation, archival vinyl preloader, and kinematic flanking parting.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "3d-webgl", "sliders-marquees", "hover-interactions"],
    tier: "pro",
    engines: ["three", "motion"],
    level: 3,
    defaultTheme: "cream",
    featuredSpan: "full",
    previewChoreography: "drag-carousel",
    component: HeroVinylShowcase,
    file: "src/registry/sections/heroes/hero-vinyl-showcase.tsx",
    registryDependencies: ["badge", "button"],
    composedOf: ["text-split-mask"],
    defaultZoom: 1,
  },
  {
    name: "team-magnetic-cards",
    title: "Magnetic Team Cards",
    description:
      "Spring-damped magnetic team cards with 2D Hooke's Law cursor physics, cascading neighbor ripple wave momentum, and dynamic member spotlight.",
    type: "registry:block",
    itemType: "section",
    category: "about",
    categories: ["about", "sections-layouts", "hover-interactions"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: TeamMagneticCards,
    file: "src/registry/sections/about/team-magnetic-cards.tsx",
    registryDependencies: [],
    composedOf: [],
    defaultZoom: 1,
    controls: {
      title: {
        type: "text",
        label: "Section Title",
        defaultValue: "THE CORE ARCHITECTS",
      },
      subtitle: {
        type: "text",
        label: "Subtitle",
        defaultValue:
          "A focused collective of creative technologists, spatial designers, and shader engineers crafting museum-grade digital experiences at the intersection of code and art.",
      },
      proximityRadius: {
        type: "slider",
        label: "Proximity Radius",
        min: 250,
        max: 800,
        step: 25,
        defaultValue: 520,
        unit: "px",
      },
      pushForce: {
        type: "slider",
        label: "Push Force",
        min: 4,
        max: 25,
        step: 1,
        defaultValue: 10,
      },
    },
  },
  {
    name: "pricing-editorial",
    title: "Editorial Pricing Table",
    description:
      "Swiss-inspired typography pricing matrix with interactive billing cadence toggle, featured tier callout, and feature matrix inspection.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "filter-sorting"],
    tier: "free",
    engines: ["motion"],
    level: 1,
    defaultTheme: "alabaster",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: PricingEditorial,
    file: "src/registry/sections/pricing/pricing-editorial.tsx",
    registryDependencies: ["button", "badge"],
    composedOf: ["button-rollup"],
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "testimonials-editorial",
    title: "Editorial Testimonials",
    description:
      "Editorial testimonial showcase with large serif quote, architectural portrait frame, and animated client ticker ribbon.",
    type: "registry:block",
    itemType: "section",
    category: "sliders-marquees",
    categories: ["sliders-marquees", "sections-layouts", "text-animations"],
    tier: "free",
    engines: ["motion"],
    level: 1,
    defaultTheme: "cream",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: TestimonialsEditorial,
    file: "src/registry/sections/testimonials/testimonials-editorial.tsx",
    registryDependencies: ["badge"],
    composedOf: ["marquee-velocity"],
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "footer-pixel-mosaic",
    title: "Pixel Mosaic Footer",
    description:
      "Awwwards-grade Codrops footer featuring kinetic Anton typography, interactive 150-cell pixel transition mosaic, and multi-tier rollover micro-interactions.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "hover-interactions", "buttons"],
    tier: "pro",
    engines: ["motion"],
    level: 1,
    defaultTheme: "cream",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: FooterPixelMosaic,
    file: "src/registry/sections/footers/footer-pixel-mosaic.tsx",
    registryDependencies: [],
    composedOf: [
      "button-rollup",
      "hover-pixel-mosaic",
      "text-split-mask",
    ],
    controls: {
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "list-exclusion-zoom",
    title: "Exclusion Zoom List",
    description:
      "Awwwards-grade minimalist project list with full-bleed zoom aperture transitions, inverted exclusion hover fills, and analog noise grain.",
    type: "registry:block",
    itemType: "section",
    category: "lists",
    categories: ["lists", "sections-layouts", "hover-interactions"],
    tier: "pro",
    engines: ["css"],
    level: 0,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: ListExclusionZoom,
    file: "src/registry/sections/lists/list-exclusion-zoom.tsx",
    registryDependencies: [],
  },
  {
    name: "list-awards-shutter",
    title: "Shutter Awards Directory",
    description:
      "Production Awwwards recognition archive inspired by Henri Heymans. Features 17 verified honors with GSAP direction-aware kinetic shutter rows and a synchronized corner media aperture.",
    type: "registry:block",
    itemType: "section",
    category: "lists",
    categories: ["lists", "sections-layouts", "hover-interactions", "gallery-images"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: ListAwardsShutter,
    file: "src/registry/sections/lists/list-awards-shutter.tsx",
    registryDependencies: [],
    composedOf: ["hover-shutter-row"],
    defaultZoom: 1,
    controls: {
      title: {
        type: "text",
        label: "Directory Title",
        defaultValue: "Accolades & Recognitions",
      },
      subtitle: {
        type: "text",
        label: "Subtitle",
        defaultValue: "A historical catalog of Site of the Day honors, independent studio nominations, and developer craft awards.",
      },
      rowHeight: {
        type: "slider",
        label: "Row Height",
        min: 54,
        max: 110,
        step: 2,
        defaultValue: 86,
        unit: "px",
      },
      rowDuration: {
        type: "slider",
        label: "Roll Duration",
        min: 0.2,
        max: 0.9,
        step: 0.05,
        defaultValue: 0.38,
        unit: "s",
      },
      previewWidth: {
        type: "slider",
        label: "Corner Preview Width",
        min: 260,
        max: 460,
        step: 10,
        defaultValue: 360,
        unit: "px",
      },
    },
  },
  {
    name: "navbar-sticky-expand",
    title: "Sticky Expanding Navbar",
    description:
      "Editorial navigation header that smoothly morphs from a centered contained layout into a full-width frosted sticky bar on scroll, paired with 3D perspective dropdowns and a GSAP right-pane sheet.",
    type: "registry:block",
    itemType: "section",
    category: "navigations-menus",
    categories: ["navigations-menus", "sections-layouts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: NavbarStickyExpand,
    file: "src/registry/sections/headers/navbar-sticky-expand.tsx",
    registryDependencies: [],
    composedOf: ["menu-side-sheet"],
    defaultZoom: 1,
    controls: {
      brandName: {
        type: "text",
        label: "Brand Wordmark",
        defaultValue: "WUI.",
      },
      stickyThreshold: {
        type: "slider",
        label: "Expand Scroll Threshold",
        min: 40,
        max: 400,
        step: 20,
        defaultValue: 140,
        unit: "px",
      },
      sheetHeadline: {
        type: "text",
        label: "Right Sheet Headline",
        defaultValue: "Hello There!",
      },
    },
  },
  {
    name: "section-projects-parallax",
    title: "Parallax Projects Showcase",
    description:
      "Scroll-scrubbed giant display marquee with spinning starburst emblem, asymmetric 6-card GSAP ScrollTrigger parallax gallery, magnetic View Demo cursor, liquid pill CTA, and full-bleed parallax finale.",
    type: "registry:block",
    itemType: "section",
    category: "gallery-images",
    categories: ["gallery-images", "scroll-animations", "sections-layouts"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionProjectsParallax,
    file: "src/registry/sections/gallery/section-projects-parallax.tsx",
    registryDependencies: [],
    composedOf: ["button-liquid-pill"],
    defaultZoom: 1,
    controls: {
      marqueePrimary: {
        type: "text",
        label: "Marquee Primary Word",
        defaultValue: "Coolest",
      },
      marqueeSecondary: {
        type: "text",
        label: "Marquee Secondary Word",
        defaultValue: "Project",
      },
      ctaLabel: {
        type: "text",
        label: "CTA Button Label",
        defaultValue: "View all projects",
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "section-awards-hover",
    title: "Awards & Recognitions List",
    description:
      "Split-character GSAP animated editorial heading paired with a live cross-fading preview photograph column and interactive award rows with sweeping bottom underlines.",
    type: "registry:block",
    itemType: "section",
    category: "lists",
    categories: ["lists", "hover-interactions", "sections-layouts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionAwardsHover,
    file: "src/registry/sections/lists/section-awards-hover.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      headingLine1: {
        type: "text",
        label: "Heading Line 1",
        defaultValue: "Awards",
      },
      headingLine2: {
        type: "text",
        label: "Heading Line 2",
        defaultValue: "& Recognitions",
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "section-team-marquee",
    title: "Team Magnetic Marquee",
    description:
      "Scroll-coupled horizontal team portrait track with gsap.quickTo magnetic image parallax on hover, rising gradient curtain, staggered role & serif name reveal, and bio modal lightbox.",
    type: "registry:block",
    itemType: "section",
    category: "sliders-marquees",
    categories: ["sliders-marquees", "hover-interactions", "sections-layouts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionTeamMarquee,
    file: "src/registry/sections/about/section-team-marquee.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      scrollScrub: {
        type: "boolean",
        label: "Scroll-Coupled Horizontal Drift",
        defaultValue: true,
      },
      magneticStrength: {
        type: "slider",
        label: "Magnetic Parallax Strength",
        min: 0,
        max: 80,
        step: 4,
        defaultValue: 44,
        unit: "px",
      },
    },
  },
  {
    name: "footer-kinetic-agency",
    title: "Kinetic Agency Footer",
    description:
      "Dark velvet editorial agency footer featuring numbered 01-05 focus-dimming links with per-character vertical roll-up, an elastic squash-and-stretch GSAP headline wave, and animated underline contact columns.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "text-animations", "footers"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: FooterKineticAgency,
    file: "src/registry/sections/footers/footer-kinetic-agency.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      brandName: {
        type: "text",
        label: "Brand Wordmark",
        defaultValue: "WUI.",
      },
      bigTitle: {
        type: "text",
        label: "Kinetic Display Headline",
        defaultValue: "Let's Contact!",
      },
      email: {
        type: "text",
        label: "Contact Email",
        defaultValue: "contact@agency.com",
      },
      trigger: {
        type: "select",
        label: "Trigger Mode",
        options: [
          { label: "Animate on View (Scroll)", value: "view" },
          { label: "Animate on Load (Mount)", value: "load" },
        ],
        defaultValue: "view",
      },
    },
  },
  {
    name: "section-brand-marquee-grid",
    title: "Brand Hover Marquee Grid",
    description:
      "Architectural 4x2 hairline-bordered partner logo matrix where hovering any tile fades the brand mark to unveil a continuous uppercase Marcellus domain marquee ribbon.",
    type: "registry:block",
    itemType: "section",
    category: "lists",
    categories: ["lists", "hover-interactions", "sliders-marquees", "sections-layouts"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionBrandMarqueeGrid,
    file: "src/registry/sections/lists/section-brand-marquee-grid.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      marqueeSpeed: {
        type: "slider",
        label: "Ribbon Loop Duration",
        min: 8,
        max: 40,
        step: 2,
        defaultValue: 18,
        unit: "s",
      },
    },
  },
  {
    name: "section-services-stack",
    title: "Pinned Services Stack",
    description:
      "Full-bleed 50/50 split dark editorial service panels pinned via GSAP ScrollTrigger matchMedia so each discipline stacks over the previous one, paired with a rotating scalloped-seal CTA button.",
    type: "registry:block",
    itemType: "section",
    category: "scroll-animations",
    categories: ["scroll-animations", "sections-layouts", "about"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionServicesStack,
    file: "src/registry/sections/about/section-services-stack.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      ctaLabelLine1: {
        type: "text",
        label: "Seal CTA Line 1",
        defaultValue: "See",
      },
      ctaLabelLine2: {
        type: "text",
        label: "Seal CTA Line 2",
        defaultValue: "Details",
      },
    },
  },
  {
    name: "section-product-details",
    title: "Editorial Product Details",
    description:
      "Dual-mode luxury PDP combining 2-column sticky photo-grid (Details 1) and interactive 5-thumbnail tab showcase (Details 2), with colorway/size pickers, live quantity stepper, tabs, and optional chrome.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "gallery-images"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionProductDetails,
    file: "src/registry/sections/shop/section-product-details.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      layoutStyle: {
        type: "select",
        label: "Gallery Layout Style",
        options: [
          { label: "Details 1 (2-Col Sticky Grid)", value: "grid-split" },
          { label: "Details 2 (Thumbnail Tabs)", value: "thumb-tabs" },
        ],
        defaultValue: "grid-split",
      },
      showChrome: {
        type: "boolean",
        label: "Show Navbar & Footer",
        defaultValue: false,
      },
      productTitle: {
        type: "text",
        label: "Product Title",
        defaultValue: "Weekender Soda Shoes",
      },
      price: {
        type: "slider",
        label: "Unit Price ($)",
        min: 50,
        max: 900,
        step: 10,
        defaultValue: 248,
        unit: "$",
      },
    },
  },
  {
    name: "section-cart-wishlist",
    title: "Cart & Wishlist Ledger",
    description:
      "Unified editorial commerce table merging Shopping Cart and Saved Wishlist modes with live quantity steppers, coupon codes, shipping calculator, and 1-click Wishlist-to-Cart transfer.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "lists"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionCartWishlist,
    file: "src/registry/sections/shop/section-cart-wishlist.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      mode: {
        type: "select",
        label: "Active View Mode",
        options: [
          { label: "Shopping Cart", value: "cart" },
          { label: "Saved Wishlist", value: "wishlist" },
        ],
        defaultValue: "cart",
      },
      showChrome: {
        type: "boolean",
        label: "Show Navbar & Footer",
        defaultValue: false,
      },
    },
  },
  {
    name: "section-checkout-editorial",
    title: "Editorial Checkout Flow",
    description:
      "Architectural 2-column checkout experience featuring collapsible login & coupon bars, clean billing inputs, sticky order summary with shipping calculator, and expandable payment method accordion.",
    type: "registry:block",
    itemType: "section",
    category: "forms",
    categories: ["forms", "sections-layouts"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionCheckoutEditorial,
    file: "src/registry/sections/shop/section-checkout-editorial.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      showChrome: {
        type: "boolean",
        label: "Show Navbar & Footer",
        defaultValue: false,
      },
      brandName: {
        type: "text",
        label: "Storefront Brand",
        defaultValue: "WUI.",
      },
    },
  },
  {
    name: "section-perspective-showcase",
    title: "3D Perspective Portfolio Reel",
    description:
      "Full-viewport 3D shallow-perspective scroll reel with concave curved lateral film edges, Marcellus display titles, and a scoped gsap.quickTo magnetic View Demo cursor.",
    type: "registry:block",
    itemType: "section",
    category: "gallery-images",
    categories: ["gallery-images", "scroll-animations", "sections-layouts"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionPerspectiveShowcase,
    file: "src/registry/sections/gallery/section-perspective-showcase.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      perspectiveDepth: {
        type: "slider",
        label: "3D Perspective Depth",
        min: 30,
        max: 160,
        step: 10,
        defaultValue: 60,
        unit: "px",
      },
      curvedEdges: {
        type: "boolean",
        label: "Concave Curved Film Edges",
        defaultValue: true,
      },
    },
  },
  {
    name: "section-portfolio-backdrop-index",
    title: "Hover Backdrop Portfolio Index",
    description:
      "Full-screen condensed Big Shoulders Display project directory where hovering any title spotlights it to crisp ink while ghosting siblings and blooming its full-bleed background photograph.",
    type: "registry:block",
    itemType: "section",
    category: "hover-interactions",
    categories: ["hover-interactions", "gallery-images", "sections-layouts"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionPortfolioBackdropIndex,
    file: "src/registry/sections/gallery/section-portfolio-backdrop-index.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      dimmedOpacity: {
        type: "slider",
        label: "Inactive Title Ghost Opacity",
        min: 0.06,
        max: 0.5,
        step: 0.02,
        defaultValue: 0.16,
      },
    },
  },
  {
    name: "section-portfolio-filter-grid",
    title: "Filterable Portfolio Grid",
    description:
      "Unified multi-column portfolio showcase supporting 2, 3, or 4 columns and contained vs full-width layouts via live parameters, with spring layout-reflow category filtering, magnetic View Demo cursor, and expanding-dot circle CTA.",
    type: "registry:block",
    itemType: "section",
    category: "filter-sorting",
    categories: ["filter-sorting", "gallery-images", "sections-layouts"],
    tier: "free",
    engines: ["motion", "gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionPortfolioFilterGrid,
    file: "src/registry/sections/gallery/section-portfolio-filter-grid.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      columns: {
        type: "select",
        label: "Grid Columns",
        options: [
          { label: "2 Columns", value: "2" },
          { label: "3 Columns", value: "3" },
          { label: "4 Columns", value: "4" },
        ],
        defaultValue: "3",
      },
      fullWidth: {
        type: "boolean",
        label: "Full-Width Edge-to-Edge",
        defaultValue: false,
      },
      showFilterBar: {
        type: "boolean",
        label: "Show Category Filter Tabs",
        defaultValue: true,
      },
      showMoreButton: {
        type: "boolean",
        label: "Show Magnetic Circle CTA",
        defaultValue: true,
      },
    },
  },


  // ==========================================================================
  // TIER 3: FULL-PAGE TEMPLATES (Complete Multi-Section Experiences)
  // ==========================================================================
  {
    name: "shop-editorial-catalog",
    title: "Editorial Shop Catalog",
    description:
      "Complete storefront catalog experience with optional navbar & footer chrome, live sidebar category/price/color filters, sorting, interactive Quick-View modal, Wishlist toggles, and slide-over Shopping Bag drawer.",
    type: "registry:block",
    itemType: "template",
    category: "templates",
    categories: ["templates", "sections-layouts", "gallery-images"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: ShopEditorialCatalog,
    file: "src/registry/templates/shop-editorial-catalog.tsx",
    registryDependencies: [],
    composedOf: ["card-product-editorial"],
    defaultZoom: 1,
    controls: {
      showChrome: {
        type: "boolean",
        label: "Show Navbar & Footer",
        defaultValue: true,
      },
      brandName: {
        type: "text",
        label: "Storefront Wordmark",
        defaultValue: "WUI.",
      },
      defaultCategory: {
        type: "select",
        label: "Initial Category",
        options: [
          { label: "All Pieces", value: "All" },
          { label: "Footwear", value: "Footwear" },
          { label: "Apparel", value: "Apparel" },
          { label: "Objects", value: "Objects" },
          { label: "Furniture", value: "Furniture" },
          { label: "Lighting", value: "Lighting" },
          { label: "Accessories", value: "Accessories" },
        ],
        defaultValue: "All",
      },
    },
  },
  {
    name: "template-creative-studio",
    title: "Creative Studio Template",
    description:
      "Complete multi-section creative studio portfolio combining Header Architectural, Three.js A24 Disc Hero, Bento Architectural grid, Testimonials Editorial, and Pixel Mosaic Footer.",
    type: "registry:block",
    itemType: "template",
    category: "templates",
    categories: ["templates", "sections-layouts", "3d-webgl"],
    tier: "pro",
    engines: ["three", "gsap", "motion"],
    level: 3,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "drag-carousel",
    component: TemplateCreativeStudioDemo,
    file: "src/registry/templates/template-creative-studio.tsx",
    registryDependencies: ["button", "badge"],
    composedOf: [
      "hero-vinyl-showcase",
      "pricing-editorial",
      "testimonials-editorial",
      "footer-pixel-mosaic",
      "button-rollup",
      "hover-pixel-mosaic",
      "text-split-mask",
    ],
    defaultZoom: 1,
  },
  {
    name: "section-sticky-cards",
    title: "Sticky Pinned Cards",
    description:
      "Full-bleed architectural showcase inspired by Codegrid Next.js Sticky Cards. Features full 100svh pinned cards that scale down, tilt in 3D perspective, and darken as subsequent cards slide over.",
    type: "registry:block",
    itemType: "section",
    category: "sections-layouts",
    categories: ["sections-layouts", "scroll-animations", "about", "gallery-images"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "obsidian",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionStickyCards,
    file: "src/registry/sections/about/section-sticky-cards.tsx",
    registryDependencies: [],
    composedOf: ["scroll-sticky-deck"],
    defaultZoom: 1,
    controls: {
      introTitle: {
        type: "text",
        label: "Intro Title",
        defaultValue: "THE FOUNDATIONS",
      },
      introSubtitle: {
        type: "text",
        label: "Intro Subtitle",
        defaultValue: "Four modular design principles engineered for museum-grade software craft. Scroll down to experience the pinned 3D perspective drift.",
      },
      scaleDownRatio: {
        type: "slider",
        label: "Scale Down Ratio",
        min: 0.1,
        max: 0.4,
        step: 0.02,
        defaultValue: 0.22,
      },
      rotationDeg: {
        type: "slider",
        label: "Alternating Tilt",
        min: 1,
        max: 10,
        step: 0.5,
        defaultValue: 4.5,
        unit: "deg",
      },
    },
  },
  {
    name: "hero-orbital-intro",
    title: "Orbital Intro Hero",
    description:
      "Award-winning full-screen cinematic intro hero inspired by Max Milkin. Features an 8-ring SVG orbital kinetic typography preloader with elastic breathing that collapses into a scaled architectural hero with masked word reveals.",
    type: "registry:block",
    itemType: "section",
    category: "heroes",
    categories: ["heroes", "loaders-intros", "text-animations", "sections-layouts"],
    tier: "pro",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "stone",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: HeroOrbitalIntro,
    file: "src/registry/sections/heroes/hero-orbital-intro.tsx",
    registryDependencies: ["button"],
    composedOf: ["preloader-orbital", "counter-ticker"],
    defaultZoom: 1,
    controls: {
      counterDuration: {
        type: "slider",
        label: "Intro Duration",
        min: 1.5,
        max: 6.0,
        step: 0.5,
        defaultValue: 3.4,
        unit: "s",
      },
      headline: {
        type: "text",
        label: "Headline",
        defaultValue: "Your Vision Unfolds In Continuous Motion",
      },
      tagline: {
        type: "text",
        label: "Tagline",
        defaultValue:
          "An architectural digital studio crafting award-winning spatial systems and generative kinetic interfaces.",
      },
    },
  },
  {
    name: "section-sticky-circled-index",
    title: "Sticky Circled Work Index",
    description:
      "Editorial 2-column sticky scroll-spy timeline paired with a vertical square gallery stream. Powered by GSAP ScrollTrigger (Lenis-synced) so as each group crosses viewport center, the active title shifts into full ink, draws a live hand-drawn SVG oval in its signature color, and reveals its period pill.",
    type: "registry:block",
    itemType: "section",
    category: "scroll-animations",
    categories: ["scroll-animations", "lists", "sections-layouts", "gallery-images"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionStickyCircledIndex,
    file: "src/registry/sections/lists/section-sticky-circled-index.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      strokeDuration: {
        type: "slider",
        label: "Oval Draw Duration",
        min: 0.3,
        max: 1.6,
        step: 0.1,
        defaultValue: 0.8,
        unit: "s",
      },
      strokeWidth: {
        type: "slider",
        label: "Stroke Thickness",
        min: 1.4,
        max: 4.5,
        step: 0.2,
        defaultValue: 2.4,
        unit: "px",
      },
      mediaAspect: {
        type: "select",
        label: "Gallery Frame Aspect",
        options: [
          { label: "Square (1:1)", value: "square" },
          { label: "Portrait (4:5)", value: "portrait" },
          { label: "Landscape (4:3)", value: "landscape" },
        ],
        defaultValue: "square",
      },
      showPeriod: {
        type: "boolean",
        label: "Show Period Pill",
        defaultValue: true,
      },
      clickableIndex: {
        type: "boolean",
        label: "Clickable Jump-to-Item",
        defaultValue: true,
      },
    },
  },
  {
    name: "section-wardrobe-rack-3d",
    title: "3D Cloth Wardrobe Rack",
    description:
      "Genuine Three.js WebGL interactive hanging garment rack with procedural 2.5D Chamfer distance-transform volumetric extrusion, 240Hz coupled cloth-lag spring physics, dynamic accordion rail spacing, custom GLSL twist/ripple shaders, 4x MSAA multi-pass compositing, and keyboard inspection lightbox.",
    type: "registry:block",
    itemType: "section",
    category: "3d-webgl",
    categories: ["3d-webgl", "gallery-images", "hover-interactions", "sections-layouts"],
    tier: "pro",
    engines: ["three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: SectionWardrobeRack3D,
    file: "src/registry/sections/gallery/section-wardrobe-rack-3d.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      label: {
        type: "text",
        label: "Caption Label",
        defaultValue: "Wardrobe",
      },
      puff: {
        type: "slider",
        label: "3D Relief Depth",
        min: 0.2,
        max: 1.8,
        step: 0.1,
        defaultValue: 1.0,
        unit: "x",
      },
      flow: {
        type: "slider",
        label: "Cloth Twist Flow",
        min: 0,
        max: 1.5,
        step: 0.05,
        defaultValue: 0.85,
      },
      restAngleDeg: {
        type: "slider",
        label: "Resting Angle",
        min: -84,
        max: -40,
        step: 2,
        defaultValue: -76,
        unit: "deg",
      },
    },
  },
  {
    name: "3d-pets",
    title: "Atelier Tactile — 3D Soft-Body Sanctuary",
    description:
      "Originalized WUI Architectural Digital Studio interactive Three.js WebGL soft-body wool sanctuary featuring polar-decomposition shape-matching physics, 8 Kyoto-Nordic dyed procedural SDF creatures, 5-shell combed fuzz shaders, cable-knit tray, architectural pavilion window view, Web Audio synth, and dual-theme daylight/lamp atmospheres.",
    type: "registry:block",
    itemType: "template",
    category: "templates",
    categories: ["templates", "3d-webgl", "gimmicks", "hover-interactions"],
    tier: "pro",
    engines: ["three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "hover-orbit",
    component: ThreeDPetsTemplate,
    file: "src/registry/templates/3d-pets.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      timeOfDay: {
        type: "select",
        label: "Lighting Mode",
        options: [
          { label: "Night (Lamp & Candle)", value: "night" },
          { label: "Day (Window Sunlight)", value: "day" },
          { label: "Auto (Local Clock)", value: "auto" },
        ],
        defaultValue: "night",
      },
      petCount: {
        type: "slider",
        label: "Initial Pets",
        min: 4,
        max: 16,
        step: 1,
        defaultValue: 10,
      },
      stiffness: {
        type: "slider",
        label: "Squish Stiffness",
        min: 0.12,
        max: 0.38,
        step: 0.02,
        defaultValue: 0.23,
      },
      fuzzLength: {
        type: "slider",
        label: "Felt Fuzz Length",
        min: 0.008,
        max: 0.036,
        step: 0.002,
        defaultValue: 0.02,
      },
      enableAudio: {
        type: "boolean",
        label: "Web Audio Synth",
        defaultValue: true,
      },
      showHud: {
        type: "boolean",
        label: "Floating HUD Pill",
        defaultValue: false,
      },
    },
  },
  {
    name: "image-chromatic-lens",
    title: "WebGL2 Chromatic Refraction Lens",
    description:
      "Zero-dependency 2-pass WebGL2 optical refraction primitive with a 1x1 ping-pong cursor state FBO, 34-tap spectral rainbow prism aberration, and switchable Radial Prism, Uniform, and Curled Glass modes.",
    type: "registry:ui",
    itemType: "primitive",
    category: "visual-effects",
    categories: ["visual-effects", "3d-webgl", "hover-interactions", "gallery-images"],
    tier: "pro",
    engines: ["three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-orbit",
    component: ImageChromaticLensDemo,
    file: "src/registry/resources/visual-effects/image-chromatic-lens.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      mode: {
        type: "select",
        label: "Optical Mode",
        options: [
          { label: "Radial Prism", value: "radial" },
          { label: "Uniform Shift", value: "uniform" },
          { label: "Curled Glass Edges", value: "edges" },
        ],
        defaultValue: "radial",
      },
      mouseStrength: {
        type: "slider",
        label: "Cursor Refraction",
        min: 0,
        max: 300,
        step: 10,
        defaultValue: 220,
      },
      radius: {
        type: "slider",
        label: "Resting Aberration",
        min: 0,
        max: 60,
        step: 4,
        defaultValue: 0,
      },
      swirl: {
        type: "slider",
        label: "Glass Edge Swirl",
        min: 0,
        max: 5,
        step: 0.2,
        defaultValue: 2.6,
      },
    },
  },
  {
    name: "text-scrub-statement",
    title: "Scroll-Scrubbed Serif Statement",
    description:
      "Accessible GSAP ScrollTrigger editorial serif statement that scrubs each word cleanly from subtle ghost opacity to full ink as the reader scrolls, preserving an unsplit screen-reader heading.",
    type: "registry:ui",
    itemType: "primitive",
    category: "text-animations",
    categories: ["text-animations", "scroll-animations"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cream",
    featuredSpan: "half",
    previewChoreography: "scroll-scrub",
    component: TextScrubStatementDemo,
    file: "src/registry/resources/text-animations/text-scrub-statement.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      eyebrow: {
        type: "text",
        label: "Eyebrow",
        defaultValue: "Why Wafastarz",
      },
      leadSentence: {
        type: "text",
        label: "Accent Lead",
        defaultValue: "Beyond static screens.",
      },
      baseOpacity: {
        type: "slider",
        label: "Ghost Opacity",
        min: 0.08,
        max: 0.4,
        step: 0.02,
        defaultValue: 0.15,
      },
    },
  },
  {
    name: "nav-floating-pill",
    title: "Floating Morphing Pill Navbar",
    description:
      "Fixed centered editorial pill header with a live light/dark polarity toggle, burnt-copper menu trigger, morphing rounded drawer, and dual-layer vertical roll-up navigation links.",
    type: "registry:block",
    itemType: "section",
    category: "navigations-menus",
    categories: ["navigations-menus", "headers", "overlays-popovers"],
    tier: "free",
    engines: ["css"],
    level: 0,
    defaultTheme: "original",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: NavFloatingPillDemo,
    file: "src/registry/sections/headers/nav-floating-pill.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      brandName: {
        type: "text",
        label: "Brand Wordmark",
        defaultValue: "WAFASTARZ STUDIO",
      },
      initialDark: {
        type: "boolean",
        label: "Dark Canvas",
        defaultValue: false,
      },
    },
  },
  {
    name: "section-flip-pillars",
    title: "3D Fold-In Flip Pillar Cards",
    description:
      "Staggered editorial pillar showcase where hovering each split card triggers a 3D rotateX fold-in accent plane, secondary portrait crossfade, and vertical roll-up title swap with scroll parallax.",
    type: "registry:block",
    itemType: "section",
    category: "about",
    categories: ["about", "hover-interactions", "sections-layouts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cream",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionFlipPillars,
    file: "src/registry/sections/about/section-flip-pillars.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      eyebrow: {
        type: "text",
        label: "Eyebrow",
        defaultValue: "Why Wafastarz",
      },
      leadSentence: {
        type: "text",
        label: "Lead Sentence",
        defaultValue: "Beyond static screens.",
      },
    },
  },
  {
    name: "section-showreel-expansion",
    title: "Pinned Chromatic Showreel Expansion",
    description:
      "Full-viewport pinned GSAP ScrollTrigger sequence that scales a WebGL2 chromatic-aberration frame from 42% to 100vw while split italic serif typography glides inward to lock at dead center.",
    type: "registry:block",
    itemType: "section",
    category: "scroll-animations",
    categories: ["scroll-animations", "cta", "3d-webgl", "sections-layouts"],
    tier: "pro",
    engines: ["gsap", "three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionShowreelExpansion,
    file: "src/registry/sections/cta/section-showreel-expansion.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      leftWord: {
        type: "text",
        label: "Left Word",
        defaultValue: "MOTION",
      },
      rightWord: {
        type: "text",
        label: "Right Word",
        defaultValue: "ARCHIVE",
      },
      chromaticRadius: {
        type: "slider",
        label: "Chromatic Fringe",
        min: 0,
        max: 70,
        step: 4,
        defaultValue: 32,
      },
    },
  },
  {
    name: "section-curtain-wipe-cta",
    title: "Curtain Wipe Portrait Reveal CTA",
    description:
      "Sticky editorial portrait sequence that wipes a solid vertical curtain upward to transition between high-res plates while floating satellite frames rise past at staggered parallax speeds.",
    type: "registry:block",
    itemType: "section",
    category: "scroll-animations",
    categories: ["scroll-animations", "cta", "sections-layouts"],
    tier: "free",
    engines: ["gsap"],
    level: 2,
    defaultTheme: "cream",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: SectionCurtainWipeCta,
    file: "src/registry/sections/cta/section-curtain-wipe-cta.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      headlineTop: {
        type: "text",
        label: "Top Headline",
        defaultValue: "BUILD WHAT",
      },
      headlineBottom: {
        type: "text",
        label: "Bottom Headline",
        defaultValue: "ENDURES",
      },
    },
  },
  {
    name: "template-generative-studio",
    title: "Wafastarz Studio — Spatial Optics & Motion Template",
    description:
      "Full-page editorial creative studio template engineered with a full-bleed 3K WebGL2 chromatic refraction hero, floating pill navbar with roll-up links & polarity toggle, scrubbed serif statements, 3D rotateX hover flip pillar cards, offset portrait capabilities, luminous 16:9 sticky exhibition stack, 3-column pinned partner voices, pinned WebGL2 motion archive expansion, curtain wipe CTA, and 5-panel gallery footer.",
    type: "registry:block",
    itemType: "template",
    category: "templates",
    categories: ["templates", "sections-layouts", "scroll-animations", "3d-webgl"],
    tier: "pro",
    engines: ["gsap", "three"],
    level: 3,
    defaultTheme: "original",
    featuredSpan: "full",
    previewChoreography: "scroll-scrub",
    component: TemplateGenerativeStudio,
    file: "src/registry/templates/template-generative-studio.tsx",
    registryDependencies: [],
    composedOf: [
      "image-chromatic-lens",
      "text-scrub-statement",
      "nav-floating-pill",
      "section-flip-pillars",
      "section-showreel-expansion",
      "section-curtain-wipe-cta",
    ],
    defaultZoom: 1,
    controls: {
      brandName: {
        type: "text",
        label: "Studio Wordmark",
        defaultValue: "WAFASTARZ STUDIO",
      },
      initialColorMode: {
        type: "select",
        label: "Gallery Polarity",
        options: [
          { label: "Travertine Light", value: "light" },
          { label: "Obsidian Dark", value: "dark" },
        ],
        defaultValue: "light",
      },
      showPreloader: {
        type: "boolean",
        label: "Copper Curtain Preloader",
        defaultValue: false,
      },
      shaderMouseStrength: {
        type: "slider",
        label: "Hero Optical Refraction",
        min: 0,
        max: 300,
        step: 10,
        defaultValue: 220,
      },
      showreelChromaticRadius: {
        type: "slider",
        label: "Archive Prism Fringe",
        min: 0,
        max: 70,
        step: 4,
        defaultValue: 32,
      },
    },
  },
  {
    name: "hover-lookbook-card",
    title: "Lookbook Shader Card (8 Variations)",
    description:
      "Self-contained WebGL2 GLSL 300 es + GSAP 3.15 hover plate supporting all 8 physical card reveal engines: Shadow-First luminance sweep, Liquid Glass chromatic drop, Reach quickTo polygon, Lift 3-tone strata, Peel archival print fold, Melt 48x60 thermal diffusion, Liquid 16-metaball frost glass, and Channel scan-band grain.",
    type: "registry:block",
    itemType: "primitive",
    category: "hover-interactions",
    categories: ["hover-interactions", "gallery-images", "3d-webgl", "visual-effects"],
    tier: "pro",
    engines: ["gsap", "three"],
    level: 3,
    defaultTheme: "cream",
    featuredSpan: "half",
    previewChoreography: "hover-cards",
    component: HoverLookbookCardDemo,
    file: "src/registry/resources/hover-interactions/hover-lookbook-card.tsx",
    registryDependencies: [],
    defaultZoom: 1,
    controls: {
      effect: {
        type: "select",
        label: "Shader Variation",
        options: [
          { label: "01 · Shadow-First (Luminance Wipe)", value: "shadow-first" },
          { label: "02 · Glass (Chromatic Droplet)", value: "glass" },
          { label: "03 · Reach (GSAP quickTo Edge)", value: "reach" },
          { label: "04 · Lift (3-Strata Tonal Slide)", value: "lift" },
          { label: "05 · Peel (Corner Print Fold)", value: "peel" },
          { label: "06 · Melt (Thermal Gravity Sag)", value: "melt" },
          { label: "07 · Liquid (Frosted Metaballs)", value: "liquid" },
          { label: "08 · Channel (Band Static Grain)", value: "channel" },
        ],
        defaultValue: "glass",
      },
      label: {
        type: "text",
        label: "Card Label",
        defaultValue: "Plate",
      },
      caption: {
        type: "text",
        label: "Title",
        defaultValue: "Fluted Glass Monolith",
      },
      speed: {
        type: "slider",
        label: "Motion Speed",
        min: 0.5,
        max: 2,
        step: 0.1,
        defaultValue: 1,
        unit: "x",
      },
    },
  },
  {
    name: "section-lookbook-hover",
    title: "Editorial Lookbook Hover Archive (All 8 Shaders)",
    description:
      "Museum-grade 6-plate sculptural lookbook section combining all 8 interactive WebGL2 + GSAP hover transitions (Shadow-First, Glass, Reach, Lift, Peel, Melt, Liquid, Channel) with live edition switching, mineral pigment palettes, and keyboard/touch accessibility.",
    type: "registry:block",
    itemType: "section",
    category: "gallery-images",
    categories: ["gallery-images", "hover-interactions", "3d-webgl", "sections-layouts"],
    tier: "pro",
    engines: ["gsap", "three"],
    level: 3,
    defaultTheme: "cream",
    featuredSpan: "full",
    previewChoreography: "hover-cards",
    component: SectionLookbookHover,
    file: "src/registry/sections/gallery/section-lookbook-hover.tsx",
    registryDependencies: [],
    composedOf: ["hover-lookbook-card"],
    defaultZoom: 1,
    controls: {
      effect: {
        type: "select",
        label: "Active Shader Edition",
        options: [
          { label: "01 · Shadow-First (Chiaroscuro)", value: "shadow-first" },
          { label: "02 · Glass (Refraction)", value: "glass" },
          { label: "03 · Reach (Tension)", value: "reach" },
          { label: "04 · Lift (Strata)", value: "lift" },
          { label: "05 · Peel (Folio)", value: "peel" },
          { label: "06 · Melt (Thermal)", value: "melt" },
          { label: "07 · Liquid (Meniscus)", value: "liquid" },
          { label: "08 · Channel (Interference)", value: "channel" },
        ],
        defaultValue: "glass",
      },
      studioName: {
        type: "text",
        label: "Archive Label",
        defaultValue: "Wafastarz Archive",
      },
      speed: {
        type: "slider",
        label: "Shader Speed",
        min: 0.5,
        max: 2,
        step: 0.1,
        defaultValue: 1,
        unit: "x",
      },
    },
  },
];

// ============================================================================
// AUTOMATIC BIDIRECTIONAL RECIPE GRAPH COMPUTATION
// ============================================================================
// Automatically links `usedInScenes` on items based on `composedOf` on compound items
const parentItemMap = new Map<string, string[]>();
for (const item of rawRegistry) {
  if (item.composedOf?.length) {
    for (const childSlug of item.composedOf) {
      const list = parentItemMap.get(childSlug) || [];
      if (!list.includes(item.name)) list.push(item.name);
      parentItemMap.set(childSlug, list);
    }
  }
}

export const registry: WuiRegistryItem[] = rawRegistry.map((item) => {
  const matchedParents = parentItemMap.get(item.name) || [];
  return {
    ...item,
    usedInScenes: matchedParents,
  };
});

// ============================================================================
// REGISTRY ACCESSOR & QUERY API
// ============================================================================

export function getRegistryItem(name: string): WuiRegistryItem | undefined {
  return registry.find((item) => item.name === name);
}

/**
 * Filter items by category (checks primary category AND secondary categories)
 */
export function getRegistryItemsByCategory(
  category: VaultCategory | SectionCategory | string
): WuiRegistryItem[] {
  return registry.filter(
    (item) => item.category === category || item.categories?.includes(category)
  );
}

/**
 * Filter items by 3-tier granularity (primitive | section | template)
 */
export function getRegistryItemsByType(
  itemType: ItemType | NormalizedItemType
): WuiRegistryItem[] {
  const target = getNormalizedItemType(itemType);
  return registry.filter((item) => getNormalizedItemType(item.itemType) === target);
}

/**
 * Returns all child items composed inside a specific scene or template
 */
export function getComposedResources(scene: WuiRegistryItem): WuiRegistryItem[] {
  if (!scene.composedOf?.length) return [];
  return scene.composedOf
    .map((slug) => registry.find((it) => it.name === slug))
    .filter((it): it is WuiRegistryItem => it !== undefined);
}

/**
 * Returns all parent scenes/templates that utilize a specific item
 */
export function getScenesUsingResource(resource: WuiRegistryItem): WuiRegistryItem[] {
  if (!resource.usedInScenes?.length) return [];
  return resource.usedInScenes
    .map((slug) => registry.find((it) => it.name === slug))
    .filter((it): it is WuiRegistryItem => it !== undefined);
}

/**
 * Returns all dynamic categories with live item counts, pro flags, and icons
 */
export function getAllVaultCategories(): VaultCategoryMeta[] {
  // 1. Seed from categories.json
  const categoryMap = new Map<string, VaultCategoryMeta>();
  for (const c of categoriesJson as any[]) {
    categoryMap.set(c.slug, {
      id: c.slug,
      slug: c.slug,
      label: c.label,
      icon: c.icon || "Sparkles",
      group: c.group || "primitives",
      description: c.description || "",
      count: 0,
      hasPro: false,
    });
  }

  // 2. Discover any extra categories attached to registry items
  for (const item of registry) {
    const itemSlugs = new Set<string>();
    if (item.category) itemSlugs.add(item.category);
    if (item.categories) {
      for (const cat of item.categories) itemSlugs.add(cat);
    }

    for (const slug of itemSlugs) {
      if (!categoryMap.has(slug)) {
        // Auto-format unknown slug into readable title label
        const label = slug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        categoryMap.set(slug, {
          id: slug,
          slug,
          label,
          icon: "Sparkles",
          group: "primitives",
          description: `Curated ${label} components and blueprints.`,
          count: 0,
          hasPro: false,
        });
      }

      const meta = categoryMap.get(slug)!;
      meta.count = (meta.count || 0) + 1;
      if (item.tier === "pro") {
        meta.hasPro = true;
      }
    }
  }

  return Array.from(categoryMap.values());
}

/**
 * Returns all active category slugs as a flat string array
 */
export function getAllCategories(): string[] {
  return getAllVaultCategories().map((c) => c.slug);
}

export function getPreviewChoreography(
  item: WuiRegistryItem
): PreviewChoreography {
  if (item.previewChoreography) return item.previewChoreography;
  if (
    item.name.includes("disc") ||
    item.name.includes("music-hero") ||
    item.itemType === "template"
  ) {
    return "drag-carousel";
  }
  if (
    item.engines.includes("three") ||
    item.category === "headers" ||
    item.category === "cta"
  ) {
    return "hover-orbit";
  }
  return "hover-cards";
}

export function getPreviewVideoPath(item: WuiRegistryItem): string {
  return item.previewVideo || `/previews/${item.name}/preview.webm`;
}

export function getPreviewPosterPath(item: WuiRegistryItem): string {
  return item.previewPoster || `/previews/${item.name}/poster.webp`;
}

export function getFeaturedSpan(item: WuiRegistryItem): "full" | "half" {
  return item.featuredSpan || "half";
}
