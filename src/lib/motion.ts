import type { Transition, Variants } from "motion/react";
import { useReducedMotion } from "motion/react";

/**
 * Standardized WUI Spring Physics Presets
 */
export const wuiSpring = {
  snappy: {
    type: "spring",
    stiffness: 380,
    damping: 30,
    mass: 0.8,
  } as Transition,

  smooth: {
    type: "spring",
    stiffness: 260,
    damping: 28,
    mass: 1,
  } as Transition,

  editorial: {
    duration: 0.75,
    ease: [0.16, 1, 0.3, 1],
  } as Transition,
};

/**
 * Creates staggered child animation variants for container elements
 */
export function createStaggerContainer(
  staggerChildren = 0.08,
  delayChildren = 0.05
): Variants {
  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren,
        delayChildren,
      },
    },
  };
}

/**
 * Creates fade-up motion variants with optional y-distance and blur
 */
export function createFadeUp(distance = 24, blur = 6): Variants {
  return {
    hidden: {
      opacity: 0,
      y: distance,
      filter: blur > 0 ? `blur(${blur}px)` : "none",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: wuiSpring.smooth,
    },
  };
}

/**
 * Ready-to-spread micro-interaction props for interactive buttons, cards, and pills
 */
export function createScaleTap(hoverScale = 1.02, tapScale = 0.98) {
  return {
    whileHover: { scale: hoverScale, transition: wuiSpring.snappy },
    whileTap: { scale: tapScale, transition: wuiSpring.snappy },
  };
}

/**
 * Hook to check reduced motion preference with fallback
 */
export function useWuiReducedMotion(): boolean {
  const prefersReduced = useReducedMotion();
  return Boolean(prefersReduced);
}

/**
 * Motion configuration adapter that disables heavy motion when reduced motion is preferred
 */
export function getAccessibleTransition(
  transition: Transition,
  prefersReduced: boolean
): Transition {
  if (prefersReduced) {
    return { duration: 0.01 };
  }
  return transition;
}
