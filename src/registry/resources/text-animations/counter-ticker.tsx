"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { animate, cubicBezier, useInView } from "motion/react";
import {
  RotateCcw,
  Sparkles,
  Percent,
  DollarSign,
  Activity,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export type CounterFontFamily = "display" | "mono" | "sans";
export type CounterFontWeight = "semibold" | "bold" | "extrabold" | "black";
export type CounterEasing = "spring" | "expo" | "easeOut" | "linear";
export type CounterMode = "roll" | "count";
export type CounterFormat = "standard" | "compact";

export interface CounterNumberTickerProps {
  to?: number;
  value?: number;
  from?: number;
  startValue?: number;
  direction?: "up" | "down";
  duration?: number;
  delay?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  mode?: CounterMode;
  easing?: CounterEasing | string;
  ease?: string;
  format?: CounterFormat;
  fontFamily?: CounterFontFamily;
  fontWeight?: CounterFontWeight;
  trigger?: "view" | "load";
  animateOnScroll?: boolean;
  replayOnHover?: boolean;
  className?: string;
  style?: CSSProperties;
  onStart?: () => void;
  onEnd?: () => void;
  onComplete?: () => void;
}

type Column = {
  slot: number;
  index: number;
  place: number;
  from: number;
  to: number;
  enter: boolean;
  leave: boolean;
  delta: number;
};

type Mark = { char: string; enter?: boolean; leave?: boolean; follow?: number };
type Slot = Column | Mark;
type Roll = { slots: Slot[]; columns: Column[]; label: string };
type Play = { id: number; from: number; to: number; spin: boolean; wait?: boolean };

type Live = {
  formatValue: (value: number) => string;
  onStart?: () => void;
  onEnd?: () => void;
  model: Roll | null;
  mode: CounterMode;
  easing: CounterEasing;
  duration: number;
  delay: number;
};

const CELL = 1.2;
const STAGGER = 0.07;
const UNITS: [number, string][] = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const smooth = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const mod10 = (value: number) => ((value % 10) + 10) % 10;

const makeSpring = (overshoot: number) => {
  const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));
  const zeta = -log / Math.sqrt(Math.PI * Math.PI + log * log);
  const damped = Math.PI / 0.52;
  const natural = damped / Math.sqrt(1 - zeta * zeta);
  const raw = (t: number) =>
    1 -
    Math.exp(-zeta * natural * t) *
      (Math.cos(damped * t) + ((zeta * natural) / damped) * Math.sin(damped * t));
  const residual = 1 - raw(1);
  return (t: number) => (t >= 1 ? 1 : raw(t) + residual * t * t * t);
};

const EASINGS: Record<CounterEasing, (t: number) => number> = {
  linear: (t) => t,
  easeOut: cubicBezier(0.33, 1, 0.68, 1),
  expo: (t) => (t >= 1 ? 1 : (1 - Math.pow(2, -10 * t)) / (1 - Math.pow(2, -10))),
  spring: makeSpring(0.06),
};

const getDecimalPlaces = (num: number): number => {
  const str = num.toString();
  if (str.includes(".")) {
    const decimals = str.split(".")[1];
    if (parseInt(decimals, 10) !== 0) {
      return decimals.length;
    }
  }
  return 0;
};

const unitFor = (value: number): [number, string] =>
  UNITS.find(([size]) => Math.abs(value) >= size * 0.9995) || [1, ""];

const scaleFor = (
  value: number,
  compact: boolean,
  decimals: number | undefined,
  places: number
) => {
  if (!compact) return { size: 1, label: "", digits: places };
  const [size, label] = unitFor(value);
  const digits =
    decimals ?? (label ? (Math.abs(value) / size < 100 ? 1 : 0) : places);
  return { size, label, digits };
};

const splitNumber = (value: number, digits: number, size: number) => {
  const fixed = (Math.abs(value) / size).toFixed(digits);
  const [int, frac = ""] = fixed.split(".");
  return { negative: value < 0 && Number(fixed) !== 0, int, frac };
};

const group = (int: string, separator: string) =>
  separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;

