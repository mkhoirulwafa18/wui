"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Sparkles, Trophy, ArrowUpRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

// -----------------------------------------------------------------------------
// INLINE SUBCOMPONENT: DIRECTIONAL SHUTTER ROW (Zero external registry import)
// -----------------------------------------------------------------------------
interface InternalShutterRowProps {
  primaryLeft: React.ReactNode;
  primaryRight: React.ReactNode;
  hoverLeft: React.ReactNode;
  hoverRight: React.ReactNode;
  height?: number;
  duration?: number;
  ease?: string;
  href?: string;
  onHoverStateChange?: (isHovered: boolean) => void;
}

function DirectionalShutterRow({
  primaryLeft,
  primaryRight,
  hoverLeft,
  hoverRight,
  height = 86,
  duration = 0.38,
  ease = "power2.out",
  href,
  onHoverStateChange,
}: InternalShutterRowProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const currentPosRef = useRef<-1 | 0 | 1>(-1);

  const { contextSafe } = useGSAP({ scope: containerRef });

  const animateTo = contextSafe((targetY: number, onComplete?: () => void) => {
    if (!trackRef.current) return;
    gsap.killTweensOf(trackRef.current);
    gsap.to(trackRef.current, {
      y: targetY,
      duration,
      ease,
      overwrite: "auto",
      onComplete,
    });
  });

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !trackRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const entryY = e.clientY - rect.top;
    const isEnteringFromTop = entryY < rect.height / 2;

    if (isEnteringFromTop) {
      if (currentPosRef.current === -1) {
        gsap.set(trackRef.current, { y: 0 });
      }
      currentPosRef.current = 0;
      animateTo(-height);
    } else {
      if (currentPosRef.current === 1) {
        gsap.set(trackRef.current, { y: -2 * height });
      }
      currentPosRef.current = 0;
      animateTo(-height);
    }
    onHoverStateChange?.(true);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !trackRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const exitY = e.clientY - rect.top;
    const isExitingToBottom = exitY >= rect.height / 2;

    if (isExitingToBottom) {
      currentPosRef.current = 1;
      animateTo(0, () => {
        if (currentPosRef.current === 1 && trackRef.current) {
          gsap.set(trackRef.current, { y: -2 * height });
          currentPosRef.current = -1;
        }
      });
    } else {
      currentPosRef.current = -1;
      animateTo(-2 * height);
    }
    onHoverStateChange?.(false);
  };

  const content = (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ height: `${height}px` }}
      className="relative w-full border-b border-border overflow-hidden select-none cursor-pointer group"
    >
      <div
        ref={trackRef}
        style={{
          transform: `translate3d(0, -${2 * height}px, 0)`,
          willChange: "transform",
        }}
        className="w-full flex flex-col"
      >
        {/* DECK 1: TOP SECONDARY (Enter from Top) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-4 sm:px-8 lg:px-10 bg-foreground text-background transition-colors duration-200"
        >
          <div className="flex items-center gap-4">
            <span className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight">
              {hoverLeft}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 font-mono text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider">
            <span>{hoverRight}</span>
            <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>
        </div>

        {/* DECK 2: MIDDLE PRIMARY (Resting Display) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-4 sm:px-8 lg:px-10 bg-background text-foreground transition-colors duration-200"
        >
          <div className="flex items-center gap-4">
            <span className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight text-foreground">
              {primaryLeft}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider text-muted-foreground">
              {primaryRight}
            </span>
          </div>
        </div>

        {/* DECK 3: BOTTOM SECONDARY (Enter from Bottom) */}
        <div
          style={{ height: `${height}px` }}
          className="w-full flex items-center justify-between px-4 sm:px-8 lg:px-10 bg-foreground text-background transition-colors duration-200"
        >
          <div className="flex items-center gap-4">
            <span className="font-clash text-lg sm:text-2xl md:text-3xl font-bold uppercase tracking-tight">
              {hoverLeft}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 font-mono text-xs sm:text-sm md:text-base font-bold uppercase tracking-wider">
            <span>{hoverRight}</span>
            <ArrowUpRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
          </div>
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block w-full">
        {content}
      </Link>
    );
  }

  return content;
}

// -----------------------------------------------------------------------------
// INLINE SUBCOMPONENT: CORNER MEDIA PREVIEW (Zero external registry import)
// -----------------------------------------------------------------------------
interface InternalCornerPreviewProps {
  activeSrc?: string | null;
  activeAlt?: string;
  width?: number;
}

