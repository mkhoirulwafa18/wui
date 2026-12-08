"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { X, ArrowUpRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export interface TeamMemberItem {
  id: number;
  name: string;
  designation: string;
  image: string;
  bio: string;
  location: string;
}

export interface SectionTeamMarqueeProps {
  members?: TeamMemberItem[];
  scrollScrub?: boolean;
  magneticStrength?: number;
  className?: string;
}

const DEFAULT_MEMBERS: TeamMemberItem[] = [
  {
    id: 1,
    name: "Jane Mills",
    designation: "Art Direction",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85",
    bio: "Leads editorial direction and brand world-building across digital flagship launches and architectural identities.",
    location: "Lisbon",
  },
  {
    id: 2,
    name: "J. Mathis",
    designation: "Creative Tech",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85",
    bio: "Specializes in WebGL shaders, kinetic GSAP choreography, and tactile 60fps interaction engineering.",
    location: "Berlin",
  },
  {
    id: 3,
    name: "Randolph",
    designation: "Design Director",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85",
    bio: "Shapes typographic systems, luxury digital commerce, and editorial pacing for global culture brands.",
    location: "London",
  },
  {
    id: 4,
    name: "Clara Mullins",
    designation: "Motion Lead",
    image:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=85",
    bio: "Directs micro-interaction physics, scroll narratives, and 3D camera staging across studio releases.",
    location: "Paris",
  },
  {
    id: 5,
    name: "Elias Minor",
    designation: "Spatial Design",
    image:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=85",
    bio: "Bridges physical exhibition design with interactive digital archives and generative installations.",
    location: "Zurich",
  },
  {
    id: 6,
    name: "Lucas Vance",
    designation: "Brand Strategy",
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=85",
    bio: "Translates founder vision into sharp editorial positioning, verbal identity, and category-defining launches.",
    location: "New York",
  },
  {
    id: 7,
    name: "Deborah Chen",
    designation: "Visual Systems",
    image:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=85",
    bio: "Architects scalable design systems with expressive display typography and rigorous grid discipline.",
    location: "Tokyo",
  },
  {
    id: 8,
    name: "Owen Miller",
    designation: "Lead Engineer",
    image:
      "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=85",
    bio: "Builds zero-jank Next.js architectures, headless storefronts, and ultra-responsive motion primitives.",
    location: "Amsterdam",
  },
];

function TeamMagneticCard({
  member,
  magneticStrength,
  onSelect,
}: {
  member: TeamMemberItem;
  magneticStrength: number;
  onSelect: (m: TeamMemberItem) => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const quickX = useRef<gsap.QuickToFunc | null>(null);
  const quickY = useRef<gsap.QuickToFunc | null>(null);

  useGSAP(
    () => {
      if (!mediaRef.current) return;
      quickX.current = gsap.quickTo(mediaRef.current, "x", {
        duration: 0.75,
        ease: "power2.out",
      });
      quickY.current = gsap.quickTo(mediaRef.current, "y", {
        duration: 0.75,
        ease: "power2.out",
      });
    },
    { scope: cardRef }
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || !quickX.current || !quickY.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const relY = (e.clientY - rect.top - rect.height / 2) / rect.height;
    quickX.current(relX * magneticStrength);
    quickY.current(relY * magneticStrength);
  };

  const handleMouseLeave = () => {
    quickX.current?.(0);
    quickY.current?.(0);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={() => onSelect(member)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(member);
        }
      }}
      className="lk-team-card group relative shrink-0 w-[260px] sm:w-[320px] lg:w-[360px] aspect-[375/464] overflow-hidden cursor-pointer select-none outline-none"
      style={{ backgroundColor: "var(--lk-surface)" }}
    >
      {/* Magnetic Image Container */}
      <div
        ref={mediaRef}
        className="w-full h-full will-change-transform"
      >
        <img
          src={member.image}
          alt={member.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.22]"
        />
      </div>

      {/* Hover Gradient Curtain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 opacity-0 transition-all duration-300 ease-out group-hover:h-full group-hover:opacity-100"
        style={{
          background:
            "linear-gradient(178.92deg, rgba(29, 29, 29, 0) 27.4%, #1D1D1D 108.05%)",
        }}
      />

      {/* Hover Role + Name Staggered Reveal */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-5 pb-6 text-center pointer-events-none">
        <span className="inline-block text-[13px] font-medium uppercase tracking-[0.16em] text-white/90 opacity-0 translate-y-2.5 transition-all duration-300 delay-100 ease-out group-hover:opacity-100 group-hover:translate-y-0">
          {member.designation}
        </span>
        <h4
          className="mt-1.5 text-3xl sm:text-4xl lg:text-[46px] font-normal leading-none uppercase text-white opacity-0 translate-y-7 transition-all duration-500 delay-150 ease-out group-hover:opacity-100 group-hover:translate-y-0"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          {member.name}
        </h4>
      </div>
    </div>
  );
}

/**
 * SectionTeamMarquee
 *
 * Horizontal editorial team strip crafted for WUI editorial TeamOne:
 * - Modern GSAP ScrollTrigger scroll-coupled horizontal marquee drift (replacing legacy jQuery/Swiper coupling).
 * - Smooth drag-to-scroll horizontal panning + gsap.quickTo magnetic portrait parallax on hover.
 * - Dark gradient curtain + staggered role & Cormorant Garamond name reveal on card hover.
 * - Interactive bio lightbox modal on click.
 */
