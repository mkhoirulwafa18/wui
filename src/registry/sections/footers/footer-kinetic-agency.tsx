"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface FooterNavLink {
  label: string;
  href: string;
}

export interface FooterKineticAgencyProps {
  brandName?: string;
  bigTitle?: string;
  email?: string;
  addressLine1?: string;
  addressLine2?: string;
  navLinks?: FooterNavLink[];
  socials?: FooterNavLink[];
  copyrightHolder?: string;
  trigger?: "load" | "view";
  className?: string;
}

const DEFAULT_NAV_LINKS: FooterNavLink[] = [
  { label: "Projects", href: "#projects" },
  { label: "What we do", href: "#services" },
  { label: "About", href: "#about" },
  { label: "Blog", href: "#blog" },
  { label: "Contact", href: "#contact" },
];

const DEFAULT_SOCIALS: FooterNavLink[] = [
  { label: "Facebook", href: "#facebook" },
  { label: "Instagram", href: "#instagram" },
  { label: "Behance", href: "#behance" },
  { label: "Dribbble", href: "#dribbble" },
];

/**
 * FooterKineticAgency
 *
 * Signature dark editorial agency footer crafted for WUI editorial FooterOne:
 * - Left column: Numbered (01-05) oversized display links with sibling focus-dimming,
 *   per-character staggered vertical roll-up on hover, and expanding hairline borders.
 * - Right column: Giant elastic squash-and-stretch character wave headline ("Let's Contact!")
 *   choreographed via modern useGSAP + ScrollTrigger (zero legacy jQuery/chroma).
 * - Staggered scroll-fade contact widgets & animated underline email/social links.
 */
