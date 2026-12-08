import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import categoriesJson from "@/registry/categories.json";
import { getAllVaultCategories } from "@/registry";
import type { VaultCategoryMeta } from "@/registry/schema";

const CATEGORIES_FILE_PATH = path.join(process.cwd(), "src", "registry", "categories.json");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/**
 * Helper to slugify a category label
 */
function slugifyCategory(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Helper to get fresh merged categories from disk and registry
 */
async function getFreshCategories(): Promise<VaultCategoryMeta[]> {
  let diskCategories: any[] = [];
  try {
    const raw = await fs.readFile(CATEGORIES_FILE_PATH, "utf8");
    diskCategories = JSON.parse(raw);
  } catch {
    diskCategories = [...categoriesJson];
  }

  const staticCategories = getAllVaultCategories();
  const map = new Map<string, VaultCategoryMeta>();

  for (const c of staticCategories) {
    map.set(c.slug, c);
  }

  for (const c of diskCategories) {
    if (!map.has(c.slug)) {
      map.set(c.slug, {
        id: c.slug,
        slug: c.slug,
        label: c.label,
        icon: c.icon || "Sparkles",
        group: c.group || "primitives",
        description: c.description || "",
        count: 0,
        hasPro: false,
      });
    } else {
      // Keep disk label / icon / group updated
      const existing = map.get(c.slug)!;
      existing.label = c.label || existing.label;
      existing.icon = c.icon || existing.icon;
      existing.group = c.group || existing.group;
      if (c.description) existing.description = c.description;
    }
  }

  return Array.from(map.values());
}

/**
 * GET /api/rea/categories
 * Returns all dynamic categories with live item counts and pro flags
 */
export async function GET() {
  try {
    const categories = await getFreshCategories();
    return NextResponse.json(
      { success: true, count: categories.length, categories },
      { headers: CORS_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load categories" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

/**
 * POST /api/rea/categories
 * Creates or appends a new category to src/registry/categories.json
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { label, slug, group = "primitives", icon = "Sparkles", description = "" } = body;

    if (!label || typeof label !== "string" || !label.trim()) {
      return NextResponse.json(
        { success: false, error: "Category label is required" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const cleanLabel = label.trim();
    const cleanSlug = (slug ? slug.trim() : slugifyCategory(cleanLabel))
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/(^-|-$)/g, "");

    // Read current categories file directly from disk
    let currentCategories: any[] = [];
    try {
      const raw = await fs.readFile(CATEGORIES_FILE_PATH, "utf8");
      currentCategories = JSON.parse(raw);
    } catch {
      currentCategories = [...categoriesJson];
    }

    // Check if category already exists
    const existingIndex = currentCategories.findIndex(
      (c) => c.slug === cleanSlug || c.label.toLowerCase() === cleanLabel.toLowerCase()
    );

    let categoryEntry: any;

    if (existingIndex !== -1) {
      categoryEntry = currentCategories[existingIndex];
    } else {
      categoryEntry = {
        slug: cleanSlug,
        label: cleanLabel,
        icon: icon || "Sparkles",
        group: group || "primitives",
        description: description || `Curated ${cleanLabel} components and resources.`,
      };

      currentCategories.push(categoryEntry);

      // Persist to disk
      await fs.writeFile(
        CATEGORIES_FILE_PATH,
        JSON.stringify(currentCategories, null, 2),
        "utf8"
      );
    }

    const updatedCategories = await getFreshCategories();

    return NextResponse.json(
      {
        success: true,
        created: existingIndex === -1,
        category: categoryEntry,
        categories: updatedCategories,
      },
      { headers: CORS_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create category" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
