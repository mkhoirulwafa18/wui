"use client";

import React, { useState } from "react";
import { Plus, Minus, X, ShoppingBag, Heart, Check } from "lucide-react";

export interface CartWishlistItem {
  id: number;
  title: string;
  price: number;
  quantity: number;
  image: string;
}

export interface SectionCartWishlistProps {
  mode?: "cart" | "wishlist";
  showChrome?: boolean;
  brandName?: string;
  className?: string;
}

const INITIAL_CART: CartWishlistItem[] = [
  {
    id: 1,
    title: "Weekender Soda Runner",
    price: 248,
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: 2,
    title: "Atelier Ceramic Vessel",
    price: 135,
    quantity: 2,
    image:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=300&q=80",
  },
];

const INITIAL_WISHLIST: CartWishlistItem[] = [
  {
    id: 3,
    title: "Solstice Glass Lamp",
    price: 295,
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: 4,
    title: "Forma Leather Tote",
    price: 420,
    quantity: 1,
    image:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=300&q=80",
  },
];

/**
 * SectionCartWishlist
 *
 * Unified editorial Cart & Wishlist module merging `/cart` and `/wishlist`:
 * - Live `mode: "cart" | "wishlist"` param AND built-in interactive tab switcher.
 * - Live quantity steppers, item removal, coupon discount (`WUI20` = 20% off),
 *   shipping radio selector (`Flat rate $20`, `Local pickup $25`, `Free shipping`),
 *   real-time Subtotal & Total math, and 1-click Wishlist -> Cart transfer!
 */
