"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Play, X, Sparkles, ArrowRight, Volume2, VolumeX } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const REEL_VIDEOS = [
  {
    title: "A24 3D Disc Carousel & Scribble",
    src: "/previews/hero-vinyl-showcase/preview.webm",
    poster: "/previews/hero-vinyl-showcase/poster.webp",
    tag: "Three.js + GSAP",
  },
  {
    title: "Curtain Preloader & Stagger Collapse",
    src: "/previews/preloader-curtain/preview.webm",
    poster: "/previews/preloader-curtain/poster.webp",
    tag: "GSAP 3",
  },
  {
    title: "Dual Roll-up & Magnetic Tracking",
    src: "/previews/button-rollup/preview.webm",
    poster: "/previews/button-rollup/poster.webp",
    tag: "Motion + quickTo",
  },
  {
    title: "Aperture Image Zoom on Hover",
    src: "/previews/cta-image-zoom/preview.webm",
    poster: "/previews/cta-image-zoom/poster.webp",
    tag: "GSAP quickTo",
  },
];

export function OsmoManifestoReel() {
  const [reelOpen, setReelOpen] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  const activeVideo = REEL_VIDEOS[currentIdx];

  return (
    <section className="relative py-20 sm:py-28 bg-[#F7F6F2] text-stone-900 border-b border-stone-200/80 overflow-hidden">
      {/* Subtle Circular SVG Radar / Compass Lines in Background */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-35">
        <svg
          className="w-[850px] h-[850px] text-stone-300"
          viewBox="0 0 850 850"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="425" cy="425" r="424.5" stroke="currentColor" strokeDasharray="4 6" />
          <circle cx="425" cy="425" r="320" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="425" cy="425" r="210" stroke="currentColor" strokeDasharray="2 4" />
          <circle cx="425" cy="425" r="100" stroke="currentColor" strokeWidth="0.8" />
          <line x1="425" y1="0" x2="425" y2="850" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />
          <line x1="0" y1="425" x2="850" y2="425" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" />
        </svg>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-10">
        {/* Subtle Tag */}
        <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-stone-500 bg-stone-200/60 rounded-full px-3 py-1">
          <span>// 01 ARCHITECTURAL PHILOSOPHY</span>
        </div>

        {/* Editorial Mission Statement */}
        <p className="text-2xl sm:text-4xl font-medium tracking-tight text-stone-900 leading-snug sm:leading-tight max-w-3xl mx-auto">
          WUI is built on the belief that award-winning motion shouldn’t require reinventing the wheel. Access the exact easing curves, spring physics, and modular recipes behind top creative studios.
        </p>

        {/* Osmo Signature Horizontal Crosshair Row: Play — [Video Thumbnail] — Reel */}
        <div className="pt-4 flex items-center justify-center gap-4 sm:gap-8">
          {/* Left Crosshair Label */}
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-500 select-none">
            <span className="text-stone-400 font-bold">+</span>
            <span>Play</span>
          </div>

          {/* Centered Interactive Video Reel Thumbnail */}
          <div
            onClick={() => setReelOpen(true)}
            className="group relative w-48 sm:w-64 aspect-16/10 rounded-2xl overflow-hidden border border-stone-900/10 shadow-[0_15px_35px_-5px_rgba(0,0,0,0.12)] cursor-pointer bg-stone-950 transition-all duration-300 hover:scale-104 hover:shadow-2xl hover:border-stone-900/25"
          >
            <video
              src={REEL_VIDEOS[0].src}
              poster={REEL_VIDEOS[0].poster}
              muted
              loop
              playsInline
              autoPlay
              className="h-full w-full object-cover opacity-85 group-hover:opacity-100 transition-opacity duration-300"
            />
            {/* Play Button Overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/15 transition-colors">
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-white text-stone-950 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110">
                <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current ml-0.5" />
              </div>
            </div>

            <div className="absolute bottom-2 inset-x-2 flex items-center justify-between px-2 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[9px] font-mono text-white">
              <span>SHOWCASE REEL</span>
              <span className="text-emerald-400">0:45</span>
            </div>
          </div>

          {/* Right Crosshair Label */}
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-500 select-none">
            <span>Reel</span>
            <span className="text-stone-400 font-bold">+</span>
          </div>
        </div>
      </div>

      {/* High-Craft Interactive Reel Modal */}
      <Dialog open={reelOpen} onOpenChange={setReelOpen}>
        <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden bg-[#0D0D0E] border-white/10 text-white shadow-2xl rounded-3xl">
          <DialogHeader className="p-4 border-b border-white/10 flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <DialogTitle className="text-sm font-mono text-zinc-300 uppercase tracking-wider">
                WUI ARCHIVAL SHOWCASE REEL // {activeVideo.title}
              </DialogTitle>
            </div>
            <span className="font-mono text-xs text-amber-400 px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/20">
              {activeVideo.tag}
            </span>
          </DialogHeader>

          {/* Video Player */}
          <div className="relative aspect-16/9 w-full bg-black">
            <video
              key={activeVideo.src}
              src={activeVideo.src}
              poster={activeVideo.poster}
              autoPlay
              loop
              playsInline
              muted={isMuted}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Reel Track Selector Bar */}
          <div className="p-4 bg-[#141416] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {REEL_VIDEOS.map((item, idx) => (
                <button
                  key={item.title}
                  onClick={() => setCurrentIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer whitespace-nowrap ${
                    currentIdx === idx
                      ? "bg-white text-stone-950 font-bold shadow-sm"
                      : "bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")} • {item.title.split(" ")[0]}
                </button>
              ))}
            </div>

            <Link
              href="/vault"
              onClick={() => setReelOpen(false)}
              className="inline-flex items-center gap-2 text-xs font-mono text-emerald-400 hover:underline"
            >
              <span>Explore in Vault</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export default OsmoManifestoReel;
