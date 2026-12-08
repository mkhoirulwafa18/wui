"use client";

import React from "react";
import Link from "next/link";
import { HeroVinylShowcase } from "@/registry/sections/heroes/hero-vinyl-showcase";
import { PricingEditorial } from "@/registry/sections/pricing/pricing-editorial";
import { TestimonialsEditorial } from "@/registry/sections/testimonials/testimonials-editorial";
import { FooterPixelMosaic } from "@/registry/sections/footers/footer-pixel-mosaic";
import { Sparkles, Sliders, ArrowUpRight, Monitor, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TemplateCreativeStudioProps {
  theme?: "obsidian" | "cream" | "alabaster" | "stone" | "cobalt";
  displayMode?: "primitive" | "applied";
  className?: string;
}

export type TemplateCreativeStudio01Props = TemplateCreativeStudioProps;

/**
 * TemplateCreativeStudio
 * 
 * Flagship Full-Page Creative Studio Landing Template.
 * Composed of production Awwwards blocks:
 * 1. Atelier Studio Nav
 * 2. Vinyl Disc Hero (Three.js 4-light studio rig & archival vinyl carousel)
 * 3. Stacked Card Bento (Multi-depth kinetic card deck)
 * 4. Editorial Testimonials (Typographic client praise with interactive tabs)
 * 5. Pixel Mosaic Footer (Atelier North kinetic pixel mosaic & rollup links)
 */
export function TemplateCreativeStudio({
  theme = "obsidian",
  className = "",
}: TemplateCreativeStudioProps) {
  return (
    <div className={`relative min-h-screen w-full bg-background text-foreground flex flex-col ${className}`}>
      {/* 1. Atelier Studio Nav */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/60 font-mono text-xs font-bold">
              W
            </div>
            <span className="font-semibold tracking-tight text-sm text-foreground font-mono">
              ATELIER STUDIO
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <a href="#about" className="hover:text-foreground transition-colors">Exhibition</a>
            <a href="#features" className="hover:text-foreground transition-colors">Specimen</a>
            <a href="#contact" className="hover:text-foreground transition-colors">Contact</a>
          </nav>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest border border-border bg-muted/50 text-muted-foreground">
              [ 2026 ARCHIVE ]
            </span>
          </div>
        </div>
      </header>

      {/* 2. Three.js Vinyl Hero */}
      <main className="flex-1 w-full flex flex-col">
        <HeroVinylShowcase />

        {/* 3. Pricing Matrix */}
        <section className="relative z-10 w-full py-12">
          <PricingEditorial />
        </section>

        {/* 4. Editorial Testimonials */}
        <section className="relative z-10 w-full py-12">
          <TestimonialsEditorial />
        </section>

        {/* 5. Pixel Mosaic Kinetic Footer */}
        <FooterPixelMosaic />
      </main>
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 */
export function TemplateCreativeStudioDemo(props: TemplateCreativeStudio01Props) {
  return (
    <div className="relative w-full min-h-screen bg-background text-foreground flex flex-col">
      {/* Floating Template Meta Bar */}
      <div className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-md border-b border-border px-4 py-2 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-bold uppercase tracking-wider text-primary">
            [ FULL-PAGE TEMPLATE ]
          </span>
          <span className="text-muted-foreground hidden sm:inline">
            // AWWWARDS CREATIVE STUDIO FLAGSHIP
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-7 text-[11px] font-mono gap-1.5"
          >
            <Link href="/studio">
              <Sliders className="h-3 w-3 text-purple-400" />
              <span>Customize in Studio</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </Button>
        </div>
      </div>

      <TemplateCreativeStudio {...props} />
    </div>
  );
}

export default TemplateCreativeStudioDemo;
