"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface MarketingLenisContextValue {
  enabled: boolean;
  setEnabled: (val: boolean) => void;
  toggle: () => void;
  scrollTo: (target: string | number | HTMLElement) => void;
}

const MarketingLenisContext = createContext<MarketingLenisContextValue>({
  enabled: true,
  setEnabled: () => {},
  toggle: () => {},
  scrollTo: () => {},
});

export function useMarketingLenis() {
  return useContext(MarketingLenisContext);
}

export function MarketingLenisProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [enabled, setEnabledState] = useState(true);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem("wui_marketing_lenis");
      if (saved === "false") {
        setEnabledState(false);
      }
    } catch {}
  }, []);

  const setEnabled = useCallback((val: boolean) => {
    setEnabledState(val);
    try {
      window.sessionStorage.setItem("wui_marketing_lenis", String(val));
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setEnabledState((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem("wui_marketing_lenis", String(next));
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      lenisRef.current = null;
      return;
    }

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      lerp: 0.12,
      duration: 0.95,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
      autoRaf: false,
    });

    lenisRef.current = lenis;

    const onScroll = ({ progress }: { progress: number }) => {
      ScrollTrigger.update();
      document.documentElement.style.setProperty(
        "--wui-scroll-progress",
        String(progress || 0)
      );
    };
    lenis.on("scroll", onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.refresh();
    };
  }, [enabled]);

  const scrollTo = useCallback((target: string | number | HTMLElement) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -72, duration: 1.25 });
      return;
    }
    if (typeof target === "number") {
      window.scrollTo({ top: target, behavior: "smooth" });
    } else if (typeof target === "string") {
      const el = document.querySelector(target);
      el?.scrollIntoView({ behavior: "smooth" });
    } else if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  return (
    <MarketingLenisContext.Provider
      value={{ enabled, setEnabled, toggle, scrollTo }}
    >
      {children}
    </MarketingLenisContext.Provider>
  );
}

export default MarketingLenisProvider;
