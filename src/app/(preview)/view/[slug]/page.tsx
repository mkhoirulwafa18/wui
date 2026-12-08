import { notFound } from "next/navigation";
import { getRegistryItem } from "@/registry";
import { ViewRenderer } from "./view-renderer";
import type { WuiTheme } from "@/registry/schema";

interface ViewPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{
    theme?: string;
    zoom?: string;
    display?: string;
    displayMode?: string;
    mode?: string;
    trigger?: string;
    lenis?: string;
    [key: string]: string | string[] | undefined;
  }>;
}

export default async function ViewPage({ params, searchParams }: ViewPageProps) {
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const item = getRegistryItem(slug);

  if (!item) {
    notFound();
  }

  const activeTheme: WuiTheme =
    (resolvedSearchParams.theme as WuiTheme) || item.defaultTheme || "obsidian";

  const zoomParam = resolvedSearchParams.zoom
    ? parseFloat(resolvedSearchParams.zoom as string)
    : undefined;

  const displayParam = (
    resolvedSearchParams.display === "applied" ||
    resolvedSearchParams.mode === "applied" ||
    resolvedSearchParams.displayMode === "applied"
      ? "applied"
      : "primitive"
  ) as "primitive" | "applied";

  // Forward query parameters to initialProps for live playground controls
  const initialProps: Record<string, unknown> = {};
  if (resolvedSearchParams.trigger) {
    initialProps.trigger = resolvedSearchParams.trigger;
  }

  // Also forward any query param that matches item controls
  if (item.controls) {
    for (const [key, ctrl] of Object.entries(item.controls)) {
      const paramVal = resolvedSearchParams[key];
      if (paramVal !== undefined && typeof paramVal === "string") {
        if (ctrl.type === "slider") {
          const num = parseFloat(paramVal);
          if (!isNaN(num)) initialProps[key] = num;
        } else if (ctrl.type === "boolean") {
          initialProps[key] = paramVal === "true" || paramVal === "1";
        } else {
          initialProps[key] = paramVal;
        }
      }
    }
  }

  const initialLenis =
    resolvedSearchParams.lenis === "0" || resolvedSearchParams.lenis === "false"
      ? false
      : true;

  return (
    <ViewRenderer
      slug={slug}
      initialTheme={activeTheme}
      initialZoom={zoomParam}
      initialProps={initialProps}
      initialDisplayMode={displayParam}
      initialLenis={initialLenis}
    />
  );
}
