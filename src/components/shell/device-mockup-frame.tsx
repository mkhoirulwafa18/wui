"use client";

import React from "react";
import { Wifi } from "lucide-react";
import type { WuiTheme } from "@/registry/schema";

export type ViewportDevice = "desktop" | "tablet" | "mobile";

export interface DeviceMockupFrameProps {
  device: ViewportDevice;
  theme: WuiTheme;
  containerWidth: number;
  calculatedHeight: string;
  children: React.ReactNode;
}

export function DeviceMockupFrame({
  device,
  theme,
  containerWidth,
  calculatedHeight,
  children,
}: DeviceMockupFrameProps) {
  const isLightPalette = theme === "alabaster" || theme === "cream";

  // Mode 1: Desktop Viewport (100% widescreen edge-to-edge frame, no device mockup)
  if (device === "desktop") {
    return (
      <div
        style={{ width: "100%", height: calculatedHeight }}
        data-wui-theme={theme}
        className="relative w-full overflow-hidden bg-background transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
      >
        {children}
      </div>
    );
  }

  // Mode 2: Mobile Viewport (iPhone 18 / 16 Pro Flagship Mockup)
  // Exact Apple iPhone 15/16/18 Pro Super Retina XDR viewport: 393 x 852 pt (19.5:9 ratio = 2.1679)
  if (device === "mobile") {
    const phoneScreenWidth = 393;
    const phoneScreenHeight = 852;
    const phoneBezel = 7; // Ultra-slim 7px modern titanium bezel around active display
    const phoneTotalWidth = phoneScreenWidth + phoneBezel * 2; // 407px
    const phoneTotalHeight = phoneScreenHeight + phoneBezel * 2; // 866px (Chassis ratio: 866/407 = 2.1277)

    // Proportional auto-scale preserving exact 19.5:9 aspect ratio and fitting fully inside the stage
    const availableWidth = Math.max(280, containerWidth - 48);
    const targetStageHeight = 660; // Ergonomic desktop stage height
    const availableHeight = targetStageHeight - 48; // Subtract py-6 padding
    const scale = Math.min(1, availableWidth / phoneTotalWidth, availableHeight / phoneTotalHeight);
    const scaledWidth = Math.round(phoneTotalWidth * scale);
    const scaledHeight = Math.round(phoneTotalHeight * scale);

    return (
      <div className="w-full flex items-center justify-center py-6 select-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
        {/* Outer Scaled Anchor (Standard Document Flow) */}
        <div
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
            position: "relative",
            flexShrink: 0,
          }}
          className="transition-all duration-300 ease-out"
        >
          {/* Scaled Device Container (Anchored at Top-Left, 0,0) */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: `${phoneTotalWidth}px`,
              height: `${phoneTotalHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
            className="select-none"
          >
            {/* Physical Hardware Buttons on Titanium Chassis Rim */}
            {/* Left Side: Action Button */}
            <div className="absolute -left-[3.5px] top-[110px] w-[3.5px] h-7 rounded-l-xs bg-gradient-to-r from-zinc-500 to-zinc-400 shadow-xs" />
            {/* Left Side: Volume Up */}
            <div className="absolute -left-[3.5px] top-[160px] w-[3.5px] h-12 rounded-l-xs bg-gradient-to-r from-zinc-500 to-zinc-400 shadow-xs" />
            {/* Left Side: Volume Down */}
            <div className="absolute -left-[3.5px] top-[226px] w-[3.5px] h-12 rounded-l-xs bg-gradient-to-r from-zinc-500 to-zinc-400 shadow-xs" />
            {/* Right Side: Power Button */}
            <div className="absolute -right-[3.5px] top-[172px] w-[3.5px] h-18 rounded-r-xs bg-gradient-to-l from-zinc-500 to-zinc-400 shadow-xs" />
            {/* Right Side: Camera Control Recessed Pad (iPhone 16/18) */}
            <div className="absolute -right-[3px] top-[284px] w-[3px] h-14 rounded-r-xs bg-zinc-700/80 border-l border-white/20 shadow-inner" />

            {/* Antenna Band Insets */}
            <div className="absolute -left-[3px] top-[75px] w-[3px] h-[3px] bg-zinc-600/70" />
            <div className="absolute -left-[3px] bottom-[75px] w-[3px] h-[3px] bg-zinc-600/70" />
            <div className="absolute -right-[3px] top-[75px] w-[3px] h-[3px] bg-zinc-600/70" />
            <div className="absolute -right-[3px] bottom-[75px] w-[3px] h-[3px] bg-zinc-600/70" />

            {/* Phone Outer Chassis (Concentric 50px Outer Curve, Ultra-Slim Titanium Edge) */}
            <div
              className={`relative w-[407px] h-[866px] rounded-[50px] p-[7px] border transition-colors duration-300 flex flex-col items-center justify-center ${
                isLightPalette
                  ? "bg-gradient-to-b from-[#e6e6ec] via-[#dcdce4] to-[#cfcfd8] border-zinc-400/40 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.3),0_0_0_1px_rgba(0,0,0,0.08),inset_0_1px_1.5px_rgba(255,255,255,0.8)]"
                  : "bg-gradient-to-b from-[#2e2e34] via-[#1c1c20] to-[#141416] border-white/20 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.12),inset_0_1px_1.5px_rgba(255,255,255,0.25)]"
              }`}
            >
              {/* Inner OLED Display Panel (Concentric 43px Inner Curve: 50px - 7px padding) */}
              <div
                data-wui-theme={theme}
                className="relative w-[393px] h-[852px] rounded-[43px] overflow-hidden bg-background shadow-inner ring-1 ring-black/90 flex flex-col"
              >
                {/* Top Status Bar & Dynamic Island */}
                <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none select-none px-7 pt-3.5 pb-1 flex items-center justify-between text-[12px] font-sans font-semibold tracking-tight text-foreground/90">
                  {/* Left: Clock */}
                  <span className="w-14 text-left tabular-nums font-semibold tracking-tight">9:41</span>

                  {/* Center: Dynamic Island */}
                  <div className="pointer-events-auto h-[26px] w-[100px] rounded-full bg-black border border-white/10 shadow-lg flex items-center justify-between px-3 transition-transform hover:scale-105 cursor-default">
                    {/* TrueDepth Sensor */}
                    <div className="w-2.5 h-2.5 rounded-full bg-[#0d0d12] ring-1 ring-white/5" />
                    {/* Front Camera Lens with Sapphire Glint */}
                    <div className="w-2.5 h-2.5 rounded-full bg-[#071324] border border-sky-800/60 relative flex items-center justify-center">
                      <div className="w-1 h-1 rounded-full bg-blue-400/80" />
                    </div>
                  </div>

                  {/* Right: Cellular, Wi-Fi & Battery */}
                  <div className="w-14 flex items-center justify-end gap-1.5 text-foreground/90">
                    <Wifi className="w-3.5 h-3.5 stroke-[2.4]" />
                    {/* Battery Icon */}
                    <div className="flex items-center">
                      <div className="w-5 h-2.5 rounded-[3px] border border-foreground/80 p-0.5 flex items-center">
                        <div className="w-full h-full rounded-[1px] bg-foreground/90" />
                      </div>
                      <div className="w-[1.5px] h-1 rounded-r-[1px] bg-foreground/80 -ml-[0.5px]" />
                    </div>
                  </div>
                </div>

                {/* Subtle Glass Glare Highlight across Display */}
                <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.015] to-white/[0.035]" />

                {/* The Iframe Display Body (Exact 393 x 852 Viewport) */}
                <div className="relative z-10 w-[393px] h-[852px] overflow-hidden flex-1">
                  {children}
                </div>

                {/* Bottom Home Indicator Bar */}
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
                  <div className="w-32 h-[4px] rounded-full bg-foreground/35 backdrop-blur-md shadow-xs" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mode 3: Tablet Viewport (iPad Pro / Samsung Galaxy Tab Style)
  // Exact Web Tablet Standard: 768 x 1024 px (4:3 aspect ratio = 1.3333)
  const tabScreenWidth = 768;
  const tabScreenHeight = 1024;
  const tabBezel = 12; // Uniform 12px slim aluminum bezel around display
  const tabTotalWidth = tabScreenWidth + tabBezel * 2; // 792px
  const tabTotalHeight = tabScreenHeight + tabBezel * 2; // 1048px (Chassis ratio: 1048/792 = 1.3232)

  const availableWidth = Math.max(320, containerWidth - 48);
  const targetStageHeight = 660;
  const availableHeight = targetStageHeight - 48;
  const scale = Math.min(1, availableWidth / tabTotalWidth, availableHeight / tabTotalHeight);
  const scaledWidth = Math.round(tabTotalWidth * scale);
  const scaledHeight = Math.round(tabTotalHeight * scale);

  return (
    <div className="w-full flex items-center justify-center py-6 select-none transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
      {/* Outer Scaled Anchor (Standard Document Flow) */}
      <div
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          position: "relative",
          flexShrink: 0,
        }}
        className="transition-all duration-300 ease-out"
      >
        {/* Scaled Device Container (Anchored at Top-Left, 0,0) */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: `${tabTotalWidth}px`,
            height: `${tabTotalHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className="select-none"
        >
          {/* Top Hardware Button (Power / Touch ID) */}
          <div className="absolute -top-[3.5px] right-24 w-14 h-[3.5px] rounded-t-xs bg-gradient-to-b from-zinc-500 to-zinc-400 shadow-xs" />
          {/* Right Hardware Buttons (Volume Rockers) */}
          <div className="absolute -right-[3.5px] top-28 w-[3.5px] h-10 rounded-r-xs bg-gradient-to-l from-zinc-500 to-zinc-400 shadow-xs" />
          <div className="absolute -right-[3.5px] top-42 w-[3.5px] h-10 rounded-r-xs bg-gradient-to-l from-zinc-500 to-zinc-400 shadow-xs" />

          {/* Tablet Outer Aluminum Chassis (Concentric 32px Outer Curve) */}
          <div
            className={`relative w-[792px] h-[1048px] rounded-[32px] p-[12px] border transition-colors duration-300 flex flex-col items-center justify-center ${
              isLightPalette
                ? "bg-gradient-to-b from-[#e4e4ea] via-[#d6d6e0] to-[#c8c8d2] border-zinc-400/40 shadow-[0_35px_100px_-25px_rgba(0,0,0,0.3),0_0_0_1px_rgba(0,0,0,0.08),inset_0_1px_1.5px_rgba(255,255,255,0.7)]"
                : "bg-gradient-to-b from-[#2a2a2e] via-[#1a1a1d] to-[#121214] border-white/20 shadow-[0_35px_100px_-25px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.12),inset_0_1px_1.5px_rgba(255,255,255,0.2)]"
            }`}
          >
            {/* Top Bezel Front Camera Dot */}
            <div className="absolute top-[4.5px] left-1/2 -translate-x-1/2 z-30 w-2.5 h-2.5 rounded-full bg-black border border-white/10 flex items-center justify-center">
              <div className="w-1 h-1 rounded-full bg-blue-500/80" />
            </div>

            {/* Inner Tablet Display Panel (Concentric 20px Inner Curve: 32px - 12px bezel) */}
            <div
              data-wui-theme={theme}
              className="relative w-[768px] h-[1024px] rounded-[20px] overflow-hidden bg-background shadow-inner ring-1 ring-black/90 flex flex-col"
            >
              {/* Tablet Top Status Bar */}
              <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none select-none px-6 pt-2.5 pb-1 flex items-center justify-between text-[11px] font-sans font-semibold tracking-tight text-foreground/80">
                <span className="tabular-nums">9:41 · Monday, Nov 16</span>
                <div className="flex items-center gap-2">
                  <Wifi className="w-3.5 h-3.5 stroke-[2.2]" />
                  <span className="text-[10px] font-mono">100%</span>
                  <div className="flex items-center">
                    <div className="w-5 h-2.5 rounded-[3px] border border-foreground/80 p-0.5 flex items-center">
                      <div className="w-full h-full rounded-[1px] bg-foreground/90" />
                    </div>
                    <div className="w-[1.5px] h-1 rounded-r-[1px] bg-foreground/80 -ml-[0.5px]" />
                  </div>
                </div>
              </div>

              {/* Glass Glare */}
              <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-tr from-transparent via-white/[0.015] to-white/[0.03]" />

              {/* The Iframe Display Body (Exact 768 x 1024 Viewport) */}
              <div className="relative z-10 w-[768px] h-[1024px] overflow-hidden flex-1">
                {children}
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
                <div className="w-36 h-[4px] rounded-full bg-foreground/35 backdrop-blur-md shadow-xs" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeviceMockupFrame;