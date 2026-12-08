import React from "react";
import Link from "next/link";
import { registry } from "@/registry";
import { SITE_CONFIG } from "@/config/site";
import { EditorialFooter } from "@/components/marketing/editorial-footer";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Coffee,
  Heart,
  Mail,
  Sparkles,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";

export const metadata = {
  title: "Sponsors & Support — WUI Open-Source Motion Vault",
  description:
    "WUI is 100% free and open source. Support server costs, sponsor your studio logo across all 51+ Vault pages, or inquire about custom WebGL & motion engineering.",
};

export default function SponsorsPage() {
  const totalCount = registry.length;
  const primitiveCount = registry.filter(
    (i) => i.itemType === "primitive" || i.itemType === "resource"
  ).length;
  const sectionCount = registry.filter(
    (i) => i.itemType === "section" || i.itemType === "scene"
  ).length;
  const templateCount = registry.filter((i) => i.itemType === "template").length;

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F2F2F0] flex flex-col">
      <div className="flex-1 pt-28 sm:pt-36 pb-20">
        <div className="mx-auto max-w-[1200px] px-6 lg:px-10 space-y-20">
          {/* Hero */}
          <section className="space-y-6 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#161619] border border-white/10 px-3.5 py-1.5 text-xs font-mono text-emerald-400">
              <Heart className="h-3.5 w-3.5 text-rose-400" />
              <span>100% FREE &amp; OPEN SOURCE • {SITE_CONFIG.licenseName}</span>
            </div>

            <h1 className="font-display-sans text-[clamp(2.4rem,5vw,4.25rem)] font-bold tracking-[-0.04em] leading-[1.02] text-[#F4F2ED]">
              Keep WUI open, fast, and free for every builder.
            </h1>

            <p className="text-base sm:text-lg leading-[1.65] text-[#C8C3B9] max-w-[58ch]">
              All {totalCount} primitives, Three.js shaders, GSAP scroll timelines, and full templates are unlocked with zero paywalls. Community donations cover hosting and preview bandwidth, and sponsors put their brand beside every component page.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#sponsor-tiers"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F4F2ED] hover:bg-white px-6 text-sm font-semibold text-[#0B0B0C] transition-colors"
              >
                <span>Become a Sponsor</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={SITE_CONFIG.funding.kofi}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1A1A1E] hover:bg-[#242429] border border-white/10 px-5 text-sm font-medium text-[#F4F2ED] transition-colors"
              >
                <Coffee className="h-4 w-4 text-amber-400" />
                <span>One-Time Tip (Ko-fi)</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
              </a>
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-transparent hover:bg-white/5 border border-white/10 px-5 text-sm font-medium text-[#D6D2C9] transition-colors"
              >
                <Github className="h-4 w-4" />
                <span>Star on GitHub</span>
              </a>
            </div>
          </section>

          {/* Metrics Bar */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: `${totalCount}`, label: "Open-source blocks & pages" },
              { value: `${primitiveCount}`, label: "Atomic motion primitives" },
              { value: `${sectionCount}`, label: "GSAP & Three.js sections" },
              { value: `${templateCount}`, label: "Full-page templates" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-[#131316] border border-white/[0.08] p-6 space-y-1.5"
              >
                <div className="font-display-sans text-3xl sm:text-4xl font-bold tracking-tight text-[#F4F2ED]">
                  {stat.value}
                </div>
                <div className="text-xs font-mono text-[#9E998F]">
                  {stat.label}
                </div>
              </div>
            ))}
          </section>

          {/* Founding Sponsor Slots */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display-sans text-2xl sm:text-3xl font-bold tracking-tight">
                  Founding Sponsors
                </h2>
                <p className="text-sm text-[#A8A39A]">
                  Your brand appears in the GitHub README, here on /sponsors, and on the right rail of all {totalCount} Vault pages.
                </p>
              </div>
              <a
                href={SITE_CONFIG.contactMailto}
                className="text-sm font-mono text-[#E8664A] hover:underline inline-flex items-center gap-1"
              >
                <span>Reserve a founding slot</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {["Founding Partner Slot #1", "Studio Sponsor Slot #2", "Studio Sponsor Slot #3"].map(
                (slot) => (
                  <a
                    key={slot}
                    href="#sponsor-tiers"
                    className="group rounded-2xl border border-dashed border-white/15 bg-[#121215] hover:border-emerald-500/40 hover:bg-[#16161A] p-8 flex flex-col items-center justify-center text-center gap-2 transition-colors"
                  >
                    <Sparkles className="h-5 w-5 text-zinc-500 group-hover:text-emerald-400 transition-colors" />
                    <span className="font-mono text-xs uppercase tracking-wider text-zinc-400 group-hover:text-white">
                      {slot}
                    </span>
                    <span className="text-xs text-zinc-500">
                      Available — Click to view tiers
                    </span>
                  </a>
                )
              )}
            </div>
          </section>

          {/* Sponsorship Tiers */}
          <section id="sponsor-tiers" className="scroll-mt-28 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display-sans text-2xl sm:text-3xl font-bold tracking-tight">
                Support &amp; Sponsorship Tiers
              </h2>
              <p className="text-sm text-[#A8A39A]">
                Zero obligations. Pick a one-time coffee tip on Ko-fi or a monthly sponsor tier via GitHub Sponsors (0% fee on individual sponsors).
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {SITE_CONFIG.sponsorTiers.map((tier) => (
                <article
                  key={tier.id}
                  className={`flex flex-col justify-between rounded-2xl p-7 space-y-8 border transition-colors ${
                    tier.featured
                      ? "bg-[#18181D] border-[#E8664A]/50 shadow-2xl shadow-orange-500/10"
                      : "bg-[#131316] border-white/[0.08]"
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display-sans text-xl font-semibold text-[#F4F2ED]">
                        {tier.name}
                      </h3>
                      {tier.featured && (
                        <span className="rounded-full bg-[#E8664A]/15 border border-[#E8664A]/30 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#E8664A]">
                          Most Popular
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display-sans text-4xl font-bold tracking-tight text-white">
                        {tier.priceLabel}
                      </span>
                      <span className="text-xs font-mono text-[#9E998F]">
                        {tier.cadence}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[#B8B4AC]">
                      {tier.summary}
                    </p>

                    <ul className="space-y-2.5 pt-2 text-sm text-[#E4E0D8]">
                      {tier.benefits.map((benefit) => (
                        <li key={benefit} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={tier.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
                      tier.featured
                        ? "bg-[#C84B31] hover:bg-[#B23F27] text-white"
                        : "bg-[#24242A] hover:bg-[#2F2F37] text-[#F4F2ED]"
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </article>
              ))}
            </div>
          </section>

          {/* Custom Commission / Enterprise Inquiry */}
          <section className="rounded-2xl border border-white/10 bg-[#141418] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
                Custom Engineering &amp; Commissions
              </span>
              <h2 className="font-display-sans text-2xl font-bold tracking-tight text-[#F4F2ED]">
                Need a custom Awwwards landing page or Three.js experience?
              </h2>
              <p className="text-sm text-[#B8B4AC] leading-relaxed">
                Want bespoke WebGL shaders, GSAP scroll storytelling, or a custom company sponsorship package? Reach out directly—client commissions help fund WUI&apos;s open-source roadmap.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={SITE_CONFIG.contactMailto}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F4F2ED] hover:bg-white px-6 text-sm font-semibold text-[#0B0B0C] transition-colors"
              >
                <Mail className="h-4 w-4" />
                <span>Email Us</span>
              </a>
              <Link
                href="/vault"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 hover:bg-white/5 px-5 text-sm font-medium text-[#F4F2ED] transition-colors"
              >
                <span>Explore Vault</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </div>
      </div>

      <EditorialFooter totalCount={totalCount} />
    </div>
  );
}
