"use client";

import React from "react";
import { motion } from "motion/react";

export type WuiLogoVariant = "slabs" | "blueprint" | "bezier" | "monolith";
export type WuiWordmarkStyle = "sans" | "serif";

export interface WuiLogoProps {
  variant?: WuiLogoVariant;
  wordmarkStyle?: WuiWordmarkStyle;
  showWordmark?: boolean;
  size?: number;
  className?: string;
  isHovered?: boolean;
  theme?: "light" | "dark" | "auto";
  inverted?: boolean;
}

/**
 * Variant 1: "slabs" — Isometric Section Slabs
 * 3 interlocking architectural parallelogram planes forming a sharp architectural "W"
 * that subtly explode / separate along the Y-axis on hover.
 */
function LogoSlabs({
  size,
  isHovered,
  isDark = false,
}: {
  size: number;
  isHovered?: boolean;
  isDark?: boolean;
}) {
  const springConfig = { type: "spring" as const, stiffness: 450, damping: 28 };

  const frontFill = isDark ? "#F6F3EC" : "#141311";
  const leftSideFill = isDark ? "#D5CFC2" : "#3A3834";
  const rightSideFill = isDark ? "#A8A29E" : "#23211E";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
    >
      {/* Left Isometric Slab */}
      <motion.path
        d="M5 8L11 4.5V20.5L5 24V8Z"
        fill={frontFill}
        animate={{
          y: isHovered ? -2.5 : 0,
          x: isHovered ? -1.5 : 0,
        }}
        transition={springConfig}
      />
      <motion.path
        d="M11 4.5L16 7.5V23.5L11 20.5V4.5Z"
        fill={leftSideFill}
        animate={{
          y: isHovered ? -2.5 : 0,
          x: isHovered ? -1.5 : 0,
        }}
        transition={springConfig}
      />

      {/* Center Inverted Wedge Slab with Terracotta Edge */}
      <motion.path
        d="M16 11.5L21 8.5V24.5L16 27.5V11.5Z"
        fill="#C84B31"
        animate={{
          y: isHovered ? 2.5 : 0,
          scaleY: isHovered ? 1.05 : 1,
        }}
        transition={springConfig}
      />

      {/* Right Isometric Slab */}
      <motion.path
        d="M21 8.5L27 5V21L21 24.5V8.5Z"
        fill={frontFill}
        animate={{
          y: isHovered ? -2.5 : 0,
          x: isHovered ? 1.5 : 0,
        }}
        transition={springConfig}
      />
      <motion.path
        d="M21 8.5L16 11.5V27.5L21 24.5V8.5Z"
        fill={rightSideFill}
        animate={{
          y: isHovered ? 2.5 : 0,
        }}
        transition={springConfig}
      />

      {/* Floating Precision Axis Dots */}
      <motion.circle
        cx="16"
        cy="4"
        r="1.2"
        fill="#C84B31"
        animate={{
          scale: isHovered ? [1, 1.4, 1] : 1,
          opacity: isHovered ? 1 : 0.6,
        }}
        transition={{ repeat: isHovered ? Infinity : 0, duration: 1.2 }}
      />
    </svg>
  );
}

/**
 * Variant 2: "blueprint" — Swiss Viewport Crosshair
 */
function LogoBlueprint({
  size,
  isHovered,
  isDark = false,
}: {
  size: number;
  isHovered?: boolean;
  isDark?: boolean;
}) {
  const springConfig = { type: "spring" as const, stiffness: 400, damping: 26 };
  const strokeColor = isDark ? "#F6F3EC" : "#141311";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
    >
      {/* Outer Viewport Wireframe with Hairline Border */}
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="5"
        stroke={strokeColor}
        strokeWidth="1.2"
        strokeDasharray="2 2"
        className="opacity-40"
      />

      {/* 4 Corner Crosshairs that rotate 90deg on hover */}
      <motion.g
        animate={{ rotate: isHovered ? 90 : 0 }}
        transition={springConfig}
        style={{ transformOrigin: "16px 16px" }}
      >
        <path d="M5 2V8M2 5H8" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M27 2V8M24 5H30" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M5 24V30M2 27H8" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M27 24V30M24 27H30" stroke={strokeColor} strokeWidth="1.2" strokeLinecap="round" />
      </motion.g>

      {/* Architectural "W" Polygonal Cutout */}
      <motion.path
        d="M7 9L11.5 23L16 14.5L20.5 23L25 9H21.5L18.8 18L16 11L13.2 18L10.5 9H7Z"
        fill={strokeColor}
        animate={{
          scale: isHovered ? 1.08 : 1,
        }}
        transition={springConfig}
        style={{ transformOrigin: "16px 16px" }}
      />

      {/* Terracotta Viewport Center Reticle */}
      <motion.circle
        cx="16"
        cy="16"
        r="1.5"
        fill="#C84B31"
        animate={{
          scale: isHovered ? 1.5 : 1,
        }}
        transition={springConfig}
      />
    </svg>
  );
}

/**
 * Variant 3: "bezier" — Editorial Bezier Ribbon
 */
