export interface SponsorTier {
  id: string;
  name: string;
  priceLabel: string;
  cadence: string;
  summary: string;
  featured?: boolean;
  ctaLabel: string;
  href: string;
  benefits: string[];
}

const githubRepo =
  process.env.NEXT_PUBLIC_GITHUB_REPO || "mkhoirulwafa18/wui";
const githubUrl =
  process.env.NEXT_PUBLIC_GITHUB_URL || `https://github.com/${githubRepo}`;
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://wui.wafastarz.site"
).replace(/\/$/, "");
const polarUrl =
  process.env.NEXT_PUBLIC_POLAR_URL || "https://polar.sh";
const githubSponsorsUrl =
  process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL ||
  `https://github.com/sponsors/${githubRepo.split("/")[0]}`;
const kofiUrl = process.env.NEXT_PUBLIC_KOFI_URL || "https://ko-fi.com";
const contactEmail =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "wui@wafastarz.site";

export const SITE_CONFIG = {
  name: "WUI",
  tagline:
    "Open-source React 19, GSAP, Three.js & Tailwind CSS v4 Motion Vault",
  description:
    "Free and open-source single-file React primitives, composed sections, WebGL shaders, and full-page templates you install directly via the shadcn CLI.",
  licenseName: "MIT + Commons Clause",
  licenseShort: "MIT + CC",
  url: siteUrl,
  githubRepo,
  githubUrl,
  githubIssuesUrl: `${githubUrl}/issues/new/choose`,
  githubContributingUrl: `${githubUrl}/blob/main/CONTRIBUTING.md`,
  githubLicenseUrl: `${githubUrl}/blob/main/LICENSE.md`,
  contactEmail,
  contactMailto: `mailto:${contactEmail}?subject=WUI%20Sponsorship%20%2F%20Custom%20Work`,
  funding: {
    polar: polarUrl,
    githubSponsors: githubSponsorsUrl,
    kofi: kofiUrl,
  },
  sponsorTiers: [
    {
      id: "supporter",
      name: "Community Supporter",
      priceLabel: "$5+",
      cadence: "one-time or /mo",
      summary:
        "Buy a coffee to help cover domain renewals, preview hosting, and continuous Next.js & React updates.",
      ctaLabel: "Support on Ko-fi",
      href: kofiUrl,
      benefits: [
        "0% platform fee — directly funds hosting for all 51+ free blocks",
        "Optional name credit on the /sponsors Community Backers list",
        "Priority triage on GitHub bug reports & questions",
      ],
    },
    {
      id: "studio",
      name: "Studio Sponsor",
      priceLabel: "$49",
      cadence: "/month • Early Rate",
      summary:
        "Launch-stage sponsorship for dev tools, agencies, and startups reaching React & creative-dev engineers.",
      featured: true,
      ctaLabel: "Sponsor via Polar",
      href: polarUrl,
      benefits: [
        "Logo + dofollow link in the GitHub README",
        "Logo placement on /sponsors & the right rail of all 51+ Vault pages",
        "Proper business tax invoice via Polar (Merchant of Record)",
        "Early-bird rate locked in while WUI grows — cancel anytime",
      ],
    },
    {
      id: "founding",
      name: "Founding Partner",
      priceLabel: "$149",
      cadence: "/month • 3 Slots",
      summary:
        "Top-tier visibility across every WUI surface for teams investing early in the open-source ecosystem.",
      ctaLabel: "Claim Founding Slot",
      href: polarUrl,
      benefits: [
        "Largest hero logo placement in README, homepage & all 51+ Vault pages",
        "Featured shoutout on launch & release posts",
        "Direct channel for custom component & shader requests",
        "Founding rate locked in forever — proper MoR invoice via Polar",
      ],
    },
  ] as SponsorTier[],
  isReaEnabled:
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_REA === "true",
} as const;
