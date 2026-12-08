"use client";

import React, { useState } from "react";
import { Heart, ShoppingBag, Star, Plus, Minus, Check } from "lucide-react";

export interface SectionProductDetailsProps {
  layoutStyle?: "grid-split" | "thumb-tabs";
  showChrome?: boolean;
  brandName?: string;
  productTitle?: string;
  price?: number;
  className?: string;
}

const PRODUCT_GALLERY = [
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=85",
  "https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=1000&q=85",
];

const COLOR_VARIATIONS = [
  { name: "Crimson Ember", swatch: "#dc2626", imgIdx: 0 },
  { name: "Volt Lime", swatch: "#84cc16", imgIdx: 1 },
  { name: "Chalk Stone", swatch: "#e5e5e0", imgIdx: 2 },
  { name: "Obsidian Ink", swatch: "#18181b", imgIdx: 3 },
];

const SIZES = ["38", "39", "40", "41", "42", "43", "44", "45"];

/**
 * SectionProductDetails
 *
 * Unified editorial product detail showcase combining `/shop-details/1` & `/shop-details/2`:
 * - `layoutStyle="grid-split"`: 2-column 6-photo scroll gallery paired with a sticky purchase rail (Details 1).
 * - `layoutStyle="thumb-tabs"`: Focal showcase image with 5-thumbnail bottom tab switcher (Details 2).
 * - `showChrome`: Optional minimal storefront header & footer toggleable via live parameters.
 * - Complete interactive colorways, size matrix, quantity stepper, Add-to-Cart confirmation,
 *   Wishlist heart, and Description / Specs / Reviews tabs.
 */
