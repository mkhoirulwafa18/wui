import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ScrollTrigger,
  SplitText,
  Flip,
  Observer,
  CustomEase,
} from "gsap/all";
import type React from "react";

// Safe SSR registration: registers all plugins once on client side
if (typeof window !== "undefined") {
  gsap.registerPlugin(
    useGSAP,
    ScrollTrigger,
    SplitText,
    Flip,
    Observer,
    CustomEase
  );
}

export interface MagneticHoverOptions {
  strength?: number;
  ease?: string;
  duration?: number;
}

/**
 * Silky-smooth magnetic pull micro-interaction for buttons, badges, and links
 */
export function useMagneticHover<T extends HTMLElement = HTMLElement>(
  targetRef: React.RefObject<T | null>,
  options: MagneticHoverOptions = {}
) {
  const { strength = 0.35, ease = "power3.out", duration = 0.5 } = options;

  useGSAP(
    () => {
      const el = targetRef.current;
      if (!el || typeof window === "undefined") return;

      const xTo = gsap.quickTo(el, "x", { duration, ease });
      const yTo = gsap.quickTo(el, "y", { duration, ease });

      const handleMouseMove = (e: MouseEvent) => {
        const { clientX, clientY } = e;
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dx = (clientX - centerX) * strength;
        const dy = (clientY - centerY) * strength;
        xTo(dx);
        yTo(dy);
      };

      const handleMouseLeave = () => {
        xTo(0);
        yTo(0);
      };

      el.addEventListener("mousemove", handleMouseMove);
      el.addEventListener("mouseleave", handleMouseLeave);

      return () => {
        el.removeEventListener("mousemove", handleMouseMove);
        el.removeEventListener("mouseleave", handleMouseLeave);
      };
    },
    { scope: targetRef, dependencies: [strength, ease, duration] }
  );
}

export interface SplitTextRevealOptions {
  type?: "lines,words" | "words,chars" | "lines" | "words" | "chars";
  mask?: boolean | string;
  autoSplit?: boolean;
  stagger?: number;
  duration?: number;
  delay?: number;
  ease?: string;
  onComplete?: () => void;
}

/**
 * Accessible masked headline reveal with GSAP SplitText
 */
export function animateSplitTextReveal(
  target: gsap.DOMTarget,
  options: SplitTextRevealOptions = {}
) {
  if (typeof window === "undefined") return null;

  const {
    type = "lines,words",
    mask = "lines",
    autoSplit = true,
    stagger = 0.08,
    duration = 0.9,
    delay = 0,
    ease = "power4.out",
    onComplete,
  } = options;

  const split = SplitText.create(target, {
    type,
    linesClass: mask ? "overflow-hidden" : undefined,
    autoSplit,
  });

  const animTargets = split.lines.length > 0 ? split.lines : split.words;

  const tl = gsap.timeline({ onComplete });
  tl.from(animTargets, {
    yPercent: 110,
    opacity: 0,
    duration,
    stagger,
    delay,
    ease,
    clearProps: "transform",
  });

  return { timeline: tl, split };
}

export interface ScrollScrubOptions {
  trigger: gsap.DOMTarget;
  animationVars: gsap.TweenVars;
  start?: string;
  end?: string;
  scrub?: boolean | number;
  markers?: boolean;
}

/**
 * Standardized ScrollTrigger scrub helper with automatic lifecycle handling
 */
export function createScrollScrub(options: ScrollScrubOptions) {
  if (typeof window === "undefined") return null;

  const {
    trigger,
    animationVars,
    start = "top 80%",
    end = "bottom 20%",
    scrub = 1,
    markers = false,
  } = options;

  return gsap.to(trigger, {
    ...animationVars,
    scrollTrigger: {
      trigger,
      start,
      end,
      scrub,
      markers,
    },
  });
}

export interface SmoothCursorOptions {
  containerRef?: React.RefObject<HTMLElement | null>;
  cursorRef: React.RefObject<HTMLElement | null>;
  labelRef?: React.RefObject<HTMLElement | null>;
  duration?: number;
  ease?: string;
}

/**
 * High-performance smooth magnetic blend cursor using GSAP quickTo
 * Automatically disables on mobile touch devices (pointer: coarse)
 */
export function useSmoothCursor(options: SmoothCursorOptions) {
  const {
    containerRef,
    cursorRef,
    labelRef,
    duration = 0.25,
    ease = "power3.out",
  } = options;

  useGSAP(
    () => {
      if (typeof window === "undefined") return;
      if (window.matchMedia("(pointer: coarse)").matches) return;

      const cursor = cursorRef.current;
      if (!cursor) return;

      const xTo = gsap.quickTo(cursor, "x", { duration, ease });
      const yTo = gsap.quickTo(cursor, "y", { duration, ease });

      const targetScope = containerRef?.current ?? window;

      const onMouseMove = (e: MouseEvent | Event) => {
        const mouseEvent = e as MouseEvent;
        const x = mouseEvent.clientX;
        const y = mouseEvent.clientY;
        xTo(x);
        yTo(y);

        // Check for interactive targets under pointer
        const target = mouseEvent.target as HTMLElement | null;
        const cursorTarget = target?.closest("[data-cursor]") as HTMLElement | null;

        if (cursorTarget) {
          const action = cursorTarget.getAttribute("data-cursor") || "view";
          gsap.to(cursor, {
            scale: 2.8,
            duration: 0.3,
            ease: "power2.out",
            overwrite: "auto",
          });
          if (labelRef?.current) {
            labelRef.current.textContent = action.toUpperCase();
            gsap.to(labelRef.current, { opacity: 1, duration: 0.2 });
          }
        } else {
          gsap.to(cursor, {
            scale: 1,
            duration: 0.3,
            ease: "power2.out",
            overwrite: "auto",
          });
          if (labelRef?.current) {
            gsap.to(labelRef.current, { opacity: 0, duration: 0.2 });
          }
        }
      };

      const onMouseLeave = () => {
        gsap.to(cursor, { opacity: 0, duration: 0.2 });
      };

      const onMouseEnter = () => {
        gsap.to(cursor, { opacity: 1, duration: 0.2 });
      };

      targetScope.addEventListener("mousemove", onMouseMove as EventListener);
      targetScope.addEventListener("mouseleave", onMouseLeave as EventListener);
      targetScope.addEventListener("mouseenter", onMouseEnter as EventListener);

      return () => {
        targetScope.removeEventListener("mousemove", onMouseMove as EventListener);
        targetScope.removeEventListener("mouseleave", onMouseLeave as EventListener);
        targetScope.removeEventListener("mouseenter", onMouseEnter as EventListener);
      };
    },
    { scope: containerRef }
  );
}

export {
  gsap,
  useGSAP,
  ScrollTrigger,
  SplitText,
  Flip,
  Observer,
  CustomEase,
};
