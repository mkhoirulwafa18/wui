"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PropsWithChildren } from "react";

// Dynamic import of R3F Canvas to prevent SSR issues
const Canvas = dynamic(
  () => import("@react-three/fiber").then((mod) => mod.Canvas),
  { ssr: false }
);

export interface ThreeSceneShellProps extends PropsWithChildren {
  className?: string;
  fallback?: React.ReactNode;
  camera?: { position?: [number, number, number]; fov?: number };
}

export function ThreeSceneShell({
  children,
  className = "w-full h-full absolute inset-0 -z-10 pointer-events-none",
  fallback,
  camera = { position: [0, 0, 5], fov: 45 },
}: ThreeSceneShellProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const target = containerRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={className}>
      {isMounted ? (
        <Canvas
          frameloop={isInView ? "always" : "demand"}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          camera={camera}
        >
          {children}
        </Canvas>
      ) : (
        (fallback ?? (
          <div className="w-full h-full bg-gradient-to-b from-transparent via-background/40 to-background opacity-60" />
        ))
      )}
    </div>
  );
}

export default ThreeSceneShell;
