"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

export interface ProjectItem {
  id: number | string;
  title: string;
  category?: string;
  year: string;
  image: string;
}

export interface Capture1794040871428Props {
  eyebrow?: string;
  headline?: string;
  projects?: ProjectItem[];
  zoomDuration?: number;
  initialScale?: number;
  className?: string;
}

const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 1,
    title: "Silence",
    category: "Spatial Architecture",
    year: "2021",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 2,
    title: "Resonance",
    category: "Acoustic Pavilions",
    year: "2022",
    image:
      "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 3,
    title: "Essence",
    category: "Monolithic Forms",
    year: "2022",
    image:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 4,
    title: "Void",
    category: "Subterranean Art",
    year: "2023",
    image:
      "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 5,
    title: "Presence",
    category: "Brutalist Concrete",
    year: "2023",
    image:
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 6,
    title: "Flow",
    category: "Fluid Dynamics",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1614741118887-7a4ee193a5fa?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 7,
    title: "Clarity",
    category: "Optical Glass",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1633167606207-d840b5070fc2?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 8,
    title: "Breath",
    category: "Atmospheric Space",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 9,
    title: "Stillness",
    category: "Sculptural Geometry",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1800&q=85",
  },
  {
    id: 10,
    title: "Surrender",
    category: "Infinite Horizon",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1800&q=85",
  },
];

/**
 * ListExclusionZoom / ExclusionZoomList01
 * 
 * 1:1 Exact Twin extracted from capture-1794040871428.
 * Features full-bleed dynamic image backdrop with scale-zoom settling (scale 1.18 -> 1.0),
 * inverted exclusion fill curtains, and responsive typography.
 */
export function ListExclusionZoom({
  eyebrow = "SELECTED WORKS // 2021 — 2025",
  headline = "Archival Index",
  projects = DEFAULT_PROJECTS,
  zoomDuration = 0.8,
  initialScale = 1.18,
  className = "",
}: Capture1794040871428Props) {
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [isZooming, setIsZooming] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const zoomTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setMounted(true);
    // Preload images in memory for instant display
    projects.forEach((p) => {
      const img = new Image();
      img.src = p.image;
    });
  }, [projects]);

  const handleMouseEnterItem = (imageUrl: string) => {
    if (zoomTimerRef.current) {
      clearTimeout(zoomTimerRef.current);
    }

    // Reset zoom state to trigger scale settling
    setIsZooming(false);
    setActiveImage(imageUrl);

    // Double-rAF cycle to trigger smooth CSS transition
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsZooming(true);
      });
    });
  };

  const handleMouseLeaveList = () => {
    if (zoomTimerRef.current) {
      clearTimeout(zoomTimerRef.current);
    }
    // Smoothly fade out the active image
    zoomTimerRef.current = setTimeout(() => {
      setActiveImage(null);
      setIsZooming(false);
    }, 150);
  };

  return (
    <section
      ref={containerRef}
      onMouseLeave={handleMouseLeaveList}
      className={`relative min-h-[760px] w-full flex flex-col justify-between py-16 px-6 sm:px-12 lg:px-20 bg-background text-foreground overflow-hidden select-none transition-colors duration-300 ${className}`}
    >
      {/* ===================================================================== */}
      {/* 1. FULL-BLEED DYNAMIC IMAGE BACKDROP (WITH CSS SCALE SETTLING) */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {activeImage && (
          <div
            key={activeImage}
            style={{
              backgroundImage: `url(${activeImage})`,
              backgroundPosition: "center center",
              backgroundSize: "cover",
              transform: isZooming ? "scale(1.0)" : `scale(${initialScale})`,
              transition: `transform ${zoomDuration}s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.4s ease`,
              opacity: isZooming ? 1 : 0,
            }}
            className="absolute inset-0 w-full h-full will-change-transform"
          />
        )}

        {/* Ambient Darkened Scrim to preserve high-contrast text legibility */}
        <div
          style={{
            opacity: activeImage ? 0.72 : 0,
            transition: "opacity 0.4s ease",
          }}
          className="absolute inset-0 bg-background/80 pointer-events-none"
        />

        {/* Subtle Analog Grain Filter Overlay */}
        <div
          style={{
            backgroundImage:
              "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
          className="absolute inset-0 opacity-40 pointer-events-none"
        />
      </div>

      {/* ===================================================================== */}
      {/* 2. TOP EDITORIAL HUD BAR */}
      {/* ===================================================================== */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-border/30">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-foreground animate-pulse" />
            <span>{eyebrow}</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-serif tracking-tight text-foreground font-light">
            {headline}
          </h2>
        </div>

        <div className="text-xs font-mono text-muted-foreground flex items-center gap-3 self-start sm:self-auto">
          <span>{projects.length} CURATED SPECIMENS</span>
          <span className="opacity-40">•</span>
          <span>HOVER TO ENGAGE</span>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 3. INTERACTIVE PROJECT ITEMS LIST (WITH EXCLUSION CURTAIN FILLS) */}
      {/* ===================================================================== */}
      <main className="relative z-10 w-full max-w-5xl mx-auto my-auto py-8">
        <div className="flex flex-col">
          {projects.map((project, idx) => (
            <div
              key={project.id}
              onMouseEnter={() => handleMouseEnterItem(project.image)}
              style={{
                animationDelay: `${idx * 50}ms`,
                transitionDelay: `${idx * 40}ms`,
              }}
              className="group relative flex items-center justify-between py-4.5 sm:py-5.5 px-3 sm:px-5 border-b border-border/20 cursor-pointer overflow-hidden transition-all duration-300"
            >
              {/* Inverted Exclusion Slide-Up Fill Curtain */}
              <div
                style={{
                  transition:
                    "height 0.24s cubic-bezier(0.445, 0.05, 0.55, 0.95), opacity 0.2s ease",
                }}
                className="absolute inset-x-0 bottom-0 h-0 group-hover:h-full bg-foreground z-1 pointer-events-none"
              />

              {/* Left Column: Index & Project Title */}
              <div className="relative z-10 flex items-center gap-4 sm:gap-8 mix-blend-exclusion select-none">
                <span className="font-mono text-xs text-muted-foreground group-hover:text-foreground transition-colors font-medium">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="font-clash text-xl sm:text-3xl lg:text-4xl font-normal tracking-tight uppercase text-foreground group-hover:translate-x-1 transition-transform duration-300">
                  {project.title}
                </h3>
              </div>

              {/* Right Column: Metadata & Year Tag */}
              <div className="relative z-10 flex items-center gap-4 sm:gap-8 mix-blend-exclusion select-none">
                {project.category && (
                  <span className="hidden md:inline font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    {project.category}
                  </span>
                )}
                <span className="font-mono text-base sm:text-2xl font-medium tracking-tight text-foreground">
                  {project.year}
                </span>
                <ArrowUpRight className="w-4 h-4 sm:w-5 sm:h-5 text-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200" />
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* ===================================================================== */}
      {/* 4. BOTTOM ARCHITECTURAL HUD FOOTER */}
      {/* ===================================================================== */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-border/30 text-[10px] font-mono text-muted-foreground">
        <div className="flex items-center gap-2">
          <span>LAT // 45.392° N</span>
          <span>•</span>
          <span>SCALE 1:1</span>
          <span>•</span>
          <span>APERTURE ZOOM</span>
        </div>
        <div className="flex items-center gap-1.5 uppercase">
          <Sparkles className="w-3 h-3 text-foreground" />
          <span>MIX-BLEND EXCLUSION ENGINE // ZERO-JS PURE CSS</span>
        </div>
      </footer>
    </section>
  );
}

export default ListExclusionZoom;