const buildRoll = (
  a: number,
  b: number,
  spin: boolean,
  {
    compact,
    decimals,
    places,
    separator,
  }: {
    compact: boolean;
    decimals: number | undefined;
    places: number;
    separator: string;
  }
): Roll => {
  const { size, label, digits } = scaleFor(b, compact, decimals, places);
  const pa = splitNumber(a, digits, size);
  const pb = splitNumber(b, digits, size);
  const length = Math.max(pa.int.length, pb.int.length);
  const slots: Slot[] = [];
  const columns: Column[] = [];

  if (pa.negative || pb.negative) {
    slots.push({ char: "-", enter: !pa.negative, leave: !pb.negative });
  }

  const digitAt = (parts: { int: string; frac: string }, place: number) => {
    if (place < 0) return Number(parts.frac[-place - 1]);
    const index = parts.int.length - 1 - place;
    return index >= 0 ? Number(parts.int[index]) : null;
  };

  for (let place = length - 1; place >= -digits; place--) {
    if (place === -1) slots.push({ char: "." });
    const start = digitAt(pa, place);
    const end = digitAt(pb, place);
    const column: Column = {
      slot: slots.length,
      index: columns.length,
      place,
      from: start ?? 0,
      to: end ?? 0,
      enter: start === null,
      leave: end === null,
      delta: 0,
    };
    slots.push(column);
    columns.push(column);
    if (separator && place > 0 && place % 3 === 0) {
      slots.push({ char: separator, follow: column.index });
    }
  }

  const up = spin || b >= a;
  columns.forEach((column, index) => {
    const rank = columns.length - 1 - index;
    const base = up
      ? mod10(column.to - column.from)
      : -mod10(column.from - column.to);
    const turns = spin
      ? Math.max(1, 3 - rank)
      : Math.min(
          Math.floor(Math.abs(b - a) / (size * 10 ** (column.place + 1))),
          Math.max(0, 3 - rank)
        );
    column.delta = base + (up ? 10 : -10) * turns;
  });

  return { slots, columns, label };
};

/**
 * CounterTicker
 * 
 * Production-grade Awwwards numeric ticker primitive.
 * Supports smooth continuous digit rolling with SVG dynamic Gaussian motion blur,
 * physical spring overshoot columns, direct 60fps text interpolation, and compact K/M/B units.
 */
