"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useVault } from "./vault-context";
import { type ItemType, getNormalizedItemType } from "@/registry/schema";

export interface VaultCardItem {
  slug: string;
  title: string;
  description?: string;
  itemType: ItemType;
  category: string;
  categories?: string[];
  tier: "free" | "pro";
  engines: string[];
  level?: number;
  previewVideo: string;
  previewPoster: string;
  composedOf?: string[];
  usedInScenes?: string[];
}

export function VaultCard({ item }: { item: VaultCardItem }) {
  const { vaultTheme, isBookmarked, toggleBookmark } = useVault();
  const isDark = vaultTheme === "dark";

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const bookmarked = isBookmarked(item.slug);
  const normalizedType = getNormalizedItemType(item.itemType);

  // Video playback is STRICTLY hover-only (no auto-play on scroll)
  const handleMouseEnter = () => {
    const video = videoRef.current;
    if (video) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
      setIsPlaying(false);
    }
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(item.slug);
  };

  const primaryEngine =
    item.engines[0] === "three" ? "3D" : item.engines[0]?.toUpperCase() || "CSS";

  return (
    <Link
      href={`/vault/${item.slug}`}
      className="group block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`relative rounded-xl p-2.5 sm:p-3 transition-all duration-300 shadow-md group-hover:shadow-xl group-hover:-translate-y-1 ${
          isDark
            ? "bg-[#161616] border border-white/[0.08] group-hover:border-white/20"
            : "bg-[#FCFBF9] border border-[#DCD6C8] group-hover:border-[#141311]"
        }`}
      >
        {/* Inner Preview Container (Aspect 16/10) */}
        <div className="relative aspect-16/10 w-full rounded-lg overflow-hidden bg-[#0a0a0a]">
          {/* Retina Poster Fallback (displayed when idle/not hovering) */}
          <img
            src={item.previewPoster}
            alt={item.title}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              isPlaying ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
            loading="lazy"
          />

          {/* Video Preview Loop (loads when hovered) */}
          <video
            ref={videoRef}
            src={item.previewVideo}
            loop
            muted
            playsInline
            preload="none"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
              isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />

          {/* TOP-LEFT TYPE TAG */}
          <div className="absolute top-2.5 left-2.5 z-10">
            <span
              className={`px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-wider font-bold shadow-md ${
                normalizedType === "template"
                  ? "bg-purple-500/90 text-white border border-purple-400"
                  : normalizedType === "section"
                  ? "bg-[#C84B31]/90 text-white border border-[#C84B31]"
                  : "bg-emerald-600/90 text-white border border-emerald-400"
              }`}
            >
              {normalizedType === "template"
                ? "Template"
                : normalizedType === "section"
                ? "Section"
                : "Primitive"}
            </span>
          </div>

          {/* TOP-RIGHT ACTIONS: BOOKMARK */}
          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleBookmarkClick}
              title={bookmarked ? "Remove Bookmark" : "Save to Bookmarks"}
              className={`w-7 h-7 rounded-full bg-zinc-950/80 backdrop-blur-md border border-white/15 flex items-center justify-center shadow-md transition-all cursor-pointer ${
                bookmarked
                  ? "text-amber-400 opacity-100"
                  : "text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-white hover:scale-110"
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${bookmarked ? "fill-current" : ""}`}
              />
            </button>
          </div>


        </div>

        {/* MINIMAL BOTTOM CAPTION ROW */}
        <div className="mt-3 px-1 flex items-center justify-between gap-2.5">
          <h3
            className={`font-clash text-base sm:text-[17px] font-normal tracking-tight truncate transition-colors ${
              isDark
                ? "text-zinc-100 group-hover:text-white"
                : "text-[#141311] group-hover:text-[#C84B31]"
            }`}
          >
            {item.title}
          </h3>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Template component counter */}
            {normalizedType === "template" && item.composedOf && item.composedOf.length > 0 && (
              <span
                title={`Full-Page Template assembling ${item.composedOf.length} sections & primitives`}
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  isDark
                    ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                    : "bg-purple-100 text-purple-800 border border-purple-200"
                }`}
              >
                🖥️ {item.composedOf.length}
              </span>
            )}

            {/* Composed section primitive counter */}
            {normalizedType === "section" && item.composedOf && item.composedOf.length > 0 && (
              <span
                title={`Composed Section built with ${item.composedOf.length} atomic primitives`}
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  isDark
                    ? "bg-white/10 text-zinc-300"
                    : "bg-[#EAE5DA] text-[#524E48]"
                }`}
              >
                🧩 {item.composedOf.length}
              </span>
            )}

            <span
              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold tracking-wider ${
                isDark
                  ? "bg-white/5 text-zinc-300 border border-white/10"
                  : "bg-black/5 text-[#524E48] border border-[#D5CFC2]"
              }`}
            >
              {primaryEngine}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default VaultCard;
