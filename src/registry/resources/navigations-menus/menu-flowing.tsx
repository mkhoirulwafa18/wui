"use client";

import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowUpRight, Sparkles, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface FlowingMenuItem {
  text: string;
  link?: string;
  image?: string;
  marquee?: string;
  meta?: string;
}

export type FlowingMenuTypography =
  | "editorial"
  | "sans"
  | "mono"
  | "display"
  | "clash";

export const TYPOGRAPHY_VARIANTS: Record<
  FlowingMenuTypography,
  { label: string; marquee: string; meta: string }
> = {
  editorial: {
    label: "font-serif italic font-normal tracking-[-0.02em]",
    marquee: "font-serif italic font-normal tracking-[-0.01em]",
    meta: "font-mono font-normal tracking-wider opacity-60",
  },
  sans: {
    label: "font-satoshi font-light tracking-[-0.035em]",
    marquee: "font-satoshi font-normal tracking-[-0.02em]",
    meta: "font-mono font-normal tracking-wider opacity-60",
  },
  mono: {
    label: "font-mono font-medium tracking-tight uppercase text-[0.88em]",
    marquee: "font-mono font-medium tracking-tight uppercase text-[0.88em]",
    meta: "font-mono font-normal tracking-widest text-[0.8em] opacity-50",
  },
  display: {
    label: "font-display font-light uppercase tracking-[0.07em]",
    marquee: "font-display font-normal uppercase tracking-[0.05em]",
    meta: "font-mono font-light tracking-widest opacity-60",
  },
  clash: {
    label: "font-clash font-semibold tracking-[-0.035em] uppercase",
    marquee: "font-clash font-bold tracking-tight uppercase",
    meta: "font-mono font-medium tracking-wider opacity-60",
  },
};