export function FooterKineticAgency({
  brandName = "WUI.",
  bigTitle = "Let's Contact!",
  email = "contact@wui.studio",
  addressLine1 = "389 Street St.",
  addressLine2 = "San Francisco, CA",
  navLinks = DEFAULT_NAV_LINKS,
  socials = DEFAULT_SOCIALS,
  copyrightHolder = "WUI Studio",
  trigger = "view",
  className = "",
}: FooterKineticAgencyProps) {
  const footerRef = useRef<HTMLElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useGSAP(
    () => {
      const root = footerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const bigChars = root.querySelectorAll<HTMLElement>(".lk-footer-big-char");
      const fadeItems = root.querySelectorAll<HTMLElement>(".lk-footer-fade");

      // 1. Elastic squash-and-stretch looping wave on "Let's Contact!"
      if (bigChars.length > 0) {
        const waveTl = gsap.timeline({
          repeat: -1,
          repeatDelay: 1.8,
          delay: 0.35,
          ...(trigger === "view"
            ? {
                scrollTrigger: {
                  trigger: root.querySelector(".lk-footer-big-title"),
                  start: "top 92%",
                },
              }
            : {}),
        });

        waveTl
          .to(bigChars, {
            duration: 0.45,
            scaleY: 0.62,
            ease: "power1.out",
            stagger: 0.035,
            transformOrigin: "center bottom",
          })
          .to(
            bigChars,
            {
              yPercent: -18,
              ease: "elastic.out(1, 0.5)",
              stagger: 0.03,
              duration: 0.75,
            },
            0.4
          )
          .to(
            bigChars,
            {
              scaleY: 1,
              ease: "elastic.out(1, 0.4)",
              stagger: 0.03,
              duration: 1.35,
            },
            0.4
          )
          .to(
            bigChars,
            {
              yPercent: 0,
              ease: "back.out(1.6)",
              stagger: 0.03,
              duration: 0.75,
            },
            0.65
          );
      }

      // 2. Staggered bottom-up entrance for contact & social columns
      if (fadeItems.length > 0) {
        if (trigger === "load") {
          gsap.fromTo(
            fadeItems,
            { y: 48, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 1,
              stagger: 0.07,
              ease: "power2.out",
              delay: 0.15,
            }
          );
        } else {
          gsap.fromTo(
            fadeItems,
            { y: 56, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 1.1,
              stagger: 0.08,
              ease: "power2.out",
              scrollTrigger: {
                trigger: root.querySelector(".lk-footer-widgets"),
                start: "top 92%",
                once: true,
              },
            }
          );
        }
      }
    },
    { scope: footerRef, dependencies: [trigger, bigTitle] }
  );

  // Split giant title into words so wrapping works naturally on narrow viewports
  const titleWords = bigTitle.split(" ");

  return (
    <footer
      ref={footerRef}
      className={`lk-footer-root relative w-full min-h-screen flex flex-col justify-between pt-20 sm:pt-24 transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Syne:wght@400;500;600;700;800&display=swap"
      />

      <style>{`
        /* Original Authentic WUI Dark Velvet Footer */
        .lk-footer-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #121212;
          --lk-fg: #f5f7f5;
          --lk-dim: rgba(245, 247, 245, 0.3);
          --lk-muted: rgba(245, 247, 245, 0.72);
          --lk-border: rgba(255, 255, 255, 0.12);
        }
        [data-wui-theme="obsidian"] .lk-footer-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-dim: rgba(250, 250, 250, 0.28);
          --lk-muted: #a1a1aa;
          --lk-border: rgba(255, 255, 255, 0.12);
        }
        [data-wui-theme="alabaster"] .lk-footer-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-dim: rgba(9, 9, 11, 0.26);
          --lk-muted: #64748b;
          --lk-border: rgba(9, 9, 11, 0.14);
        }
        [data-wui-theme="cream"] .lk-footer-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-dim: rgba(28, 25, 23, 0.28);
          --lk-muted: #78716c;
          --lk-border: rgba(28, 25, 23, 0.16);
        }
        [data-wui-theme="stone"] .lk-footer-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-dim: rgba(245, 245, 244, 0.28);
          --lk-muted: #a8a29e;
          --lk-border: rgba(245, 245, 244, 0.14);
        }
        [data-wui-theme="cobalt"] .lk-footer-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-dim: rgba(240, 246, 252, 0.3);
          --lk-muted: #93c5fd;
          --lk-border: rgba(59, 130, 246, 0.25);
        }

        /* Per-character vertical roll-up menu row */
        .lk-menu-row {
          position: relative;
          border-bottom: 1px solid var(--lk-border);
        }
        .lk-menu-row:last-child {
          border-bottom: none;
        }
        .lk-menu-row::before {
          content: "";
          position: absolute;
          bottom: -1px;
          left: 0;
          width: 0%;
          height: 1px;
          background-color: var(--lk-fg);
          opacity: 0;
          transition: width 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
        }
        .lk-menu-row:hover::before {
          width: 100%;
          opacity: 1;
        }
        .lk-menu-row:last-child::before {
          display: none;
        }

        .lk-roll-char {
          display: inline-block;
          transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
          transform: translateY(0%);
        }
        .lk-menu-row:hover .lk-roll-char {
          transform: translateY(-50%);
        }

        /* Animated underline social & email links */
        .lk-underline-sweep {
          background-image: linear-gradient(currentColor, currentColor);
          background-size: 0% 1px;
          background-position: 0 100%;
          background-repeat: no-repeat;
          transition: background-size 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-underline-sweep:hover {
          background-size: 100% 1px;
        }
      `}</style>

      {/* Main Footer Grid */}
      <div className="w-full px-6 sm:px-10 lg:px-16 pb-20 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-12 items-end">
          {/* Left Column: Kinetic Numbered Character-Roll Navigation */}
          <div className="lg:col-span-5 xl:pr-12">
            <nav aria-label="Footer Navigation">
              <ul className="flex flex-col">
                {navLinks.map((item, idx) => {
                  const isDimmed = hoveredIdx !== null && hoveredIdx !== idx;
                  const numberLabel = String(idx + 1).padStart(2, "0");
                  return (
                    <li
                      key={item.label}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className={`lk-menu-row ${
                        idx === 0
                          ? "pt-0 pb-7"
                          : idx === navLinks.length - 1
                          ? "pt-7 pb-0"
                          : "py-7"
                      }`}
                    >
                      <a
                        href={item.href}
                        onClick={(e) => {
                          if (item.href.startsWith("#")) e.preventDefault();
                        }}
                        className="relative flex items-baseline gap-6 sm:gap-8 transition-colors duration-300"
                        style={{
                          color: isDimmed ? "var(--lk-dim)" : "var(--lk-fg)",
                        }}
                      >
                        <span className="text-base sm:text-lg font-normal tabular-nums shrink-0 opacity-80">
                          {numberLabel}
                        </span>

                        {/* Per-character vertical roll-up slot */}
                        <span
                          className="relative inline-flex overflow-hidden text-4xl sm:text-5xl font-normal leading-[1.12] tracking-tight"
                          style={{
                            fontFamily: "'Cormorant Garamond', Georgia, serif",
                          }}
                          aria-label={item.label}
                        >
                          {item.label.split("").map((char, cIdx) => {
                            const isSpace = char === " ";
                            return (
                              <span
                                key={cIdx}
                                className="relative inline-block overflow-hidden h-[1.12em]"
                                aria-hidden="true"
                              >
                                <span
                                  className="lk-roll-char"
                                  style={{
                                    transitionDelay: `${cIdx * 26}ms`,
                                  }}
                                >
                                  <span className="block h-[1.12em]">
                                    {isSpace ? "\u00A0" : char}
                                  </span>
                                  <span className="block h-[1.12em]">
                                    {isSpace ? "\u00A0" : char}
                                  </span>
                                </span>
                              </span>
                            );
                          })}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Right Column: Elastic Headline + Contact & Socials */}
          <div className="lg:col-span-7 lg:pl-8 xl:pl-14">
            {/* Giant Elastic Wave Headline */}
            <div className="mb-12 sm:mb-14">
              <h4
                className="lk-footer-big-title text-[clamp(3.8rem,9.2vw,10.2rem)] font-normal leading-[0.95] tracking-tight flex flex-wrap gap-x-[0.26em]"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                }}
                aria-label={bigTitle}
              >
                {titleWords.map((word, wIdx) => (
                  <span key={wIdx} className="inline-flex" aria-hidden="true">
                    {word.split("").map((char, cIdx) => (
                      <span
                        key={cIdx}
                        className="lk-footer-big-char inline-block will-change-transform"
                      >
                        {char}
                      </span>
                    ))}
                  </span>
                ))}
              </h4>
            </div>

            {/* Contact & Social Widgets */}
            <div className="lk-footer-widgets grid grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-8">
              {/* Say Hello At */}
              <div>
                <h5 className="lk-footer-fade text-2xl sm:text-[28px] font-medium leading-none mb-5">
                  Say hello at:
                </h5>
                <div className="space-y-4">
                  <div className="lk-footer-fade">
                    <a
                      href={`mailto:${email}`}
                      className="lk-underline-sweep inline-block text-base pb-0.5 border-b"
                      style={{ borderColor: "var(--lk-border)" }}
                    >
                      {email}
                    </a>
                  </div>
                  <div className="lk-footer-fade">
                    <a
                      href="#map"
                      onClick={(e) => e.preventDefault()}
                      className="inline-block text-base leading-relaxed transition-colors hover:opacity-100"
                      style={{ color: "var(--lk-muted)" }}
                    >
                      {addressLine1}
                      <br />
                      {addressLine2}
                    </a>
                  </div>
                </div>
              </div>

              {/* Stalk Us */}
              <div>
                <h5 className="lk-footer-fade text-2xl sm:text-[28px] font-medium leading-none mb-5">
                  Stalk us
                </h5>
                <ul className="grid grid-cols-2 gap-y-3.5 gap-x-6 max-w-xs">
                  {socials.map((soc) => (
                    <li key={soc.label} className="lk-footer-fade">
                      <a
                        href={soc.href}
                        onClick={(e) => {
                          if (soc.href.startsWith("#")) e.preventDefault();
                        }}
                        className="lk-underline-sweep inline-block text-base sm:text-lg pb-0.5"
                      >
                        {soc.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="w-full px-6 sm:px-10 lg:px-16">
        <div
          className="py-7 border-t flex flex-col sm:flex-row items-center justify-between gap-4"
          style={{ borderColor: "var(--lk-border)" }}
        >
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="text-2xl font-extrabold tracking-tighter uppercase"
          >
            {brandName}
          </a>
          <p
            className="text-sm sm:text-base text-center sm:text-right"
            style={{ color: "var(--lk-muted)" }}
          >
            Copyright © {new Date().getFullYear()} {copyrightHolder}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default FooterKineticAgency;