export function CounterTicker({
  to,
  value,
  from = 0,
  startValue,
  direction = "up",
  delay = 0,
  duration = 2.2,
  className = "",
  style,
  separator = ",",
  prefix = "",
  suffix = "",
  mode = "roll",
  easing = "spring",
  ease,
  decimals,
  format = "standard",
  fontFamily = "display",
  fontWeight = "bold",
  trigger = "load",
  animateOnScroll = false,
  replayOnHover = false,
  onStart,
  onEnd,
  onComplete,
}: CounterNumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const slotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const filterRefs = useRef<(SVGFEGaussianBlurElement | null)[]>([]);
  const uid = useId().replace(/[^\w-]/g, "");

  // Resolve target & start values with backward compatibility
  const resolvedTarget = to !== undefined ? to : (value !== undefined ? value : 100);
  const resolvedStart = startValue !== undefined ? startValue : from;

  const targetA = direction === "down" ? resolvedTarget : resolvedStart;
  const targetB = direction === "down" ? resolvedStart : resolvedTarget;

  const valueRef = useRef(targetA);
  const startedRef = useRef(false);
  const runningRef = useRef(false);
  const [play, setPlay] = useState<Play | null>(null);

  const isInView = useInView(ref, { once: true, margin: "0px" });
  const active = trigger === "load" ? true : isInView;
  const isCompact = format === "compact";
  const places =
    decimals ?? Math.max(getDecimalPlaces(resolvedStart), getDecimalPlaces(resolvedTarget));

  const resolvedEasing: CounterEasing = useMemo(() => {
    const rawEase = (ease || easing || "spring").toLowerCase();
    if (rawEase.includes("linear")) return "linear";
    if (rawEase.includes("expo")) return "expo";
    if (rawEase.includes("easeout") || rawEase.includes("power")) return "easeOut";
    return "spring";
  }, [ease, easing]);

  const formatValue = useCallback(
    (latest: number) => {
      const { size, label, digits } = scaleFor(latest, isCompact, decimals, places);
      const parts = splitNumber(latest, digits, size);
      const body = `${parts.negative ? "-" : ""}${group(parts.int, separator)}${
        parts.frac ? `.${parts.frac}` : ""
      }`;
      return `${prefix}${body}${label}${suffix}`;
    },
    [isCompact, decimals, places, separator, prefix, suffix]
  );

  const model = useMemo(() => {
    if (mode !== "roll") return null;
    const a = play ? play.from : targetA;
    const b = play ? play.to : targetB;
    return buildRoll(a, b, !!play?.spin, {
      compact: isCompact,
      decimals,
      places,
      separator,
    });
  }, [mode, play, targetA, targetB, isCompact, decimals, places, separator]);

  const [initialText] = useState(() => formatValue(targetA));
  const latestRef = useRef<Live | null>(null);

  useIsoLayoutEffect(() => {
    latestRef.current = {
      formatValue,
      onStart,
      onEnd: () => {
        if (onEnd) onEnd();
        if (onComplete) onComplete();
      },
      model,
      mode,
      easing: resolvedEasing,
      duration: Math.max(0, duration),
      delay,
    };
  });

  useIsoLayoutEffect(() => {
    if (!startedRef.current) valueRef.current = targetA;
    if (mode === "count" && !runningRef.current && textRef.current) {
      textRef.current.textContent = formatValue(valueRef.current);
    }
  }, [mode, targetA, formatValue]);

  useEffect(() => {
    if (!active) return;
    startedRef.current = true;
    setPlay((previous) => ({
      id: (previous?.id || 0) + 1,
      from: valueRef.current,
      to: targetB,
      spin: false,
      wait: true,
    }));
  }, [active, targetB]);

  useEffect(() => {
    const live = latestRef.current;
    if (!play || !live) return undefined;

    const easeFn = EASINGS[live.easing] || EASINGS.easeOut;
    const total = live.duration;
    const progress = (t: number) => (total > 0 ? clamp01(t / total) : 1);
    let render: (t: number) => void;

    if (live.mode === "roll" && live.model && ref.current) {
      const { columns: layout, slots } = live.model;
      const fontSize = parseFloat(getComputedStyle(ref.current).fontSize) || 16;
      const cell = CELL * fontSize;
      const stagger =
        layout.length > 1 ? Math.min(STAGGER, (total * 0.4) / (layout.length - 1)) : 0;
      const span = Math.max(0.001, total - stagger * (layout.length - 1));

      const columns = layout.map((column) => {
        const box = slotRefs.current[column.slot];
        const strip = box?.firstChild as HTMLSpanElement | null;
        return {
          ...column,
          box,
          strip,
          blur: filterRefs.current[column.index],
          cells: strip
            ? Array.from(strip.childNodes, (node) => node.firstChild)
            : ([] as (ChildNode | null)[]),
          width: box ? box.scrollWidth : 0,
          ease:
            live.easing === "spring"
              ? makeSpring(
                  Math.min(0.12, Math.max(0.01, 0.35 / Math.max(1, Math.abs(column.delta))))
                )
              : easeFn,
          base: Math.floor(column.from),
          sigma: 0,
          presence: column.enter ? 0 : 1,
        };
      });

      const marks = slots
        .map((slot, index) => ({ ...slot, node: slotRefs.current[index] }))
        .filter(
          (slot): slot is Mark & { node: HTMLSpanElement } =>
            "char" in slot &&
            !!slot.node &&
            (!!slot.enter || !!slot.leave || slot.follow !== undefined)
        )
        .map((slot) => ({ ...slot, width: slot.node.scrollWidth }));

      const fade = (
        node: HTMLSpanElement | null | undefined,
        width: number,
        presence: number,
        settled: boolean
      ) => {
        if (!node) return;
        node.style.width = settled ? "" : `${(presence * width).toFixed(2)}px`;
        node.style.opacity = settled ? "" : presence.toFixed(3);
      };

      render = (t: number) => {
        columns.forEach((column, index) => {
          if (!column.strip) return;
          const u = clamp01((t - index * stagger) / span);
          const pos = column.from + column.delta * column.ease(u);
          const base = Math.floor(pos);

          if (base !== column.base) {
            column.base = base;
            column.cells.forEach((node, offset) => {
              if (node) node.nodeValue = String(mod10(base + offset - 1));
            });
          }

          column.strip.style.transform = `translateY(${(-(1 + pos - base) * CELL).toFixed(4)}em)`;

          const u0 = Math.max(0, u - 0.004);
          const u1 = Math.min(1, u + 0.004);
          const speed =
            u1 > u0
              ? (Math.abs(column.delta) * Math.abs(column.ease(u1) - column.ease(u0))) /
                (u1 - u0) /
                span
              : 0;
          const sigma = u > 0 && u < 1 ? Math.min(cell * 0.05, (speed * cell) / 600) : 0;

          if (Math.abs(sigma - column.sigma) > 0.05 || (sigma === 0 && column.sigma !== 0)) {
            column.sigma = sigma;
            if (sigma > 0.2 && column.blur) {
              column.blur.setAttribute("stdDeviation", `0 ${sigma.toFixed(2)}`);
              column.strip.style.filter = `url(#${uid}-${index})`;
            } else {
              column.strip.style.filter = "";
            }
          }

          if (column.enter || column.leave) {
            column.presence = column.enter ? smooth(0, 0.45, u) : 1 - smooth(0.55, 1, u);
            fade(column.box, column.width, column.presence, column.enter && u >= 1);
          }
        });

        const overall = progress(t);
        marks.forEach((mark) => {
          if (mark.follow !== undefined) {
            const column = columns[mark.follow];
            if (column && (column.enter || column.leave)) {
              fade(
                mark.node,
                mark.width,
                column.presence,
                column.enter && column.presence >= 1
              );
            }
          } else {
            const presence = mark.enter
              ? smooth(0, 0.3, overall)
              : 1 - smooth(0.7, 1, overall);
            fade(mark.node, mark.width, presence, !!mark.enter && overall >= 1);
          }
        });

        valueRef.current = play.from + (play.to - play.from) * easeFn(overall);
      };
    } else {
      render = (t: number) => {
        const val = play.from + (play.to - play.from) * easeFn(progress(t));
        valueRef.current = val;
        if (textRef.current) {
          textRef.current.textContent = latestRef.current?.formatValue(val) ?? "";
        }
      };
    }

    runningRef.current = true;
    if (typeof live.onStart === "function") live.onStart();

    const finish = () => {
      render(Infinity);
      valueRef.current = play.to;
      runningRef.current = false;
      latestRef.current?.onEnd?.();
    };

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      finish();
      return undefined;
    }

    const controls = animate(0, total, {
      duration: total,
      delay: play.wait ? live.delay : 0,
      ease: "linear",
      onUpdate: render,
      onComplete: finish,
    });

    return () => {
      controls.stop();
      runningRef.current = false;
    };
  }, [play, uid]);

  const replay = () => {
    if (!replayOnHover || runningRef.current || !startedRef.current) return;
    setPlay((previous) =>
      mode === "roll"
        ? {
            id: (previous?.id || 0) + 1,
            from: valueRef.current,
            to: valueRef.current,
            spin: true,
          }
        : {
            id: (previous?.id || 0) + 1,
            from: resolvedStart,
            to: targetB,
            spin: false,
          }
    );
  };

  const weightClass =
    fontWeight === "extrabold"
      ? "font-extrabold"
      : fontWeight === "black"
      ? "font-black"
      : fontWeight === "semibold"
      ? "font-semibold"
      : "font-bold";

  const familyClass =
    fontFamily === "mono"
      ? "font-mono"
      : fontFamily === "sans"
      ? "font-sans"
      : "font-clash";

  const finalText = formatValue(play ? play.to : targetB);

  return (
    <span
      ref={ref}
      style={style}
      onPointerEnter={replayOnHover ? replay : undefined}
      className={`tabular-nums select-none inline-block ${familyClass} ${weightClass} ${className}`}
    >
      {model ? (
        <>
          <span
            key={`roll-${play?.id || 0}`}
            aria-hidden="true"
            className="inline-flex whitespace-pre select-none"
          >
            {prefix && (
              <span className="inline-block h-[1.2em] leading-[1.2em]">{prefix}</span>
            )}
            {model.slots.map((slot, index) => {
              const hidden =
                "char" in slot
                  ? slot.enter ||
                    (slot.follow !== undefined && model.columns[slot.follow].enter)
                  : slot.enter;
              const collapsed = hidden ? { width: 0, opacity: 0 } : null;

              if ("char" in slot) {
                return (
                  <span
                    key={index}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    className="inline-block h-[1.2em] leading-[1.2em] overflow-hidden"
                    style={collapsed ?? undefined}
                  >
                    {slot.char}
                  </span>
                );
              }

              return (
                <span
                  key={index}
                  ref={(node) => {
                    slotRefs.current[index] = node;
                  }}
                  className="relative inline-block h-[1.2em] leading-[1.2em] overflow-hidden"
                  style={collapsed ?? undefined}
                >
                  <span
                    className="flex flex-col"
                    style={{ transform: `translateY(${-CELL}em)` }}
                  >
                    {[-1, 0, 1, 2].map((offset) => (
                      <span key={offset} className="h-[1.2em]">
                        {mod10(slot.from + offset)}
                      </span>
                    ))}
                  </span>
                </span>
              );
            })}
            {model.label && (
              <span className="inline-block h-[1.2em] leading-[1.2em]">{model.label}</span>
            )}
            {suffix && (
              <span className="inline-block h-[1.2em] leading-[1.2em]">{suffix}</span>
            )}
          </span>
          <span className="sr-only">{finalText}</span>
          <svg aria-hidden="true" width="0" height="0" className="absolute">
            <defs>
              {model.columns.map((column) => (
                <filter
                  key={column.index}
                  id={`${uid}-${column.index}`}
                  x="-20%"
                  y="-50%"
                  width="140%"
                  height="200%"
                  colorInterpolationFilters="sRGB"
                >
                  <feGaussianBlur
                    ref={(node) => {
                      filterRefs.current[column.index] = node;
                    }}
                    stdDeviation="0 0"
                  />
                </filter>
              ))}
            </defs>
          </svg>
        </>
      ) : (
        <span key="count" ref={textRef}>
          {initialText}
        </span>
      )}
    </span>
  );
}

