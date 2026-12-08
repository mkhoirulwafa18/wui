"use client";

import React, { useState } from "react";
import { SectionViewport } from "@/components/shell/section-viewport";
import { Button } from "@/components/ui/button";
import { ArrowDown, Check } from "lucide-react";
import type {
  SectionCategory,
  SectionTier,
  AnimationEngine,
  ComplexityLevel,
  WuiTheme,
  ItemType,
  VaultControlDef,
} from "@/registry/schema";
import type { CodeViewerFile } from "@/components/shell/code-viewer";

export interface SectionCatalogItem {
  item: {
    name: string;
    title: string;
    category: SectionCategory;
    tier: SectionTier;
    engines: AnimationEngine[];
    level?: ComplexityLevel;
    defaultTheme?: WuiTheme;
    itemType?: ItemType;
    defaultZoom?: 1 | 1.25 | 1.5;
    controls?: Record<string, VaultControlDef>;
  };
  files: CodeViewerFile[];
  categoryIndex: string;
}

interface SectionCatalogViewProps {
  sections: SectionCatalogItem[];
  initialCount?: number;
}

export function SectionCatalogView({ sections, initialCount = 6 }: SectionCatalogViewProps) {
  const [showAll, setShowAll] = useState(false);

  const visibleSections = showAll ? sections : sections.slice(0, initialCount);
  const remainingCount = Math.max(0, sections.length - initialCount);

  return (
    <div className="space-y-16">
      {visibleSections.map(({ item, files, categoryIndex }, index) => (
        <SectionViewport
          key={item.name}
          priority={index < 2}
          slug={item.name}
          title={item.title}
          category={item.category}
          categoryIndex={categoryIndex}
          tier={item.tier}
          engines={item.engines}
          level={item.level}
          defaultTheme={item.defaultTheme}
          itemType={item.itemType}
          defaultZoom={item.defaultZoom}
          controls={item.controls}
          files={files}
          cliCommand={`npx shadcn add @wui/${item.name}`}
          defaultHeight={
            item.name === "pricing-editorial"
              ? "780px"
              : item.name === "testimonials-editorial"
              ? "760px"
              : "680px"
          }
        />
      ))}

      {/* Show All / Load More Button */}
      {!showAll && remainingCount > 0 && (
        <div className="flex flex-col items-center justify-center pt-8 pb-4">
          <Button
            size="lg"
            variant="outline"
            onClick={() => setShowAll(true)}
            className="h-12 px-8 gap-2.5 font-mono text-xs font-semibold rounded-full border-border/80 bg-card/60 backdrop-blur-md hover:border-primary/80 hover:bg-muted transition-all cursor-pointer shadow-lg shadow-black/20"
          >
            <span>Show All Blocks / Load More (+{remainingCount} sections)</span>
            <ArrowDown className="h-4 w-4 text-primary" />
          </Button>
          <span className="mt-2 text-[11px] font-mono text-muted-foreground">
            Displaying {initialCount} of {sections.length} curated section blocks
          </span>
        </div>
      )}

      {showAll && remainingCount > 0 && (
        <div className="flex items-center justify-center gap-2 pt-6 text-xs font-mono text-muted-foreground">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>All {sections.length} section blocks loaded with Sliding-Window WebGL/GSAP virtualization.</span>
        </div>
      )}
    </div>
  );
}
