"use client";

import React, { useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";

export interface NavFloatingPillLink {
  label: string;
  href: string;
}

export interface NavFloatingPillProps {
  /** Centered italic brand wordmark */
  brandName?: string;
  /** Navigation links inside the morphing menu drawer */
  links?: NavFloatingPillLink[];
  /** Optional contact email displayed at the bottom of the drawer */
  email?: string;
  /** Accent color for the menu button and link roll-up hover */
  accentColor?: string;
  /** Initial polarity of the pill */
  initialDark?: boolean;
  /** Controlled or callback handler when polarity toggles */
  onToggleTheme?: (isDark: boolean) => void;
  className?: string;
}

const DEFAULT_LINKS: NavFloatingPillLink[] = [
  { label: "Home", href: "#home" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Exhibitions", href: "#exhibitions" },
  { label: "Voices", href: "#voices" },
  { label: "Method", href: "#method" },
  { label: "Contact", href: "#contact" },
];

export function NavFloatingPill({
  brandName = "WAFASTARZ STUDIO",
  links = DEFAULT_LINKS,
  email = "hello@wafastarz.site",
  accentColor = "#C84B24",
  initialDark = false,
  onToggleTheme,
  className = "",
}: NavFloatingPillProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(initialDark);

  const handleThemeToggle = () => {
    const next = !isDark;
    setIsDark(next);
    onToggleTheme?.(next);
  };

  const pillSurface = isDark
    ? "bg-[#F6F3EC]/95 text-[#111110] border border-black/10"
    : "bg-[#111110]/95 text-[#F6F3EC] border border-white/10";
  const toggleSurface = isDark
    ? "bg-[#111110]/10 hover:bg-[#111110]/20 text-[#111110]"
    : "bg-[#F6F3EC]/12 hover:bg-[#F6F3EC]/22 text-[#F6F3EC]";

  return (
    <header
      className={`fixed top-5 inset-x-0 z-50 w-full flex justify-center px-4 pointer-events-none ${className}`}
    >
      <div
        className={`pointer-events-auto relative w-full max-w-[356px] backdrop-blur-md shadow-2xl transition-[border-radius,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${pillSurface} ${
          menuOpen ? "rounded-[28px]" : "rounded-full"
        }`}
      >
        <div className="flex items-center justify-between p-1.5 pl-2 pr-2">
          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${toggleSurface}`}
          >
            {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
            }}
            className="italic uppercase text-lg sm:text-[21px] tracking-[-0.02em] px-3 select-none whitespace-nowrap"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            {brandName}
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            style={{ backgroundColor: accentColor }}
            className="h-10 w-10 rounded-full text-[#F6F3EC] flex items-center justify-center transition-transform active:scale-95 hover:brightness-110 cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            menuOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <nav
              aria-label="Primary navigation"
              className="px-6 pt-5 pb-7 flex flex-col items-center text-center"
            >
              <span className="text-[10px] uppercase tracking-[0.16em] opacity-45 mb-3 font-medium">
                Navigation
              </span>
              <ul className="space-y-1.5">
                {links.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        setMenuOpen(false);
                      }}
                      className="group relative block h-[34px] overflow-hidden text-[26px] uppercase leading-[34px] tracking-[-0.01em]"
                      style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                    >
                      <span className="block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        style={{ color: accentColor }}
                        className="block italic transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
                      >
                        {item.label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>

              {email && (
                <div className="mt-6 pt-5 border-t border-current/12 w-full flex flex-col items-center">
                  <a
                    href={`mailto:${email}`}
                    className="text-[11px] uppercase tracking-[0.12em] opacity-70 hover:opacity-100 transition-opacity font-medium"
                  >
                    {email}
                  </a>
                </div>
              )}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

export default NavFloatingPill;

/**
 * Interactive Specimen Viewport
 */
export function NavFloatingPillDemo(props: NavFloatingPillProps) {
  const [darkBg, setDarkBg] = useState(props.initialDark ?? false);

  return (
    <div
      className={`relative min-h-[540px] w-full flex flex-col items-center justify-center transition-colors duration-500 ${
        darkBg ? "bg-[#0D0D0C] text-[#F6F3EC]" : "bg-[#F6F3EC] text-[#111110]"
      }`}
    >
      <NavFloatingPill
        {...props}
        initialDark={darkBg}
        onToggleTheme={setDarkBg}
        className="!absolute top-8"
      />
      <div className="text-center px-6 pt-24 space-y-2">
        <p
          className="italic text-3xl sm:text-5xl tracking-[-0.03em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          Click the menu or polarity button above
        </p>
        <p className="text-xs uppercase tracking-[0.12em] opacity-60">
          Dual-layer roll-up links with live surface inversion
        </p>
      </div>
    </div>
  );
}