export interface CounterNumberTicker01DemoProps {
  to?: number;
  value?: number;
  from?: number;
  startValue?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
  mode?: CounterMode;
  easing?: CounterEasing | string;
  ease?: string;
  format?: CounterFormat;
  fontFamily?: CounterFontFamily;
  fontWeight?: CounterFontWeight;
  trigger?: "view" | "load";
  replayOnHover?: boolean;
  displayMode?: "primitive" | "applied";
}

interface PresetOption {
  id: string;
  label: string;
  icon: React.ReactNode;
  value: number;
  startValue: number;
  duration: number;
  decimals: number;
  prefix: string;
  suffix: string;
  separator: string;
  mode: CounterMode;
  easing: CounterEasing;
  format: CounterFormat;
  fontFamily: CounterFontFamily;
  fontWeight: CounterFontWeight;
  description: string;
}

const PRESETS: PresetOption[] = [
  {
    id: "preloader",
    label: "Preloader 100%",
    icon: <Percent className="w-3.5 h-3.5 text-primary" />,
    value: 100,
    startValue: 0,
    duration: 2.2,
    decimals: 0,
    prefix: "",
    suffix: "%",
    separator: "",
    mode: "roll",
    easing: "spring",
    format: "standard",
    fontFamily: "display",
    fontWeight: "bold",
    description:
      "Awwwards preloader kinetic countdown with physical column rolling and spring overshoot settle.",
  },
  {
    id: "financial",
    label: "Valuation & ARR",
    icon: <DollarSign className="w-3.5 h-3.5 text-primary" />,
    value: 4850000,
    startValue: 0,
    duration: 2.4,
    decimals: 0,
    prefix: "$",
    suffix: "",
    separator: ",",
    mode: "roll",
    easing: "expo",
    format: "compact",
    fontFamily: "display",
    fontWeight: "extrabold",
    description:
      "High-scale financial ARR volume with currency prefix and compact metric scaling ($4.85M).",
  },
  {
    id: "uptime",
    label: "Latency & SLA",
    icon: <Activity className="w-3.5 h-3.5 text-primary" />,
    value: 99.99,
    startValue: 0,
    duration: 2.0,
    decimals: 2,
    prefix: "",
    suffix: "%",
    separator: "",
    mode: "count",
    easing: "easeOut",
    format: "standard",
    fontFamily: "mono",
    fontWeight: "bold",
    description:
      "High-precision SLA availability metric with double fixed decimal precision in monospace.",
  },
  {
    id: "volume",
    label: "Community Scale",
    icon: <Users className="w-3.5 h-3.5 text-primary" />,
    value: 250000,
    startValue: 0,
    duration: 2.2,
    decimals: 0,
    prefix: "",
    suffix: "+",
    separator: ",",
    mode: "roll",
    easing: "spring",
    format: "compact",
    fontFamily: "display",
    fontWeight: "black",
    description:
      "Global community scale with spring digit roll, compact notation, and plus modifier (250K+).",
  },
];

