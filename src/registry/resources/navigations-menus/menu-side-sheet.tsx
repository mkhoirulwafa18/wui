"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { X, Plus, Minus } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface MenuSideSheetProps {
  brandName?: string;
  headline?: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  defaultOpen?: boolean;
  className?: string;
  displayMode?: "primitive" | "applied";
}

const SHEET_LINKS = [
  {
    label: "Home",
    href: "#home",
    children: ["Creative Studio", "Design Agency", "Editorial Portfolio"],
  },
  {
    label: "Work",
    href: "#work",
    children: ["Parallax Showcase", "Masonry Archive", "Case Studies"],
  },
  {
    label: "Services",
    href: "#services",
    children: ["Art Direction", "Interactive Dev", "Motion Systems"],
  },
  { label: "Journal", href: "#journal" },
  { label: "Contact", href: "#contact" },
];

const LOOKBOOK_IMAGES = [
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=400&q=80",
];

/**
 * MenuSideSheet
 *
 * Editorial right-pane off-canvas menu drawer crafted for WUI editorial MobileOffcanvas:
 * - Triggered by the clip-path sweeping 2-bar menu button (`bar_anim`).
 * - Slides in via modern GSAP `expo.out` choreography with staggered internal block reveals.
 * - Includes studio intro, expandable accordion links, 4-image mini lookbook gallery,
 *   animated-underline contact details, and circular inverting social links.
 */