export function SectionTeamMarquee({
  members = DEFAULT_MEMBERS,
  scrollScrub = true,
  magneticStrength = 44,
  className = "",
}: SectionTeamMarqueeProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedMember, setSelectedMember] = useState<TeamMemberItem | null>(null);

  useGSAP(
    () => {
      if (!scrollScrub || !sectionRef.current || !trackRef.current) return;
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      gsap.fromTo(
        trackRef.current,
        { xPercent: 6 },
        {
          xPercent: -28,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 1,
            invalidateOnRefresh: true,
          },
        }
      );
    },
    { scope: sectionRef, dependencies: [scrollScrub] }
  );

  return (
    <section
      ref={sectionRef}
      className={`lk-team-root relative w-full min-h-screen flex flex-col justify-center py-16 sm:py-24 lg:py-28 overflow-hidden transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: "var(--lk-bg)",
        color: "var(--lk-fg)",
      }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Syne:wght@400;500;600;700&display=swap"
      />

      <style>{`
        .lk-team-root {
          font-family: 'Syne', var(--font-geist-sans, sans-serif);
          --lk-bg: #ffffff;
          --lk-fg: #1e1e1e;
          --lk-muted: #5d5d63;
          --lk-border: #eaeaeb;
          --lk-surface: #f2f2f2;
          --lk-modal-bg: #ffffff;
        }
        [data-wui-theme="obsidian"] .lk-team-root {
          --lk-bg: #09090b;
          --lk-fg: #fafafa;
          --lk-muted: #a1a1aa;
          --lk-border: #27272a;
          --lk-surface: #18181b;
          --lk-modal-bg: #121215;
        }
        [data-wui-theme="alabaster"] .lk-team-root {
          --lk-bg: #ffffff;
          --lk-fg: #09090b;
          --lk-muted: #64748b;
          --lk-border: #e4e4e7;
          --lk-surface: #f4f4f5;
          --lk-modal-bg: #ffffff;
        }
        [data-wui-theme="cream"] .lk-team-root {
          --lk-bg: #f7f4ef;
          --lk-fg: #1c1917;
          --lk-muted: #78716c;
          --lk-border: #d6cfc2;
          --lk-surface: #ede8df;
          --lk-modal-bg: #f7f4ef;
        }
        [data-wui-theme="stone"] .lk-team-root {
          --lk-bg: #1c1917;
          --lk-fg: #f5f5f4;
          --lk-muted: #a8a29e;
          --lk-border: #44403c;
          --lk-surface: #292524;
          --lk-modal-bg: #292524;
        }
        [data-wui-theme="cobalt"] .lk-team-root {
          --lk-bg: #071324;
          --lk-fg: #f0f6fc;
          --lk-muted: #93c5fd;
          --lk-border: #1d467e;
          --lk-surface: #0d213f;
          --lk-modal-bg: #0d213f;
        }
      `}</style>

      {/* Subtle Editorial Section Header */}
      <div className="max-w-[1630px] mx-auto px-5 sm:px-8 lg:px-14 mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span
            className="text-xs font-mono uppercase tracking-[0.2em]"
            style={{ color: "var(--lk-muted)" }}
          >
            Studio Collective
          </span>
          <h2
            className="mt-2 text-3xl sm:text-5xl font-medium tracking-tight"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            The Minds Behind the Craft
          </h2>
        </div>
        <p
          className="text-xs font-mono uppercase tracking-widest"
          style={{ color: "var(--lk-muted)" }}
        >
          Hover for magnetic depth · Click portrait for bio
        </p>
      </div>

      {/* Horizontal Bleeding Marquee Track */}
      <div className="w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          ref={trackRef}
          className="flex items-stretch gap-5 sm:gap-7 px-5 sm:px-10 w-max will-change-transform"
        >
          {members.map((member) => (
            <TeamMagneticCard
              key={member.id}
              member={member}
              magneticStrength={magneticStrength}
              onSelect={setSelectedMember}
            />
          ))}
        </div>
      </div>

      {/* Member Bio Lightbox Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl grid grid-cols-1 sm:grid-cols-12 overflow-hidden shadow-2xl border"
            style={{
              backgroundColor: "var(--lk-modal-bg)",
              color: "var(--lk-fg)",
              borderColor: "var(--lk-border)",
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              aria-label="Close member bio"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center border cursor-pointer transition-transform duration-300 hover:rotate-90"
              style={{
                borderColor: "var(--lk-border)",
                backgroundColor: "var(--lk-modal-bg)",
              }}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="sm:col-span-5 aspect-[4/5] sm:aspect-auto">
              <img
                src={selectedMember.image}
                alt={selectedMember.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <span
                  className="text-xs font-mono uppercase tracking-[0.2em]"
                  style={{ color: "var(--lk-muted)" }}
                >
                  {selectedMember.designation} · {selectedMember.location}
                </span>
                <h3
                  className="mt-2 text-4xl font-normal uppercase tracking-tight"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {selectedMember.name}
                </h3>
                <p
                  className="mt-4 text-sm sm:text-base leading-relaxed"
                  style={{ color: "var(--lk-muted)" }}
                >
                  {selectedMember.bio}
                </p>
              </div>

              <div
                className="pt-4 border-t flex items-center justify-between text-xs uppercase tracking-widest"
                style={{ borderColor: "var(--lk-border)" }}
              >
                <span>Direct Contact</span>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    setSelectedMember(null);
                  }}
                  className="inline-flex items-center gap-1 font-semibold hover:opacity-70"
                >
                  <span>Schedule Intro</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default SectionTeamMarquee;