export function SectionProductDetails({
  layoutStyle = "grid-split",
  showChrome = false,
  brandName = "WUI.",
  productTitle = "Weekender Soda Shoes",
  price = 248,
  className = "",
}: SectionProductDetailsProps) {
  const [activeTabImg, setActiveTabImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState("42");
  const [quantity, setQuantity] = useState(1);
  const [wished, setWished] = useState(false);
  const [added, setAdded] = useState(false);
  const [infoTab, setInfoTab] = useState<"desc" | "specs" | "reviews">("desc");

  const handleAdd = () => {
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const rightPurchaseColumn = (
    <div className={layoutStyle === "grid-split" ? "lg:sticky lg:top-24" : ""}>
      <div
        className="text-xs uppercase tracking-[0.2em] mb-3"
        style={{ color: "var(--lk-muted)" }}
      >
        Mens · Performance Running
      </div>

      <h1
        className="text-3xl sm:text-4xl lg:text-[42px] font-normal leading-tight tracking-tight mb-5"
        style={{ fontFamily: "'Marcellus', Georgia, serif" }}
      >
        {productTitle}
      </h1>

      {/* Price & Ratings */}
      <div
        className="flex flex-wrap items-center gap-6 pb-6 mb-6 border-b"
        style={{ borderColor: "var(--lk-border)" }}
      >
        <span className="text-2xl font-semibold tabular-nums">${price}.00</span>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 text-amber-500">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="w-3.5 h-3.5 fill-current" />
            ))}
          </div>
          <span className="text-xs uppercase tracking-wider" style={{ color: "var(--lk-muted)" }}>
            148 reviews
          </span>
        </div>
      </div>

      {/* Running Guarantee */}
      <div className="mb-7">
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] mb-2">
          Running Shoe Guarantee
        </h3>
        <p className="text-sm leading-relaxed" style={{ color: "var(--lk-muted)" }}>
          This limited release is crafted with dual-density responsive cushioning. Experience a
          30-day studio performance trial with complimentary returns.
        </p>
      </div>

      {/* Color Variations */}
      <div className="mb-7">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em]">Colors available</h3>
          <span className="text-xs" style={{ color: "var(--lk-muted)" }}>
            {COLOR_VARIATIONS[selectedColor].name}
          </span>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {COLOR_VARIATIONS.map((c, idx) => {
            const active = selectedColor === idx;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedColor(idx);
                  setActiveTabImg(c.imgIdx);
                }}
                className={`relative w-16 h-16 overflow-hidden border-2 cursor-pointer transition-all ${
                  active ? "scale-105" : "opacity-70 hover:opacity-100"
                }`}
                style={{
                  borderColor: active ? "var(--lk-fg)" : "var(--lk-border)",
                }}
                title={c.name}
              >
                <img
                  src={PRODUCT_GALLERY[c.imgIdx]}
                  alt={c.name}
                  className="w-full h-full object-cover"
                />
                <span
                  className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white/60"
                  style={{ backgroundColor: c.swatch }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Size Selector */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em]">EU Sizes</h3>
          <span className="text-xs underline opacity-60 cursor-pointer">Size Guide</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-4 gap-2">
          {SIZES.map((sz) => {
            const active = selectedSize === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(sz)}
                className="h-11 text-xs font-semibold border cursor-pointer transition-colors"
                style={{
                  borderColor: active ? "var(--lk-invert-bg)" : "var(--lk-border)",
                  backgroundColor: active ? "var(--lk-invert-bg)" : "transparent",
                  color: active ? "var(--lk-invert-fg)" : "var(--lk-fg)",
                }}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quantity + Add to Cart + Wishlist */}
      <div className="flex flex-wrap items-center gap-3 mb-8">
        <div
          className="inline-flex items-center h-13 border"
          style={{ borderColor: "var(--lk-border)" }}
        >
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-11 h-12 flex items-center justify-center cursor-pointer hover:opacity-65"
            aria-label="Decrease quantity"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-10 text-center text-sm font-mono">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="w-11 h-12 flex items-center justify-center cursor-pointer hover:opacity-65"
            aria-label="Increase quantity"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="flex-1 min-w-[180px] h-12 px-6 inline-flex items-center justify-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer transition-opacity hover:opacity-90"
          style={{
            backgroundColor: "var(--lk-invert-bg)",
            color: "var(--lk-invert-fg)",
          }}
        >
          {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          <span>{added ? "Added to Bag" : `Add To Cart — $${price * quantity}`}</span>
        </button>

        <button
          type="button"
          onClick={() => setWished((w) => !w)}
          aria-label="Toggle wishlist"
          className="w-12 h-12 flex items-center justify-center border cursor-pointer transition-colors"
          style={{
            borderColor: "var(--lk-border)",
            color: wished ? "#e11d48" : "var(--lk-fg)",
          }}
        >
          <Heart className={`w-4 h-4 ${wished ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* Product Meta */}
      <div
        className="pt-6 border-t space-y-2 text-xs uppercase tracking-[0.14em]"
        style={{ borderColor: "var(--lk-border)" }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--lk-muted)" }}>SKU:</span>
          <span className="font-mono">NTB7SDVX44</span>
        </div>
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--lk-muted)" }}>Category:</span>
          <span>Running Footwear</span>
        </div>
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--lk-muted)" }}>Tag:</span>
          <span>Limited Edition · Performance</span>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`lk-pdp-root relative w-full min-h-screen flex flex-col transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700;800&display=swap"
      />
      <style>{`
        .lk-pdp-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-surface: #f5f5f4;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(30, 30, 30, 0.12);
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-pdp-root {
          --lk-bg: #09090b;
          --lk-surface: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-pdp-root {
          --lk-bg: #ffffff;
          --lk-surface: #f4f4f5;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-pdp-root {
          --lk-bg: #f7f4ef;
          --lk-surface: #ede8df;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-pdp-root {
          --lk-bg: #1c1917;
          --lk-surface: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-pdp-root {
          --lk-bg: #071324;
          --lk-surface: #0d213f;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }
      `}</style>

      {showChrome && (
        <header
          className="border-b px-5 sm:px-8 h-20 flex items-center justify-between"
          style={{ borderColor: "var(--lk-border)" }}
        >
          <span className="text-2xl font-extrabold tracking-tighter uppercase">{brandName}</span>
          <div className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--lk-muted)" }}>
            Shop / Footwear / {productTitle}
          </div>
        </header>
      )}

      {/* Main Product Layout (Details 1 Grid-Split vs Details 2 Thumb-Tabs) */}
      <main className="flex-1 py-12 sm:py-16 lg:py-20">
        {layoutStyle === "grid-split" ? (
          <div className="max-w-[1680px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              {/* Left 2-Column 6-Photo Editorial Grid */}
              <div className="lg:col-span-7 xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PRODUCT_GALLERY.map((src, i) => (
                  <div
                    key={i}
                    className="aspect-[4/4.6] overflow-hidden"
                    style={{ backgroundColor: "var(--lk-surface)" }}
                  >
                    <img
                      src={src}
                      alt={`${productTitle} view ${i + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                    />
                  </div>
                ))}
              </div>
              {/* Sticky Purchase Rail */}
              <div className="lg:col-span-5 xl:col-span-4">{rightPurchaseColumn}</div>
            </div>
          </div>
        ) : (
          <div className="max-w-[1300px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              {/* Left Focal Photo + 5-Thumbnail Bottom Tab Strip */}
              <div className="lg:col-span-6 space-y-4">
                <div
                  className="aspect-[4/4.4] w-full overflow-hidden"
                  style={{ backgroundColor: "var(--lk-surface)" }}
                >
                  <img
                    src={PRODUCT_GALLERY[activeTabImg]}
                    alt={productTitle}
                    className="w-full h-full object-cover transition-all duration-500"
                  />
                </div>
                <div className="grid grid-cols-5 gap-3">
                  {PRODUCT_GALLERY.slice(0, 5).map((src, idx) => {
                    const active = activeTabImg === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveTabImg(idx)}
                        className={`aspect-square overflow-hidden border-2 cursor-pointer transition-all ${
                          active ? "opacity-100" : "opacity-55 hover:opacity-90"
                        }`}
                        style={{
                          borderColor: active ? "var(--lk-fg)" : "var(--lk-border)",
                        }}
                      >
                        <img
                          src={src}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* Right Purchase Rail */}
              <div className="lg:col-span-6">{rightPurchaseColumn}</div>
            </div>
          </div>
        )}

        {/* Bottom Description / Specs / Reviews Tabs */}
        <section className="max-w-[1300px] mx-auto px-5 sm:px-8 mt-20">
          <div
            className="flex items-center justify-center gap-8 sm:gap-12 border-b pb-4 mb-10"
            style={{ borderColor: "var(--lk-border)" }}
          >
            {(
              [
                { id: "desc", label: "Description" },
                { id: "specs", label: "Additional Info" },
                { id: "reviews", label: "Reviews (2)" },
              ] as const
            ).map((t) => {
              const active = infoTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInfoTab(t.id)}
                  className={`relative text-sm sm:text-base font-medium uppercase tracking-wider cursor-pointer transition-opacity ${
                    active ? "opacity-100 font-bold" : "opacity-55 hover:opacity-90"
                  }`}
                >
                  {t.label}
                  {active && (
                    <span
                      className="absolute -bottom-[17px] inset-x-0 h-[2px]"
                      style={{ backgroundColor: "var(--lk-fg)" }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="max-w-3xl mx-auto text-sm sm:text-base leading-relaxed">
            {infoTab === "desc" && (
              <p style={{ color: "var(--lk-muted)" }}>
                Engineered in our studio for effortless transition from morning tempo miles to
                architectural city exploration. Featuring a breathable woven upper, zero-seam heel
                counter, and carbon-infused rebound foam outsole.
              </p>
            )}
            {infoTab === "specs" && (
              <dl
                className="divide-y border-y"
                style={{ borderColor: "var(--lk-border)" }}
              >
                {[
                  ["Weight", "238g (EU 42)"],
                  ["Drop", "8mm Heel-to-Toe"],
                  ["Upper", "Recycled Engineered Knit"],
                  ["Origin", "Hand-assembled in Porto, Portugal"],
                ].map(([k, v]) => (
                  <div key={k} className="py-3.5 flex items-center justify-between gap-4">
                    <dt className="font-semibold">{k}</dt>
                    <dd style={{ color: "var(--lk-muted)" }}>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {infoTab === "reviews" && (
              <div className="space-y-6">
                {[
                  {
                    author: "Elena Vance",
                    date: "May 2026",
                    note: "Unmatched visual restraint and genuinely featherlight cushioning.",
                  },
                  {
                    author: "Marcus Lind",
                    date: "April 2026",
                    note: "True to size, impeccable stitch finish, wears effortlessly with tailoring.",
                  },
                ].map((r) => (
                  <div
                    key={r.author}
                    className="p-6 border"
                    style={{ borderColor: "var(--lk-border)" }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">{r.author}</span>
                      <span className="text-xs font-mono" style={{ color: "var(--lk-muted)" }}>
                        {r.date}
                      </span>
                    </div>
                    <p style={{ color: "var(--lk-muted)" }}>{r.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showChrome && (
        <footer
          className="border-t py-8 px-5 sm:px-8 text-center text-xs uppercase tracking-[0.16em]"
          style={{ borderColor: "var(--lk-border)", color: "var(--lk-muted)" }}
        >
          © {new Date().getFullYear()} {brandName} Studio Commerce.
        </footer>
      )}
    </div>
  );
}

export default SectionProductDetails;