/**
 * CounterTickerDemo
 * 
 * Interactive specimen showcasing the high-precision counter ticker across preloader,
 * financial, and metric KPI scenarios with live parameter playground and preset switching.
 */
export function CounterTickerDemo({
  to,
  value,
  from,
  startValue = 0,
  duration,
  decimals,
  prefix,
  suffix,
  separator,
  mode,
  easing,
  ease,
  format,
  fontFamily,
  fontWeight,
  trigger = "load",
  replayOnHover = false,
  displayMode = "primitive",
}: CounterNumberTicker01DemoProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("preloader");
  const [replayKey, setReplayKey] = useState<number>(0);
  const [presetOverrides, setPresetOverrides] = useState<Partial<PresetOption> | null>(null);

  const activePreset = PRESETS.find((p) => p.id === selectedPresetId) || PRESETS[0];

  const resolvedPropValue = to !== undefined ? to : value;
  const resolvedPropStart = from !== undefined ? from : startValue;

  const effectiveValue =
    presetOverrides?.value !== undefined
      ? presetOverrides.value
      : resolvedPropValue !== undefined
      ? resolvedPropValue
      : activePreset.value;

  const effectiveStart =
    presetOverrides?.startValue !== undefined
      ? presetOverrides.startValue
      : resolvedPropStart !== undefined
      ? resolvedPropStart
      : activePreset.startValue;

  const effectiveDuration =
    presetOverrides?.duration !== undefined
      ? presetOverrides.duration
      : duration !== undefined
      ? duration
      : activePreset.duration;

  const effectiveDecimals =
    presetOverrides?.decimals !== undefined
      ? presetOverrides.decimals
      : decimals !== undefined
      ? decimals
      : activePreset.decimals;

  const effectivePrefix =
    presetOverrides?.prefix !== undefined
      ? presetOverrides.prefix
      : prefix !== undefined
      ? prefix
      : activePreset.prefix;

  const effectiveSuffix =
    presetOverrides?.suffix !== undefined
      ? presetOverrides.suffix
      : suffix !== undefined
      ? suffix
      : activePreset.suffix;

  const effectiveSeparator =
    presetOverrides?.separator !== undefined
      ? presetOverrides.separator
      : separator !== undefined
      ? separator
      : activePreset.separator;

  const effectiveMode: CounterMode =
    presetOverrides?.mode !== undefined
      ? presetOverrides.mode
      : mode !== undefined
      ? mode
      : activePreset.mode;

  const effectiveEasing: CounterEasing =
    presetOverrides?.easing !== undefined
      ? presetOverrides.easing
      : (easing as CounterEasing) || (ease as CounterEasing) || activePreset.easing;

  const effectiveFormat: CounterFormat =
    presetOverrides?.format !== undefined
      ? presetOverrides.format
      : format !== undefined
      ? format
      : activePreset.format;

  const effectiveFont =
    presetOverrides?.fontFamily !== undefined
      ? presetOverrides.fontFamily
      : fontFamily !== undefined
      ? fontFamily
      : activePreset.fontFamily;

  const effectiveWeight =
    presetOverrides?.fontWeight !== undefined
      ? presetOverrides.fontWeight
      : fontWeight !== undefined
      ? fontWeight
      : activePreset.fontWeight;

  const handleReplay = () => {
    setReplayKey((k) => k + 1);
  };

  const handleSelectPreset = (p: PresetOption) => {
    setSelectedPresetId(p.id);
    setPresetOverrides({
      value: p.value,
      startValue: p.startValue,
      duration: p.duration,
      decimals: p.decimals,
      prefix: p.prefix,
      suffix: p.suffix,
      separator: p.separator,
      mode: p.mode,
      easing: p.easing,
      format: p.format,
      fontFamily: p.fontFamily,
      fontWeight: p.fontWeight,
    });
    setReplayKey((k) => k + 1);

    if (typeof window !== "undefined" && window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: "WUI_SET_PLAYGROUND_VALUES",
          values: {
            value: p.value,
            duration: p.duration,
            decimals: p.decimals,
            prefix: p.prefix,
            suffix: p.suffix,
            separator: p.separator,
            mode: p.mode,
            easing: p.easing,
            format: p.format,
            fontFamily: p.fontFamily,
            fontWeight: p.fontWeight,
          },
        },
        "*"
      );
    }
  };

  if (displayMode === "primitive") {
    return (
      <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center justify-center p-6 sm:p-10 select-none bg-background text-foreground space-y-6">
        {/* Counter Display Area */}
        <div className="min-h-[140px] sm:min-h-[180px] flex items-center justify-center px-4 w-full">
          <CounterTicker
            key={`${replayKey}-${effectiveValue}-${effectiveStart}-${effectiveDuration}-${effectiveDecimals}-${effectivePrefix}-${effectiveSuffix}-${effectiveSeparator}-${effectiveMode}-${effectiveEasing}-${effectiveFormat}-${effectiveFont}-${effectiveWeight}-${trigger}`}
            value={effectiveValue}
            startValue={effectiveStart}
            duration={effectiveDuration}
            decimals={effectiveDecimals}
            prefix={effectivePrefix}
            suffix={effectiveSuffix}
            separator={effectiveSeparator}
            mode={effectiveMode}
            easing={effectiveEasing}
            format={effectiveFormat}
            fontFamily={effectiveFont}
            fontWeight={effectiveWeight}
            trigger={trigger}
            replayOnHover={replayOnHover}
            className="text-5xl sm:text-7xl md:text-8xl lg:text-9xl tracking-tight text-foreground text-center"
          />
        </div>

        {/* Preset Description */}
        <p className="text-xs sm:text-sm font-mono text-muted-foreground text-center max-w-md">
          {activePreset.description}
        </p>

        {/* Interactive Scenario Presets & Replay Button */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {PRESETS.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono transition-all border cursor-pointer ${
                  isSelected
                    ? "bg-foreground text-background border-foreground shadow-xs font-semibold"
                    : "bg-card/70 hover:bg-muted text-muted-foreground hover:text-foreground border-border/60"
                }`}
              >
                {preset.icon}
                <span>{preset.label}</span>
              </button>
            );
          })}

          <Button
            variant="ghost"
            size="sm"
            onClick={handleReplay}
            className="h-7 rounded-full px-2.5 text-xs font-mono gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Replay counter animation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Replay</span>
          </Button>
        </div>
      </div>
    );
  }

  // Applied Mode (Showcase in Editorial KPI & Metric Context)
  return (
    <section className="relative w-full py-16 sm:py-20 px-6 sm:px-12 bg-background text-foreground overflow-hidden">
      <div className="max-w-6xl mx-auto space-y-12 sm:space-y-16">
        {/* Header HUD */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-border/60 pb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/60 text-[10px] font-mono tracking-widest uppercase text-muted-foreground">
              <Sparkles className="w-3 h-3 text-primary" />
              <span>[ WUI ATOMIC PRIMITIVE ]</span>
              <span>•</span>
              <span>COUNTER NUMBER TICKER 01</span>
            </div>
            <h2 className="font-clash text-3xl sm:text-5xl font-semibold tracking-tight">
              High-Precision Dynamic Counter Ticker
            </h2>
            <p className="font-mono text-xs sm:text-sm text-muted-foreground max-w-xl">
              Physical spring overshoot digit rolling with dynamic SVG Gaussian motion blur, compact metric scaling, and zero layout shift.
            </p>
          </div>

          <Button
            variant="outline"
            onClick={handleReplay}
            className="rounded-full gap-2 font-mono text-xs uppercase self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay All Counters</span>
          </Button>
        </div>

        {/* 4-Card Applied Metric Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PRESETS.map((preset, index) => (
            <div
              key={preset.id}
              className="relative p-6 sm:p-8 rounded-2xl border border-border/60 bg-card/40 flex flex-col justify-between space-y-8 backdrop-blur-sm"
            >
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <span className="font-mono text-[10px] tracking-widest text-muted-foreground uppercase">
                  [ 0{index + 1} // {preset.id.toUpperCase()} ]
                </span>
                {preset.icon}
              </div>

              <div className="min-h-[80px] flex items-center">
                <CounterTicker
                  key={`${replayKey}-${preset.id}-${trigger}`}
                  value={preset.value}
                  startValue={preset.startValue}
                  duration={preset.duration}
                  decimals={preset.decimals}
                  prefix={preset.prefix}
                  suffix={preset.suffix}
                  separator={preset.separator}
                  mode={preset.mode}
                  easing={preset.easing}
                  format={preset.format}
                  fontFamily={preset.fontFamily}
                  fontWeight={preset.fontWeight}
                  trigger={trigger}
                  className="text-3xl sm:text-4xl lg:text-5xl tracking-tight text-foreground"
                />
              </div>

              <p className="font-mono text-xs text-muted-foreground leading-relaxed">
                {preset.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CounterTickerDemo;
