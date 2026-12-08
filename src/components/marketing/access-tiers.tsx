"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, ArrowUpRight } from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";
import { SITE_CONFIG } from "@/config/site";

interface AccessTiersProps {
  totalCount: number;
  freeCount: number;
  proCount: number;
}

export function AccessTiers({ totalCount }: AccessTiersProps) {
  return (
    <section
      id="open-source"
      className="bg-[#0B0B0C] text-[#F2F2F0] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 space-y-12">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.035em] leading-[1.05] text-[#F2F2F0]">
            100% open source. Built for the community.
          </h2>
          <p className="text-base leading-[1.6] text-[#D0CFCB] max-w-[54ch]">
            Every block, Three.js shader, GSAP timeline, and template installs as readable TypeScript you own outright—no paywalls, no login walls, and no runtime lock-in.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Open Source Forever Tier */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#E7E6E4] text-[#121211] p-8 sm:p-10 space-y-10">
            <div className="space-y-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#121211]">
                  Open-Source Vault
                </h3>
                <span className="text-sm font-medium text-[#4A4946]">
                  {SITE_CONFIG.licenseName}
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.04em] text-[#121211]">
                  $0
                </span>
                <span className="text-sm text-[#4A4946]">every block unlocked</span>
              </div>

              <p className="text-base leading-[1.6] text-[#2F2E2B] max-w-[46ch]">
                Full access to all primitives, WebGL scenes, full-page templates, Page Studio, and 1-command shadcn CLI installs for personal and commercial projects.
              </p>

              <ul className="space-y-3 pt-2 text-base text-[#1D1C1A]">
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#1B6B46] shrink-0" />
                  <span>All {totalCount} primitives, WebGL scenes &amp; templates</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#1B6B46] shrink-0" />
                  <span>Live props tuner, Page Studio &amp; Easings Lab</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#1B6B46] shrink-0" />
                  <span>Original aesthetic plus five semantic themes</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#1B6B46] shrink-0" />
                  <span>MCP server &amp; llms.txt ready for AI workflows</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/vault"
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#121211] hover:bg-[#272624] text-sm font-semibold text-[#F2F2F0] transition-[background-color,transform] duration-200 ease-out-expo active:scale-[0.98]"
              >
                <span>Browse all {totalCount} blocks</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={SITE_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 px-5 items-center justify-center gap-2 rounded-full border border-[#121211]/20 hover:bg-[#121211]/5 text-sm font-semibold text-[#121211] transition-colors"
              >
                <Github className="h-4 w-4" />
                <span>GitHub</span>
              </a>
            </div>
          </div>

          {/* Community Backers & Sponsors */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#161619] text-[#F2F2F0] p-8 sm:p-10 space-y-10">
            <div className="space-y-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display-sans text-[22px] font-semibold tracking-[-0.02em] text-[#F2F2F0]">
                  Sponsor &amp; Sustain WUI
                </h3>
                <span className="text-sm font-medium text-[#E8664A]">
                  Optional support
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="font-display-sans text-[clamp(2rem,3.2vw,2.75rem)] font-bold tracking-[-0.04em] text-[#F2F2F0]">
                  Donate
                </span>
                <span className="text-sm text-[#B8B7B3]">
                  or sponsor as a studio
                </span>
              </div>

              <p className="text-base leading-[1.6] text-[#D0CFCB] max-w-[46ch]">
                Help keep the servers, preview videos, and new GSAP/Three.js releases running—or put your dev-tool logo in front of frontend engineers on every Vault page.
              </p>

              <ul className="space-y-3 pt-2 text-base text-[#E4E3DF]">
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#E8664A] shrink-0" />
                  <span>One-time coffee tips ($5+, 0% fee) via Ko-fi</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#E8664A] shrink-0" />
                  <span>Early Studio ($49/mo) &amp; Founding ($149/mo) via GitHub Sponsors</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#E8664A] shrink-0" />
                  <span>Logo placement in README, /sponsors &amp; all {totalCount} block pages</span>
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-[#E8664A] shrink-0" />
                  <span>Available for custom Awwwards &amp; WebGL commissions</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/sponsors"
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#C84B31] hover:bg-[#B23F27] text-sm font-semibold text-white transition-[background-color,transform] duration-200 ease-out-expo active:scale-[0.98]"
              >
                <Heart className="h-4 w-4" />
                <span>Support or Sponsor WUI</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={SITE_CONFIG.funding.kofi}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 px-5 items-center justify-center gap-2 rounded-full bg-[#242429] hover:bg-[#2F2F36] text-sm font-semibold text-[#F2F2F0] transition-colors"
              >
                <span>Donate</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AccessTiers;