function CornerMediaPreview({
  activeSrc,
  activeAlt = "Preview",
  width = 360,
}: InternalCornerPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [layers, setLayers] = useState<
    Array<{ id: number; src: string; alt: string; z: number }>
  >([]);
  const counterRef = useRef(0);
  const prevSrcRef = useRef<string | null>(null);

  useEffect(() => {
    // 1. Mouse left the list area: smoothly collapse the viewport
    if (!activeSrc) {
      if (containerRef.current) {
        gsap.to(containerRef.current, {
          scale: 0.85,
          opacity: 0,
          duration: 0.35,
          ease: "power2.inOut",
          overwrite: "auto",
          onComplete: () => {
            setLayers([]);
            prevSrcRef.current = null;
          },
        });
      }
      return;
    }

    // 2. Prevent duplicate mounts of the same source
    if (activeSrc === prevSrcRef.current) return;
    prevSrcRef.current = activeSrc;

    // 3. Ensure container is restored and scaled in
    if (containerRef.current) {
      gsap.to(containerRef.current, {
        scale: 1,
        opacity: 1,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
    }

    counterRef.current += 1;
    const newId = counterRef.current;

    setLayers((prev) => [
      ...prev.slice(-3),
      { id: newId, src: activeSrc, alt: activeAlt, z: newId },
    ]);
  }, [activeSrc, activeAlt]);

  return (
    <div
      ref={containerRef}
      style={{
        width: `${width}px`,
        opacity: 0,
        transform: "scale(0.85)",
      }}
      className="hidden md:block fixed bottom-8 right-8 pointer-events-none z-50 select-none will-change-transform"
    >
      <div
        style={{ aspectRatio: "16/10" }}
        className="relative w-full rounded-xl overflow-hidden border border-border shadow-[0_20px_60px_rgba(0,0,0,0.6)] bg-card"
      >
        {layers.map((layer) => (
          <CornerLayerCard key={layer.id} layer={layer} />
        ))}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-background/80 backdrop-blur-md border border-border text-[9px] font-mono tracking-wider uppercase text-muted-foreground z-30">
          ARCHIVE // 35MM
        </div>
      </div>
    </div>
  );
}

function CornerLayerCard({
  layer,
}: {
  layer: { id: number; src: string; alt: string; z: number };
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (!cardRef.current) return;
      gsap.fromTo(
        cardRef.current,
        { scale: 0, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.45,
          ease: "power2.out",
        }
      );
    },
    { scope: cardRef }
  );

  return (
    <div
      ref={cardRef}
      style={{ zIndex: layer.z }}
      className="absolute inset-0 w-full h-full will-change-transform"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={layer.src}
        alt={layer.alt}
        className="w-full h-full object-cover"
        loading="eager"
      />
    </div>
  );
}

// -----------------------------------------------------------------------------
// MAIN SECTION BLOCK: LIST HENRI AWARDS 01
// -----------------------------------------------------------------------------
export interface AwardItem {
  id: number;
  name: string;
  type: string;
  project: string;
  label: string;
  image: string;
  href?: string;
}

const DEFAULT_AWARDS: AwardItem[] = [
  {
    id: 1,
    name: "Independent of the year",
    type: "Nominee 2025",
    project: "INNOVATE STUDIO",
    label: "Awwwards ↗",
    image: "/art/henri/img1.jpg",
  },
  {
    id: 2,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "LVXH - AMOT",
    label: "See Live ↗",
    image: "/art/henri/img2.jpg",
  },
  {
    id: 3,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "Open Field Audio",
    label: "Explore ↗",
    image: "/art/henri/img3.jpg",
  },
  {
    id: 4,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "ArtisanCraft Heritage",
    label: "See Live ↗",
    image: "/art/henri/img4.jpg",
  },
  {
    id: 5,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "Disguised Edge",
    label: "Inspect ↗",
    image: "/art/henri/img5.jpg",
  },
  {
    id: 6,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "Silvia Santiago",
    label: "See Live ↗",
    image: "/art/henri/img6.jpg",
  },
  {
    id: 7,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "2024 Showcase",
    label: "View ↗",
    image: "/art/henri/img7.jpg",
  },
  {
    id: 8,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Digital Excellence Rig",
    label: "Inspect ↗",
    image: "/art/henri/img8.jpg",
  },
  {
    id: 9,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "Harmonic Pitch Labs",
    label: "See Live ↗",
    image: "/art/henri/img9.jpg",
  },
  {
    id: 10,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Shadowline Dynamics",
    label: "Explore ↗",
    image: "/art/henri/img10.jpg",
  },
  {
    id: 11,
    name: "Site of the day",
    type: "Awwwards SOTD",
    project: "Verse 21 Architectural",
    label: "See Live ↗",
    image: "/art/henri/img11.jpg",
  },
  {
    id: 12,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "LVXH Special Mention",
    label: "See Live ↗",
    image: "/art/henri/img12.jpg",
  },
  {
    id: 13,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Open Field Spatial Sound",
    label: "Explore ↗",
    image: "/art/henri/img13.jpg",
  },
  {
    id: 14,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "ArtisanCraft Monograph",
    label: "See Live ↗",
    image: "/art/henri/img14.jpg",
  },
  {
    id: 15,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Disguised Edge Spatial",
    label: "Inspect ↗",
    image: "/art/henri/img15.jpg",
  },
  {
    id: 16,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Silvia Santiago Atelier",
    label: "See Live ↗",
    image: "/art/henri/img16.jpg",
  },
  {
    id: 17,
    name: "Developer Award",
    type: "Awwwards Dev",
    project: "Harmonic Acoustic Stage",
    label: "See Live ↗",
    image: "/art/henri/img17.jpg",
  },
];

export interface ListHenriAwards01Props {
  title?: string;
  subtitle?: string;
  awards?: AwardItem[];
  rowHeight?: number;
  rowDuration?: number;
  previewWidth?: number;
  className?: string;
}

/**
 * ListAwardsShutter
 * 
 * Henri Heymans-inspired directional recognitions directory.
 * Features full-bleed width, bold display typography, and direction-aware
 * triple-deck vertical shutter rows that slide in the exact vector of cursor travel,
 * coupled with an interactive persistent corner media aperture.
 */
export function ListAwardsShutter({
  title = "Accolades & Recognitions",
  subtitle = "A historical catalog of Site of the Day honors, independent studio nominations, and developer craft awards.",
  awards = DEFAULT_AWARDS,
  rowHeight = 86,
  rowDuration = 0.38,
  previewWidth = 360,
  className = "",
}: ListHenriAwards01Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeMedia, setActiveMedia] = useState<{ src: string; alt: string } | null>(null);

  const handleContainerMouseLeave = () => {
    setActiveMedia(null);
  };

  return (
    <section
      ref={containerRef}
      onMouseLeave={handleContainerMouseLeave}
      className={`relative min-h-screen w-full bg-background text-foreground py-16 px-4 sm:px-8 lg:px-12 xl:px-16 transition-colors duration-200 overflow-hidden ${className}`}
    >
      {/* Precision Hairline Background Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "4rem 4rem",
        }}
      />

      {/* FULL-WIDTH Directory Layout */}
      <div className="relative z-10 w-full space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground">
                [03 // DIRECTORY]
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="font-mono text-xs text-primary uppercase tracking-widest font-bold">
                Honors & Archives
              </span>
            </div>

            <h2 className="font-clash text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-tight text-foreground leading-[0.95]">
              {title}
            </h2>

            <p className="font-mono text-xs sm:text-sm md:text-base font-medium uppercase tracking-wider text-muted-foreground max-w-3xl leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2 rounded-full border border-border bg-card/60 backdrop-blur-md font-mono text-xs font-bold text-foreground flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>{awards.length} Verified Honors</span>
            </div>
          </div>
        </div>

        {/* Directory List Container */}
        <div
          onMouseLeave={() => setActiveMedia(null)}
          className="w-full border-t border-border overflow-hidden"
        >
          {awards.map((award) => (
            <DirectionalShutterRow
              key={award.id}
              primaryLeft={award.name}
              primaryRight={award.type}
              hoverLeft={award.project}
              hoverRight={award.label}
              height={rowHeight}
              duration={rowDuration}
              href={award.href}
              onHoverStateChange={(isHovered) => {
                if (isHovered) {
                  setActiveMedia({ src: award.image, alt: `${award.project} preview` });
                }
              }}
            />
          ))}
        </div>

        {/* Directory Footer Note */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border/60 text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
          <span>Engineered with GSAP Kinetic Directional Shutter</span>
          <span>Hover rows from top or bottom to trigger momentum</span>
        </div>
      </div>

      {/* Synchronized Floating Corner Media Aperture */}
      <CornerMediaPreview
        activeSrc={activeMedia?.src}
        activeAlt={activeMedia?.alt}
        width={previewWidth}
      />
    </section>
  );
}

export default ListAwardsShutter;