export interface MenuFlowingProps {
  items?: FlowingMenuItem[];
  speed?: number;
  direction?: "left" | "right" | "alternate";
  followCursor?: number;
  duration?: number;
  stretch?: number;
  magnet?: number;
  bandInset?: number;
  bandRadius?: number;
  carryContent?: boolean;
  textColor?: string;
  bgColor?: string;
  marqueeBgColor?: string;
  marqueeTextColor?: string;
  borderColor?: string;
  dividers?: boolean;
  dimInactive?: boolean;
  align?: "center" | "left";
  showIndex?: boolean;
  showArrow?: boolean;
  showMeta?: boolean;
  imageShape?: "pill" | "rounded" | "circle";
  typography?: FlowingMenuTypography;
  intro?: boolean;
  activeIndex?: number;
  onItemClick?: (
    item: FlowingMenuItem,
    index: number,
    event: ReactMouseEvent<HTMLElement>
  ) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

export type MenuFlowingMarqueeBand01Props = MenuFlowingProps;

export const DEFAULT_FLOWING_MENU_ITEMS: FlowingMenuItem[] = [
  {
    text: "Spatial Architecture",
    link: "#spatial",
    image: "/art/wonjyou/img-1.jpg",
    marquee: "SPATIAL ARCHITECTURE •",
    meta: "[01 // ARCH]",
  },
  {
    text: "Kinetic Typography",
    link: "#kinetic",
    image: "/art/wonjyou/img-2.jpg",
    marquee: "KINETIC TYPOGRAPHY •",
    meta: "[02 // TYPE]",
  },
  {
    text: "Creative Direction",
    link: "#creative",
    image: "/art/wonjyou/img-6.jpg",
    marquee: "CREATIVE DIRECTION •",
    meta: "[03 // DIRECT]",
  },
  {
    text: "WebGL Interactions",
    link: "#webgl",
    image: "/art/wonjyou/img-7.jpg",
    marquee: "WEBGL SHADERS •",
    meta: "[04 // SHADER]",
  },
  {
    text: "Digital Sanctuary",
    link: "#sanctuary",
    image: "/art/wonjyou/slide-1.jpg",
    marquee: "DIGITAL SANCTUARY •",
    meta: "[05 // EXP]",
  },
];

interface Row {
  item?: HTMLLIElement | null;
  band?: HTMLDivElement | null;
  track?: HTMLDivElement | null;
}

interface Marquee {
  x: number;
  part: number;
  spin: number;
  covered: boolean;
}

interface Metric {
  top: number;
  height: number;
}

const ROOT = "group/fm relative box-border h-full w-full min-h-0 flex flex-col flex-1 overflow-hidden select-none p-0 m-0";
const LIST = "relative m-0 flex h-full w-full min-h-0 flex-1 list-none flex-col p-0";
const ITEM = "group/item relative flex-1 flex-[1_1_0] min-h-[64px] overflow-hidden [container-type:size]";
const DIVIDER =
  "pointer-events-none absolute top-0 right-0 left-0 h-px origin-left bg-[var(--flowing-menu-border,var(--border,rgba(255,255,255,0.14)))]";
const LINK =
  "relative box-border grid h-full w-full cursor-pointer grid-cols-[1fr_auto_1fr] items-center gap-4 border-0 bg-transparent px-[clamp(16px,4cqw,40px)] py-0 text-left text-inherit no-underline outline-none transition-opacity duration-[450ms] ease-[ease] [-webkit-tap-highlight-color:transparent] [font:inherit] group-data-[align=left]/fm:grid-cols-[auto_1fr_auto] group-data-[dimmed]/item:opacity-30 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current";
const INDEX =
  "min-w-[1.6em] justify-self-start text-[clamp(11px,12cqh,15px)] tabular-nums font-mono opacity-50";
const LABEL =
  "flex items-center gap-[0.28em] justify-self-center overflow-hidden py-[0.06em] text-[clamp(18px,42cqh,130px)] leading-[1.08] whitespace-nowrap group-data-[align=left]/fm:justify-self-start";
const LABEL_TEXT = "block";
const DOT = "block h-[0.2em] w-[0.2em] shrink-0 rounded-full bg-primary";
const END = "flex items-center gap-3.5 justify-self-end";
const META = "text-[clamp(11px,12cqh,15px)] tabular-nums font-mono opacity-50";
const ARROW =
  "grid place-items-center opacity-60 transition-transform duration-300 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5";
const BAND =
  "pointer-events-none invisible absolute inset-0 z-[1] overflow-hidden [clip-path:inset(50%_0_50%_0)]";
const TRACK = "flex h-full w-max items-center will-change-transform";
const PART = "flex h-full shrink-0 items-center";
const PART_TEXT =
  "px-[0.25em] text-[clamp(15px,calc(38cqh*var(--flowing-menu-band,1)),120px)] leading-[1.08] whitespace-nowrap";
const IMAGE =
  "mx-[calc(2cqh*var(--flowing-menu-band,1))] block aspect-[2.2/1] h-[calc(56cqh*var(--flowing-menu-band,1))] shrink-0 rounded-full bg-cover bg-center bg-zinc-800 border border-white/20 shadow-md transition-all group-data-[shape=circle]/fm:aspect-square group-data-[shape=circle]/fm:rounded-full group-data-[shape=rounded]/fm:aspect-[3/2] group-data-[shape=rounded]/fm:rounded-[calc(12cqh*var(--flowing-menu-band,1))]";
const FLOAT =
  "pointer-events-none invisible absolute inset-0 z-[1] overflow-hidden [clip-path:inset(50%_0_50%_0)]";
const FLOAT_LAYER =
  "absolute top-0 left-0 w-full [container-type:size] will-change-[transform,opacity]";

const DIRECTIONS = ["left", "right", "alternate"];
const SHAPES = ["pill", "rounded", "circle"];
const EASE = "cubic-bezier(0.2, 0.9, 0.2, 1)";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const prefersReduced = () =>
  typeof window !== "undefined" &&
  (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/**
 * MenuFlowing
 * 
 * High-craft velocity-coupled flowing marquee menu navigation.
 * Features momentum-based marquee ticker animation with cursor velocity boost,
 * dynamic SVG/CSS clip-path band unmasking, magnetic vertical spring tracking,
 * and optional continuous floating layer carry-over.
 */
export function MenuFlowing({
  items = DEFAULT_FLOWING_MENU_ITEMS,
  speed = 60,
  direction = "left",
  followCursor = 0.4,
  duration = 0.5,
  stretch = 0.6,
  magnet = 0.25,
  bandInset = 0,
  bandRadius = 0,
  carryContent = false,
  textColor = "currentColor",
  bgColor = "transparent",
  marqueeBgColor = "var(--foreground, #ffffff)",
  marqueeTextColor = "var(--background, #09090b)",
  borderColor = "var(--border, rgba(255, 255, 255, 0.14))",
  dividers = true,
  dimInactive = false,
  align = "center",
  showIndex = true,
  showArrow = true,
  showMeta = true,
  imageShape = "pill",
  typography = "editorial",
  intro = true,
  activeIndex,
  onItemClick,
  ariaLabel = "Menu",
  className = "",
  style,
}: MenuFlowingMarqueeBand01Props) {
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rows = useRef<Row[]>([]);
  const marquees = useRef<Marquee[]>([]);
  const metrics = useRef<(Metric | null)[]>([]);
  const band = useRef({
    top: 0,
    bottom: 0,
    vTop: 0,
    vBottom: 0,
    toTop: 0,
    toBottom: 0,
    lead: 1,
    shown: false,
    index: -1,
    rest: 0,
  });
  const cursor = useRef<{ x: number; y: number | null; t: number; vx: number }>({
    x: 0,
    y: null,
    t: 0,
    vx: 0,
  });
  const engine = useRef<{
    raf: number;
    last: number;
    timers: ReturnType<typeof setTimeout>[];
    touched: boolean;
  }>({
    raf: 0,
    last: 0,
    timers: [],
    touched: false,
  });
  const [copies, setCopies] = useState<number[]>([]);
  const floatRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const layerTracks = useRef<(HTMLDivElement | null)[]>([]);
  const roll = useRef({
    current: 0,
    p: 1,
    dir: 1,
    slots: [-1, -1],
    fromOpacity: 0,
    fromOffset: 0,
  });
  const [slots, setSlots] = useState([-1, -1]);

  const settings = {
    speed: Math.max(0, speed),
    direction: DIRECTIONS.includes(direction) ? direction : "left",
    followCursor: clamp(followCursor, 0, 1),
    duration: Math.max(0.1, duration),
    stretch: clamp(stretch, 0, 1),
    magnet: clamp(magnet, 0, 1),
    bandInset: Math.max(0, bandInset),
    bandRadius: Math.max(0, bandRadius),
    carryContent,
    dimInactive,
    onItemClick,
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const marqueeAt = (index: number) => {
    if (!marquees.current[index])
      marquees.current[index] = { x: 0, part: 0, spin: 0, covered: false };
    return marquees.current[index];
  };

  const insetFor = (height: number) =>
    Math.min(settingsRef.current.bandInset, Math.max(0, height / 2 - 2));

  const markRows = () => {
    const b = band.current;
    const dim = settingsRef.current.dimInactive && b.index >= 0;
    rows.current.forEach((row, index) => {
      if (!row?.item) return;
      if (index === b.index) row.item.setAttribute("data-current", "");
      else row.item.removeAttribute("data-current");
      if (dim && index !== b.index) row.item.setAttribute("data-dimmed", "");
      else row.item.removeAttribute("data-dimmed");
    });
  };

  const rowHeight = () => metrics.current.find(Boolean)?.height ?? 0;

  const paintFloat = () => {
    const b = band.current;
    const s = settingsRef.current;
    const r = roll.current;
    const el = floatRef.current;
    const list = listRef.current;
    if (!el || !list) return;
    if (!b.shown || b.bottom - b.top < 0.25) {
      el.style.visibility = "hidden";
      return;
    }
    const height = rowHeight();
    const side = Math.min(s.bandInset, Math.max(0, height / 2 - 2));
    const radius = Math.min(
      s.bandRadius,
      (b.bottom - b.top) / 2,
      Math.max(0, list.clientWidth / 2 - side)
    );
    el.style.visibility = "visible";
    el.style.clipPath = `inset(${b.top.toFixed(2)}px ${side}px ${(
      list.clientHeight - b.bottom
    ).toFixed(2)}px ${side}px round ${radius.toFixed(2)}px)`;
    const center = (b.top + b.bottom) / 2;
    const eased = 1 - Math.pow(1 - r.p, 3);
    const travel = height * 0.8 * r.dir;
    [0, 1].forEach((slot) => {
      const layer = layerRefs.current[slot];
      const index = r.slots[slot];
      if (!layer) return;
      const current = slot === r.current;
      const visible = index >= 0 && (current || r.p < 1);
      layer.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      const offset = current
        ? (1 - eased) * travel
        : r.fromOffset - eased * travel;
      const opacity = current ? eased : r.fromOpacity * (1 - eased);
      layer.style.height = `${height}px`;
      layer.style.opacity = opacity.toFixed(3);
      layer.style.transform = `translate3d(0, ${(
        center -
        height / 2 +
        offset
      ).toFixed(2)}px, 0)`;
      const state = marqueeAt(index);
      state.covered = true;
      const track = layerTracks.current[slot];
      if (track)
        track.style.transform = `translate3d(${state.x.toFixed(2)}px, 0, 0)`;
    });
  };

  const paint = () => {
    const b = band.current;
    const s = settingsRef.current;
    const height = Math.max(0, b.bottom - b.top);
    rows.current.forEach((row, index) => {
      const m = metrics.current[index];
      if (!row?.band || !m) return;
      const state = marqueeAt(index);
      state.covered = false;
      const from = Math.max(b.top, m.top);
      const to = Math.min(b.bottom, m.top + m.height);
      if (s.carryContent || !b.shown || to - from < 0.25) {
        row.band.style.visibility = "hidden";
      } else {
        const side = Math.min(s.bandInset, Math.max(0, m.height / 2 - 2));
        const radius = Math.min(
          s.bandRadius,
          height / 2,
          Math.max(0, (row.item?.clientWidth ?? 0) / 2 - side)
        );
        row.band.style.visibility = "visible";
        row.band.style.clipPath = `inset(${(b.top - m.top).toFixed(
          2
        )}px ${side}px ${(m.top + m.height - b.bottom).toFixed(
          2
        )}px ${side}px round ${radius.toFixed(2)}px)`;
        state.covered = (to - from) / m.height > 0.04;
      }
      if (row.track)
        row.track.style.transform = `translate3d(${state.x.toFixed(2)}px, 0, 0)`;
    });
    if (s.carryContent) paintFloat();
    else if (floatRef.current) floatRef.current.style.visibility = "hidden";
  };

  const frame = (now: number) => {
    const loop = engine.current;
    loop.raf = 0;
    const s = settingsRef.current;
    const b = band.current;
    const c = cursor.current;
    const reduced = prefersReduced();
    const elapsed = clamp((now - loop.last) / 1000, 0, 1 / 20);
    loop.last = now;
    let busy = false;

    if (b.shown) {
      const current = b.index >= 0 ? metrics.current[b.index] : null;
      if (current) {
        const inset = insetFor(current.height);
        const lean =
          c.y === null || reduced
            ? 0
            : clamp(
                (c.y - (current.top + current.height / 2)) * s.magnet,
                -current.height * 0.3,
                current.height * 0.3
              );
        b.toTop = current.top + inset + lean;
        b.toBottom = current.top + current.height - inset + lean;
      } else if (b.index < 0) {
        b.toTop = b.toBottom = b.rest;
      }
      const gap = (b.toTop + b.toBottom) / 2 - (b.top + b.bottom) / 2;
      if (Math.abs(gap) > 2) b.lead = gap > 0 ? 1 : -1;
      if (reduced) {
        b.top = b.toTop;
        b.bottom = b.toBottom;
        b.vTop = b.vBottom = 0;
      } else {
        const omega = (Math.PI * 2) / s.duration;
        const fast = omega * (1 + 1.1 * s.stretch);
        const slow = omega * (1 - 0.4 * s.stretch);
        const zeta = 1 - 0.3 * s.stretch;
        const wTop = b.lead > 0 ? slow : fast;
        const wBottom = b.lead > 0 ? fast : slow;
        const steps = Math.max(1, Math.ceil(elapsed / (1 / 240)));
        const dt = elapsed / steps;
        for (let i = 0; i < steps; i++) {
          b.vTop +=
            (-wTop * wTop * (b.top - b.toTop) - 2 * zeta * wTop * b.vTop) * dt;
          b.vBottom +=
            (-wBottom * wBottom * (b.bottom - b.toBottom) -
              2 * zeta * wBottom * b.vBottom) *
            dt;
          b.top += b.vTop * dt;
          b.bottom += b.vBottom * dt;
          if (b.bottom < b.top) {
            const mid = (b.top + b.bottom) / 2;
            const v = (b.vTop + b.vBottom) / 2;
            b.top = b.bottom = mid;
            b.vTop = b.vBottom = v;
          }
        }
      }
      const resting =
        Math.abs(b.top - b.toTop) < 0.1 &&
        Math.abs(b.bottom - b.toBottom) < 0.1 &&
        Math.abs(b.vTop) < 2 &&
        Math.abs(b.vBottom) < 2;
      if (resting) {
        b.top = b.toTop;
        b.bottom = b.toBottom;
        b.vTop = b.vBottom = 0;
        if (b.index < 0 && b.bottom - b.top < 0.5) b.shown = false;
      } else busy = true;
    }

    const r = roll.current;
    if (r.p < 1) {
      r.p = reduced ? 1 : Math.min(1, r.p + elapsed / (s.duration * 0.8));
      busy = true;
    }

    c.vx *= Math.exp(-elapsed / 0.3);
    const push = clamp(c.vx * s.followCursor * 0.55, -1600, 1600);

    marquees.current.forEach((state, index) => {
      if (!state) return;
      const goal = state.covered ? 1 : 0;
      state.spin += (goal - state.spin) * (1 - Math.exp(-elapsed / 0.35));
      if (Math.abs(goal - state.spin) < 0.002) state.spin = goal;
      if (!state.covered && state.spin === 0) return;
      busy = true;
      if (state.part <= 0 || reduced) return;
      const flow =
        s.direction === "alternate"
          ? index % 2
            ? 1
            : -1
          : s.direction === "right"
          ? 1
          : -1;
      state.x += (flow * s.speed + push) * state.spin * elapsed;
      state.x =
        (((state.x % state.part) + state.part) % state.part) - state.part;
    });

    paint();
    if (busy) loop.raf = requestAnimationFrame(frame);
  };

  const kick = () => {
    const loop = engine.current;
    if (loop.raf || typeof window === "undefined") return;
    loop.last = performance.now();
    loop.raf = requestAnimationFrame(frame);
  };

  const goTo = (index: number, from: "top" | "bottom" | "center") => {
    const m = metrics.current[index];
    if (!m) return;
    const b = band.current;
    const inset = insetFor(m.height);
    const top = m.top + inset;
    const bottom = m.top + m.height - inset;
    const r = roll.current;
    const showing = r.slots[r.current];
    if (settingsRef.current.carryContent && showing !== index) {
      if (!b.shown || showing < 0) {
        r.slots[r.current] = index;
        r.p = 1;
      } else {
        const eased = 1 - Math.pow(1 - r.p, 3);
        r.fromOpacity = eased;
        r.fromOffset = (1 - eased) * m.height * 0.8 * r.dir;
        r.dir = index > showing ? 1 : -1;
        r.current = 1 - r.current;
        r.slots[r.current] = index;
        r.p = 0;
      }
      setSlots([...r.slots]);
    }
    if (!b.shown) {
      const start =
        from === "bottom"
          ? bottom
          : from === "center"
          ? (top + bottom) / 2
          : top;
      b.top = b.bottom = start;
      b.vTop = b.vBottom = 0;
      b.shown = true;
    }
    const shift = (top + bottom) / 2 - (b.top + b.bottom) / 2;
    if (Math.abs(shift) > 0.5) b.lead = shift > 0 ? 1 : -1;
    else b.lead = from === "bottom" ? -1 : 1;
    b.toTop = top;
    b.toBottom = bottom;
    b.index = index;
    markRows();
    kick();
  };

  const release = (toward: "top" | "bottom" | "center") => {
    const b = band.current;
    if (!b.shown) return;
    const point =
      toward === "top"
        ? b.toTop
        : toward === "bottom"
        ? b.toBottom
        : (b.toTop + b.toBottom) / 2;
    b.lead = toward === "top" ? -1 : 1;
    b.rest = point;
    b.toTop = b.toBottom = point;
    b.index = -1;
    cursor.current.y = null;
    markRows();
    kick();
  };

  const rowAt = (clientY: number) => {
    const list = listRef.current;
    if (!list) return -1;
    const y = clientY - list.getBoundingClientRect().top;
    return metrics.current.findIndex(
      (m) => m && y >= m.top && y < m.top + m.height
    );
  };

  const halfOf = (clientY: number, index: number): "top" | "bottom" => {
    const list = listRef.current;
    const m = metrics.current[index];
    if (!list || !m) return "top";
    return clientY - list.getBoundingClientRect().top - m.top < m.height / 2
      ? "top"
      : "bottom";
  };

  const stopIntro = () => {
    const loop = engine.current;
    loop.touched = true;
    loop.timers.forEach(clearTimeout);
    loop.timers = [];
  };

  const measure = () => {
    const list = listRef.current;
    metrics.current = rows.current.map((row) =>
      row?.item
        ? { top: row.item.offsetTop, height: row.item.offsetHeight }
        : null
    );
    if (list && metrics.current[0]) {
      const height = metrics.current[0].height;
      const inset = insetFor(height);
      rootRef.current?.style.setProperty(
        "--flowing-menu-band",
        String(height ? (height - inset * 2) / height : 1)
      );
    }
    const next = rows.current.map((row, index) => {
      const state = marqueeAt(index);
      const part = row?.track?.firstElementChild;
      const width = part?.getBoundingClientRect().width ?? 0;
      const total = row?.item?.getBoundingClientRect().width ?? 0;
      if (width > 0) {
        state.part = width;
        state.x = (((state.x % width) + width) % width) - width;
      }
      return width > 0 ? Math.max(2, Math.ceil(total / width) + 1) : 3;
    });
    setCopies((current) =>
      current.length === next.length &&
      current.every((value, index) => value === next[index])
        ? current
        : next
    );
    const b = band.current;
    if (b.shown && b.index >= 0) {
      const m = metrics.current[b.index];
      if (m) {
        const inset = insetFor(m.height);
        b.toTop = m.top + inset;
        b.toBottom = m.top + m.height - inset;
      }
    }
    paint();
    kick();
  };
  const measureRef = useRef(measure);
  measureRef.current = measure;

  useIsoLayoutEffect(() => {
    measureRef.current();
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => measureRef.current());
    observer.observe(root);
    rows.current.forEach((row) => {
      const part = row?.track?.firstElementChild;
      if (part) observer.observe(part);
    });
    return () => observer.disconnect();
  }, [items, bandInset]);

  useIsoLayoutEffect(() => {
    rows.current.length = items.length;
    marquees.current.length = items.length;
    paint();
  });

  const goToRef = useRef(goTo);
  goToRef.current = goTo;
  const releaseRef = useRef(release);
  releaseRef.current = release;

  useIsoLayoutEffect(() => {
    if (!intro || prefersReduced()) return undefined;
    const root = rootRef.current;
    if (!root) return undefined;
    root.querySelectorAll("[data-intro-line]").forEach((node, index) => {
      node.animate(
        [{ transform: "translateY(110%)" }, { transform: "none" }],
        {
          duration: 900,
          delay: index * 70,
          easing: EASE,
          fill: "backwards",
        }
      );
    });
    root.querySelectorAll("[data-intro-fade]").forEach((node, index) => {
      node.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 700,
        delay: 200 + index * 40,
        easing: "ease",
        fill: "backwards",
      });
    });
    root.querySelectorAll("[data-intro-rule]").forEach((node, index) => {
      node.animate([{ transform: "scaleX(0)" }, { transform: "none" }], {
        duration: 1100,
        delay: index * 70,
        easing: EASE,
        fill: "backwards",
      });
    });
    const loop = engine.current;
    const count = rows.current.filter(Boolean).length;
    const start = 650 + count * 70;
    for (let index = 0; index < count; index++) {
      loop.timers.push(
        setTimeout(
          () => {
            if (!loop.touched) goToRef.current(index, "top");
          },
          start + index * 170
        )
      );
    }
    loop.timers.push(
      setTimeout(
        () => {
          if (!loop.touched) releaseRef.current("bottom");
        },
        start + count * 170 + 120
      )
    );
    return () => {
      loop.timers.forEach(clearTimeout);
      loop.timers = [];
    };
  }, [intro]);

