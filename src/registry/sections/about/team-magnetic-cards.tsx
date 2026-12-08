"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  Activity,
  Sliders,
  Compass,
  Users,
  MapPin,
  Sparkles,
} from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface TeamMemberItem {
  id: string | number;
  name: string;
  role: string;
  discipline: string;
  location: string;
  image: string;
  badge: string;
  status?: "studio" | "remote" | "field";
  href?: string;
}

const DEFAULT_TEAM_MEMBERS: TeamMemberItem[] = [
  {
    id: 1,
    name: "Elena Rostova",
    role: "Lead Creative Director",
    discipline: "Spatial Brand Architecture & Kinetic Systems",
    location: "Zurich, CH",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85",
    badge: "01 // DIRECTION",
    status: "studio",
    href: "#",
  },
  {
    id: 2,
    name: "Kaelen Vance",
    role: "Principal Shader Engineer",
    discipline: "Custom WebGL PBR Shaders & Particle Physics",
    location: "Tokyo, JP",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85",
    badge: "02 // SHADERS & GLSL",
    status: "studio",
    href: "#",
  },
  {
    id: 3,
    name: "Sora Takahashi",
    role: "Head of Spatial Design",
    discipline: "Three.js Geometry & Procedural Environments",
    location: "Kyoto, JP",
    image:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=85",
    badge: "03 // SPATIAL & 3D",
    status: "remote",
    href: "#",
  },
  {
    id: 4,
    name: "Marcus Sterling",
    role: "Founding Technologist",
    discipline: "GSAP Inertia Choreography & Fluid Physics",
    location: "London, UK",
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85",
    badge: "04 // INTERACTION",
    status: "studio",
    href: "#",
  },
];

// Resting spatial layout offsets for the 4 team cards
const BASE_LAYOUT = {
  rotation: [4, -5, 6, -8],
  x: [-300, -100, 100, 300],
  y: [12, -14, 22, -10],
};

export interface TeamMagneticCardsProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  members?: TeamMemberItem[];
  proximityRadius?: number;
  pushForce?: number;
  tiltAmount?: number;
  neighborInfluence?: number;
  springStiffness?: number;
  bounceFriction?: number;
  className?: string;
}

/**
 * TeamMagneticCards
 *
 * High-craft editorial team section featuring interactive spring-damped cards.
 * Powered by a 2D Hooke's Law physics solver with velocity-coupled repulsion,
 * cascading neighbor wave momentum, and cursor spotlight illumination.
 */
