"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Quote,
  ArrowLeft,
  ArrowRight,
  Star,
  CheckCircle2,
  TrendingUp,
  Zap,
  Shield,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface FeaturedCaseStudy {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  image: string;
  metrics: {
    label: string;
    value: string;
    icon: "trend" | "zap" | "shield";
  }[];
}

const FEATURED_CASE_STUDIES: FeaturedCaseStudy[] = [
  {
    id: "aether",
    quote:
      "WUI transformed our engineering cadence completely. Replacing bloated atomic libraries with single-file, architectural sections allowed our team to ship award-winning marketing pages in days rather than quarters.",
    author: "Elena Rostova",
    role: "VP of Product Engineering",
    company: "Aether Spatial Systems",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
    metrics: [
      { label: "Scaffold Velocity", value: "4.8× Faster", icon: "zap" },
      { label: "Lighthouse Score", value: "100 / 100", icon: "shield" },
      { label: "Pipeline Conversion", value: "+340%", icon: "trend" },
    ],
  },
  {
    id: "monolith",
    quote:
      "The aesthetic restraint and typography hierarchy in WUI is museum-grade. Every block feels custom-engineered by senior design engineers rather than assembled from generic templates.",
    author: "Marcus Vance",
    role: "Principal Design Architect",
    company: "Monolith Creative Studio",
    image:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80",
    metrics: [
      { label: "Design System Parity", value: "100%", icon: "shield" },
      { label: "Initial Bundle Size", value: "-68% Smaller", icon: "zap" },
      { label: "Team Adoption", value: "45 Engineers", icon: "trend" },
    ],
  },
  {
    id: "kinetics",
    quote:
      "Zero unnecessary helper files. When I run `npx shadcn add`, getting a 100% self-contained section file with clean Tailwind tokens is the breath of fresh air modern frontend development desperately needed.",
    author: "Sarah Lindqvist",
    role: "Lead Frontend Architect",
    company: "Kinetics Platform",
    image:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80",
    metrics: [
      { label: "Turbopack Build", value: "1.2s", icon: "zap" },
      { label: "External Bloat", value: "0 Helper Files", icon: "shield" },
      { label: "Enterprise Uptime", value: "99.99%", icon: "trend" },
    ],
  },
];

interface QuickTestimonial {
  author: string;
  role: string;
  company: string;
  text: string;
  avatar: string;
}

const MARQUEE_ROW_1: QuickTestimonial[] = [
  {
    author: "David Chen",
    role: "Staff Engineer",
    company: "Vesper Labs",
    text: "The Tailwind v4 @theme inline tokens make theme swapping completely instantaneous. No flash, no CSS lock-in.",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Camila Torres",
    role: "Design Director",
    company: "Alabaster Studio",
    text: "The Swiss typography rhythm and micro-interactions give our SaaS site the presence of an Awwwards winner.",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Julian Frost",
    role: "Head of Marketing",
    company: "Synapse AI",
    text: "Our conversion rate jumped 28% the week we switched our Hero and Bento grids to WUI's high-craft blocks.",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Amara Okafor",
    role: "Senior UI Engineer",
    company: "Cadence Cloud",
    text: "Single-file KISS architecture is pure genius. You copy the file and everything just works without 10 dependencies.",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
  },
];

const MARQUEE_ROW_2: QuickTestimonial[] = [
  {
    author: "Liam O'Connor",
    role: "Creative Technologist",
    company: "Atelier Berlin",
    text: "The GSAP SplitText choreography and magnetic cursor physics feel ultra-polished and responsive.",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Sophia Zhang",
    role: "Founder & CEO",
    company: "Polymath HQ",
    text: "We shipped our entire Series A launch site in 48 hours. WUI's section blocks are what Tailwind UI should have been.",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Klaus Richter",
    role: "Design Engineer",
    company: "Vanguard Systems",
    text: "The Lummi-grade photography and technical HUD reticles give our developer tooling section immense credibility.",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80",
  },
  {
    author: "Nadia Belkacem",
    role: "Principal Frontend",
    company: "Solstice Bio",
    text: "Zero CLS, lazy-mounted iframes, and pure Tailwind v4 styling. It's the most disciplined registry on the web.",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80",
  },
];

export type AnimationTrigger = "view" | "load" | "scroll";

export interface TestimonialsEditorialProps {
  trigger?: AnimationTrigger;
  scrollStart?: string;
  once?: boolean;
  className?: string;
}

