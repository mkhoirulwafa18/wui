"use client";

import React, { useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";

export interface SectionCheckoutEditorialProps {
  showChrome?: boolean;
  brandName?: string;
  className?: string;
}

const ORDER_ITEMS = [
  { id: 1, title: "Weekender Soda Runner", qty: 2, price: 248 },
  { id: 2, title: "Atelier Ceramic Vessel", qty: 1, price: 135 },
];

/**
 * SectionCheckoutEditorial
 *
 * Editorial 2-column checkout flow crafted for WUI editorial `/checkout` (`CheckoutArea` + `CheckoutOrder`):
 * - Collapsible "Returning customer?" login drawer and "Have a coupon?" code reveal bar.
 * - Architectural Billing Details grid (Name, Company, Country, Address, City, State, ZIP, Contact, Notes).
 * - Live Order Summary panel with shipping radio calculator, expandable Payment Method accordion
 *   (`Direct Bank Transfer`, `Cheque Payment`, `Cash on Delivery`, `PayPal`), terms agreement, and
 *   interactive Place Order confirmation state.
 */
export function SectionCheckoutEditorial({
  showChrome = false,
  brandName = "WUI.",
  className = "",
}: SectionCheckoutEditorialProps) {
  const [openLogin, setOpenLogin] = useState(false);
  const [openCoupon, setOpenCoupon] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [shipping, setShipping] = useState<"flat" | "pickup" | "free">("flat");
  const [paymentMethod, setPaymentMethod] = useState<"bank" | "cheque" | "cod" | "paypal">("bank");
  const [agreed, setAgreed] = useState(true);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const subtotal = ORDER_ITEMS.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = couponApplied ? Math.round(subtotal * 0.15) : 0;
  const shippingCost = shipping === "flat" ? 20 : shipping === "pickup" ? 25 : 0;
  const total = subtotal - discount + shippingCost;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) return;
    setOrderPlaced(true);
  };

  return (
    <section
      className={`lk-checkout-root relative w-full min-h-screen flex flex-col transition-colors duration-300 ${className}`}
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
        .lk-checkout-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-surface: #f5f5f4;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(30, 30, 30, 0.14);
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-checkout-root {
          --lk-bg: #09090b;
          --lk-surface: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-checkout-root {
          --lk-bg: #ffffff;
          --lk-surface: #f4f4f5;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-checkout-root {
          --lk-bg: #f7f4ef;
          --lk-surface: #ede8df;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-checkout-root {
          --lk-bg: #1c1917;
          --lk-surface: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-checkout-root {
          --lk-bg: #071324;
          --lk-surface: #0d213f;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }
        .lk-field {
          width: 100%;
          height: 48px;
          padding: 0 16px;
          background: transparent;
          border: 1px solid var(--lk-border);
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s ease;
        }
        .lk-field:focus {
          border-color: var(--lk-fg);
        }
      `}</style>

      {showChrome && (
        <header
          className="border-b px-5 sm:px-8 h-20 flex items-center justify-between"
          style={{ borderColor: "var(--lk-border)" }}
        >
          <span className="text-2xl font-extrabold tracking-tighter uppercase">{brandName}</span>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em]" style={{ color: "var(--lk-muted)" }}>
            <Lock className="w-3.5 h-3.5" />
            <span>Encrypted Checkout</span>
          </span>
        </header>
      )}

      <div className="flex-1 max-w-[1300px] w-full mx-auto px-5 sm:px-8 py-14 sm:py-20">
        {/* Top Returning Customer & Coupon Reveal Strip */}
        <div className="max-w-2xl space-y-3 mb-12">
          <div className="border px-5 py-3.5 text-sm" style={{ borderColor: "var(--lk-border)" }}>
            <span style={{ color: "var(--lk-muted)" }}>Returning customer? </span>
            <button
              type="button"
              onClick={() => setOpenLogin((v) => !v)}
              className="underline font-semibold cursor-pointer"
            >
              Click here to login
            </button>
            {openLogin && (
              <div className="mt-4 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ borderColor: "var(--lk-border)" }}>
                <input type="email" placeholder="Your Email" className="lk-field" />
                <input type="password" placeholder="Password" className="lk-field" />
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setOpenLogin(false)}
                    className="h-11 px-7 text-xs font-semibold uppercase tracking-widest cursor-pointer"
                    style={{
                      backgroundColor: "var(--lk-invert-bg)",
                      color: "var(--lk-invert-fg)",
                    }}
                  >
                    Login
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="border px-5 py-3.5 text-sm" style={{ borderColor: "var(--lk-border)" }}>
            <span style={{ color: "var(--lk-muted)" }}>Have a coupon? </span>
            <button
              type="button"
              onClick={() => setOpenCoupon((v) => !v)}
              className="underline font-semibold cursor-pointer"
            >
              Click here to enter your code
            </button>
            {openCoupon && (
              <div className="mt-4 pt-4 border-t flex items-center gap-3" style={{ borderColor: "var(--lk-border)" }}>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter studio code"
                  className="lk-field max-w-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (couponCode.trim()) setCouponApplied(true);
                  }}
                  className="h-12 px-6 text-xs font-semibold uppercase tracking-widest cursor-pointer shrink-0"
                  style={{
                    backgroundColor: "var(--lk-invert-bg)",
                    color: "var(--lk-invert-fg)",
                  }}
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main 2-Column Checkout Form & Order Summary */}
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Left: Billing Details */}
            <div className="lg:col-span-7 space-y-6">
              <h2
                className="text-3xl font-normal tracking-tight pb-4 border-b"
                style={{
                  fontFamily: "'Marcellus', Georgia, serif",
                  borderColor: "var(--lk-border)",
                }}
              >
                Billing Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    First Name *
                  </label>
                  <input type="text" required placeholder="Elena" className="lk-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Last Name *
                  </label>
                  <input type="text" required placeholder="Vance" className="lk-field" />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Company Name (Optional)
                  </label>
                  <input type="text" placeholder="Atelier North LTD." className="lk-field" />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Country / Region
                  </label>
                  <input type="text" defaultValue="United States (US)" className="lk-field" />
                </div>

                <div className="sm:col-span-2 space-y-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider">
                    Street Address
                  </label>
                  <input
                    type="text"
                    placeholder="House number and street name"
                    className="lk-field"
                  />
                  <input
                    type="text"
                    placeholder="Apartment, suite, unit, etc. (optional)"
                    className="lk-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Town / City
                  </label>
                  <input type="text" placeholder="San Francisco" className="lk-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Postcode / ZIP
                  </label>
                  <input type="text" placeholder="94107" className="lk-field" />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Phone *
                  </label>
                  <input type="tel" required placeholder="+1 (415) 555-0192" className="lk-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Email Address *
                  </label>
                  <input type="email" required placeholder="elena@studio.co" className="lk-field" />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-2">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Notes about your order, e.g. special delivery instructions."
                    className="w-full p-4 bg-transparent border text-sm outline-none resize-none"
                    style={{ borderColor: "var(--lk-border)" }}
                  />
                </div>
              </div>
            </div>

            {/* Right: Your Order Card */}
            <aside className="lg:col-span-5 lg:sticky lg:top-10">
              <div
                className="p-7 sm:p-9 border space-y-6"
                style={{
                  backgroundColor: "var(--lk-surface)",
                  borderColor: "var(--lk-border)",
                }}
              >
                <h3
                  className="text-2xl font-normal pb-4 border-b"
                  style={{
                    fontFamily: "'Marcellus', Georgia, serif",
                    borderColor: "var(--lk-border)",
                  }}
                >
                  Your Order
                </h3>

                {/* Line Items */}
                <ul className="divide-y text-sm" style={{ borderColor: "var(--lk-border)" }}>
                  <li className="pb-3 flex items-center justify-between text-xs font-bold uppercase tracking-widest">
                    <span>Product</span>
                    <span>Total</span>
                  </li>
                  {ORDER_ITEMS.map((item) => (
                    <li
                      key={item.id}
                      className="py-3.5 flex items-center justify-between gap-4 border-t"
                      style={{ borderColor: "var(--lk-border)" }}
                    >
                      <span style={{ color: "var(--lk-muted)" }}>
                        {item.title}{" "}
                        <strong style={{ color: "var(--lk-fg)" }}>× {item.qty}</strong>
                      </span>
                      <span className="font-mono tabular-nums">${item.price * item.qty}.00</span>
                    </li>
                  ))}
                  <li
                    className="py-3.5 flex items-center justify-between font-semibold border-t"
                    style={{ borderColor: "var(--lk-border)" }}
                  >
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${subtotal}.00</span>
                  </li>
                  {couponApplied && (
                    <li
                      className="py-3 flex items-center justify-between text-emerald-500 border-t"
                      style={{ borderColor: "var(--lk-border)" }}
                    >
                      <span>Coupon Discount (15%)</span>
                      <span className="font-mono">-${discount}.00</span>
                    </li>
                  )}
                  <li
                    className="py-4 flex items-start justify-between gap-4 border-t"
                    style={{ borderColor: "var(--lk-border)" }}
                  >
                    <span className="font-semibold">Shipping</span>
                    <div className="space-y-2 text-right">
                      {(
                        [
                          { id: "flat", label: "Flat rate: $20.00" },
                          { id: "pickup", label: "Local pickup: $25.00" },
                          { id: "free", label: "Free shipping" },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className="flex items-center justify-end gap-2 cursor-pointer text-xs"
                        >
                          <span>{opt.label}</span>
                          <input
                            type="radio"
                            name="lk-checkout-ship"
                            checked={shipping === opt.id}
                            onChange={() => setShipping(opt.id)}
                            className="accent-current"
                          />
                        </label>
                      ))}
                    </div>
                  </li>
                  <li
                    className="pt-4 flex items-center justify-between text-xl font-bold border-t"
                    style={{ borderColor: "var(--lk-border)" }}
                  >
                    <span>Total</span>
                    <span className="font-mono tabular-nums">${total}.00</span>
                  </li>
                </ul>

                {/* Expandable Payment Methods */}
                <div
                  className="pt-4 border-t space-y-3"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  {(
                    [
                      {
                        id: "bank",
                        label: "Direct Bank Transfer",
                        desc: "Transfer directly into our studio account using your Order ID as reference.",
                      },
                      {
                        id: "cheque",
                        label: "Cheque Payment",
                        desc: "Send a studio cheque to our Lisbon or San Francisco fulfillment office.",
                      },
                      {
                        id: "cod",
                        label: "Cash on Delivery",
                        desc: "Settle directly with the courier upon white-glove arrival.",
                      },
                      {
                        id: "paypal",
                        label: "PayPal Express",
                        desc: "Instant checkout via PayPal balance or linked international cards.",
                      },
                    ] as const
                  ).map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <div key={pm.id} className="text-sm">
                        <label className="flex items-center gap-2.5 font-medium cursor-pointer">
                          <input
                            type="radio"
                            name="lk-payment"
                            checked={active}
                            onChange={() => setPaymentMethod(pm.id)}
                            className="accent-current"
                          />
                          <span>{pm.label}</span>
                        </label>
                        {active && (
                          <p
                            className="mt-2 ml-6 p-3 text-xs leading-relaxed border"
                            style={{
                              borderColor: "var(--lk-border)",
                              color: "var(--lk-muted)",
                              backgroundColor: "var(--lk-bg)",
                            }}
                          >
                            {pm.desc}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Agreement */}
                <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="accent-current"
                  />
                  <span style={{ color: "var(--lk-muted)" }}>
                    I have read and agree to the studio terms and conditions.
                  </span>
                </label>

                {orderPlaced ? (
                  <div className="p-4 border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 flex items-center gap-3 text-sm font-medium">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>Order confirmed — thank you for shopping with {brandName}</span>
                  </div>
                ) : (
                  <button
                    type="submit"
                    disabled={!agreed}
                    className="w-full h-13 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--lk-invert-bg)",
                      color: "var(--lk-invert-fg)",
                    }}
                  >
                    Place Order — ${total}.00
                  </button>
                )}
              </div>
            </aside>
          </div>
        </form>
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

export default SectionCheckoutEditorial;