export function SectionCartWishlist({
  mode = "cart",
  showChrome = false,
  brandName = "WUI.",
  className = "",
}: SectionCartWishlistProps) {
  const [activeMode, setActiveMode] = useState<"cart" | "wishlist">(mode);
  const [cartItems, setCartItems] = useState<CartWishlistItem[]>(INITIAL_CART);
  const [wishlistItems, setWishlistItems] = useState<CartWishlistItem[]>(INITIAL_WISHLIST);
  const [couponInput, setCouponInput] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [shipping, setShipping] = useState<"flat" | "pickup" | "free">("flat");
  const [movedId, setMovedId] = useState<number | null>(null);

  React.useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  const items = activeMode === "cart" ? cartItems : wishlistItems;
  const setItems = activeMode === "cart" ? setCartItems : setWishlistItems;

  const updateQty = (id: number, delta: number) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it
      )
    );
  };

  const removeItem = (id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const moveWishlistToCart = (item: CartWishlistItem) => {
    setCartItems((prev) => {
      const exists = prev.find((x) => x.id === item.id);
      if (exists) {
        return prev.map((x) =>
          x.id === item.id ? { ...x, quantity: x.quantity + item.quantity } : x
        );
      }
      return [...prev, item];
    });
    setMovedId(item.id);
    setTimeout(() => setMovedId(null), 1200);
  };

  const subtotal = cartItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const discount = couponApplied ? Math.round(subtotal * 0.2) : 0;
  const shippingCost =
    cartItems.length === 0 ? 0 : shipping === "flat" ? 20 : shipping === "pickup" ? 25 : 0;
  const total = Math.max(0, subtotal - discount + shippingCost);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      setCouponApplied(true);
    }
  };

  return (
    <section
      className={`lk-cart-root relative w-full min-h-screen flex flex-col transition-colors duration-300 ${className}`}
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
        .lk-cart-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-surface: #f5f5f4;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(30, 30, 30, 0.12);
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-cart-root {
          --lk-bg: #09090b;
          --lk-surface: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-cart-root {
          --lk-bg: #ffffff;
          --lk-surface: #f4f4f5;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-cart-root {
          --lk-bg: #f7f4ef;
          --lk-surface: #ede8df;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-cart-root {
          --lk-bg: #1c1917;
          --lk-surface: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-cart-root {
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
          <span className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--lk-muted)" }}>
            Storefront · {activeMode === "cart" ? "Shopping Cart" : "Saved Wishlist"}
          </span>
        </header>
      )}

      <div className="flex-1 max-w-[1300px] w-full mx-auto px-5 sm:px-8 py-14 sm:py-20">
        {/* Heading + Cart/Wishlist Mode Toggle */}
        <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
          <div>
            <span
              className="text-xs font-mono uppercase tracking-[0.2em]"
              style={{ color: "var(--lk-muted)" }}
            >
              Commerce Ledger
            </span>
            <h1
              className="mt-2 text-4xl sm:text-5xl font-normal tracking-tight"
              style={{ fontFamily: "'Marcellus', Georgia, serif" }}
            >
              {activeMode === "cart" ? "Shopping Cart" : "Saved Wishlist"}
            </h1>
          </div>

          <div
            className="inline-flex border p-1"
            style={{ borderColor: "var(--lk-border)" }}
          >
            <button
              type="button"
              onClick={() => setActiveMode("cart")}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors"
              style={{
                backgroundColor: activeMode === "cart" ? "var(--lk-invert-bg)" : "transparent",
                color: activeMode === "cart" ? "var(--lk-invert-fg)" : "var(--lk-fg)",
              }}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Cart ({cartItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("wishlist")}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  activeMode === "wishlist" ? "var(--lk-invert-bg)" : "transparent",
                color: activeMode === "wishlist" ? "var(--lk-invert-fg)" : "var(--lk-fg)",
              }}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Wishlist ({wishlistItems.length})</span>
            </button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Table Column */}
          <div className={activeMode === "cart" ? "lg:col-span-8" : "lg:col-span-12"}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-xs uppercase tracking-[0.18em]"
                    style={{
                      backgroundColor: "var(--lk-surface)",
                      borderColor: "var(--lk-border)",
                    }}
                  >
                    <th className="py-4 px-5 font-semibold" colSpan={2}>
                      Product
                    </th>
                    <th className="py-4 px-4 font-semibold">Price</th>
                    <th className="py-4 px-4 font-semibold">Quantity</th>
                    {activeMode === "wishlist" && <th className="py-4 px-4 font-semibold">Action</th>}
                    <th className="py-4 px-4 text-right font-semibold">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--lk-border)" }}>
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-16 text-center text-sm"
                        style={{ color: "var(--lk-muted)" }}
                      >
                        No items in your {activeMode} right now.
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr
                        key={item.id}
                        className="border-b"
                        style={{ borderColor: "var(--lk-border)" }}
                      >
                        <td className="py-5 pr-4 pl-2 w-24">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-20 h-24 object-cover"
                          />
                        </td>
                        <td className="py-5 px-4">
                          <span
                            className="text-base sm:text-lg font-normal"
                            style={{ fontFamily: "'Marcellus', Georgia, serif" }}
                          >
                            {item.title}
                          </span>
                        </td>
                        <td className="py-5 px-4 font-mono text-sm tabular-nums">
                          ${item.price}.00
                        </td>
                        <td className="py-5 px-4">
                          <div
                            className="inline-flex items-center border"
                            style={{ borderColor: "var(--lk-border)" }}
                          >
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              className="w-9 h-9 flex items-center justify-center cursor-pointer hover:opacity-60"
                              aria-label="Decrease"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-9 text-center text-xs font-mono">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="w-9 h-9 flex items-center justify-center cursor-pointer hover:opacity-60"
                              aria-label="Increase"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        {activeMode === "wishlist" && (
                          <td className="py-5 px-4">
                            <button
                              type="button"
                              onClick={() => moveWishlistToCart(item)}
                              className="inline-flex items-center gap-2 px-5 h-10 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-opacity hover:opacity-85"
                              style={{
                                backgroundColor: "var(--lk-invert-bg)",
                                color: "var(--lk-invert-fg)",
                              }}
                            >
                              {movedId === item.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>In Cart</span>
                                </>
                              ) : (
                                <span>Add To Cart</span>
                              )}
                            </button>
                          </td>
                        )}
                        <td className="py-5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="inline-flex items-center gap-1 text-xs uppercase tracking-wider opacity-60 hover:opacity-100 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Remove</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Coupon / Go To Cart Row */}
            <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
              {activeMode === "cart" ? (
                <form onSubmit={handleApplyCoupon} className="w-full sm:w-auto">
                  <label className="block text-xs font-bold uppercase tracking-[0.16em] mb-2">
                    Coupon Code (Try WUI20)
                  </label>
                  <div className="flex items-stretch gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter Coupon Code"
                      className="h-12 px-4 border bg-transparent text-sm outline-none w-56"
                      style={{ borderColor: "var(--lk-border)" }}
                    />
                    <button
                      type="submit"
                      className="h-12 px-7 text-xs font-semibold uppercase tracking-widest cursor-pointer"
                      style={{
                        backgroundColor: "var(--lk-invert-bg)",
                        color: "var(--lk-invert-fg)",
                      }}
                    >
                      Apply
                    </button>
                  </div>
                  {couponApplied && (
                    <p className="mt-2 text-xs text-emerald-500 font-mono">
                      20% studio discount applied (-${discount}.00)
                    </p>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveMode("cart")}
                  className="h-12 px-8 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
                  style={{
                    backgroundColor: "var(--lk-invert-bg)",
                    color: "var(--lk-invert-fg)",
                  }}
                >
                  Go To Cart ({cartItems.length})
                </button>
              )}
            </div>
          </div>

          {/* Right Checkout Summary Card (Cart Mode) */}
          {activeMode === "cart" && (
            <aside className="lg:col-span-4">
              <div
                className="p-7 sm:p-8 border shadow-sm space-y-6"
                style={{
                  backgroundColor: "var(--lk-surface)",
                  borderColor: "var(--lk-border)",
                }}
              >
                <div
                  className="flex items-center justify-between pb-5 border-b text-lg font-semibold"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">${subtotal}.00</span>
                </div>

                {couponApplied && (
                  <div
                    className="flex items-center justify-between text-sm text-emerald-500 pb-4 border-b"
                    style={{ borderColor: "var(--lk-border)" }}
                  >
                    <span>Discount (20%)</span>
                    <span className="font-mono">-${discount}.00</span>
                  </div>
                )}

                <div
                  className="pb-5 border-b space-y-3"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  <h4 className="text-xs font-bold uppercase tracking-[0.18em]">Shipping</h4>
                  {(
                    [
                      { id: "flat", label: "Flat rate", cost: "$20.00" },
                      { id: "pickup", label: "Local pickup", cost: "$25.00" },
                      { id: "free", label: "Free shipping", cost: "$0.00" },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-center justify-between text-sm cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="lk-shipping"
                          checked={shipping === opt.id}
                          onChange={() => setShipping(opt.id)}
                          className="accent-current"
                        />
                        <span>{opt.label}</span>
                      </span>
                      <span className="font-mono text-xs" style={{ color: "var(--lk-muted)" }}>
                        {opt.cost}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xl font-bold">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">${total}.00</span>
                </div>

                <button
                  type="button"
                  className="w-full h-13 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: "var(--lk-invert-bg)",
                    color: "var(--lk-invert-fg)",
                  }}
                >
                  Proceed to Checkout
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>

      {showChrome && (
        <footer
          className="border-t py-8 px-5 sm:px-8 text-center text-xs uppercase tracking-[0.16em]"
          style={{ borderColor: "var(--lk-border)", color: "var(--lk-muted)" }}
        >
          © {new Date().getFullYear()} {brandName} Studio Commerce.
        </footer>
      )}
    </section>
  );
}

export default SectionCartWishlist;
