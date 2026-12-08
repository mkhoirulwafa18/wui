"use client";

import React, { useMemo, useState } from "react";
import {
  ShoppingBag,
  Eye,
  Heart,
  SlidersHorizontal,
  X,
  Plus,
  Minus,
  Check,
  Search,
} from "lucide-react";

export interface EditorialShopProduct {
  id: number;
  title: string;
  category: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  color: string;
  inStock: boolean;
  image: string;
  description: string;
}

export interface ShopEditorialCatalogProps {
  brandName?: string;
  showChrome?: boolean;
  defaultCategory?: string;
  className?: string;
}

const SHOP_PRODUCTS: EditorialShopProduct[] = [
  {
    id: 1,
    title: "Weekender Soda Runner",
    category: "Footwear",
    price: 248,
    badge: "New",
    color: "Obsidian",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    description:
      "Sculpted lightweight mesh upper paired with dual-density cushioned sole for architectural daily mileage.",
  },
  {
    id: 2,
    title: "Atelier Ceramic Vessel",
    category: "Objects",
    price: 135,
    color: "Chalk",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=85",
    description:
      "Hand-thrown stoneware pitcher finished in a tactile matte mineral glaze.",
  },
  {
    id: 3,
    title: "Monolith Lounge Chair",
    category: "Furniture",
    price: 680,
    originalPrice: 790,
    badge: "Sale",
    color: "Walnut",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85",
    description:
      "Low-slung solid timber silhouette upholstered in raw Belgian bouclé.",
  },
  {
    id: 4,
    title: "Nocturne Field Jacket",
    category: "Apparel",
    price: 340,
    color: "Obsidian",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85",
    description:
      "Structured weatherproof cotton twill tailored with concealed placket snaps.",
  },
  {
    id: 5,
    title: "Solstice Glass Lamp",
    category: "Lighting",
    price: 295,
    badge: "Limited",
    color: "Amber",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
    description:
      "Mouth-blown opal diffuser casting a warm architectural glow across dark timber surfaces.",
  },
  {
    id: 6,
    title: "Forma Leather Tote",
    category: "Accessories",
    price: 420,
    color: "Sand",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
    description:
      "Full-grain vegetable-tanned carryall with raw burnished edges and brushed brass hardware.",
  },
  {
    id: 7,
    title: "Vesper Studio Headphones",
    category: "Objects",
    price: 390,
    color: "Obsidian",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
    description:
      "Precision milled aluminum earcups engineered for studio-grade acoustic neutrality.",
  },
  {
    id: 8,
    title: "Nordic Linen Overshirt",
    category: "Apparel",
    price: 185,
    originalPrice: 225,
    badge: "Sale",
    color: "Chalk",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85",
    description:
      "Heavyweight stone-washed flax woven for effortless drape across seasons.",
  },
  {
    id: 9,
    title: "Kinetik Chronograph",
    category: "Accessories",
    price: 540,
    color: "Obsidian",
    inStock: true,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
    description:
      "Minimalist brushed steel case with domed sapphire crystal and matte dial indices.",
  },
];

const CATEGORIES = ["All", "Footwear", "Apparel", "Objects", "Furniture", "Lighting", "Accessories"];
const COLOR_FILTERS = [
  { name: "All", swatch: "linear-gradient(135deg,#1e1e1e 50%,#e4e4e7 50%)" },
  { name: "Obsidian", swatch: "#18181b" },
  { name: "Chalk", swatch: "#f4f4f0" },
  { name: "Walnut", swatch: "#6b4423" },
  { name: "Sand", swatch: "#c8b398" },
  { name: "Amber", swatch: "#d97706" },
];

/**
 * ShopEditorialCatalog
 *
 * Full editorial storefront crafted for WUI editorial `/shop` (`ShopMain` + `ShopArea` + `ShopItem`):
 * - Optional customizable top storefront navbar & minimal footer via `showChrome` prop.
 * - Editorial breadcrumb header, left filter sidebar (Categories, Price ceiling, Color swatches, Search),
 *   result count & sort selector, 3-column responsive grid of interactive product cards.
 * - Working Quick-View modal, Wishlist hearts, and live slide-over Shopping Bag drawer!
 */
