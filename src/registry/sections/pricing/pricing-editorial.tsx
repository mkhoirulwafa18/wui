"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, Sparkles, ArrowRight, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const snappySpring = {
  type: "spring",
  stiffness: 380,
  damping: 30,
} as const;

interface PlanTier {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  popular?: boolean;
  features: string[];
  ctaText: string;
  ctaVariant: "default" | "outline";
}

const TIERS: PlanTier[] = [
  {
    id: "community",
    name: "Community",
    tagline: "For individual builders and open-source project exploration.",
    monthlyPrice: 0,
    annualPrice: 0,
    features: [
      "Access to all Free Tier sections",
      "Unlimited local copy-paste & CLI adds",
      "Pure Tailwind CSS v4 source code",
      "Community GitHub Discussions support",
      "Standard MIT licensing",
    ],
    ctaText: "Start Building Free",
    ctaVariant: "outline",
  },
  {
    id: "pro",
    name: "Professional",
    tagline: "For ambitious product teams engineering award-winning interfaces.",
    monthlyPrice: 39,
    annualPrice: 29,
    popular: true,
    features: [
      "Everything in Community, plus:",
      "Full access to WUI Pro Codrops & WebGL blocks",
      "Advanced GSAP SplitText & ScrollTrigger sections",
      "Lifetime registry bearer token & license",
      "Priority Discord architecture channel",
      "Figma design tokens & source library",
    ],
    ctaText: "Unlock Pro Registry",
    ctaVariant: "default",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "For large engineering organizations with custom design system needs.",
    monthlyPrice: 149,
    annualPrice: 119,
    features: [
      "Everything in Professional, plus:",
      "Custom section component engineering",
      "Design system migration audit & workshop",
      "Dedicated Slack bridge with core architects",
      "99.99% private registry SLA guarantee",
      "Commercial multi-seat enterprise agreement",
    ],
    ctaText: "Schedule Architecture Call",
    ctaVariant: "outline",
  },
];

export type AnimationTrigger = "view" | "load" | "scroll";

export interface PricingEditorialProps {
  trigger?: AnimationTrigger;
  scrollStart?: string;
  once?: boolean;
  className?: string;
}

