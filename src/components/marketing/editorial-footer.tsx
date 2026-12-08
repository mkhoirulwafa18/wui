"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUp } from "lucide-react";
import { WuiLogo } from "@/components/shell/wui-logo";
import { useMarketingLenis } from "@/components/shell/marketing-lenis-provider";
import { SITE_CONFIG } from "@/config/site";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export function EditorialFooter({ totalCount }: { totalCount: number }) {
  const footerRef = useRef<HTMLElement | null>(null);
  const { scrollTo } = useMarketingLenis();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".footer-monument-char", {
          yPercent: 45,
          opacity: 0.25,
          duration: 0.9,
          stagger: 0.06,
          ease: "expo.out",
          scrollTrigger: {
            trigger: ".footer-monument",
            start: "top 95%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: footerRef }
  );

  return (
    <footer
      ref={footerRef}
      className="bg-[#111113] text-[#F4F2ED] pt-20 pb-12 overflow-hidden"
    >
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10 space-y-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-5">
            <Link href="/" className="inline-block" aria-label="WUI Home">
              <WuiLogo
                variant="slabs"
                wordmarkStyle="serif"
                size={26}
                theme="dark"
              />
            </Link>
            <p className="text-[16px] leading-[1.6] text-[#CFCBC2] max-w-[40ch]">
              {totalCount} single-file React blocks built with GSAP, Three.js, Motion, and Lenis for Next.js and Tailwind CSS.
            </p>
            <div className="pt-1">
              <code className="inline-block rounded-xl bg-[#1A1A1E] px-4 py-2.5 font-mono text-sm text-[#E4E0D8]">
                npx shadcn add @wui/hero-vinyl-showcase
              </code>
            </div>
          </div>

          {/* Vault Links */}
          <div className="md:col-span-2 space-y-4">
            <p className="text-sm font-semibold text-[#F4F2ED]">Vault</p>
            <ul className="space-y-2.5 text-sm text-[#B5B0A6]">
              <li>
                <Link href="/vault" className="hover:text-[#F4F2ED] transition-colors">
                  All blocks
                </Link>
              </li>
              <li>
                <Link href="/vault?category=buttons" className="hover:text-[#F4F2ED] transition-colors">
                  Buttons &amp; links
                </Link>
              </li>
              <li>
                <Link href="/vault?category=scroll-animations" className="hover:text-[#F4F2ED] transition-colors">
                  Scroll choreography
                </Link>
              </li>
              <li>
                <Link href="/vault?category=text-animations" className="hover:text-[#F4F2ED] transition-colors">
                  Text reveals
                </Link>
              </li>
            </ul>
          </div>

          {/* Tools Links */}
          <div className="md:col-span-3 space-y-4">
            <p className="text-sm font-semibold text-[#F4F2ED]">Workspace</p>
            <ul className="space-y-2.5 text-sm text-[#B5B0A6]">
              <li>
                <Link href="/studio" className="hover:text-[#F4F2ED] transition-colors">
                  Page Studio
                </Link>
              </li>
              <li>
                <Link href="/vault/easings" className="hover:text-[#F4F2ED] transition-colors">
                  Easings lab
                </Link>
              </li>
              <li>
                <Link href="/vault/installation" className="hover:text-[#F4F2ED] transition-colors">
                  Installation Guide
                </Link>
              </li>
              <li>
                <Link href="/sponsors" className="hover:text-[#F4F2ED] transition-colors">
                  Sponsors &amp; Donate
                </Link>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#F4F2ED] transition-colors"
                >
                  GitHub Repository
                </a>
              </li>
              <li>
                <Link
                  href="/llms.txt"
                  target="_blank"
                  className="hover:text-[#F4F2ED] transition-colors"
                >
                  llms.txt &amp; Registry JSON
                </Link>
              </li>
              {SITE_CONFIG.isReaEnabled && (
                <li>
                  <Link href="/rea-lab" className="hover:text-[#F4F2ED] transition-colors">
                    REA Reverse Lab
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Back to top */}
          <div className="md:col-span-2 flex md:justify-end">
            <button
              type="button"
              onClick={() => scrollTo(0)}
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1C20] hover:bg-[#27272D] px-5 py-2.5 text-sm font-medium text-[#F4F2ED] transition-[background-color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp className="h-4 w-4 text-[#E8664A]" />
            </button>
          </div>
        </div>

        {/* Monumental Typographic Sign-Off */}
        <div className="footer-monument pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div
            aria-hidden="true"
            className="font-display-sans text-[clamp(4rem,13vw,11rem)] font-bold tracking-[-0.06em] leading-[0.82] text-[#1D1D22] select-none flex"
          >
            {"WUI.".split("").map((char, i) => (
              <span key={i} className="footer-monument-char inline-block">
                {char}
              </span>
            ))}
          </div>

          <p className="text-sm text-[#9E998F] pb-1">
            © {new Date().getFullYear()} WUI Open Source ({SITE_CONFIG.licenseName}). Engineered for Next.js 16.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default EditorialFooter;