  useEffect(() => {
    const loop = engine.current;
    return () => cancelAnimationFrame(loop.raf);
  }, []);

  const onPointerMove = (event: ReactPointerEvent<HTMLUListElement>) => {
    if (event.pointerType === "touch") return;
    stopIntro();
    const c = cursor.current;
    const now = performance.now();
    const gap = (now - c.t) / 1000;
    if (gap > 0 && gap < 0.1) {
      const instant = (event.clientX - c.x) / gap;
      c.vx += (instant - c.vx) * (1 - Math.exp(-gap / 0.08));
    }
    c.x = event.clientX;
    c.t = now;
    const list = listRef.current;
    if (list) c.y = event.clientY - list.getBoundingClientRect().top;
    const index = rowAt(event.clientY);
    if (index >= 0 && index !== band.current.index)
      goTo(index, halfOf(event.clientY, index));
    else kick();
  };

  const onPointerLeave = (event: ReactPointerEvent<HTMLUListElement>) => {
    if (event.pointerType === "touch") return;
    const list = listRef.current;
    const b = band.current;
    if (!list || b.index < 0) return;
    const rect = list.getBoundingClientRect();
    if (event.clientY <= rect.top) release("top");
    else if (event.clientY >= rect.bottom) release("bottom");
    else release(halfOf(event.clientY, b.index));
  };

