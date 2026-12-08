"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface StackedServiceItem {
  id: number;
  subtitle: string;
  title: string;
  description: string;
  deliverables: string[];
  image: string;
  href?: string;
}

export interface SectionServicesStackProps {
  services?: StackedServiceItem[];
  ctaLabelLine1?: string;
  ctaLabelLine2?: string;
  className?: string;
}

const DEFAULT_SERVICES: StackedServiceItem[] = [
  {
    id: 1,
    subtitle: "Design Studio",
    title: "Logos and branding",
    description:
      "We craft timeless brand architectures calibrated to your ambition. Reveal your visual identity and capture lasting cultural attention.",
    deliverables: [
      "Logo Design",
      "Graphic identity",
      "Business communication",
      "Brand guidelines",
    ],
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
    href: "#branding",
  },
  {
    id: 2,
    subtitle: "Design Studio",
    title: "Web Design",
    description:
      "High-craft digital flagships engineered with editorial restraint, tactile typography, and responsive multi-viewport choreography.",
    deliverables: [
      "Design systems",
      "Interactive prototypes",
      "Flagship e-commerce",
      "Editorial storytelling",
    ],
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1400&q=85",
    href: "#web-design",
  },
  {
    id: 3,
    subtitle: "Design Studio",
    title: "Motion-Design",
    description:
      "Fluid 60fps kinetic direction, scroll-driven narratives, and WebGL spatial physics that transform interfaces into living worlds.",
    deliverables: [
      "GSAP choreography",
      "3D art direction",
      "Micro-interaction specs",
      "Launch films",
    ],
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85",
    href: "#motion",
  },
  {
    id: 4,
    subtitle: "Design Studio",
    title: "Web Analytics",
    description:
      "Behavioral instrumentation, conversion telemetry, and performance auditing ensuring beauty and business velocity scale together.",
    deliverables: [
      "Core Web Vitals tuning",
      "Funnel instrumentation",
      "A/B experimentation",
      "Growth architecture",
    ],
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
    href: "#analytics",
  },
];

function ScallopedSealButton({
  line1,
  line2,
  href,
}: {
  line1: string;
  line2: string;
  href?: string;
}) {
  return (
    <a
      href={href || "#"}
      onClick={(e) => {
        if (!href || href.startsWith("#")) e.preventDefault();
      }}
      className="lk-zikzak-btn group relative inline-flex items-center justify-center w-[130px] h-[130px] select-none"
      style={{ color: "var(--lk-fg)" }}
    >
      {/* Rotating Scalloped Seal SVG */}
      <svg
        className="lk-zikzak-seal absolute inset-0 w-full h-full"
        viewBox="0 0 130 130"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M58.6957 3.50452C61.9534 -0.481752 68.0466 -0.481752 71.3043 3.50452C74.073 6.89259 78.8543 7.84365 82.7089 5.77305C87.2441 3.33685 92.8735 5.66865 94.3577 10.5981C95.6191 14.7879 99.6725 17.4963 104.026 17.0583C109.148 16.5431 113.457 20.8517 112.942 25.9739C112.504 30.3275 115.212 34.3809 119.402 35.6423C124.331 37.1265 126.663 42.7559 124.227 47.2911C122.156 51.1456 123.107 55.927 126.495 58.6957C130.482 61.9534 130.482 68.0466 126.495 71.3043C123.107 74.073 122.156 78.8543 124.227 82.7089C126.663 87.2441 124.331 92.8735 119.402 94.3577C115.212 95.6191 112.504 99.6725 112.942 104.026C113.457 109.148 109.148 113.457 104.026 112.942C99.6725 112.504 95.6191 115.212 94.3577 119.402C92.8735 124.331 87.2441 126.663 82.7089 124.227C78.8543 122.156 74.073 123.107 71.3043 126.495C68.0466 130.482 61.9534 130.482 58.6957 126.495C55.927 123.107 51.1456 122.156 47.2911 124.227C42.7559 126.663 37.1265 124.331 35.6423 119.402C34.3809 115.212 30.3275 112.504 25.9739 112.942C20.8517 113.457 16.5431 109.148 17.0583 104.026C17.4963 99.6725 14.7879 95.6191 10.5981 94.3577C5.66864 92.8735 3.33685 87.2441 5.77305 82.7089C7.84365 78.8543 6.89259 74.073 3.50452 71.3043C-0.481752 68.0466 -0.481752 61.9534 3.50452 58.6957C6.89259 55.927 7.84365 51.1456 5.77305 47.2911C3.33685 42.7559 5.66865 37.1265 10.5981 35.6423C14.7879 34.3809 17.4963 30.3275 17.0583 25.9739C16.5431 20.8517 20.8517 16.5431 25.9739 17.0583C30.3275 17.4963 34.3809 14.7879 35.6423 10.5981C37.1265 5.66865 42.7559 3.33685 47.2911 5.77305C51.1456 7.84365 55.927 6.89259 58.6957 3.50452Z"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      </svg>

      {/* Text + Gliding Right Arrow */}
      <span className="relative z-10 text-left text-[17px] font-medium leading-tight tracking-tight">
        <span className="block">{line1}</span>
        <span className="block">{line2}</span>
        <svg
          className="mt-2 w-4 h-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-8"
          viewBox="0 0 16 17"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M15.7767 8.06743C15.9198 8.21703 16 8.41908 16 8.62965C16 8.84022 15.9198 9.04228 15.7767 9.19189L8.92138 16.2938C8.77516 16.4386 8.58094 16.5198 8.37867 16.5206C8.27759 16.5201 8.17746 16.5002 8.08351 16.4614C7.94489 16.4012 7.8266 16.2996 7.74358 16.1697C7.66056 16.0398 7.61651 15.8873 7.61698 15.7316V9.41876H0.761697C0.559684 9.41876 0.365942 9.33563 0.223096 9.18764C0.0802502 9.03964 0 8.83894 0 8.62965C0 8.42038 0.0802502 8.21966 0.223096 8.07168C0.365942 7.92369 0.559684 7.84056 0.761697 7.84056H7.61698V1.52777C7.61651 1.37198 7.66056 1.21953 7.74358 1.08964C7.8266 0.959746 7.94489 0.858218 8.08351 0.797851C8.2242 0.741 8.37756 0.726577 8.52585 0.756252C8.67412 0.785926 8.81125 0.858486 8.92138 0.965535L15.7767 8.06743Z"
            fill="currentColor"
          />
        </svg>
      </span>
    </a>
  );
}

