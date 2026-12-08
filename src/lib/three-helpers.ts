"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Resolves a CSS variable (e.g. "--primary" or "--foreground") into a THREE.Color and RGB tuple
 */
export function resolveCssColorToThree(
  cssVarName: string,
  fallbackHex = "#ffffff"
): { color: THREE.Color; rgb: [number, number, number] } {
  if (typeof window === "undefined") {
    const fallback = new THREE.Color(fallbackHex);
    return {
      color: fallback,
      rgb: [fallback.r, fallback.g, fallback.b],
    };
  }

  const rawVar = cssVarName.startsWith("--") ? cssVarName : `--${cssVarName}`;
  const computed = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(rawVar)
    .trim();

  const color = new THREE.Color();
  try {
    if (computed) {
      color.setStyle(computed);
    } else {
      color.set(fallbackHex);
    }
  } catch {
    color.set(fallbackHex);
  }

  return {
    color,
    rgb: [color.r, color.g, color.b],
  };
}

export interface PointerNormalized {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

/**
 * Tracks normalized pointer coordinates [-1, 1] with smooth damping (lerp)
 */
export function usePointerNormalized(damping = 0.08) {
  const pointerRef = useRef<PointerNormalized>({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
  });

  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    let animationFrameId: number;

    const handlePointerMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      const targetX = (e.clientX / innerWidth) * 2 - 1;
      const targetY = -(e.clientY / innerHeight) * 2 + 1;

      pointerRef.current.targetX = targetX;
      pointerRef.current.targetY = targetY;
    };

    const updateLoop = () => {
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * damping;
      p.y += (p.targetY - p.y) * damping;

      setCoords({ x: p.x, y: p.y });
      animationFrameId = requestAnimationFrame(updateLoop);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    animationFrameId = requestAnimationFrame(updateLoop);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, [damping]);

  return { coords, pointerRef };
}