  const linkHandlers = (item: FlowingMenuItem, index: number) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch") return;
      stopIntro();
      goTo(index, halfOf(event.clientY, index));
    },
    onFocus: (event: ReactFocusEvent<HTMLElement>) => {
      if (!event.currentTarget.matches(":focus-visible")) return;
      stopIntro();
      goTo(index, "top");
    },
    onBlur: (event: ReactFocusEvent<HTMLElement>) => {
      const next = event.relatedTarget as Node | null;
      if (next && listRef.current?.contains(next)) return;
      release("bottom");
    },
    onClick: (event: ReactMouseEvent<HTMLElement>) =>
      settingsRef.current.onItemClick?.(item, index, event),
  });

  const shape = SHAPES.includes(imageShape) ? imageShape : "pill";

  return (
    <nav
      ref={rootRef}
      className={[ROOT, className].filter(Boolean).join(" ")}
      style={
        {
          backgroundColor: bgColor,
          color: textColor,
          "--flowing-menu-border": borderColor,
          ...style,
        } as CSSProperties
      }
      aria-label={ariaLabel}
      data-align={align === "left" ? "left" : "center"}
      data-shape={shape}
    >
      <ul
        ref={listRef}
        className={LIST}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        {items.map((item, index) => {
          const active = index === activeIndex;
          const handlers = linkHandlers(item, index);
          const typo =
            TYPOGRAPHY_VARIANTS[typography] ?? TYPOGRAPHY_VARIANTS.editorial;

          const content = (
            <>
              {showIndex && (
                <span className={INDEX} data-intro-fade="" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
              )}
              <span className={LABEL}>
                <span
                  className={[LABEL_TEXT, typo.label].filter(Boolean).join(" ")}
                  data-intro-line=""
                >
                  {item.text}
                </span>
                {active && <span className={DOT} aria-hidden="true" />}
              </span>
              <span className={END} data-intro-fade="" aria-hidden="true">
                {showMeta && item.meta ? (
                  <span className={[META, typo.meta].filter(Boolean).join(" ")}>
                    {item.meta}
                  </span>
                ) : null}
                {showArrow ? (
                  <span className={ARROW}>
                    <ArrowUpRight className="w-5 h-5" strokeWidth={1.75} />
                  </span>
                ) : null}
              </span>
            </>
          );
          return (
            <li
              key={`${item.text}-${index}`}
              ref={(node) => {
                rows.current[index] = { ...rows.current[index], item: node };
              }}
              className={ITEM}
            >
              {dividers && index > 0 && (
                <span className={DIVIDER} data-intro-rule="" aria-hidden="true" />
              )}
              {item.link ? (
                <a
                  className={LINK}
                  href={item.link}
                  aria-current={active ? "page" : undefined}
                  {...handlers}
                >
                  {content}
                </a>
              ) : (
                <button
                  type="button"
                  className={LINK}
                  aria-current={active ? "page" : undefined}
                  {...handlers}
                >
                  {content}
                </button>
              )}
              <div
                className={BAND}
                aria-hidden="true"
                style={{
                  backgroundColor: marqueeBgColor,
                  color: marqueeTextColor,
                }}
                ref={(node) => {
                  rows.current[index] = { ...rows.current[index], band: node };
                }}
              >
                <div
                  className={TRACK}
                  ref={(node) => {
                    rows.current[index] = {
                      ...rows.current[index],
                      track: node,
                    };
                  }}
                >
                  {Array.from({ length: copies[index] ?? 3 }, (_, copy) => (
                    <div className={PART} key={copy}>
                      <span className={[PART_TEXT, typo.marquee].filter(Boolean).join(" ")}>
                        {item.marquee ?? item.text}
                      </span>
                      {item.image && (
                        <span
                          className={IMAGE}
                          style={{ backgroundImage: `url(${item.image})` }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {carryContent && (
        <div
          className={FLOAT}
          aria-hidden="true"
          ref={floatRef}
          style={{ backgroundColor: marqueeBgColor, color: marqueeTextColor }}
        >
          {[0, 1].map((slot) => {
            const item = slots[slot] >= 0 ? items[slots[slot]] : null;
            const typo =
              TYPOGRAPHY_VARIANTS[typography] ?? TYPOGRAPHY_VARIANTS.editorial;
            return (
              <div
                key={slot}
                className={FLOAT_LAYER}
                style={{
                  height:
                    items.length > 0
                      ? `${(100 / items.length).toFixed(4)}%`
                      : "20%",
                }}
                ref={(node) => {
                  layerRefs.current[slot] = node;
                }}
              >
                <div
                  className={TRACK}
                  ref={(node) => {
                    layerTracks.current[slot] = node;
                  }}
                >
                  {item &&
                    Array.from(
                      { length: copies[slots[slot]] ?? 3 },
                      (_, copy) => (
                        <div className={PART} key={copy}>
                          <span className={[PART_TEXT, typo.marquee].filter(Boolean).join(" ")}>
                            {item.marquee ?? item.text}
                          </span>
                          {item.image && (
                            <span
                              className={IMAGE}
                              style={{ backgroundImage: `url(${item.image})` }}
                            />
                          )}
                        </div>
                      )
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </nav>
  );
}

// Backward-compatible alias
export const FlowingMenu = MenuFlowing;

export const PRESET_CONFIGS: Record<
  string,
  Partial<MenuFlowingMarqueeBand01Props>
> = {
  liquid: {
    speed: 60,
    followCursor: 0.4,
    duration: 0.5,
    stretch: 0.6,
    magnet: 0.25,
    bandInset: 0,
    bandRadius: 0,
    imageShape: "pill",
    direction: "left",
    align: "center",
    typography: "editorial",
    carryContent: false,
  },
  editorial: {
    speed: 46,
    followCursor: 0.35,
    duration: 0.65,
    stretch: 0.7,
    magnet: 0.3,
    bandInset: 4,
    bandRadius: 16,
    imageShape: "pill",
    direction: "alternate",
    align: "center",
    typography: "editorial",
    carryContent: false,
  },
  snappy: {
    speed: 95,
    followCursor: 0.65,
    duration: 0.22,
    stretch: 0.2,
    magnet: 0.15,
    bandInset: 0,
    bandRadius: 8,
    imageShape: "rounded",
    direction: "left",
    align: "center",
    typography: "sans",
    carryContent: false,
  },
  gentle: {
    speed: 36,
    followCursor: 0.2,
    duration: 0.8,
    stretch: 0.75,
    magnet: 0.4,
    bandInset: 8,
    bandRadius: 24,
    imageShape: "pill",
    direction: "left",
    align: "center",
    typography: "editorial",
    carryContent: true,
  },
  brutalist: {
    speed: 120,
    followCursor: 0,
    duration: 0.12,
    stretch: 0,
    magnet: 0,
    bandInset: 0,
    bandRadius: 0,
    imageShape: "circle",
    direction: "right",
    align: "left",
    typography: "mono",
    carryContent: false,
    dividers: true,
  },
  minimal: {
    speed: 40,
    followCursor: 0.25,
    duration: 0.4,
    stretch: 0.35,
    magnet: 0.2,
    bandInset: 10,
    bandRadius: 24,
    imageShape: "rounded",
    direction: "left",
    align: "center",
    typography: "sans",
    carryContent: false,
    dividers: false,
    showArrow: false,
  },
};

/**
 * Interactive Specimen Viewport
 */
export interface MenuFlowingDemoProps {
  displayMode?: "primitive" | "applied";
  preset?: string;
  direction?: "left" | "right" | "alternate";
  align?: "center" | "left";
  imageShape?: "pill" | "rounded" | "circle";
  typography?: FlowingMenuTypography;
  speed?: number;
  followCursor?: number;
  duration?: number;
  stretch?: number;
  magnet?: number;
  bandInset?: number;
  bandRadius?: number;
  dividers?: boolean;
  carryContent?: boolean;
  dimInactive?: boolean;
  showIndex?: boolean;
  showArrow?: boolean;
  showMeta?: boolean;
  marqueeBgColor?: string;
  marqueeTextColor?: string;
}

export type MenuFlowingMarqueeBand01DemoProps = MenuFlowingDemoProps;

export function MenuFlowingDemo({
  displayMode = "primitive",
  preset: propPreset = "editorial",
  direction: propDirection = "left",
  align: propAlign = "center",
  imageShape: propShape = "pill",
  typography: propTypography = "editorial",
  speed: propSpeed,
  followCursor: propFollowCursor,
  duration: propDuration,
  stretch: propStretch,
  magnet: propMagnet,
  bandInset: propBandInset,
  bandRadius: propBandRadius,
  dividers: propDividers = true,
  carryContent: propCarry = false,
  dimInactive: propDimInactive = false,
  showIndex: propShowIndex = true,
  showArrow: propShowArrow = true,
  showMeta: propShowMeta = true,
  marqueeBgColor: propMarqueeBgColor,
  marqueeTextColor: propMarqueeTextColor,
}: MenuFlowingDemoProps) {
  const activePresetConfig = PRESET_CONFIGS[propPreset] || PRESET_CONFIGS.editorial;

  const [activePreset, setActivePreset] = useState<string>(propPreset);
  const [activeDirection, setActiveDirection] = useState<
    "left" | "right" | "alternate"
  >(propDirection ?? activePresetConfig.direction ?? "left");
  const [activeShape, setActiveShape] = useState<"pill" | "rounded" | "circle">(
    propShape ?? activePresetConfig.imageShape ?? "pill"
  );
  const [activeTypography, setActiveTypography] = useState<FlowingMenuTypography>(
    propTypography ??
      (activePresetConfig.typography as FlowingMenuTypography) ??
      "editorial"
  );
  const [activeCarry, setActiveCarry] = useState<boolean>(
    propCarry ?? activePresetConfig.carryContent ?? false
  );

  useEffect(() => {
    if (propPreset && PRESET_CONFIGS[propPreset]) {
      setActivePreset(propPreset);
      const conf = PRESET_CONFIGS[propPreset];
      if (conf.direction) setActiveDirection(conf.direction);
      if (conf.imageShape) setActiveShape(conf.imageShape);
      if (conf.typography)
        setActiveTypography(conf.typography as FlowingMenuTypography);
      if (conf.carryContent !== undefined) setActiveCarry(conf.carryContent);
    }
  }, [propPreset]);

  useEffect(() => {
    if (propDirection) setActiveDirection(propDirection);
  }, [propDirection]);

  useEffect(() => {
    if (propShape) setActiveShape(propShape);
  }, [propShape]);

  useEffect(() => {
    if (propTypography) setActiveTypography(propTypography);
  }, [propTypography]);

  useEffect(() => {
    if (propCarry !== undefined) setActiveCarry(propCarry);
  }, [propCarry]);

  const resolvedSpeed = propSpeed ?? activePresetConfig.speed ?? 60;
  const resolvedFollowCursor =
    propFollowCursor ?? activePresetConfig.followCursor ?? 0.4;
  const resolvedDuration = propDuration ?? activePresetConfig.duration ?? 0.5;
  const resolvedStretch = propStretch ?? activePresetConfig.stretch ?? 0.6;
  const resolvedMagnet = propMagnet ?? activePresetConfig.magnet ?? 0.25;
  const resolvedBandInset =
    propBandInset ?? activePresetConfig.bandInset ?? 0;
  const resolvedBandRadius =
    propBandRadius ?? activePresetConfig.bandRadius ?? 0;

  const applyPreset = (key: string) => {
    setActivePreset(key);
    const conf = PRESET_CONFIGS[key];
    if (!conf) return;
    if (conf.direction) setActiveDirection(conf.direction);
    if (conf.imageShape) setActiveShape(conf.imageShape);
    if (conf.typography)
      setActiveTypography(conf.typography as FlowingMenuTypography);
    if (conf.carryContent !== undefined) setActiveCarry(conf.carryContent);
  };

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full h-full min-h-full flex-1 flex flex-col p-0 m-0 text-foreground select-none overflow-hidden">
        <MenuFlowing
          items={DEFAULT_FLOWING_MENU_ITEMS}
          speed={resolvedSpeed}
          followCursor={resolvedFollowCursor}
          duration={resolvedDuration}
          stretch={resolvedStretch}
          magnet={resolvedMagnet}
          bandInset={resolvedBandInset}
          bandRadius={resolvedBandRadius}
          direction={activeDirection}
          align={propAlign}
          imageShape={activeShape}
          typography={activeTypography}
          carryContent={activeCarry}
          dividers={propDividers}
          dimInactive={propDimInactive}
          showIndex={propShowIndex}
          showArrow={propShowArrow}
          showMeta={propShowMeta}
          marqueeBgColor={propMarqueeBgColor}
          marqueeTextColor={propMarqueeTextColor}
          className="w-full h-full flex-1"
        />
      </div>
    );
  }

  // Applied Mode (Full Editorial Navigation Showcase Section)
  return (
    <section className="relative w-full py-20 px-6 sm:px-12 bg-background text-foreground overflow-hidden">
      <div className="max-w-5xl mx-auto space-y-12">
        {/* HUD Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-border/60 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
              <Sparkles className="w-3 h-3 text-primary" />
              <span>[ WUI ATOMIC PRIMITIVE ]</span>
              <span>•</span>
              <span>FLOWING MARQUEE BAND MENU</span>
            </div>
            <h2 className="font-serif italic text-4xl sm:text-6xl font-normal tracking-tight">
              Velocity-Coupled Flowing Menu
            </h2>
            <p className="font-mono text-xs sm:text-sm text-muted-foreground max-w-xl">
              Hover over items to unmask high-speed continuous marquee ribbons with cursor momentum coupling, dynamic SVG/CSS clip-path unmasking, and tactile magnetic lean.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <Compass className="w-4 h-4 text-primary" />
            <span>INTERACTIVE POINTER STAGE</span>
          </div>
        </div>

        {/* Full Menu Stage */}
        <div className="w-full h-[520px] rounded-3xl border border-border/70 bg-card/50 backdrop-blur-xl shadow-2xl overflow-hidden">
          <MenuFlowing
            items={DEFAULT_FLOWING_MENU_ITEMS}
            speed={resolvedSpeed}
            followCursor={resolvedFollowCursor}
            duration={resolvedDuration}
            stretch={resolvedStretch}
            magnet={resolvedMagnet}
            bandInset={resolvedBandInset}
            bandRadius={resolvedBandRadius}
            direction={activeDirection}
            align={propAlign}
            imageShape={activeShape}
            typography={activeTypography}
            carryContent={activeCarry}
            dividers={propDividers}
            dimInactive={propDimInactive}
            showIndex={propShowIndex}
            showArrow={propShowArrow}
            showMeta={propShowMeta}
            marqueeBgColor={propMarqueeBgColor}
            marqueeTextColor={propMarqueeTextColor}
            className="w-full h-full"
          />
        </div>
      </div>
    </section>
  );
}

export default MenuFlowingDemo;
