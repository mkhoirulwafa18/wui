"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
  ArrowRight,
  Waves,
} from "lucide-react";
import { GitHubIcon as Github } from "@/components/ui/github-icon";
import { SITE_CONFIG } from "@/config/site";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { registry } from "@/registry";
import { getNormalizedItemType } from "@/registry/schema";
import { WuiLogo } from "@/components/shell/wui-logo";
import { useMarketingLenis } from "@/components/shell/marketing-lenis-provider";

interface VaultCategoryLink {
  slug: string;
  label: string;
}

const VAULT_MENU_CATEGORIES: VaultCategoryLink[] = [
  { slug: "buttons", label: "Buttons & Links" },
  { slug: "cursor-animations", label: "Cursor & Hover" },
  { slug: "text-animations", label: "Text Animations" },
  { slug: "scroll-animations", label: "Scroll Animations" },
  { slug: "sliders-marquees", label: "Sliders & Marquees" },
  { slug: "loaders-intros", label: "Loaders & Intros" },
  { slug: "navigations-menus", label: "Navigation & Menus" },
  { slug: "gallery-images", label: "Gallery & Media" },
];

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { enabled: lenisEnabled, toggle: toggleLenis, scrollTo } = useMarketingLenis();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [catalogMenuOpen, setCatalogMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const counts = useMemo(() => {
    const total = registry.length;
    const primitives = registry.filter(
      (i) => getNormalizedItemType(i.itemType) === "primitive"
    ).length;
    const sections = registry.filter(
      (i) => getNormalizedItemType(i.itemType) === "section"
    ).length;
    const free = registry.filter((i) => i.tier === "free").length;
    const pro = registry.filter((i) => i.tier === "pro").length;
    return { total, primitives, sections, free, pro };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 28);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setCatalogMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleOpenCatalog = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setCatalogMenuOpen(true);
  };

  const handleDelayedCloseCatalog = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => {
      setCatalogMenuOpen(false);
    }, 150);
  };

  const handleHashNav = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    if (pathname === "/") {
      e.preventDefault();
      setMobileMenuOpen(false);
      scrollTo(hash);
    }
  };

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return registry.slice(0, 14);
    return registry.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        String(item.category).toLowerCase().includes(q) ||
        item.engines.some((eng) => eng.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[background-color,padding] duration-300 ease-out-expo ${
          scrolled
            ? "bg-[#0B0B0C]/90 backdrop-blur-md py-3.5"
            : "bg-transparent py-5"
        }`}
      >
        <div className="mx-auto max-w-[1360px] px-6 lg:px-10 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link
            href="/"
            className="inline-flex items-center shrink-0 transition-transform duration-200 active:scale-[0.97]"
            aria-label="WUI Home"
          >
            <WuiLogo variant="slabs" wordmarkStyle="serif" size={24} theme="dark" />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#C8C3B9]"
          >
            {/* Vault Mega Dropdown */}
            <div
              className="relative"
              onMouseEnter={handleOpenCatalog}
              onMouseLeave={handleDelayedCloseCatalog}
            >
              <button
                type="button"
                onClick={() => setCatalogMenuOpen((prev) => !prev)}
                aria-expanded={catalogMenuOpen}
                className="inline-flex items-center gap-1.5 py-1.5 text-[#F4F2ED] hover:text-white transition-colors duration-200 cursor-pointer"
              >
                <span>Vault</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#A5A096] transition-transform duration-200 ease-out-expo ${
                    catalogMenuOpen ? "rotate-180 text-[#F4F2ED]" : ""
                  }`}
                />
              </button>

              {catalogMenuOpen && (
                <div
                  onMouseEnter={handleOpenCatalog}
                  onMouseLeave={handleDelayedCloseCatalog}
                  className="absolute top-full left-0 mt-3 w-[540px] rounded-2xl bg-[#141416] p-5 shadow-2xl z-50 before:content-[''] before:absolute before:-top-3 before:inset-x-0 before:h-3"
                >
                  <div className="flex items-center justify-between pb-4 mb-4 bg-[#141416]">
                    <span className="text-sm font-semibold text-[#F4F2ED]">
                      {counts.total} components across primitives &amp; scenes
                    </span>
                    <Link
                      href="/vault"
                      onClick={() => setCatalogMenuOpen(false)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#E8664A] hover:text-[#F4F2ED] transition-colors"
                    >
                      <span>Browse all</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-12 gap-5">
                    <div className="col-span-7 grid grid-cols-1 gap-1">
                      {VAULT_MENU_CATEGORIES.map((cat) => {
                        const catCount = registry.filter(
                          (it) =>
                            it.category === cat.slug ||
                            it.categories?.includes(cat.slug)
                        ).length;
                        return (
                          <Link
                            key={cat.slug}
                            href={`/vault?category=${cat.slug}`}
                            onClick={() => setCatalogMenuOpen(false)}
                            className="group flex items-center justify-between rounded-lg px-3 py-2 text-sm text-[#D6D2C9] hover:bg-[#1E1E22] hover:text-[#F4F2ED] transition-colors"
                          >
                            <span>{cat.label}</span>
                            <span className="text-sm text-[#8F8A80] group-hover:text-[#F4F2ED]">
                              {catCount}
                            </span>
                          </Link>
                        );
                      })}
                    </div>

                    <div className="col-span-5 flex flex-col justify-between rounded-xl bg-[#1B1B1F] p-4">
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-[#F4F2ED]">
                          Full-bleed Scenes
                        </p>
                        <p className="text-sm text-[#A8A39A] leading-relaxed">
                          {counts.sections} complete sections with Three.js, GSAP ScrollTrigger &amp; Lenis.
                        </p>
                      </div>
                      <div className="pt-4 space-y-2">
                        <Link
                          href="/vault?type=primitive"
                          onClick={() => setCatalogMenuOpen(false)}
                          className="flex items-center justify-between rounded-lg bg-[#25252A] px-3 py-2 text-sm text-[#F4F2ED] hover:bg-[#2E2E35] transition-colors"
                        >
                          <span>Primitives</span>
                          <span className="text-[#C8C3B9]">{counts.primitives}</span>
                        </Link>
                        <Link
                          href="/vault?type=section"
                          onClick={() => setCatalogMenuOpen(false)}
                          className="flex items-center justify-between rounded-lg bg-[#25252A] px-3 py-2 text-sm text-[#F4F2ED] hover:bg-[#2E2E35] transition-colors"
                        >
                          <span>Sections</span>
                          <span className="text-[#E8664A]">{counts.sections}</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/#architecture"
              onClick={(e) => handleHashNav(e, "#architecture")}
              className="py-1.5 hover:text-[#F4F2ED] transition-colors duration-200"
            >
              Recipes
            </Link>

            <Link
              href="/studio"
              className="py-1.5 hover:text-[#F4F2ED] transition-colors duration-200"
            >
              Page Studio
            </Link>

            <Link
              href="/vault/easings"
              className="py-1.5 hover:text-[#F4F2ED] transition-colors duration-200"
            >
              Easings
            </Link>

            <Link
              href="/vault/installation"
              className="py-1.5 hover:text-[#F4F2ED] transition-colors duration-200"
            >
              Install
            </Link>

            <Link
              href="/sponsors"
              className="py-1.5 hover:text-[#F4F2ED] transition-colors duration-200"
            >
              Sponsors
            </Link>
          </nav>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Live Lenis Smooth Scroll Toggle */}
            <button
              type="button"
              onClick={toggleLenis}
              title={
                lenisEnabled
                  ? "Lenis smooth scrolling active — click to switch to native scroll"
                  : "Native scrolling active — click to enable Lenis smooth scroll"
              }
              aria-pressed={lenisEnabled}
              className={`hidden md:inline-flex items-center gap-2 rounded-full px-3.5 h-9 text-sm font-medium transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer ${
                lenisEnabled
                  ? "bg-[#1A1A1E] text-[#F4F2ED] hover:bg-[#232328]"
                  : "bg-[#141416] text-[#9E998F] hover:text-[#F4F2ED]"
              }`}
            >
              <Waves className="h-3.5 w-3.5 text-[#E8664A]" />
              <span>{lenisEnabled ? "Lenis On" : "Lenis Off"}</span>
            </button>

            {/* GitHub Link */}
            <a
              href={SITE_CONFIG.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WUI on GitHub"
              title="Star WUI on GitHub"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#161619] hover:bg-[#222227] text-[#D6D2C9] hover:text-[#F4F2ED] transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97]"
            >
              <Github className="h-4 w-4" />
            </a>

            {/* Quick Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search vault components"
              className="inline-flex h-9 w-9 sm:w-auto sm:px-3.5 items-center justify-center gap-2 rounded-full bg-[#161619] hover:bg-[#222227] text-[#D6D2C9] hover:text-[#F4F2ED] text-sm transition-[background-color,color,transform] duration-200 ease-out-expo active:scale-[0.97] cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span className="hidden xl:inline text-[#9E998F]">Search</span>
            </button>

            {/* Primary Tactile Roll-Up CTA */}
            <Link
              href="/vault"
              className="hidden sm:inline-flex group relative h-9 items-center justify-center overflow-hidden rounded-full bg-[#F4F2ED] px-5 text-sm font-semibold text-[#0B0B0C] transition-[background-color,transform] duration-200 ease-out-expo hover:bg-white active:scale-[0.97]"
            >
              <span className="flex items-center gap-1.5 transition-transform duration-300 ease-out-expo group-hover:-translate-y-8">
                <span>Open Vault</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span
                aria-hidden="true"
                className="absolute flex items-center gap-1.5 translate-y-8 transition-transform duration-300 ease-out-expo group-hover:translate-y-0"
              >
                <span>{counts.total} Blocks</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full bg-[#161619] text-[#F4F2ED] hover:bg-[#242429] transition-transform duration-150 active:scale-[0.95] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Zero-Re-Render Scroll Progress Hairline driven by Lenis */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] origin-left bg-[#E8664A] pointer-events-none transition-opacity duration-300"
          style={{
            transform: "scaleX(var(--wui-scroll-progress, 0))",
            opacity: scrolled ? 0.9 : 0,
          }}
        />

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 mx-6 rounded-2xl bg-[#141416] p-4 space-y-1.5 shadow-2xl">
            <Link
              href="/vault"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#F4F2ED] hover:bg-[#1E1E22]"
            >
              <span>Browse Vault ({counts.total})</span>
              <ArrowRight className="h-4 w-4 text-[#9E998F]" />
            </Link>
            <Link
              href="/#architecture"
              onClick={(e) => handleHashNav(e, "#architecture")}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] hover:bg-[#1E1E22]"
            >
              <span>Scene Recipes</span>
              <ArrowRight className="h-4 w-4 text-[#9E998F]" />
            </Link>
            <Link
              href="/studio"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] hover:bg-[#1E1E22]"
            >
              <span>Page Studio</span>
              <ArrowUpRight className="h-4 w-4 text-[#9E998F]" />
            </Link>
            <Link
              href="/vault/easings"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] hover:bg-[#1E1E22]"
            >
              <span>Easings Playground</span>
              <ArrowUpRight className="h-4 w-4 text-[#9E998F]" />
            </Link>
            <Link
              href="/vault/installation"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] hover:bg-[#1E1E22]"
            >
              <span>Installation Guide</span>
              <ArrowUpRight className="h-4 w-4 text-[#9E998F]" />
            </Link>
            <Link
              href="/sponsors"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] hover:bg-[#1E1E22]"
            >
              <span>Sponsors &amp; Support</span>
              <ArrowRight className="h-4 w-4 text-[#E8664A]" />
            </Link>
            <button
              type="button"
              onClick={toggleLenis}
              className="w-full flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-[#D6D2C9] bg-[#1C1C20] hover:bg-[#24242A] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Waves className="h-4 w-4 text-[#E8664A]" />
                <span>Lenis Smooth Scroll</span>
              </span>
              <span className="text-sm font-semibold text-[#F4F2ED]">
                {lenisEnabled ? "On" : "Off"}
              </span>
            </button>
          </div>
        )}
      </header>

      {/* Command Search Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden bg-[#141416] border-0 text-[#F4F2ED] rounded-2xl shadow-2xl">
          <DialogHeader className="p-4 flex-row items-center gap-3 space-y-0 bg-[#1A1A1E]">
            <DialogTitle className="sr-only">Search WUI Vault</DialogTitle>
            <Search className="h-4 w-4 text-[#9E998F] shrink-0" />
            <input
              type="text"
              placeholder={`Search ${counts.total} blocks by name, category, or engine...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-base text-[#F4F2ED] placeholder:text-[#8F8A80] focus:outline-none"
              autoFocus
            />
          </DialogHeader>

          <div
            data-lenis-prevent
            className="max-h-[380px] overflow-y-auto p-2 space-y-1"
          >
            {filteredSections.length > 0 ? (
              filteredSections.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    router.push(`/vault/${item.name}`);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-[#202025] text-left transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 pr-3">
                    <span className="block text-sm font-medium text-[#F4F2ED] group-hover:text-white truncate">
                      {item.title}
                    </span>
                    <span className="block text-sm text-[#9E998F] truncate">
                      {String(item.category).replace(/-/g, " ")}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-[#C8C3B9] shrink-0">
                    {item.engines[0]?.toUpperCase() || "OSS"}
                  </span>
                </button>
              ))
            ) : (
              <div className="py-10 text-center text-sm text-[#9E998F]">
                No matching blocks found.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default SiteHeader;