function LogoBezier({
  size,
  isHovered,
  isDark = false,
}: {
  size: number;
  isHovered?: boolean;
  isDark?: boolean;
}) {
  const springConfig = { type: "spring" as const, stiffness: 350, damping: 24 };
  const strokeColor = isDark ? "#F6F3EC" : "#141311";
  const guideArcColor = isDark ? "rgba(255,255,255,0.2)" : "#D5CFC2";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
    >
      <circle
        cx="16"
        cy="16"
        r="13"
        stroke={guideArcColor}
        strokeWidth="1"
        strokeDasharray="1.5 2.5"
      />

      <motion.path
        d="M6 10C8 17 10 24 12 24C14 24 15 16 16 13C17 16 18 24 20 24C22 24 24 17 26 10"
        stroke={strokeColor}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{
          pathLength: isHovered ? [1, 0.9, 1] : 1,
          strokeWidth: isHovered ? 3.6 : 3.2,
        }}
        transition={springConfig}
      />

      <motion.line
        x1="12"
        y1="11"
        x2="20"
        y2="15"
        stroke="#C84B31"
        strokeWidth="1.2"
        strokeDasharray="2 2"
        animate={{
          opacity: isHovered ? 1 : 0.4,
          x1: isHovered ? 11 : 12,
          x2: isHovered ? 21 : 20,
        }}
        transition={springConfig}
      />

      <motion.circle
        cx="12"
        cy="11"
        r="1.4"
        fill="#C84B31"
        animate={{ scale: isHovered ? 1.3 : 1 }}
        transition={springConfig}
      />
      <motion.circle
        cx="20"
        cy="15"
        r="1.4"
        fill="#C84B31"
        animate={{ scale: isHovered ? 1.3 : 1 }}
        transition={springConfig}
      />

      <motion.circle
        cx="16"
        cy="13"
        r="2"
        fill={strokeColor}
        stroke={isDark ? "#141311" : "#FCFBF9"}
        strokeWidth="1"
        animate={{
          scale: isHovered ? 1.4 : 1,
        }}
        transition={springConfig}
      />
    </svg>
  );
}

/**
 * Variant 4: "monolith" — Brutalist Studio Ligature
 */
function LogoMonolith({
  size,
  isHovered,
  isDark = false,
}: {
  size: number;
  isHovered?: boolean;
  isDark?: boolean;
}) {
  const springConfig = { type: "spring" as const, stiffness: 420, damping: 25 };
  const baseFill = isDark ? "#F6F3EC" : "#141311";
  const cutoutFill = isDark ? "#141311" : "#FCFBF9";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="overflow-visible"
    >
      <motion.rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="7"
        fill={baseFill}
        animate={{
          scale: isHovered ? 1.04 : 1,
          rotate: isHovered ? -2 : 0,
        }}
        transition={springConfig}
        style={{ transformOrigin: "16px 16px" }}
      />

      <motion.path
        d="M7.5 9H10.5L12.5 19.5H9.5L7.5 9Z"
        fill={cutoutFill}
        animate={{ y: isHovered ? -0.8 : 0 }}
        transition={springConfig}
      />
      <motion.path
        d="M13 14L16 23L19 14H16.8L16 17.5L15.2 14H13Z"
        fill={cutoutFill}
        animate={{ y: isHovered ? 0.8 : 0 }}
        transition={springConfig}
      />
      <motion.path
        d="M21.5 9H24.5L22.5 19.5H19.5L21.5 9Z"
        fill={cutoutFill}
        animate={{ y: isHovered ? -0.8 : 0 }}
        transition={springConfig}
      />

      <motion.circle
        cx="16"
        cy="9.5"
        r="1.5"
        fill="#C84B31"
        animate={{
          scale: isHovered ? 1.5 : 1,
          y: isHovered ? -1 : 0,
        }}
        transition={springConfig}
      />
    </svg>
  );
}

export function WuiLogo({
  variant = "slabs",
  wordmarkStyle = "serif",
  showWordmark = true,
  size = 28,
  className = "",
  isHovered: externalHover,
  theme = "light",
  inverted = false,
}: WuiLogoProps) {
  const [internalHover, setInternalHover] = React.useState(false);
  const isHovered = externalHover !== undefined ? externalHover : internalHover;
  const isDark = theme === "dark" || Boolean(inverted);

  const renderIcon = () => {
    switch (variant) {
      case "blueprint":
        return <LogoBlueprint size={size} isHovered={isHovered} isDark={isDark} />;
      case "bezier":
        return <LogoBezier size={size} isHovered={isHovered} isDark={isDark} />;
      case "monolith":
        return <LogoMonolith size={size} isHovered={isHovered} isDark={isDark} />;
      case "slabs":
      default:
        return <LogoSlabs size={size} isHovered={isHovered} isDark={isDark} />;
    }
  };

  return (
    <div
      onMouseEnter={() => setInternalHover(true)}
      onMouseLeave={() => setInternalHover(false)}
      className={`inline-flex items-center gap-2.5 select-none cursor-pointer ${className}`}
    >
      {/* SVG Icon Stage */}
      <div className="relative shrink-0 flex items-center justify-center">
        {renderIcon()}
      </div>

      {/* Wordmark Typography */}
      {showWordmark && (
        <div className="flex items-baseline tracking-tight">
          {wordmarkStyle === "serif" ? (
            <span
              className={`text-[17px] font-black leading-none transition-colors ${
                isDark ? "text-[#F6F3EC]" : "text-[#141311]"
              }`}
            >
              W
              <span className="font-serif italic font-normal text-[#C84B31] text-[19px] ml-0.2">
                ui
              </span>
            </span>
          ) : (
            <span
              className={`text-[15px] font-extrabold tracking-tighter leading-none font-mono transition-colors ${
                isDark ? "text-[#F6F3EC]" : "text-[#141311]"
              }`}
            >
              WUI
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default WuiLogo;
