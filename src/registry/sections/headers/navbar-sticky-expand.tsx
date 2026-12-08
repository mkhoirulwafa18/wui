"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { X, Plus, Minus, ArrowDown } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface NavDropdownItem {
  label: string;
  href: string;
  badge?: string;
}

export interface NavItem {
  label: string;
  href: string;
  children?: NavDropdownItem[];
}

export interface NavbarStickyExpandProps {
  brandName?: string;
  stickyThreshold?: number;
  navItems?: NavItem[];
  sheetHeadline?: string;
  sheetBio?: string;
  phone?: string;
  email?: string;
  address?: string;
  showDemoCanvas?: boolean;
  className?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  {
    label: "Home",
    href: "#home",
    children: [
      { label: "Creative Studio", href: "#studio" },
      { label: "Design Agency", href: "#agency" },
      { label: "Architecture Showcase", href: "#arch" },
      { label: "Editorial Portfolio", href: "#editorial" },
    ],
  },
  {
    label: "Pages",
    href: "#pages",
    children: [
      { label: "About Us", href: "#about" },
      { label: "Our Services", href: "#services" },
      { label: "Team Directory", href: "#team" },
      { label: "Pricing & FAQ", href: "#faq" },
    ],
  },
  {
    label: "Portfolio",
    href: "#portfolio",
    children: [
      { label: "Parallax Showcase", href: "#showcase" },
      { label: "Masonry Grid", href: "#masonry" },
      { label: "Case Study Details", href: "#details" },
      { label: "Interactive Reel", href: "#reel" },
    ],
  },
  {
    label: "Blog",
    href: "#blog",
    children: [
      { label: "Journal Modern", href: "#journal" },
      { label: "Design Essays", href: "#essays" },
      { label: "Case Notes", href: "#notes" },
    ],
  },
  {
    label: "Contact",
    href: "#contact",
  },
];

const SHEET_GALLERY = [
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=400&q=80",
];

/**
 * NavbarStickyExpand
 *
 * Signature WUI editorial navbar:
 * - Starts floating cleanly over the hero within a centered container (`max-w-[1320px]`).
 * - When scrolled past `stickyThreshold`, smoothly glides down as a frosted glass sticky bar
 *   whose inner container dynamically expands to full width (`max-w-full`) while nav padding tightens.
 * - Features 3D perspective-flip dropdowns (`rotateX(-18deg) -> 0deg`) with expanding hairline dashes.
 * - Includes the clip-path animated 2-bar menu trigger that reveals the full editorial Right Pane Sheet.
 */
