"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface LenisSmoothScrollProps {
  enabled?: boolean;
  lerp?: number;
  duration?: number;
}

/**
 * LenisSmoothScroll
 *
 * Mounts a single inertia-damped Lenis smooth-scroll instance synchronized directly
 * with GSAP ScrollTrigger via `gsap.ticker`. Safely respects `prefers-reduced-motion`
 * and tears down cleanly when toggled off or unmounted.
 */
export function LenisSmoothScroll({
  enabled = true,
  lerp = 0.085,
  duration = 1.15,
}: LenisSmoothScrollProps) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp,
      duration,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      autoRaf: false,
    });

    const onScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      window.clearTimeout(refreshTimer);
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      ScrollTrigger.refresh();
    };
  }, [enabled, lerp, duration]);

  return null;
}

export default LenisSmoothScroll;
