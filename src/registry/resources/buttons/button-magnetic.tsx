"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Sparkles } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export type MagneticButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonMagneticPullProps {
  children?: React.ReactNode;
  label?: string;
  href?: string;
  onClick?: () => void;
  radius?: number;
  strength?: number;
  textStrength?: number;
  className?: string;
  variant?: MagneticButtonVariant;
  displayMode?: "primitive" | "applied";
}

/**
 * ButtonMagnetic
 * 
 * High-precision GSAP quickTo magnetic button wrapper.
 * Features 60fps zero-allocation cursor attraction within a proximity radius,
 * coupled with an internal label counter-parallax effect for mechanical depth.
 */
export function ButtonMagnetic({
  children,
  label = "Request Access",
  href,
  onClick,
  radius = 140,
  strength = 0.35,
  textStrength = 0.18,
  className = "",
  variant = "primary",
}: ButtonMagneticPullProps) {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLSpanElement | null>(null);

  useGSAP(
    () => {
      const button = buttonRef.current;
      const text = textRef.current;
      if (!button) return;

      const xToBtn = gsap.quickTo(button, "x", { duration: 0.45, ease: "power3.out" });
      const yToBtn = gsap.quickTo(button, "y", { duration: 0.45, ease: "power3.out" });

      const xToText = text
        ? gsap.quickTo(text, "x", { duration: 0.35, ease: "power3.out" })
        : null;
      const yToText = text
        ? gsap.quickTo(text, "y", { duration: 0.35, ease: "power3.out" })
        : null;

      const handleMouseMove = (e: MouseEvent) => {
        const rect = button.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);

        if (dist < radius) {
          const dx = e.clientX - centerX;
          const dy = e.clientY - centerY;
          xToBtn(dx * strength);
          yToBtn(dy * strength);
          if (xToText && yToText) {
            xToText(dx * textStrength);
            yToText(dy * textStrength);
          }
        } else {
          xToBtn(0);
          yToBtn(0);
          if (xToText && yToText) {
            xToText(0);
            yToText(0);
          }
        }
      };

      const handleMouseLeave = () => {
        xToBtn(0);
        yToBtn(0);
        if (xToText && yToText) {
          xToText(0);
          yToText(0);
        }
      };

      window.addEventListener("mousemove", handleMouseMove);
      button.addEventListener("mouseleave", handleMouseLeave);

      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        button.removeEventListener("mouseleave", handleMouseLeave);
      };
    },
    { scope: buttonRef, dependencies: [radius, strength, textStrength] }
  );

  const innerContent = children || (
    <>
      <span ref={textRef} className="relative z-10 flex items-center gap-2">
        <span>{label}</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
      </span>
    </>
  );

  const variantStyles = {
    primary: "border-foreground bg-foreground text-background hover:bg-foreground/90 shadow-sm",
    secondary: "border-border/80 bg-muted/80 text-foreground hover:bg-muted hover:border-foreground/40 shadow-xs",
    ghost: "border-border/40 bg-card/60 text-foreground hover:bg-muted/50",
  }[variant];

  const wrapper = (
    <div
      ref={buttonRef}
      onClick={onClick}
      className={`group relative inline-flex items-center justify-center px-6 py-3 rounded-full border font-mono text-xs uppercase tracking-widest cursor-pointer select-none transition-all duration-300 hover:shadow-lg will-change-transform ${variantStyles} ${className}`}
    >
      {innerContent}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block">
        {wrapper}
      </Link>
    );
  }

  return wrapper;
}

/**
 * Interactive Specimen Viewport
 */
export function ButtonMagneticDemo({
  label = "Primary Magnetic CTA",
  radius = 150,
  strength = 0.4,
  textStrength = 0.18,
  variant = "primary",
  displayMode = "primitive",
}: ButtonMagneticPullProps) {
  if (displayMode === "primitive") {
    return (
      <div className="relative w-full flex flex-col items-center justify-center py-12 px-4 select-none">
        <div className="flex flex-col items-center gap-3">
          <ButtonMagnetic
            label={label}
            radius={radius}
            strength={strength}
            textStrength={textStrength}
            variant={variant}
          />
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/60">
            Magnetic Proximity Rig ({radius}px Proximity Radius)
          </span>
        </div>

        <div className="mt-10 pt-6 border-t border-border/40 flex flex-wrap items-center justify-center gap-8 max-w-xl w-full">
          <div className="flex flex-col items-center gap-2">
            <ButtonMagnetic
              label="Secondary Pull"
              radius={radius * 0.8}
              strength={strength * 0.55}
              textStrength={textStrength * 0.5}
              variant="secondary"
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Secondary Variant
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <ButtonMagnetic
              label="Ghost Magnetic"
              radius={radius}
              strength={strength}
              textStrength={textStrength}
              variant="ghost"
            />
            <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              Ghost Pill
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[420px] w-full flex flex-col items-center justify-center p-8 bg-background text-foreground overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.035)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="relative z-10 max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
          <Sparkles className="w-3 h-3 text-primary" />
          <span>[ WUI ATOMIC RESOURCE ]</span>
          <span>•</span>
          <span>GSAP MAGNETIC PULL</span>
        </div>

        <h2 className="text-3xl sm:text-4xl font-serif tracking-tight text-foreground">
          Spring Magnetic Proximity Rig
        </h2>
        <p className="text-xs sm:text-sm font-mono text-muted-foreground uppercase tracking-wider max-w-md mx-auto">
          Hover within the radius to experience zero-allocation quickTo gravitational attraction.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-8 pt-6">
          <ButtonMagnetic
            label={label}
            radius={radius}
            strength={strength}
            textStrength={textStrength}
            variant={variant}
          />
          <ButtonMagnetic
            label="Subtle Parallax Pull"
            radius={radius * 0.8}
            strength={strength * 0.55}
            textStrength={textStrength * 0.5}
            variant="secondary"
          />
        </div>
      </div>
    </section>
  );
}

export default ButtonMagnetic;