/**
 * SectionServicesStack
 *
 * Full-bleed 50/50 split pinned-stack service panels crafted for WUI editorial `/service` (`ServiceSix`):
 * - Modern GSAP `ScrollTrigger.matchMedia()` pins each full-viewport panel on desktop so subsequent
 *   discipline panels glide cleanly over the previous panel (`pinSpacing: false`).
 * - Features the rotating scalloped-seal `"See Details"` CTA button (`.tp-btn-zikzak`).
 * - Preserves the authentic `#1E1E1E` obsidian-charcoal panel canvas in `original` mode while
 *   adapting smoothly to all 5 WUI semantic themes.
 */
export function SectionServicesStack({
  services = DEFAULT_SERVICES,
  ctaLabelLine1 = "See",
  ctaLabelLine2 = "Details",
  className = "",
}: SectionServicesStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const panels = gsap.utils.toArray<HTMLElement>(".lk-service-panel", root);
        panels.forEach((panel, idx) => {
          // Pin every panel except the final one so each next panel stacks cleanly on top
          if (idx === panels.length - 1) return;
          ScrollTrigger.create({
            trigger: panel,
            start: "top top",
            endTrigger: root,
            end: "bottom bottom",
            pin: true,
            pinSpacing: false,
            invalidateOnRefresh: true,
          });
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [services.length] }
  );

  return (
    <section
      ref={containerRef}
      className={`lk-svstack-root relative w-full ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .lk-svstack-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #1e1e1e;
          --lk-fg: #f5f7f5;
          --lk-muted: rgba(255, 255, 255, 0.62);
          --lk-border: rgba(255, 255, 255, 0.16);
        }
        [data-wui-theme="obsidian"] .lk-svstack-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
        }
        [data-wui-theme="alabaster"] .lk-svstack-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #52525b;
          --lk-border: #e4e4e7;
        }
        [data-wui-theme="cream"] .lk-svstack-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
        }
        [data-wui-theme="stone"] .lk-svstack-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
        }
        [data-wui-theme="cobalt"] .lk-svstack-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
        }

        @keyframes lkSealSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .lk-zikzak-btn:hover .lk-zikzak-seal {
          animation: lkSealSpin 10s linear infinite;
        }
      `}</style>

      {services.map((item, idx) => (
        <article
          key={item.id}
          className="lk-service-panel relative w-full lg:h-screen overflow-hidden border-t"
          style={{
            zIndex: idx + 1,
            backgroundColor: "var(--lk-bg)",
            borderColor: "var(--lk-border)",
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 h-full">
            {/* Left Full-Bleed Photograph */}
            <div className="relative h-[380px] sm:h-[460px] lg:h-full w-full overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Right Editorial Content Pane */}
            <div className="flex items-center px-6 sm:px-14 lg:px-20 xl:px-28 py-14 lg:py-20">
              <div className="max-w-lg w-full">
                {/* Numbered Subtitle */}
                <div className="mb-8">
                  <div
                    className="inline-flex items-center text-base sm:text-lg font-medium mb-4"
                    style={{ color: "var(--lk-muted)" }}
                  >
                    <span className="tabular-nums">
                      {String(item.id).padStart(2, "0")}
                    </span>
                    <span
                      className="inline-block w-10 h-px mx-3"
                      style={{ backgroundColor: "var(--lk-border)" }}
                    />
                    <span>{item.subtitle}</span>
                  </div>
                  <h3 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold leading-[1.05] tracking-[-0.03em]">
                    {item.title}
                  </h3>
                </div>

                {/* Indented Description, Deliverables & Scalloped CTA */}
                <div className="sm:pl-10 lg:pl-12">
                  <p
                    className="text-base sm:text-lg leading-relaxed mb-9 max-w-[430px]"
                    style={{ color: "var(--lk-muted)" }}
                  >
                    {item.description}
                  </p>

                  <ul className="space-y-3.5 mb-12">
                    {item.deliverables.map((d) => (
                      <li
                        key={d}
                        className="relative pl-4 text-sm sm:text-base font-medium leading-none"
                      >
                        <span
                          className="absolute left-0 top-[5px] w-1 h-1 inline-block"
                          style={{ backgroundColor: "var(--lk-fg)" }}
                        />
                        {d}
                      </li>
                    ))}
                  </ul>

                  <ScallopedSealButton
                    line1={ctaLabelLine1}
                    line2={ctaLabelLine2}
                    href={item.href}
                  />
                </div>
              </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}

export default SectionServicesStack;
