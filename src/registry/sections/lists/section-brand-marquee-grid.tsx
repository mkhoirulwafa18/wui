"use client";

import React from "react";

export interface BrandGridItem {
  id: string;
  name: string;
  domain: string;
  href?: string;
}

export interface SectionBrandMarqueeGridProps {
  brands?: BrandGridItem[];
  marqueeSpeed?: number;
  className?: string;
}

const DEFAULT_BRANDS: BrandGridItem[] = [
  { id: "topo", name: "TOPO CHICO", domain: "TopoChico.com", href: "#topo" },
  { id: "monolith", name: "MONOLITH", domain: "MonolithLab.co", href: "#monolith" },
  { id: "atelier", name: "ATELIER°", domain: "AtelierNorth.io", href: "#atelier" },
  { id: "vesper", name: "VESPER", domain: "VesperAudio.com", href: "#vesper" },
  { id: "kinetik", name: "KINETIK", domain: "KinetikStudio.co", href: "#kinetik" },
  { id: "solstice", name: "SOLSTICE", domain: "SolsticeArch.com", href: "#solstice" },
  { id: "forma", name: "FORMA / 07", domain: "FormaDesign.org", href: "#forma" },
  { id: "nordic", name: "NORDIC.", domain: "NordicArchive.se", href: "#nordic" },
];

function BrandWordmark({ id, name }: { id: string; name: string }) {
  switch (id) {
    case "topo":
      return (
        <div className="inline-flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.75" />
            <path d="M8 14H20M14 8V20" stroke="currentColor" strokeWidth="1.75" />
          </svg>
          <span className="text-lg font-bold tracking-[0.12em] uppercase">{name}</span>
        </div>
      );
    case "monolith":
      return (
        <div className="inline-flex items-center gap-2">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="2" y="3" width="6" height="18" />
            <rect x="10" y="3" width="12" height="7" />
            <rect x="10" y="13" width="12" height="8" opacity="0.45" />
          </svg>
          <span className="text-lg font-extrabold tracking-tight uppercase">{name}</span>
        </div>
      );
    case "atelier":
      return (
        <span
          className="text-2xl font-normal tracking-[0.06em] uppercase"
          style={{ fontFamily: "'Marcellus', Georgia, serif" }}
        >
          {name}
        </span>
      );
    case "vesper":
      return (
        <div className="inline-flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polygon points="12,2 22,20 2,20" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="14" r="2.5" fill="currentColor" />
          </svg>
          <span className="text-lg font-semibold tracking-[0.2em] uppercase">{name}</span>
        </div>
      );
    case "kinetik":
      return (
        <span className="text-xl font-black italic tracking-[-0.04em] uppercase">{name}</span>
      );
    case "solstice":
      return (
        <div className="inline-flex items-center gap-2.5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="5" fill="currentColor" />
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 3" />
          </svg>
          <span
            className="text-xl tracking-[0.14em] uppercase"
            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
          >
            {name}
          </span>
        </div>
      );
    case "forma":
      return (
        <span className="font-mono text-base font-bold tracking-[0.18em] uppercase border border-current px-3 py-1">
          {name}
        </span>
      );
    default:
      return (
        <span className="text-2xl font-extrabold tracking-tighter uppercase">{name}</span>
      );
  }
}

/**
 * SectionBrandMarqueeGrid
 *
 * Architectural 4x2 client logo grid crafted for WUI editorial `/about-me` `.tp-brand-4-area`:
 * - Hairline collapsed borders (`-mt-px -ml-px`) with generous 150px cell proportions.
 * - On cell hover, the brand mark gracefully fades away while an infinite uppercase
 *   Marcellus domain marquee ribbon glides across the center of the tile.
 */
export function SectionBrandMarqueeGrid({
  brands = DEFAULT_BRANDS,
  marqueeSpeed = 18,
  className = "",
}: SectionBrandMarqueeGridProps) {
  return (
    <section
      className={`lk-brand4-root relative w-full min-h-screen flex flex-col justify-center py-20 sm:py-28 transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700;800&display=swap"
      />

      <style>{`
        .lk-brand4-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(25, 25, 26, 0.12);
          --lk-hover-bg: rgba(25, 25, 26, 0.025);
        }
        [data-wui-theme="obsidian"] .lk-brand4-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: rgba(255, 255, 255, 0.12);
          --lk-hover-bg: rgba(255, 255, 255, 0.03);
        }
        [data-wui-theme="alabaster"] .lk-brand4-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-hover-bg: #fafafa;
        }
        [data-wui-theme="cream"] .lk-brand4-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-hover-bg: #ede8df;
        }
        [data-wui-theme="stone"] .lk-brand4-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-hover-bg: #292524;
        }
        [data-wui-theme="cobalt"] .lk-brand4-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-hover-bg: #0d213f;
        }

        @keyframes lkBrandMarquee {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        .lk-brand-marquee-track {
          display: flex;
          width: max-content;
          animation: lkBrandMarquee var(--lk-marquee-dur, 18s) linear infinite;
        }
      `}</style>

      <div className="max-w-[1320px] w-full mx-auto px-5 sm:px-8">
        {/* Editorial Meta Caption */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="text-xs font-mono uppercase tracking-[0.22em]"
              style={{ color: "var(--lk-muted)" }}
            >
              Selected Partners
            </span>
            <h2
              className="mt-2 text-3xl sm:text-4xl font-normal tracking-tight"
              style={{ fontFamily: "'Marcellus', Georgia, serif" }}
            >
              Brands We Shape &amp; Scale
            </h2>
          </div>
          <span
            className="text-xs font-mono uppercase tracking-widest"
            style={{ color: "var(--lk-muted)" }}
          >
            Hover any tile to reveal domain ribbon
          </span>
        </div>

        {/* 4x2 Hairline Bordered Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 pl-px pt-px">
          {brands.map((brand) => (
            <a
              key={brand.id}
              href={brand.href || "#"}
              onClick={(e) => {
                if (!brand.href || brand.href.startsWith("#")) e.preventDefault();
              }}
              className="group relative -ml-px -mt-px h-[150px] flex items-center justify-center overflow-hidden border transition-colors duration-300"
              style={{
                borderColor: "var(--lk-border)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "var(--lk-hover-bg)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              {/* Resting Brand Mark */}
              <div className="transition-all duration-300 ease-out group-hover:opacity-0 group-hover:scale-95 px-6 text-center">
                <BrandWordmark id={brand.id} name={brand.name} />
              </div>

              {/* Hover Domain Marquee Ribbon */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
                style={
                  {
                    "--lk-marquee-dur": `${marqueeSpeed}s`,
                  } as React.CSSProperties
                }
              >
                <div className="lk-brand-marquee-track">
                  {[0, 1].map((dup) => (
                    <div key={dup} className="flex items-center shrink-0">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <span
                          key={i}
                          className="mx-4 text-[20px] font-normal uppercase whitespace-nowrap tracking-wide"
                          style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                        >
                          {brand.domain}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SectionBrandMarqueeGrid;