export function TeamMagneticCards({
  eyebrow = "[02 // THE COLLECTIVE] • DESIGN & ENGINEERING CORE",
  title = "THE CORE ARCHITECTS",
  subtitle = "A focused collective of creative technologists, spatial designers, and shader engineers crafting museum-grade digital experiences at the intersection of code and art.",
  members = DEFAULT_TEAM_MEMBERS,
  proximityRadius = 520,
  pushForce = 10,
  tiltAmount = 0.09,
  neighborInfluence = 0.22,
  springStiffness: initialStiffness = 0.055,
  bounceFriction: initialFriction = 0.86,
  className = "",
}: TeamMagneticCardsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clusterWrapperRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Physics preset state
  const [springStiffness, setSpringStiffness] = useState(initialStiffness);
  const [bounceFriction, setBounceFriction] = useState(initialFriction);
  const [activePreset, setActivePreset] = useState<"snappy" | "float" | "hyper">("snappy");

  // Telemetry HUD state
  const [telemetry, setTelemetry] = useState({
    velocity: 0,
    kineticEnergy: 0,
    activeMemberIndex: 0,
  });

  // Ambient mouse position for spotlight background glow
  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50 });

  const applyPreset = (preset: "snappy" | "float" | "hyper") => {
    setActivePreset(preset);
    if (preset === "snappy") {
      setSpringStiffness(0.055);
      setBounceFriction(0.86);
    } else if (preset === "float") {
      setSpringStiffness(0.028);
      setBounceFriction(0.93);
    } else if (preset === "hyper") {
      setSpringStiffness(0.095);
      setBounceFriction(0.88);
    }
  };

  useGSAP(
    () => {
      const container = containerRef.current;
      const clusterWrapper = clusterWrapperRef.current;
      if (!container || !clusterWrapper) return;

      const cursor = { x: 0, y: 0, vx: 0, vy: 0 };
      let prevCursorX = 0;
      let prevCursorY = 0;
      let isInside = false;
      const CURSOR_SMOOTHING = 0.75;

      const containerWidth = container.clientWidth;
      const responsiveScale = Math.min(1, Math.max(0.45, containerWidth / 880));

      const cardPhysics = members.slice(0, 4).map((_, i) => {
        const el = cardRefs.current[i];
        const restX = (BASE_LAYOUT.x[i] ?? (i - 1.5) * 190) * responsiveScale;
        const restY = (BASE_LAYOUT.y[i] ?? 0) * responsiveScale;
        const restR = BASE_LAYOUT.rotation[i] ?? 0;

        if (el) {
          gsap.set(el, {
            x: restX,
            y: restY,
            rotation: restR,
            zIndex: i + 1,
            xPercent: -50,
            yPercent: -50,
          });
        }

        return {
          el,
          restX,
          restY,
          restR,
          x: restX,
          y: restY,
          r: restR,
          vx: 0,
          vy: 0,
          vr: 0,
        };
      });

      const handleMouseMove = (e: MouseEvent) => {
        cursor.vx =
          cursor.vx * CURSOR_SMOOTHING +
          (e.clientX - prevCursorX) * (1 - CURSOR_SMOOTHING);
        cursor.vy =
          cursor.vy * CURSOR_SMOOTHING +
          (e.clientY - prevCursorY) * (1 - CURSOR_SMOOTHING);
        prevCursorX = cursor.x = e.clientX;
        prevCursorY = cursor.y = e.clientY;
        isInside = true;

        const rect = container.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * 100;
        const py = ((e.clientY - rect.top) / rect.height) * 100;
        setSpotlightPos({ x: Math.round(px), y: Math.round(py) });
      };

      const handleMouseLeave = () => {
        cursor.vx = 0;
        cursor.vy = 0;
        isInside = false;
      };

      const handleTouchMove = (e: TouchEvent) => {
        if (!e.touches[0]) return;
        const touch = e.touches[0];
        cursor.vx =
          cursor.vx * CURSOR_SMOOTHING +
          (touch.clientX - prevCursorX) * (1 - CURSOR_SMOOTHING);
        cursor.vy =
          cursor.vy * CURSOR_SMOOTHING +
          (touch.clientY - prevCursorY) * (1 - CURSOR_SMOOTHING);
        prevCursorX = cursor.x = touch.clientX;
        prevCursorY = cursor.y = touch.clientY;
        isInside = true;

        const rect = container.getBoundingClientRect();
        const px = ((touch.clientX - rect.left) / rect.width) * 100;
        const py = ((touch.clientY - rect.top) / rect.height) * 100;
        setSpotlightPos({ x: Math.round(px), y: Math.round(py) });
      };

      container.addEventListener("mousemove", handleMouseMove);
      container.addEventListener("mouseleave", handleMouseLeave);
      container.addEventListener("touchmove", handleTouchMove, { passive: true });
      container.addEventListener("touchend", handleMouseLeave);

      function calculatePushForce(card: (typeof cardPhysics)[0]) {
        if (!isInside || !clusterWrapper) return { fx: 0, fy: 0 };
        const speed = Math.sqrt(cursor.vx ** 2 + cursor.vy ** 2);
        if (speed < 0.4) return { fx: 0, fy: 0 };

        const rect = clusterWrapper.getBoundingClientRect();
        const cx = rect.left + rect.width / 2 + card.restX;
        const cy = rect.top + rect.height / 2 + card.restY;
        const dist = Math.sqrt((cursor.x - cx) ** 2 + (cursor.y - cy) ** 2);

        if (dist > proximityRadius) return { fx: 0, fy: 0 };

        const weight = Math.pow(1 - dist / proximityRadius, 3);

        return {
          fx: cursor.vx * pushForce * weight,
          fy: cursor.vy * pushForce * weight,
        };
      }

      function applyNeighborInfluence(
        forces: { fx: number; fy: number }[],
        index: number
      ) {
        let fx = forces[index].fx;
        let fy = forces[index].fy;

        forces.forEach((f, j) => {
          if (j === index) return;
          const falloff = Math.pow(neighborInfluence, Math.abs(j - index));
          fx += f.fx * falloff;
          fy += f.fy * falloff * 0.6;
        });

        return { fx, fy };
      }

      let frameCount = 0;
      const tickerCallback = () => {
        const forces = cardPhysics.map(calculatePushForce);
        let maxV = 0;
        let activeIdx = 0;

        cardPhysics.forEach((card, i) => {
          if (!card.el) return;
          const { fx, fy } = applyNeighborInfluence(forces, i);

          card.vx =
            (card.vx + (card.restX + fx - card.x) * springStiffness) *
            bounceFriction;
          card.vy =
            (card.vy + (card.restY + fy - card.y) * springStiffness) *
            bounceFriction;
          card.vr =
            (card.vr + (card.restR + fx * tiltAmount - card.r) * springStiffness) *
            bounceFriction;

          card.x += card.vx;
          card.y += card.vy;
          card.r += card.vr;

          gsap.set(card.el, { x: card.x, y: card.y, rotation: card.r });

          const v = Math.sqrt(card.vx ** 2 + card.vy ** 2);
          if (v > maxV) {
            maxV = v;
            activeIdx = i;
          }
        });

        frameCount++;
        if (frameCount % 8 === 0) {
          setTelemetry({
            velocity: Math.round(maxV * 10) / 10,
            kineticEnergy: Math.round(0.5 * (maxV ** 2) * 10) / 10,
            activeMemberIndex: activeIdx,
          });
        }
      };

      gsap.ticker.add(tickerCallback);

      return () => {
        container.removeEventListener("mousemove", handleMouseMove);
        container.removeEventListener("mouseleave", handleMouseLeave);
        container.removeEventListener("touchmove", handleTouchMove);
        container.removeEventListener("touchend", handleMouseLeave);
        gsap.ticker.remove(tickerCallback);
      };
    },
    {
      scope: containerRef,
      dependencies: [
        proximityRadius,
        pushForce,
        tiltAmount,
        neighborInfluence,
        springStiffness,
        bounceFriction,
        members,
      ],
    }
  );

  const activeMember = members[telemetry.activeMemberIndex] || members[0];

  return (
    <section
      ref={containerRef}
      className={`relative min-h-screen w-full bg-background text-foreground flex flex-col justify-between p-6 sm:p-10 lg:p-16 transition-colors duration-200 overflow-hidden select-none ${className}`}
    >
      {/* 1. Precision Hairline Background Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "4.5rem 4.5rem",
        }}
      />

      {/* 2. Dynamic Ambient Cursor Spotlight */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background: `radial-gradient(750px circle at ${spotlightPos.x}% ${spotlightPos.y}%, var(--primary) 0%, transparent 65%)`,
          opacity: 0.12,
        }}
      />

      {/* TOP HEADER ROW: Editorial Collective Eyebrow & Title */}
      <div className="relative z-10 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-border pb-8">
        <div className="space-y-3 max-w-4xl">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-muted-foreground">
              {eyebrow}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="font-mono text-xs text-primary uppercase tracking-widest font-bold">
              Autonomous Cohort
            </span>
          </div>

          <h2 className="font-clash text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-tight text-foreground leading-[0.92]">
            {title}
          </h2>

          <p className="font-mono text-xs sm:text-sm md:text-base font-medium uppercase tracking-wider text-muted-foreground leading-relaxed max-w-3xl">
            {subtitle}
          </p>
        </div>

        {/* Physics Preset Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
          <div className="px-3.5 py-1.5 rounded-full border border-border bg-card/60 backdrop-blur-md font-mono text-xs text-muted-foreground flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-primary" />
            <span className="font-bold">PHYSICS:</span>
          </div>

          <div className="inline-flex rounded-full border border-border bg-card/60 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => applyPreset("snappy")}
              className={`px-3 py-1 rounded-full font-mono text-xs uppercase font-bold transition-colors ${
                activePreset === "snappy"
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Snappy
            </button>
            <button
              type="button"
              onClick={() => applyPreset("float")}
              className={`px-3 py-1 rounded-full font-mono text-xs uppercase font-bold transition-colors ${
                activePreset === "float"
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Float
            </button>
            <button
              type="button"
              onClick={() => applyPreset("hyper")}
              className={`px-3 py-1 rounded-full font-mono text-xs uppercase font-bold transition-colors ${
                activePreset === "hyper"
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Hyper
            </button>
          </div>
        </div>
      </div>

      {/* CENTER CLUSTER: The 4 Bouncy Spring Team Cards */}
      <div className="relative z-20 w-full flex-1 flex items-center justify-center my-10 min-h-[480px] sm:min-h-[560px]">
        <div
          ref={clusterWrapperRef}
          className="relative w-0 h-0 pointer-events-none"
        >
          {members.slice(0, 4).map((member, index) => (
            <div
              key={member.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              style={{
                width: "270px",
                height: "340px",
              }}
              className="absolute top-0 left-0 rounded-3xl overflow-hidden border border-border/80 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.65)] bg-card pointer-events-auto will-change-transform group cursor-pointer transition-shadow hover:shadow-[0_35px_80px_-10px_rgba(0,0,0,0.85)]"
            >
              {/* Member Portrait Photography */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={member.image}
                alt={member.name}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
                loading="eager"
              />

              {/* Editorial Gradient Scrim & Metadata Overlays */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20 p-5 flex flex-col justify-between pointer-events-none text-white">
                {/* Top Discipline Badge & Location Pill */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md font-bold border border-white/20">
                    {member.badge}
                  </span>

                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/15">
                    <MapPin className="w-3 h-3 text-primary shrink-0" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-white/90 font-medium">
                      {member.location}
                    </span>
                  </div>
                </div>

                {/* Bottom Identity & Discipline Stack */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-clash text-2xl font-bold uppercase tracking-tight leading-tight text-white group-hover:text-primary transition-colors">
                      {member.name}
                    </h3>
                    <span className="h-6 w-6 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  </div>

                  <p className="font-mono text-xs text-primary font-bold tracking-wider uppercase">
                    {member.role}
                  </p>

                  <p className="font-mono text-[11px] text-white/75 line-clamp-1 font-medium leading-relaxed">
                    {member.discipline}
                  </p>

                  <div className="pt-1 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 font-semibold">
                      {member.status === "remote" ? "Remote Active" : "In Studio"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM TELEMETRY & COHORT STATUS FOOTER */}
      <div className="relative z-10 w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-border/80 pt-6 font-mono text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-primary" />
            <span>FOCUSED ARCHITECT:</span>
            <span className="font-bold text-foreground">
              {activeMember?.name?.toUpperCase()} ({activeMember?.role})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>MOMENTUM:</span>
            <span className="font-bold text-foreground">{telemetry.velocity} px/f</span>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-amber-500" />
            <span>KINETIC ENERGY:</span>
            <span className="font-bold text-foreground">{telemetry.kineticEnergy}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 uppercase font-bold text-[11px] tracking-wider text-muted-foreground">
          <span>Stiffness: {springStiffness}</span>
          <span>•</span>
          <span>Friction: {bounceFriction}</span>
          <span>•</span>
          <span>Ripple: {neighborInfluence}</span>
        </div>
      </div>
    </section>
  );
}

export { TeamMagneticCards as HeroMagneticCards };
export default TeamMagneticCards;
