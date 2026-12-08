import Link from "next/link";
import { notFound } from "next/navigation";
import { registry, getRegistryItemsByCategory, getAllCategories } from "@/registry";
import { SectionShowcaseGrid, type ShowcaseItem } from "@/components/shell/section-showcase-grid";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Box } from "lucide-react";
import type { SectionCategory } from "@/registry/schema";
import type { Metadata } from "next";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return getAllCategories().map((category) => ({ category }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  return {
    title: `${category.toUpperCase()} Sections — WUI Warm Editorial Gallery`,
    description: `High-craft ${category} sections powered by Tailwind CSS v4, Motion, GSAP, and Three.js.`,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const validCategories = getAllCategories();

  if (!validCategories.includes(category as SectionCategory)) {
    notFound();
  }

  const items = getRegistryItemsByCategory(category as SectionCategory);

  const showcaseItems: ShowcaseItem[] = items.map((item) => ({
    name: item.name,
    title: item.title,
    description: item.description,
    category: item.category,
    tier: item.tier,
    engines: item.engines,
    level: item.level,
    defaultTheme: item.defaultTheme,
    featuredSpan: item.featuredSpan || "half",
    previewVideo: `/previews/${item.name}/preview.webm`,
    previewPoster: `/previews/${item.name}/poster.webp`,
  }));

  return (
    <div className="relative flex flex-col min-h-screen bg-[#F6F3EC] text-[#141311]">
      {/* Precision hairline grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(20,19,17,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(20,19,17,0.035)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-12 w-full space-y-10">
        {/* Top Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#DCD6C8] pb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-7 px-2 text-xs font-mono text-[#524E48] hover:text-[#141311] cursor-pointer -ml-2"
              >
                <Link href="/#catalog">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" /> All Sections
                </Link>
              </Button>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#141311] uppercase font-mono">
              Category: {category}
            </h1>
            <p className="text-xs text-[#524E48] mt-1">
              Showing {items.length} section {items.length === 1 ? "block" : "blocks"} with instant 60fps auto-looping video showcase.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 px-3 text-xs font-mono border-[#D5CFC2] bg-white text-[#141311] rounded-full"
            >
              <Link href="/r/index.json" target="_blank">
                <Box className="h-3.5 w-3.5 mr-1 text-[#524E48]" />
                /r/index.json
              </Link>
            </Button>
          </div>
        </div>

        {/* 2-Column Cinema Video Showcase Grid */}
        <SectionShowcaseGrid
          items={showcaseItems}
          initialCategory={category}
        />
      </div>
    </div>
  );
}