export function ShopEditorialCatalog({
  brandName = "WUI.",
  showChrome = true,
  defaultCategory = "All",
  className = "",
}: ShopEditorialCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState(defaultCategory);
  const [selectedColor, setSelectedColor] = useState("All");
  const [maxPrice, setMaxPrice] = useState(800);
  const [sortBy, setSortBy] = useState<"default" | "low-high" | "high-low" | "sale">("default");
  const [searchQuery, setSearchQuery] = useState("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [wishlist, setWishlist] = useState<number[]>([2, 5]);
  const [cart, setCart] = useState<{ product: EditorialShopProduct; qty: number }[]>([
    { product: SHOP_PRODUCTS[0], qty: 1 },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickView, setQuickView] = useState<EditorialShopProduct | null>(null);
  const [addedId, setAddedId] = useState<number | null>(null);

  const filteredProducts = useMemo(() => {
    let list = SHOP_PRODUCTS.filter((p) => {
      if (selectedCategory !== "All" && p.category !== selectedCategory) return false;
      if (selectedColor !== "All" && p.color !== selectedColor) return false;
      if (p.price > maxPrice) return false;
      if (
        searchQuery.trim() &&
        !`${p.title} ${p.category}`.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      if (sortBy === "sale" && !p.originalPrice) return false;
      return true;
    });

    if (sortBy === "low-high") list = [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "high-low") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [selectedCategory, selectedColor, maxPrice, sortBy, searchQuery]);

  const toggleWishlist = (id: number) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addToCart = (product: EditorialShopProduct) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1100);
  };

  const updateCartQty = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const cartSubtotal = cart.reduce((acc, c) => acc + c.product.price * c.qty, 0);

  return (
    <div
      className={`lk-shop-root relative w-full min-h-screen flex flex-col transition-colors duration-300 ${className}`}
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
        .lk-shop-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-surface: #f5f5f4;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(30, 30, 30, 0.12);
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-shop-root {
          --lk-bg: #09090b;
          --lk-surface: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-shop-root {
          --lk-bg: #ffffff;
          --lk-surface: #f4f4f5;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-shop-root {
          --lk-bg: #f7f4ef;
          --lk-surface: #ede8df;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-shop-root {
          --lk-bg: #1c1917;
          --lk-surface: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-shop-root {
          --lk-bg: #071324;
          --lk-surface: #0d213f;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }
      `}</style>

      {/* Optional Minimal Storefront Header */}
      {showChrome && (
        <header
          className="sticky top-0 z-40 border-b backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--lk-bg) 90%, transparent)",
            borderColor: "var(--lk-border)",
          }}
        >
          <div className="max-w-[1680px] mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
            <a
              href="#shop"
              onClick={(e) => e.preventDefault()}
              className="text-2xl font-extrabold tracking-tighter uppercase"
            >
              {brandName}
            </a>

            <nav className="hidden md:flex items-center gap-8 text-xs font-semibold uppercase tracking-[0.16em]">
              {["Collection", "New Arrivals", "Objects", "Journal"].map((link) => (
                <a
                  key={link}
                  href={`#${link.toLowerCase()}`}
                  onClick={(e) => e.preventDefault()}
                  className="hover:opacity-65 transition-opacity"
                >
                  {link}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-2 px-4 py-2 border text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Bag ({cartCount})</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Editorial Breadcrumb Header */}
      <section className="pt-16 sm:pt-24 pb-12 sm:pb-16 text-center px-5">
        <h1
          className="text-5xl sm:text-6xl lg:text-7xl font-normal tracking-tight mb-4"
          style={{ fontFamily: "'Marcellus', Georgia, serif" }}
        >
          Shop Grid
        </h1>
        <div
          className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.2em]"
          style={{ color: "var(--lk-muted)" }}
        >
          <span>Home</span>
          <span>/</span>
          <span style={{ color: "var(--lk-fg)" }}>Shop Grid</span>
        </div>
      </section>

      {/* Main Shop Area */}
      <main className="flex-1 max-w-[1680px] w-full mx-auto px-5 sm:px-8 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Filter Sidebar */}
          <aside
            className={`lg:col-span-3 xl:col-span-2 space-y-9 ${
              showMobileFilters ? "block" : "hidden lg:block"
            }`}
          >
            {/* Search */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] mb-4">Search</h3>
              <div
                className="flex items-center border px-3 h-11"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <Search className="w-4 h-4 opacity-50 mr-2 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find pieces..."
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* Categories */}
            <div>
              <h3
                className="text-xs font-bold uppercase tracking-[0.18em] pb-3 mb-4 border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                Categories
              </h3>
              <ul className="space-y-2.5 text-sm">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <li key={cat}>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`w-full flex items-center justify-between text-left cursor-pointer transition-all ${
                          active ? "font-bold pl-2" : "opacity-70 hover:opacity-100"
                        }`}
                      >
                        <span>{cat}</span>
                        <span className="text-xs font-mono opacity-60">
                          {cat === "All"
                            ? SHOP_PRODUCTS.length
                            : SHOP_PRODUCTS.filter((p) => p.category === cat).length}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Price Ceiling */}
            <div>
              <div
                className="flex items-center justify-between pb-3 mb-4 border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <h3 className="text-xs font-bold uppercase tracking-[0.18em]">Price</h3>
                <span className="text-xs font-mono">Up to ${maxPrice}</span>
              </div>
              <input
                type="range"
                min={100}
                max={800}
                step={20}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-current cursor-pointer"
              />
            </div>

            {/* Color Filter */}
            <div>
              <h3
                className="text-xs font-bold uppercase tracking-[0.18em] pb-3 mb-4 border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                Colorway
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {COLOR_FILTERS.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                      className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                        active ? "scale-110 ring-2 ring-current ring-offset-2" : "opacity-80 hover:opacity-100"
                      }`}
                      style={{
                        background: c.swatch,
                        borderColor: "var(--lk-border)",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main Product Grid */}
          <div className="lg:col-span-9 xl:col-span-10">
            {/* Top Utility Bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-10 border-b"
              style={{ borderColor: "var(--lk-border)" }}
            >
              <p className="text-sm" style={{ color: "var(--lk-muted)" }}>
                Showing <strong style={{ color: "var(--lk-fg)" }}>{filteredProducts.length}</strong>{" "}
                of {SHOP_PRODUCTS.length} curated pieces
              </p>

              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort products"
                  className="h-11 px-4 border text-xs font-semibold uppercase tracking-wider bg-transparent cursor-pointer outline-none"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  <option value="default" className="text-black">
                    Default Sorting
                  </option>
                  <option value="low-high" className="text-black">
                    Price: Low to High
                  </option>
                  <option value="high-low" className="text-black">
                    Price: High to Low
                  </option>
                  <option value="sale" className="text-black">
                    On Sale
                  </option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowMobileFilters((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-2 h-11 px-4 text-xs font-semibold uppercase tracking-widest cursor-pointer"
                  style={{
                    backgroundColor: "var(--lk-invert-bg)",
                    color: "var(--lk-invert-fg)",
                  }}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter</span>
                </button>
              </div>
            </div>

            {/* 3-Column Editorial Product Grid */}
            {filteredProducts.length === 0 ? (
              <div
                className="py-24 text-center border"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <p className="text-lg mb-4">No pieces match the active filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSelectedColor("All");
                    setMaxPrice(800);
                    setSearchQuery("");
                    setSortBy("default");
                  }}
                  className="px-6 py-2.5 text-xs font-semibold uppercase tracking-widest cursor-pointer"
                  style={{
                    backgroundColor: "var(--lk-invert-bg)",
                    color: "var(--lk-invert-fg)",
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-7 gap-y-12">
                {filteredProducts.map((product) => {
                  const isWished = wishlist.includes(product.id);
                  const isAdded = addedId === product.id;

                  return (
                    <article key={product.id} className="group relative">
                      {/* Image Container */}
                      <div
                        className="relative aspect-[4/4.8] overflow-hidden mb-5"
                        style={{ backgroundColor: "var(--lk-surface)" }}
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />

                        {/* Badge */}
                        {product.badge && (
                          <span
                            className="absolute top-4 left-4 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
                            style={{
                              backgroundColor: "var(--lk-invert-bg)",
                              color: "var(--lk-invert-fg)",
                            }}
                          >
                            {product.badge}
                          </span>
                        )}

                        {/* Right Rail Action Icons (Slide in on hover) */}
                        <div className="absolute top-4 right-4 flex flex-col gap-2 translate-x-12 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => addToCart(product)}
                            title="Add to Cart"
                            className="w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
                            style={{
                              backgroundColor: "var(--lk-bg)",
                              color: "var(--lk-fg)",
                            }}
                          >
                            {isAdded ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <ShoppingBag className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickView(product)}
                            title="Quick View"
                            className="w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
                            style={{
                              backgroundColor: "var(--lk-bg)",
                              color: "var(--lk-fg)",
                            }}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            title="Wishlist"
                            className="w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
                            style={{
                              backgroundColor: "var(--lk-bg)",
                              color: isWished ? "#e11d48" : "var(--lk-fg)",
                            }}
                          >
                            <Heart className={`w-4 h-4 ${isWished ? "fill-current" : ""}`} />
                          </button>
                        </div>

                        {/* Gliding Bottom Full-Width "Shop Now" Bar */}
                        <div className="absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0">
                          <button
                            type="button"
                            onClick={() => addToCart(product)}
                            className="w-full h-12 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer transition-opacity hover:opacity-90"
                            style={{
                              fontFamily: "'Marcellus', Georgia, serif",
                              backgroundColor: "var(--lk-invert-bg)",
                              color: "var(--lk-invert-fg)",
                            }}
                          >
                            {isAdded ? "Added to Bag" : "Shop Now"}
                          </button>
                        </div>
                      </div>

                      {/* Metadata Row */}
                      <div className="flex items-end justify-between gap-4">
                        <div>
                          <span
                            className="block text-[11px] uppercase tracking-[0.18em] mb-1"
                            style={{ color: "var(--lk-muted)" }}
                          >
                            {product.category}
                          </span>
                          <h4
                            className="text-lg sm:text-xl font-normal leading-snug"
                            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                          >
                            <button
                              type="button"
                              onClick={() => setQuickView(product)}
                              className="text-left cursor-pointer hover:opacity-70 transition-opacity"
                            >
                              {product.title}
                            </button>
                          </h4>
                        </div>
                        <div className="text-right shrink-0">
                          {product.originalPrice && (
                            <span
                              className="block text-xs line-through opacity-50"
                              style={{ color: "var(--lk-muted)" }}
                            >
                              ${product.originalPrice}
                            </span>
                          )}
                          <span className="text-base font-semibold tabular-nums">
                            ${product.price}.00
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Optional Minimal Storefront Footer */}
      {showChrome && (
        <footer
          className="border-t py-10 px-5 sm:px-8"
          style={{ borderColor: "var(--lk-border)" }}
        >
          <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs uppercase tracking-[0.16em]">
            <span className="font-extrabold text-base tracking-tighter">{brandName}</span>
            <p style={{ color: "var(--lk-muted)" }}>
              © {new Date().getFullYear()} Studio Storefront. All rights reserved.
            </p>
          </div>
        </footer>
      )}

      {/* Quick View Modal */}
      {quickView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setQuickView(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl grid grid-cols-1 sm:grid-cols-12 overflow-hidden border shadow-2xl"
            style={{
              backgroundColor: "var(--lk-bg)",
              borderColor: "var(--lk-border)",
            }}
          >
            <button
              type="button"
              onClick={() => setQuickView(null)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center border cursor-pointer"
              style={{
                backgroundColor: "var(--lk-bg)",
                borderColor: "var(--lk-border)",
              }}
            >
              <X className="w-4 h-4" />
            </button>
            <div className="sm:col-span-6 aspect-[4/4.5] sm:aspect-auto">
              <img
                src={quickView.image}
                alt={quickView.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-6 p-7 sm:p-9 flex flex-col justify-between gap-6">
              <div>
                <span
                  className="text-xs uppercase tracking-[0.18em]"
                  style={{ color: "var(--lk-muted)" }}
                >
                  {quickView.category} · {quickView.color}
                </span>
                <h3
                  className="mt-2 text-3xl font-normal"
                  style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                >
                  {quickView.title}
                </h3>
                <p className="mt-3 text-xl font-semibold">${quickView.price}.00</p>
                <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--lk-muted)" }}>
                  {quickView.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  addToCart(quickView);
                  setQuickView(null);
                  setCartOpen(true);
                }}
                className="w-full h-12 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                style={{
                  backgroundColor: "var(--lk-invert-bg)",
                  color: "var(--lk-invert-fg)",
                }}
              >
                Add To Bag
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Mini Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setCartOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="w-full max-w-md h-full flex flex-col justify-between p-7 shadow-2xl border-l"
            style={{
              backgroundColor: "var(--lk-bg)",
              borderColor: "var(--lk-border)",
            }}
          >
            <div>
              <div
                className="flex items-center justify-between pb-5 mb-6 border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <h3 className="text-lg font-bold uppercase tracking-wider">
                  Shopping Bag ({cartCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Close bag"
                  className="p-1.5 cursor-pointer hover:rotate-90 transition-transform"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="py-12 text-center text-sm" style={{ color: "var(--lk-muted)" }}>
                  Your bag is currently empty.
                </p>
              ) : (
                <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
                  {cart.map(({ product, qty }) => (
                    <div
                      key={product.id}
                      className="flex gap-4 pb-5 border-b"
                      style={{ borderColor: "var(--lk-border)" }}
                    >
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-20 h-24 object-cover shrink-0"
                      />
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4
                            className="text-base"
                            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                          >
                            {product.title}
                          </h4>
                          <span className="text-sm font-semibold">${product.price}.00</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div
                            className="inline-flex items-center border"
                            style={{ borderColor: "var(--lk-border)" }}
                          >
                            <button
                              type="button"
                              onClick={() => updateCartQty(product.id, -1)}
                              className="w-7 h-7 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-mono">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(product.id, 1)}
                              className="w-7 h-7 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateCartQty(product.id, -qty)}
                            className="text-[11px] uppercase tracking-wider opacity-60 hover:opacity-100 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-5 border-t space-y-4" style={{ borderColor: "var(--lk-border)" }}>
              <div className="flex items-center justify-between text-base font-semibold">
                <span>Subtotal</span>
                <span className="tabular-nums">${cartSubtotal}.00</span>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-full h-12 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                style={{
                  backgroundColor: "var(--lk-invert-bg)",
                  color: "var(--lk-invert-fg)",
                }}
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ShopEditorialCatalog;
