"use client";

import React, { useState } from "react";
import { ShoppingBag, Eye, Heart, Check } from "lucide-react";

export interface CardProductEditorialProps {
  title?: string;
  category?: string;
  price?: number;
  originalPrice?: number;
  badge?: string;
  image?: string;
  ctaLabel?: string;
  onAddToCart?: () => void;
  onQuickView?: () => void;
  className?: string;
  displayMode?: "primitive" | "applied";
}

/**
 * CardProductEditorial
 *
 * Signature WUI `/shop` product card primitive (`ShopItem`):
 * - Tall portrait frame with subtle 700ms hover zoom.
 * - Right-rail vertical quick-action buttons (Add to Cart, Quick View, Wishlist) sliding in on hover
 *   with crisp floating directional tooltips.
 * - Full-width Marcellus `"Shop Now"` CTA bar gliding up from the bottom edge on hover.
 */
export function CardProductEditorial({
  title = "Weekender Soda Runner",
  category = "Footwear",
  price = 248,
  originalPrice,
  badge = "New",
  image = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
  ctaLabel = "Shop Now",
  onAddToCart,
  onQuickView,
  className = "",
}: CardProductEditorialProps) {
  const [wished, setWished] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    setAdded(true);
    onAddToCart?.();
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article
      className={`lk-prodcard-scope group relative w-full ${className}`}
      style={{ color: "var(--lk-fg)" }}
    >
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Syne:wght@400;500;600;700&display=swap"
      />
      <style>{`
        .lk-prodcard-scope {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-surface: #f5f5f4;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-prodcard-scope {
          --lk-bg: #09090b;
          --lk-surface: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-prodcard-scope {
          --lk-bg: #ffffff;
          --lk-surface: #f4f4f5;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-prodcard-scope {
          --lk-bg: #f7f4ef;
          --lk-surface: #ede8df;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-prodcard-scope {
          --lk-bg: #1c1917;
          --lk-surface: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-prodcard-scope {
          --lk-bg: #071324;
          --lk-surface: #0d213f;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }
      `}</style>

      {/* Product Frame */}
      <div
        className="relative aspect-[4/4.8] w-full overflow-hidden mb-4"
        style={{ backgroundColor: "var(--lk-surface)" }}
      >
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {badge && (
          <span
            className="absolute top-4 left-4 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{
              backgroundColor: "var(--lk-invert-bg)",
              color: "var(--lk-invert-fg)",
            }}
          >
            {badge}
          </span>
        )}

        {/* Right Floating Action Rail */}
        <div className="absolute top-4 right-4 flex flex-col gap-2 translate-x-10 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={handleAdd}
            title="Add to Cart"
            className="group/btn relative w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
            style={{
              backgroundColor: "var(--lk-bg)",
              color: "var(--lk-fg)",
            }}
          >
            {added ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
            <span
              className="pointer-events-none absolute right-full mr-2 whitespace-nowrap px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-0 transition-opacity group-hover/btn:opacity-100"
              style={{
                backgroundColor: "var(--lk-invert-bg)",
                color: "var(--lk-invert-fg)",
              }}
            >
              Add to Cart
            </span>
          </button>

          <button
            type="button"
            onClick={onQuickView}
            title="Quick View"
            className="group/btn relative w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
            style={{
              backgroundColor: "var(--lk-bg)",
              color: "var(--lk-fg)",
            }}
          >
            <Eye className="w-4 h-4" />
            <span
              className="pointer-events-none absolute right-full mr-2 whitespace-nowrap px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-0 transition-opacity group-hover/btn:opacity-100"
              style={{
                backgroundColor: "var(--lk-invert-bg)",
                color: "var(--lk-invert-fg)",
              }}
            >
              Quick View
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWished((w) => !w)}
            title="Wishlist"
            className="group/btn relative w-10 h-10 flex items-center justify-center shadow-md cursor-pointer transition-colors hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)]"
            style={{
              backgroundColor: "var(--lk-bg)",
              color: wished ? "#e11d48" : "var(--lk-fg)",
            }}
          >
            <Heart className={`w-4 h-4 ${wished ? "fill-current" : ""}`} />
            <span
              className="pointer-events-none absolute right-full mr-2 whitespace-nowrap px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-0 transition-opacity group-hover/btn:opacity-100"
              style={{
                backgroundColor: "var(--lk-invert-bg)",
                color: "var(--lk-invert-fg)",
              }}
            >
              Wishlist
            </span>
          </button>
        </div>

        {/* Bottom Gliding Shop Now Bar */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0">
          <button
            type="button"
            onClick={handleAdd}
            className="w-full h-12 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
            style={{
              fontFamily: "'Marcellus', Georgia, serif",
              backgroundColor: "var(--lk-invert-bg)",
              color: "var(--lk-invert-fg)",
            }}
          >
            {added ? "Added to Bag" : ctaLabel}
          </button>
        </div>
      </div>

      {/* Title & Price */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <span
            className="block text-[11px] uppercase tracking-[0.18em] mb-1"
            style={{ color: "var(--lk-muted)" }}
          >
            {category}
          </span>
          <h4
            className="text-xl font-normal leading-snug"
            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
          >
            {title}
          </h4>
        </div>
        <div className="text-right shrink-0">
          {originalPrice && (
            <span
              className="block text-xs line-through opacity-50"
              style={{ color: "var(--lk-muted)" }}
            >
              ${originalPrice}
            </span>
          )}
          <span className="text-base font-semibold tabular-nums">${price}.00</span>
        </div>
      </div>
    </article>
  );
}