export function MenuSideSheet({
  brandName = "WUI.",
  headline = "Hello There!",
  description = "A multidisciplinary studio crafting editorial websites, motion choreography, and spatial digital identities.",
  phone = "+ 4 20 7700 1007",
  email = "hello@studio.design",
  address = "Avenue de Roma 158b, Lisboa",
  defaultOpen = true,
  className = "",
}: MenuSideSheetProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [openAcc, setOpenAcc] = useState<string | null>("Work");

  useEffect(() => {
    setIsOpen(defaultOpen);
  }, [defaultOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    if (isOpen) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  useGSAP(
    () => {
      if (!sheetRef.current || !overlayRef.current) return;
      const staggerItems = sheetRef.current.querySelectorAll(".lk-drawer-item");

      if (isOpen) {
        gsap.killTweensOf([sheetRef.current, overlayRef.current, staggerItems]);
        gsap.to(overlayRef.current, {
          autoAlpha: 1,
          duration: 0.4,
          ease: "power2.out",
        });
        gsap.to(sheetRef.current, {
          x: 0,
          duration: 0.65,
          ease: "expo.out",
        });
        gsap.fromTo(
          staggerItems,
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.05,
            delay: 0.12,
            ease: "power3.out",
          }
        );
      } else {
        gsap.killTweensOf([sheetRef.current, overlayRef.current, staggerItems]);
        gsap.to(overlayRef.current, {
          autoAlpha: 0,
          duration: 0.35,
          ease: "power2.inOut",
        });
        gsap.to(sheetRef.current, {
          x: "110%",
          duration: 0.48,
          ease: "power3.inOut",
        });
      }
    },
    { scope: scopeRef, dependencies: [isOpen] }
  );

  return (
    <div
      ref={scopeRef}
      className={`lk-sheet-root relative w-full h-full min-h-screen flex flex-col items-center justify-center overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-stage-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&display=swap"
      />

      <style>{`
        .lk-sheet-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-stage-bg: #f6f6f5;
          --lk-sheet-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #414144;
          --lk-border: rgba(2, 11, 24, 0.12);
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-sheet-root {
          --lk-stage-bg: #09090b;
          --lk-sheet-bg: #121215;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: rgba(255, 255, 255, 0.12);
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-sheet-root {
          --lk-stage-bg: #f4f4f5;
          --lk-sheet-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: rgba(9, 9, 11, 0.12);
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-sheet-root {
          --lk-stage-bg: #ede8df;
          --lk-sheet-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: rgba(28, 25, 23, 0.14);
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-sheet-root {
          --lk-stage-bg: #1c1917;
          --lk-sheet-bg: #292524;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: rgba(245, 245, 244, 0.14);
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-sheet-root {
          --lk-stage-bg: #071324;
          --lk-sheet-bg: #0d213f;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: rgba(59, 130, 246, 0.25);
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }

        @keyframes lkSliceBar {
          0%, 100% { clip-path: inset(-2px 0); }
          42% { clip-path: inset(-2px 0 -2px 100%); }
          43% { clip-path: inset(-2px 100% -2px 0); }
        }
        .lk-slice-trigger:hover .lk-slice-1 {
          animation: lkSliceBar 0.8s cubic-bezier(0.44, 1.1, 0.53, 0.99) 1 forwards;
        }
        .lk-slice-trigger:hover .lk-slice-2 {
          animation: lkSliceBar 0.8s cubic-bezier(0.44, 1.1, 0.53, 0.99) 0.1s 1 forwards;
        }

        .lk-info-underline {
          position: relative;
          display: inline-block;
        }
        .lk-info-underline::after {
          content: "";
          position: absolute;
          bottom: 0;
          right: 0;
          width: 0;
          height: 1px;
          background-color: var(--lk-fg);
          transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-info-underline:hover::after {
          width: 100%;
          right: auto;
          left: 0;
        }
      `}</style>

      {/* Center Stage Trigger */}
      <div className="flex flex-col items-center gap-6 px-6 text-center">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="lk-slice-trigger group inline-flex items-center gap-5 px-7 py-4 rounded-full border cursor-pointer transition-colors"
          style={{
            backgroundColor: "var(--lk-sheet-bg)",
            borderColor: "var(--lk-border)",
          }}
        >
          <span className="text-xs font-bold uppercase tracking-[0.2em]">
            Open Right Pane
          </span>
          <span className="flex flex-col gap-1.5">
            <span
              className="lk-slice-1 block h-[2px] w-9"
              style={{ backgroundColor: "var(--lk-fg)" }}
            />
            <span
              className="lk-slice-2 block h-[2px] w-9"
              style={{ backgroundColor: "var(--lk-fg)" }}
            />
          </span>
        </button>
        <p className="text-xs font-mono uppercase tracking-widest opacity-60">
          Click trigger or press Esc to toggle drawer
        </p>
      </div>

      {/* Backdrop Overlay */}
      <div
        ref={overlayRef}
        onClick={() => setIsOpen(false)}
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] invisible opacity-0 cursor-pointer"
        aria-hidden="true"
      />

      {/* Right Pane Editorial Sheet */}
      <aside
        ref={sheetRef}
        aria-label="Right Pane Studio Menu"
        className="fixed top-0 right-0 z-50 h-full w-full sm:w-[450px] overflow-y-auto px-8 sm:px-12 py-12 shadow-2xl translate-x-[110%]"
        style={{
          backgroundColor: "var(--lk-sheet-bg)",
          color: "var(--lk-fg)",
          borderLeft: "1px solid var(--lk-border)",
        }}
      >
        {/* Top Header */}
        <div className="lk-drawer-item flex items-center justify-between mb-16">
          <span className="text-2xl font-extrabold tracking-tighter uppercase">
            {brandName}
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close drawer"
            className="p-2 -mr-2 cursor-pointer transition-transform duration-300 ease-out hover:rotate-90"
          >
            <X className="w-7 h-7 stroke-[1.5]" />
          </button>
        </div>

        {/* Intro Block */}
        <div className="lk-drawer-item mb-10">
          <h3 className="text-[38px] font-bold tracking-[-0.02em] leading-none mb-4">
            {headline}
          </h3>
          <p className="text-[15px] leading-relaxed" style={{ color: "var(--lk-muted)" }}>
            {description}
          </p>
        </div>

        {/* Interactive Menu Accordions */}
        <div className="lk-drawer-item mb-10 border-t" style={{ borderColor: "var(--lk-border)" }}>
          {SHEET_LINKS.map((item) => {
            const expanded = openAcc === item.label;
            return (
              <div
                key={item.label}
                className="border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <div className="flex items-center justify-between py-3.5">
                  <a
                    href={item.href}
                    onClick={(e) => e.preventDefault()}
                    className="text-sm font-semibold uppercase tracking-wider hover:opacity-70"
                  >
                    {item.label}
                  </a>
                  {item.children && (
                    <button
                      type="button"
                      onClick={() => setOpenAcc(expanded ? null : item.label)}
                      className="w-7 h-7 flex items-center justify-center border cursor-pointer"
                      style={{ borderColor: "var(--lk-border)" }}
                      aria-label={`Toggle ${item.label}`}
                    >
                      {expanded ? (
                        <Minus className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
                {item.children && expanded && (
                  <ul className="pb-4 pl-3 space-y-2">
                    {item.children.map((sub) => (
                      <li key={sub}>
                        <a
                          href="#sub"
                          onClick={(e) => e.preventDefault()}
                          className="text-xs uppercase tracking-wider opacity-75 hover:opacity-100"
                        >
                          {sub}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* 4-Column Lookbook Gallery */}
        <div className="lk-drawer-item mb-12">
          <div className="grid grid-cols-4 gap-2">
            {LOOKBOOK_IMAGES.map((src, i) => (
              <a
                key={i}
                href="#work"
                onClick={(e) => e.preventDefault()}
                className="group block aspect-square overflow-hidden"
              >
                <img
                  src={src}
                  alt={`Studio work ${i + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                />
              </a>
            ))}
          </div>
        </div>

        {/* Information Block */}
        <div className="lk-drawer-item mb-12">
          <h4 className="text-lg font-bold uppercase tracking-tight mb-4">Information</h4>
          <ul className="space-y-1.5 text-[17px]" style={{ color: "var(--lk-muted)" }}>
            <li>
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="lk-info-underline hover:text-[var(--lk-fg)]"
              >
                {phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${email}`} className="lk-info-underline hover:text-[var(--lk-fg)]">
                {email}
              </a>
            </li>
            <li>
              <a
                href="#address"
                onClick={(e) => e.preventDefault()}
                className="lk-info-underline hover:text-[var(--lk-fg)]"
              >
                {address}
              </a>
            </li>
          </ul>
        </div>

        {/* Follow Us Social Circles */}
        <div className="lk-drawer-item">
          <h4 className="text-lg font-bold uppercase tracking-tight mb-4">Follow Us</h4>
          <ul className="flex items-center gap-2">
            {["IG", "DR", "BE", "YT"].map((label) => (
              <li key={label}>
                <a
                  href="#social"
                  onClick={(e) => e.preventDefault()}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors duration-300 hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)] hover:border-[var(--lk-invert-bg)]"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

/**
 * Interactive Specimen Viewport
 * Supports "primitive" (right pane drawer stage) and "applied" (embedded inside NavbarStickyExpand).
 */
const LazyNavbarStickyExpand = React.lazy(() =>
  import("@/registry/sections/headers/navbar-sticky-expand").then((mod) => ({
    default: mod.NavbarStickyExpand,
  }))
);

export function MenuSideSheetDemo({
  brandName = "WUI.",
  headline = "Hello There!",
  description = "A multidisciplinary studio crafting editorial websites, motion choreography, and spatial digital identities.",
  phone = "+ 4 20 7700 1007",
  email = "hello@studio.design",
  address = "Avenue de Roma 158b, Lisboa",
  defaultOpen = true,
  displayMode = "primitive",
}: MenuSideSheetProps) {
  if (displayMode === "applied") {
    return (
      <React.Suspense fallback={<div className="min-h-[60vh] w-full" />}>
        <LazyNavbarStickyExpand
          brandName={brandName}
          sheetHeadline={headline}
          sheetBio={description}
          phone={phone}
          email={email}
          address={address}
        />
      </React.Suspense>
    );
  }

  return (
    <MenuSideSheet
      brandName={brandName}
      headline={headline}
      description={description}
      phone={phone}
      email={email}
      address={address}
      defaultOpen={defaultOpen}
    />
  );
}

export default MenuSideSheetDemo;