export function PricingEditorial({
  trigger = "load",
  once = true,
  className = "",
}: PricingEditorialProps = {}) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("annual");

  return (
    <section className={`relative w-full border-b border-border/40 bg-background px-4 py-24 sm:px-6 lg:px-8 overflow-hidden ${className}`}>
      {/* Background blueprint grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative mx-auto max-w-7xl">
        {/* Header Block */}
        <motion.div
          initial={trigger === "view" ? { opacity: 0, y: 20 } : false}
          whileInView={trigger === "view" ? { opacity: 1, y: 0 } : undefined}
          animate={trigger === "load" ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once, amount: 0.2 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs mb-4 font-mono text-muted-foreground">
            <span>[04 // PRICING]</span>
            <span className="h-1 w-1 rounded-full bg-emerald-400" />
            <span>TRANSPARENT VALUE</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground text-balance">
            Simple, Predictable Access to High Craft.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed text-balance">
            Start with our extensive free library or elevate your web applications with
            Awwwards-winning GSAP and WebGL Pro blocks.
          </p>

          {/* Billing Cycle Switcher with Motion layoutId */}
          <div className="mt-8 inline-flex items-center rounded-full border border-border/60 bg-muted/30 p-1 backdrop-blur-sm">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`relative px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                billingCycle === "monthly"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "monthly" && (
                <motion.div
                  layoutId="billing-pill"
                  transition={snappySpring}
                  className="absolute inset-0 rounded-full bg-background/90 border border-border/80 shadow-xs"
                />
              )}
              <span className="relative z-10">Monthly Billing</span>
            </button>

            <button
              onClick={() => setBillingCycle("annual")}
              className={`relative px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                billingCycle === "annual"
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {billingCycle === "annual" && (
                <motion.div
                  layoutId="billing-pill"
                  transition={snappySpring}
                  className="absolute inset-0 rounded-full bg-background/90 border border-border/80 shadow-xs"
                />
              )}
              <span className="relative z-10">Annual Billing</span>
              <span className="relative z-10 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-400 border border-emerald-500/20">
                SAVE 25%
              </span>
            </button>
          </div>
        </motion.div>

        {/* 3-Column Plan Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {TIERS.map((tier) => {
            const price =
              billingCycle === "annual" ? tier.annualPrice : tier.monthlyPrice;

            return (
              <motion.div
                key={tier.id}
                initial={trigger === "view" ? { opacity: 0, y: 30 } : false}
                whileInView={trigger === "view" ? { opacity: 1, y: 0 } : undefined}
                animate={trigger === "load" ? { opacity: 1, y: 0 } : undefined}
                viewport={{ once, amount: 0.15 }}
                transition={{
                  duration: 0.6,
                  delay: TIERS.indexOf(tier) * 0.12,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`flex flex-col justify-between rounded-2xl p-6 sm:p-8 relative transition-all duration-300 ${
                  tier.popular
                    ? "border-2 border-primary bg-zinc-950 text-white shadow-2xl lg:-translate-y-2"
                    : "border border-border bg-card text-card-foreground shadow-sm"
                }`}
              >
                {/* Popular Pill */}
                {tier.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary-foreground shadow-xs">
                      <Sparkles className="h-3 w-3" />
                      MOST POPULAR
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className={`text-xl font-bold ${tier.popular ? "text-white" : "text-foreground"}`}>
                      {tier.name}
                    </h3>
                    <span className={`font-mono text-xs ${tier.popular ? "text-zinc-400" : "text-muted-foreground"}`}>
                      0{TIERS.indexOf(tier) + 1}
                    </span>
                  </div>
                  <p className={`text-xs mt-2 min-h-[36px] leading-relaxed ${tier.popular ? "text-zinc-300" : "text-muted-foreground"}`}>
                    {tier.tagline}
                  </p>

                  {/* Price Block */}
                  <div className={`mt-6 mb-8 border-y py-5 ${tier.popular ? "border-zinc-800" : "border-border"}`}>
                    <div className="flex items-baseline gap-1">
                      <span className={`text-4xl sm:text-5xl font-black font-mono tracking-tight ${tier.popular ? "text-white" : "text-foreground"}`}>
                        ${price}
                      </span>
                      {tier.monthlyPrice > 0 && (
                        <span className={`text-xs font-mono ${tier.popular ? "text-zinc-400" : "text-muted-foreground"}`}>
                          / month
                        </span>
                      )}
                    </div>
                    <div className={`text-[11px] font-mono mt-1 ${tier.popular ? "text-zinc-400" : "text-muted-foreground"}`}>
                      {tier.monthlyPrice === 0
                        ? "Free forever with zero credit card required."
                        : billingCycle === "annual"
                        ? "Billed annually ($" + price * 12 + "/yr)."
                        : "Billed on a flexible monthly basis."}
                    </div>
                  </div>

                  {/* Feature Checklist */}
                  <div className="space-y-3">
                    <p className={`font-mono text-[11px] uppercase tracking-wider font-semibold ${tier.popular ? "text-zinc-300" : "text-muted-foreground"}`}>
                      INCLUDED IN PLAN:
                    </p>
                    <ul className="space-y-2.5">
                      {tier.features.map((feature, i) => (
                        <li key={i} className={`flex items-start gap-2.5 text-xs ${tier.popular ? "text-zinc-200" : "text-foreground"}`}>
                          <Check className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${tier.popular ? "text-emerald-400" : "text-primary"}`} />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Plan Action CTA */}
                <div className={`mt-8 pt-6 border-t ${tier.popular ? "border-zinc-800" : "border-border"}`}>
                  <Button
                    variant={tier.popular ? "default" : tier.ctaVariant}
                    size="lg"
                    className={`w-full h-11 text-xs font-medium gap-2 cursor-pointer ${
                      tier.popular
                        ? "bg-white text-zinc-950 hover:bg-zinc-200"
                        : "bg-primary text-primary-foreground hover:bg-primary/90"
                    }`}
                  >
                    <span>{tier.ctaText}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default PricingEditorial;