/**
 * Interactive Specimen Viewport
 * Supports "primitive" (focused editorial product card on gallery plate)
 * and "applied" (embedded inside full ShopEditorialCatalog).
 */
const LazyShopEditorialCatalog = React.lazy(() =>
  import("@/registry/templates/shop-editorial-catalog").then((mod) => ({
    default: mod.ShopEditorialCatalog,
  }))
);

export function CardProductEditorialDemo({
  title = "Weekender Soda Runner",
  category = "Footwear",
  price = 248,
  badge = "New",
  ctaLabel = "Shop Now",
  displayMode = "primitive",
}: CardProductEditorialProps) {
  if (displayMode === "applied") {
    return (
      <React.Suspense fallback={<div className="min-h-[60vh] w-full" />}>
        <LazyShopEditorialCatalog showChrome={true} />
      </React.Suspense>
    );
  }

  return (
    <div
      className="lk-card-stage w-full min-h-[82vh] rounded-2xl border flex items-center justify-center p-6 sm:p-10 transition-colors duration-300"
      style={{
        backgroundColor: "var(--lk-stage-bg)",
        borderColor: "var(--lk-stage-border)",
      }}
    >
      <style>{`
        .lk-card-stage {
          --lk-stage-bg: #ffffff;
          --lk-stage-border: #eaeaeb;
        }
        [data-wui-theme="obsidian"] .lk-card-stage {
          --lk-stage-bg: #09090b;
          --lk-stage-border: #27272a;
        }
        [data-wui-theme="alabaster"] .lk-card-stage {
          --lk-stage-bg: #ffffff;
          --lk-stage-border: #e4e4e7;
        }
        [data-wui-theme="cream"] .lk-card-stage {
          --lk-stage-bg: #f7f4ef;
          --lk-stage-border: #d6cfc2;
        }
        [data-wui-theme="stone"] .lk-card-stage {
          --lk-stage-bg: #1c1917;
          --lk-stage-border: #44403c;
        }
        [data-wui-theme="cobalt"] .lk-card-stage {
          --lk-stage-bg: #071324;
          --lk-stage-border: #1d467e;
        }
      `}</style>
      <div className="w-full max-w-[360px]">
        <CardProductEditorial
          title={title}
          category={category}
          price={price}
          badge={badge}
          ctaLabel={ctaLabel}
        />
      </div>
    </div>
  );
}

export default CardProductEditorialDemo;