export function TestimonialsEditorial({
  trigger = "load",
  once = true,
  className = "",
}: TestimonialsEditorialProps = {}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeCase = FEATURED_CASE_STUDIES[activeIndex];

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % FEATURED_CASE_STUDIES.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev === 0 ? FEATURED_CASE_STUDIES.length - 1 : prev - 1
    );
  };

  return (
    <section className={`relative overflow-hidden border-b border-border bg-background py-20 px-4 sm:px-6 lg:px-8 transition-colors duration-200 ${className}`}>
      {/* Background Architectural Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-25 pointer-events-none" />

      <div className="relative mx-auto max-w-7xl">
        {/* Section Header */}
        <motion.div
          initial={trigger === "view" || trigger === "scroll" ? { opacity: 0, y: 20 } : false}
          whileInView={trigger === "view" || trigger === "scroll" ? { opacity: 1, y: 0 } : undefined}
          animate={trigger === "load" ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once, amount: 0.2 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-14 text-center max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs mb-4 shadow-xs">
            <Quote className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              WALL OF PROOF // TESTIMONIALS
            </span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-light tracking-tight text-foreground text-balance leading-tight">
            Engineered For Teams That Value{" "}
            <span className="font-serif italic font-normal text-primary">
              High Craft.
            </span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto text-balance">
            Hear from engineering leaders, design directors, and founders building
            world-class digital experiences with WUI section blocks.
          </p>
        </motion.div>

        {/* Featured Case Study Quote Switcher */}
        <motion.div
          initial={trigger === "view" || trigger === "scroll" ? { opacity: 0, y: 30 } : false}
          whileInView={trigger === "view" || trigger === "scroll" ? { opacity: 1, y: 0 } : undefined}
          animate={trigger === "load" ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once, amount: 0.15 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-10 lg:p-12 shadow-xl mb-16"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCase.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
            >
              {/* Left Column: Portrait & Author Bio */}
              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-center sm:items-start gap-6">
                <div className="relative h-44 w-44 sm:h-52 sm:w-52 shrink-0 overflow-hidden rounded-xl border border-border/80 shadow-md">
                  <img
                    src={activeCase.image}
                    alt={activeCase.author}
                    loading="lazy"
                    className="h-full w-full object-cover object-center grayscale hover:grayscale-0 transition-all duration-500"
                  />
                  {/* Architectural Crosshair Overlay */}
                  <span className="absolute top-2 left-2 text-[10px] font-mono text-white/80 drop-shadow">
                    +
                  </span>
                  <span className="absolute bottom-2 right-2 text-[10px] font-mono text-white/80 drop-shadow">
                    +
                  </span>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-primary mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground tracking-tight">
                    {activeCase.author}
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {activeCase.role}
                  </p>
                  <p className="text-xs font-semibold text-foreground/80 mt-1">
                    {activeCase.company}
                  </p>
                </div>
              </div>

              {/* Right Column: Quote & Metrics Grid */}
              <div className="lg:col-span-7 flex flex-col justify-between">
                <blockquote className="text-xl sm:text-2xl font-light text-foreground leading-relaxed tracking-tight">
                  &ldquo;{activeCase.quote}&rdquo;
                </blockquote>

                {/* Metrics Badges */}
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-border/60 pt-6">
                  {activeCase.metrics.map((metric, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-border/60 bg-background/50 p-3"
                    >
                      <div className="flex items-center gap-1.5 text-primary mb-1">
                        {metric.icon === "trend" && <TrendingUp className="h-3.5 w-3.5" />}
                        {metric.icon === "zap" && <Zap className="h-3.5 w-3.5" />}
                        {metric.icon === "shield" && <Shield className="h-3.5 w-3.5" />}
                        <span className="text-[10px] font-mono uppercase text-muted-foreground">
                          {metric.label}
                        </span>
                      </div>
                      <div className="text-base font-bold font-mono text-foreground">
                        {metric.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom Switcher Navigation Bar */}
          <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-4 font-mono text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              {FEATURED_CASE_STUDIES.map((study, idx) => (
                <button
                  key={study.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeIndex === idx
                      ? "w-8 bg-primary"
                      : "w-2 bg-border hover:bg-muted-foreground"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
              <span className="ml-2 text-[11px]">
                0{activeIndex + 1} / 0{FEATURED_CASE_STUDIES.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrev}
                className="h-8 w-8 rounded-lg border-border bg-background cursor-pointer hover:bg-muted"
                title="Previous testimonial"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNext}
                className="h-8 w-8 rounded-lg border-border bg-background cursor-pointer hover:bg-muted"
                title="Next testimonial"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Dual-Direction Kinetic Marquee Wall */}
        <div className="relative space-y-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]">
          {/* Row 1: Forward Infinite Ticker */}
          <div className="flex gap-4 w-max animate-[marquee_38s_linear_infinite] hover:[animation-play-state:paused]">
            {[...MARQUEE_ROW_1, ...MARQUEE_ROW_1, ...MARQUEE_ROW_1].map((item, i) => (
              <div
                key={i}
                className="w-80 shrink-0 rounded-xl border border-border bg-card p-4 shadow-sm hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={item.avatar}
                    alt={item.author}
                    loading="lazy"
                    className="h-9 w-9 rounded-full object-cover border border-border"
                  />
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      {item.author}
                    </h4>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {item.role} • {item.company}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>
            ))}
          </div>

          {/* Row 2: Reverse Infinite Ticker */}
          <div className="flex gap-4 w-max animate-[marquee-reverse_42s_linear_infinite] hover:[animation-play-state:paused]">
            {[...MARQUEE_ROW_2, ...MARQUEE_ROW_2, ...MARQUEE_ROW_2].map((item, i) => (
              <div
                key={i}
                className="w-80 shrink-0 rounded-xl border border-border bg-card p-4 shadow-sm hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={item.avatar}
                    alt={item.author}
                    loading="lazy"
                    className="h-9 w-9 rounded-full object-cover border border-border"
                  />
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">
                      {item.author}
                    </h4>
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {item.role} • {item.company}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inline styles for marquee animations ensuring single-file portability */}
      <style>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }
        @keyframes marquee-reverse {
          0% {
            transform: translateX(-33.333%);
          }
          100% {
            transform: translateX(0%);
          }
        }
      `}</style>
    </section>
  );
}

export default TestimonialsEditorial;