export function NavbarStickyExpand({
  brandName = "WUI.",
  stickyThreshold = 140,
  navItems = DEFAULT_NAV_ITEMS,
  sheetHeadline = "Hello There!",
  sheetBio = "We craft expressive digital flagships, spatial brand systems, and tactile web choreography for ambitious studios.",
  phone = "+ 4 20 7700 1007",
  email = "hello@studio.design",
  address = "Avenue de Roma 158b, Lisboa",
  showDemoCanvas = true,
  className = "",
}: NavbarStickyExpandProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [isSticky, setIsSticky] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsSticky(window.scrollY > stickyThreshold);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [stickyThreshold]);

  // Lock body scroll & close on Escape when right sheet is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    if (sheetOpen) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  // Modern GSAP staggered entrance for the Right Pane Sheet
  useGSAP(
    () => {
      if (!sheetRef.current || !overlayRef.current) return;
      const items = sheetRef.current.querySelectorAll(".lk-sheet-stagger");

      if (sheetOpen) {
        gsap.killTweensOf([sheetRef.current, overlayRef.current, items]);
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
          items,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.055,
            delay: 0.14,
            ease: "power3.out",
          }
        );
      } else {
        gsap.killTweensOf([sheetRef.current, overlayRef.current, items]);
        gsap.to(overlayRef.current, {
          autoAlpha: 0,
          duration: 0.35,
          ease: "power2.inOut",
        });
        gsap.to(sheetRef.current, {
          x: "110%",
          duration: 0.5,
          ease: "power3.inOut",
        });
      }
    },
    { scope: rootRef, dependencies: [sheetOpen] }
  );

  return (
    <div
      ref={rootRef}
      className={`lk-nav-root relative w-full transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Syne:wght@400;500;600;700;800&display=swap"
      />

      <style>{`
        .lk-nav-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: rgba(30, 30, 30, 0.12);
          --lk-glass: rgba(255, 255, 255, 0.9);
          --lk-sheet-bg: #ffffff;
          --lk-invert-bg: #1e1e1e;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-nav-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: rgba(255, 255, 255, 0.12);
          --lk-glass: rgba(9, 9, 11, 0.88);
          --lk-sheet-bg: #121215;
          --lk-invert-bg: #fafafa;
          --lk-invert-fg: #09090b;
        }
        [data-wui-theme="alabaster"] .lk-nav-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: rgba(9, 9, 11, 0.12);
          --lk-glass: rgba(255, 255, 255, 0.92);
          --lk-sheet-bg: #ffffff;
          --lk-invert-bg: #09090b;
          --lk-invert-fg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-nav-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: rgba(28, 25, 23, 0.14);
          --lk-glass: rgba(247, 244, 239, 0.9);
          --lk-sheet-bg: #ede8df;
          --lk-invert-bg: #9a3412;
          --lk-invert-fg: #fafaf9;
        }
        [data-wui-theme="stone"] .lk-nav-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: rgba(245, 245, 244, 0.14);
          --lk-glass: rgba(28, 25, 23, 0.9);
          --lk-sheet-bg: #292524;
          --lk-invert-bg: #f5f5f4;
          --lk-invert-fg: #1c1917;
        }
        [data-wui-theme="cobalt"] .lk-nav-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: rgba(59, 130, 246, 0.25);
          --lk-glass: rgba(7, 19, 36, 0.9);
          --lk-sheet-bg: #0d213f;
          --lk-invert-bg: #3b82f6;
          --lk-invert-fg: #ffffff;
        }

        @keyframes lkHeaderSlideDown {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(0); }
        }
        .lk-header-sticky-anim {
          animation: lkHeaderSlideDown 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* Signature WUI clip-path 2-bar menu hover sweep */
        @keyframes lkBarAnim {
          0%, 100% { clip-path: inset(-2px 0); }
          42% { clip-path: inset(-2px 0 -2px 100%); }
          43% { clip-path: inset(-2px 100% -2px 0); }
        }
        .lk-burger:hover .lk-bar-1 {
          animation: lkBarAnim 0.8s cubic-bezier(0.44, 1.1, 0.53, 0.99) 1 forwards;
        }
        .lk-burger:hover .lk-bar-2 {
          animation: lkBarAnim 0.8s cubic-bezier(0.44, 1.1, 0.53, 0.99) 0.1s 1 forwards;
        }

        /* 3D Perspective flip dropdown */
        .lk-dropdown-panel {
          transform-origin: top center;
          transform: perspective(360px) rotateX(-16deg);
          opacity: 0;
          visibility: hidden;
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, visibility 0.2s ease;
        }
        .lk-nav-item:hover .lk-dropdown-panel,
        .lk-nav-item:focus-within .lk-dropdown-panel {
          transform: perspective(360px) rotateX(0deg);
          opacity: 1;
          visibility: visible;
        }

        /* Animated left dash on submenu hover */
        .lk-sub-link {
          position: relative;
          transition: padding-left 0.3s cubic-bezier(0.22, 1, 0.36, 1), color 0.25s ease;
        }
        .lk-sub-link::before {
          content: "";
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          height: 2px;
          width: 0;
          background-color: var(--lk-fg);
          transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-sub-link:hover {
          padding-left: 24px;
          color: var(--lk-fg);
        }
        .lk-sub-link:hover::before {
          width: 16px;
        }

        /* Contact link left-to-right hairline sweep */
        .lk-contact-link {
          position: relative;
          display: inline-block;
        }
        .lk-contact-link::after {
          content: "";
          position: absolute;
          bottom: -2px;
          right: 0;
          width: 0;
          height: 1px;
          background-color: var(--lk-fg);
          transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .lk-contact-link:hover::after {
          width: 100%;
          right: auto;
          left: 0;
        }
      `}</style>

      {/* STICKY EXPANDING HEADER */}
      <header
        className={`w-full z-50 transition-colors duration-300 ${
          isSticky
            ? "fixed top-0 left-0 right-0 lk-header-sticky-anim shadow-[0_1px_3px_rgba(18,20,32,0.14)] backdrop-blur-md"
            : "absolute top-0 left-0 right-0 bg-transparent"
        }`}
        style={{
          backgroundColor: isSticky ? "var(--lk-glass)" : "transparent",
          borderBottom: isSticky ? "1px solid var(--lk-border)" : "1px solid transparent",
        }}
      >
        {/* Container dynamically expands from max-w-[1280px] -> max-w-full when scrolled */}
        <div
          className={`mx-auto px-5 sm:px-8 lg:px-14 transition-[max-width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isSticky ? "max-w-full" : "max-w-[1280px]"
          }`}
        >
          <div className="flex items-center justify-between">
            {/* Brand Wordmark */}
            <a
              href="#top"
              onClick={(e) => e.preventDefault()}
              className="text-2xl font-extrabold tracking-tighter uppercase select-none py-5"
              style={{ color: "var(--lk-fg)" }}
            >
              {brandName}
            </a>

            {/* Center Navigation Links with 3D Perspective Dropdowns */}
            <nav className="hidden lg:block" aria-label="Primary Navigation">
              <ul className="flex items-center gap-10">
                {navItems.map((item) => (
                  <li key={item.label} className="lk-nav-item relative">
                    <a
                      href={item.href}
                      onClick={(e) => {
                        if (item.href.startsWith("#")) e.preventDefault();
                      }}
                      className={`inline-block text-[15px] font-medium uppercase tracking-wide transition-[padding] duration-500 ease-out hover:opacity-70 ${
                        isSticky ? "py-6" : "py-9"
                      }`}
                      style={{ color: "var(--lk-fg)" }}
                    >
                      {item.label}
                    </a>

                    {item.children && item.children.length > 0 && (
                      <div
                        className="lk-dropdown-panel absolute left-0 top-full w-[280px] py-7 px-8 shadow-2xl backdrop-blur-md"
                        style={{
                          backgroundColor: "var(--lk-glass)",
                          border: "1px solid var(--lk-border)",
                        }}
                      >
                        <ul className="space-y-3.5">
                          {item.children.map((sub) => (
                            <li key={sub.label}>
                              <a
                                href={sub.href}
                                onClick={(e) => {
                                  if (sub.href.startsWith("#")) e.preventDefault();
                                }}
                                className="lk-sub-link inline-block text-sm font-medium uppercase tracking-tight"
                                style={{ color: "var(--lk-muted)" }}
                              >
                                {sub.label}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            {/* Right 2-Bar Clip-Path Menu Trigger */}
            <div className="flex items-center gap-4">
              <span
                className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-widest opacity-60"
                style={{ color: "var(--lk-fg)" }}
              >
                {isSticky ? "FULL-WIDTH" : "CONTAINED"}
              </span>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Open Studio Menu"
                className="lk-burger group py-3 pl-3 cursor-pointer flex flex-col items-end justify-center gap-1.5"
              >
                <span
                  className="lk-bar-1 block h-[2px] w-10"
                  style={{ backgroundColor: "var(--lk-fg)" }}
                />
                <span
                  className="lk-bar-2 block h-[2px] w-10"
                  style={{ backgroundColor: "var(--lk-fg)" }}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* BACKDROP OVERLAY */}
      <div
        ref={overlayRef}
        onClick={() => setSheetOpen(false)}
        className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px] invisible opacity-0 cursor-pointer"
        aria-hidden="true"
      />

      {/* RIGHT PANE EDITORIAL SHEET */}
      <aside
        ref={sheetRef}
        data-lenis-prevent
        aria-label="Studio Navigation Drawer"
        className="fixed top-0 right-0 z-[100] h-full w-full sm:w-[450px] overflow-y-auto px-8 sm:px-12 py-10 shadow-2xl translate-x-[110%]"
        style={{
          backgroundColor: "var(--lk-sheet-bg)",
          color: "var(--lk-fg)",
          borderLeft: "1px solid var(--lk-border)",
        }}
      >
        {/* Top Row: Brand & Rotating Close Button */}
        <div className="lk-sheet-stagger flex items-center justify-between mb-16">
          <span className="text-2xl font-extrabold tracking-tighter uppercase">
            {brandName}
          </span>
          <button
            type="button"
            onClick={() => setSheetOpen(false)}
            aria-label="Close Menu"
            className="p-2 -mr-2 cursor-pointer transition-transform duration-300 ease-out hover:rotate-90"
            style={{ color: "var(--lk-fg)" }}
          >
            <X className="w-7 h-7 stroke-[1.5]" />
          </button>
        </div>

        {/* Intro Content */}
        <div className="lk-sheet-stagger mb-10">
          <h3 className="text-4xl font-bold tracking-tight leading-none mb-4">
            {sheetHeadline}
          </h3>
          <p className="text-[15px] leading-relaxed" style={{ color: "var(--lk-muted)" }}>
            {sheetBio}
          </p>
        </div>

        {/* Accordion Navigation Links (Mobile + Quick Jump) */}
        <div className="lk-sheet-stagger mb-10 border-t" style={{ borderColor: "var(--lk-border)" }}>
          {navItems.map((item) => {
            const isOpen = openAccordion === item.label;
            return (
              <div
                key={item.label}
                className="border-b"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <div className="flex items-center justify-between py-3.5">
                  <a
                    href={item.href}
                    onClick={(e) => {
                      if (item.href.startsWith("#")) e.preventDefault();
                      setSheetOpen(false);
                    }}
                    className="text-sm font-semibold uppercase tracking-wider"
                  >
                    {item.label}
                  </a>
                  {item.children && (
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? null : item.label)}
                      aria-label={`Toggle ${item.label} submenu`}
                      className="w-7 h-7 flex items-center justify-center rounded-sm border cursor-pointer transition-colors"
                      style={{ borderColor: "var(--lk-border)" }}
                    >
                      {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
                {item.children && isOpen && (
                  <ul className="pb-4 pl-3 space-y-2">
                    {item.children.map((sub) => (
                      <li key={sub.label}>
                        <a
                          href={sub.href}
                          onClick={(e) => {
                            if (sub.href.startsWith("#")) e.preventDefault();
                            setSheetOpen(false);
                          }}
                          className="text-xs uppercase tracking-wider opacity-75 hover:opacity-100"
                        >
                          {sub.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* 4-Column Mini Lookbook Gallery */}
        <div className="lk-sheet-stagger mb-12">
          <div className="grid grid-cols-4 gap-2">
            {SHEET_GALLERY.map((src, idx) => (
              <a
                key={idx}
                href="#gallery"
                onClick={(e) => e.preventDefault()}
                className="group block aspect-square overflow-hidden"
              >
                <img
                  src={src}
                  alt={`Studio work ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                />
              </a>
            ))}
          </div>
        </div>

        {/* Contact Information */}
        <div className="lk-sheet-stagger mb-12">
          <h4 className="text-lg font-bold uppercase tracking-tight mb-4">Information</h4>
          <ul className="space-y-2 text-[17px]" style={{ color: "var(--lk-muted)" }}>
            <li>
              <a href={`tel:${phone.replace(/\s+/g, "")}`} className="lk-contact-link hover:text-[var(--lk-fg)]">
                {phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${email}`} className="lk-contact-link hover:text-[var(--lk-fg)]">
                {email}
              </a>
            </li>
            <li>
              <a
                href="#map"
                onClick={(e) => e.preventDefault()}
                className="lk-contact-link hover:text-[var(--lk-fg)]"
              >
                {address}
              </a>
            </li>
          </ul>
        </div>

        {/* Social Links */}
        <div className="lk-sheet-stagger">
          <h4 className="text-lg font-bold uppercase tracking-tight mb-4">Follow Us</h4>
          <div className="flex items-center gap-2.5">
            {["IG", "DR", "BE", "YT"].map((code) => (
              <a
                key={code}
                href="#social"
                onClick={(e) => e.preventDefault()}
                className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors duration-300 hover:bg-[var(--lk-invert-bg)] hover:text-[var(--lk-invert-fg)] hover:border-[var(--lk-invert-bg)]"
                style={{ borderColor: "var(--lk-border)" }}
              >
                {code}
              </a>
            ))}
          </div>
        </div>
      </aside>

      {/* SCROLLABLE EDITORIAL SHOWCASE CANVAS (Demonstrates Sticky Full-Width Expansion) */}
      {showDemoCanvas && (
        <div className="relative">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-14 pt-36 sm:pt-44 pb-24 min-h-[88vh] flex flex-col justify-between">
            <div className="max-w-4xl space-y-6">
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em]" style={{ color: "var(--lk-muted)" }}>
                <span>Creative Digital Studio</span>
                <span className="w-10 h-px inline-block" style={{ backgroundColor: "var(--lk-border)" }} />
                <span>Scroll to Expand Header</span>
              </div>
              <h1
                className="text-[clamp(3rem,8vw,6.8rem)] font-medium leading-[0.95] tracking-tight"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Editorial Architecture <br />
                <span className="italic font-normal">in Motion</span>
              </h1>
              <p className="max-w-xl text-base sm:text-lg leading-relaxed" style={{ color: "var(--lk-muted)" }}>
                Scroll down past 140px to see the contained navigation header slide down into a
                full-width frosted sticky bar, or click the two-bar icon on the right to reveal the
                studio off-canvas sheet.
              </p>
            </div>

            <div className="pt-16 flex items-center justify-between border-t" style={{ borderColor: "var(--lk-border)" }}>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="px-6 py-3 rounded-full text-xs font-semibold uppercase tracking-widest cursor-pointer transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: "var(--lk-invert-bg)",
                  color: "var(--lk-invert-fg)",
                }}
              >
                Open Right Pane Sheet
              </button>
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest animate-bounce" style={{ color: "var(--lk-muted)" }}>
                <span>Scroll to test sticky grow</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Lower Scroll Zone so users can test sticky full-width expansion */}
          <div
            className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-14 py-28 border-t"
            style={{ borderColor: "var(--lk-border)" }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  num: "01",
                  title: "Contained -> Full Width",
                  desc: "Transitions container max-width from 1280px to 100% seamlessly once the sticky threshold is crossed.",
                },
                {
                  num: "02",
                  title: "3D Perspective Menus",
                  desc: "Hover any top-level link to experience the rotateX(-16deg) perspective dropdown with animated ink dashes.",
                },
                {
                  num: "03",
                  title: "Right Editorial Sheet",
                  desc: "GSAP expo.out slide-over drawer complete with lookbook gallery, accordions, contact details, and social circles.",
                },
              ].map((card) => (
                <div
                  key={card.num}
                  className="p-8 border space-y-4"
                  style={{ borderColor: "var(--lk-border)" }}
                >
                  <span className="font-mono text-xs opacity-50">{card.num}</span>
                  <h3 className="text-xl font-semibold tracking-tight">{card.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--lk-muted)" }}>
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default NavbarStickyExpand;
