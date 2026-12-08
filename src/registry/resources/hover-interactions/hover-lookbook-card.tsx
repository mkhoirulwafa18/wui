"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export type LookbookHoverEffect =
  | "shadow-first"
  | "glass"
  | "reach"
  | "lift"
  | "peel"
  | "melt"
  | "liquid"
  | "channel";

export interface LookbookHoverCardProps {
  src?: string;
  alt?: string;
  effect?: LookbookHoverEffect;
  label?: string;
  indexLabel?: string;
  caption?: string;
  subcaption?: string;
  cardBg?: string;
  cardText?: string;
  speed?: number;
  className?: string;
  onActivate?: () => void;
}

export const LOOKBOOK_EFFECT_META: Record<
  LookbookHoverEffect,
  {
    code: string;
    name: string;
    cardBg: string;
    cardText: string;
    summary: string;
  }
> = {
  "shadow-first": {
    code: "01",
    name: "Shadow-First",
    cardBg: "#1e3a8a",
    cardText: "#f6f3ec",
    summary: "Luminance-weighted directional wipe filling shadows ahead of highlights with a luminous rim.",
  },
  glass: {
    code: "02",
    name: "Glass",
    cardBg: "#245953",
    cardText: "#f6f3ec",
    summary: "Liquid optical glass droplet swelling from center with refractive chromatic fringes and wobble.",
  },
  reach: {
    code: "03",
    name: "Reach",
    cardBg: "#631a24",
    cardText: "#f6f3ec",
    summary: "Eight staggered GSAP quickTo polygon vertices reaching after the pointer before snapping full.",
  },
  lift: {
    code: "04",
    name: "Lift",
    cardBg: "#d9be6c",
    cardText: "#1f1b10",
    summary: "Three Gaussian-blurred tonal strata detaching in sequence from highlights down to shadows.",
  },
  peel: {
    code: "05",
    name: "Peel",
    cardBg: "#4d3b75",
    cardText: "#f6f3ec",
    summary: "Corner-origin photographic print fold with translucent show-through, bend light, and cast shadow.",
  },
  melt: {
    code: "06",
    name: "Melt",
    cardBg: "#9e1c22",
    cardText: "#f6f3ec",
    summary: "Real-time 48×60 thermal diffusion and gravity-sag field tearing open glossy molten rims.",
  },
  liquid: {
    code: "07",
    name: "Liquid",
    cardBg: "rgba(118, 38, 198, 0.44)",
    cardText: "#f6f3ec",
    summary: "Spring-damped metaball frosted glass blob with trailing tail, flick drops, and lens refraction.",
  },
  channel: {
    code: "08",
    name: "Channel",
    cardBg: "#394825",
    cardText: "#f6f3ec",
    summary: "Dual-frequency horizontal scan bands flickering through photo-and-card grain into stillness.",
  },
};

// ============================================================================
// WebGL 2 & Physics Kernel (All 8 Lookbook Hover Shaders)
// ============================================================================

type Side = "left" | "right" | "top" | "bottom";

const SWEEPS: Record<Side, [number, number, number]> = {
  left: [1, 0, 0],
  right: [-1, 0, 1],
  top: [0, -1, 1],
  bottom: [0, 1, 0],
};

const CORNER_FN: Record<Side, (d: number, a: number) => string> = {
  left: (d, a) => `${d * 100}% ${a * 100}%`,
  right: (d, a) => `${(1 - d) * 100}% ${a * 100}%`,
  top: (d, a) => `${a * 100}% ${d * 100}%`,
  bottom: (d, a) => `${a * 100}% ${(1 - d) * 100}%`,
};

function locatePointer(el: HTMLElement, clientX: number, clientY: number) {
  const r = el.getBoundingClientRect();
  const x = gsap.utils.clamp(0, 1, (clientX - r.left) / Math.max(r.width, 1));
  const y = gsap.utils.clamp(0, 1, (clientY - r.top) / Math.max(r.height, 1));
  const gaps: Record<Side, number> = {
    left: x,
    right: 1 - x,
    top: y,
    bottom: 1 - y,
  };
  const side = (Object.keys(gaps) as Side[]).reduce((a, b) =>
    gaps[b] < gaps[a] ? b : a
  );
  return { x, y, side };
}

function inwardDepth(pt: { x: number; y: number }, side: Side): number {
  if (side === "left") return pt.x;
  if (side === "right") return 1 - pt.x;
  if (side === "top") return pt.y;
  return 1 - pt.y;
}

function parseCssRgb(css: string): [number, number, number] {
  const nums = css.match(/[\d.]+/g);
  if (!nums || nums.length < 3) return [0.96, 0.95, 0.92];
  return [
    Number(nums[0]) / 255,
    Number(nums[1]) / 255,
    Number(nums[2]) / 255,
  ];
}

const FULLSCREEN_VERT = `#version 300 es
const vec2 corners[3] = vec2[](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  gl_Position = vec4(corners[gl_VertexID], 0.0, 1.0);
}`;

const SHADOW_FIRST_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform vec3 uSweep;
uniform vec2 uTones;
uniform float uPull;
uniform float uLead;
uniform float uTrail;
uniform float uLight;
out vec4 color;

float tone(vec2 uv, float level) {
  float l = dot(textureLod(uPhoto, uv, level).rgb, vec3(0.2126, 0.7152, 0.0722));
  return clamp((l - uTones.x) / max(uTones.y - uTones.x, 1e-4), 0.0, 1.0);
}

float rim(float t, float edge, float w, float side) {
  float px = side * (t - edge) / w;
  float band = smoothstep(-1.0, 0.0, px) * (1.0 - smoothstep(1.0, 2.5, px));
  float near = 1.0 - smoothstep(0.0, 0.02, abs(t - edge));
  return band * near;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float d = dot(uv, uSweep.xy) + uSweep.z;
  float t = mix(d, mix(tone(uv, 2.0), tone(uv, 4.5), 0.5), uPull);
  float w = max(fwidth(t), 1e-5);
  float lead = mix(-0.01, 1.01, uLead);
  float trail = mix(-0.01, 1.01, uTrail);
  float covered = (1.0 - smoothstep(lead - 1.5 * w, lead, t)) * smoothstep(trail - 1.5 * w, trail, t);
  float light = max(rim(t, lead, w, 1.0), rim(t, trail, w, -1.0)) * uLight * (1.0 - covered);
  vec3 card = texture(uCard, uv).rgb;
  color = vec4(card * covered + vec3(1.0, 0.97, 0.92) * light, covered + light);
}`;

const GLASS_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform float uPixel;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uRound;
uniform vec4 uBend;
uniform float uFringe;
uniform float uDome;
uniform float uWobble;
uniform float uPhase;
out vec4 color;

float glassSdf(vec2 p, out vec2 outward) {
  vec2 q = p - uCenter;
  float angle = atan(q.y, q.x);
  vec2 half_ = uHalf * (1.0 + uWobble * (0.6 * sin(3.0 * angle + uPhase) + 0.4 * sin(5.0 * angle - 1.3 * uPhase)));
  vec2 a = max(abs(q / max(half_, vec2(1e-4))), vec2(1e-6));
  float g = pow(pow(a.x, uRound) + pow(a.y, uRound), 1.0 / uRound);
  vec2 grad = sign(q) * pow(a, vec2(uRound - 1.0)) * pow(g, 1.0 - uRound) / max(half_, vec2(1e-4));
  float l = max(length(grad), 1e-6);
  outward = grad / l;
  return (g - 1.0) / l;
}

void main() {
  vec2 size = uResolution / uPixel;
  vec2 p = gl_FragCoord.xy / uPixel;
  float aa = 0.75 / uPixel;
  vec2 outward;
  float sd = glassSdf(p, outward);
  float inside = 1.0 - smoothstep(-aa, aa, sd);

  float x = clamp(-sd / max(uBend.x, 1e-4), 0.0, 1.0);
  float off = -uBend.y * uBend.x * (1.0 - x) * (1.0 - x);

  float y = clamp(sd / max(uBend.z, 1e-4), 0.0, 1.0);
  off = mix(off, uBend.w * uBend.z * (1.0 - y) * (1.0 - y), 1.0 - inside);

  vec3 c;
  for (int k = 0; k < 3; k++) {
    vec2 q = p + outward * off * (1.0 + uFringe * float(1 - k));
    vec3 card = texture(uCard, clamp((uCenter + (q - uCenter) * (1.0 - uDome)) / size, 0.0, 1.0)).rgb;
    vec3 photo = texture(uPhoto, clamp(q / size, 0.0, 1.0)).rgb;
    c[k] = mix(photo, card, inside)[k];
  }
  c = mix(c, vec3(1.0), 0.1 * uDome * inside);
  color = vec4(c, 1.0) * max(inside, 1.0 - step(1.0, y));
}`;

const LIFT_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uTones;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform vec3 uSweep;
uniform vec3 uShift;
uniform vec2 uCuts;
out vec4 color;

float toneLayer(vec2 uv, float lo, float hi) {
  float t = texture(uTones, uv).r;
  float w = max(fwidth(t), 1e-5);
  return smoothstep(lo - w, lo + w, t) * (1.0 - smoothstep(hi + w, hi + 3.0 * w, t));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 lo = vec3(uCuts.y, uCuts.x, -1.0);
  vec3 hi = vec3(2.0, uCuts.y, uCuts.x);
  vec4 c = vec4(0.0);
  for (int k = 0; k < 3; k++) {
    vec2 src = uv - uShift[k] * uSweep.xy;
    float inside = step(0.0, src.x) * step(src.x, 1.0) * step(0.0, src.y) * step(src.y, 1.0);
    float m = toneLayer(src, lo[k], hi[k]) * inside;
    c += (1.0 - c.a) * vec4(texture(uPhoto, src).rgb, 1.0) * m;
  }
  color = c + (1.0 - c.a) * vec4(texture(uCard, uv).rgb, 1.0);
}`;

const PEEL_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform float uPixel;
uniform vec2 uCorner;
uniform vec2 uNormal;
uniform float uFold;
uniform vec3 uPaper;
uniform float uShowThrough;
uniform float uShadow;
uniform float uShade;
out vec4 color;

float boxSdf(vec2 p, vec2 size) {
  vec2 q = abs(p - 0.5 * size) - 0.5 * size;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

void main() {
  vec2 size = uResolution / uPixel;
  vec2 p = gl_FragCoord.xy / uPixel;
  float aa = 0.75 / uPixel;
  float t = dot(p - uCorner, uNormal) - uFold;
  vec2 was = p - 2.0 * t * uNormal;
  float outside = boxSdf(was, size);
  float turned = 1.0 - smoothstep(-aa, aa, t);
  float flap = smoothstep(-aa, aa, t) * (1.0 - smoothstep(-aa, aa, outside));

  vec3 card = texture(uCard, p / size).rgb * (1.0 - uShade) * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 40.0, -t)));
  vec3 through = texture(uPhoto, clamp(was / size, 0.0, 1.0)).rgb;
  vec3 back = mix(uPaper, through, uShowThrough) * mix(1.04, 0.88, smoothstep(0.0, 0.6 * size.x, t));
  float shadow = uShadow * (1.0 - smoothstep(0.0, 22.0, outside)) * step(0.0, outside);

  vec4 under = vec4(card, 1.0) * turned + vec4(0.0, 0.0, 0.0, shadow) * (1.0 - turned);
  vec4 top = vec4(back, 1.0) * flap;
  color = top + under * (1.0 - top.a);
}`;

const MELT_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform sampler2D uMelt;
uniform vec2 uResolution;
uniform float uSag;
out vec4 color;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 from = uv;
  from.y = uv.y + uSag * texture(uMelt, from).g;
  from.y = uv.y + uSag * texture(uMelt, from).g;
  from.y = min(from.y, 1.0);

  float grain = 0.5 * vnoise(from * vec2(10.0, 4.0))
              + 0.3 * vnoise(from * vec2(26.0, 9.0))
              + 0.2 * vnoise(from * vec2(60.0, 22.0));
  float melted = texture(uMelt, from).r * mix(0.35, 1.65, grain);
  float w = max(fwidth(melted), 1e-4);
  float film = 1.0 - smoothstep(1.0 - w, 1.0 + w, melted);

  vec3 photo = texture(uPhoto, from).rgb;
  vec3 card = texture(uCard, uv).rgb;
  float rim = smoothstep(0.75, 1.0, melted);
  vec3 skin = mix(photo, card, 0.15 * rim) * mix(1.0, 0.62, rim);
  vec3 n = normalize(vec3(-dFdx(melted), -dFdy(melted), 0.06));
  float shine = rim * pow(max(dot(n, normalize(vec3(-0.5, 0.7, 0.5))), 0.0), 5.0);
  skin += shine * 0.9;

  color = vec4(mix(card, skin, film), 1.0);
}`;

const MAX_LIQUID_DROPS = 16;

const LIQUID_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform float uPixel;
uniform vec3 uDrops[${MAX_LIQUID_DROPS}];
uniform int uCount;
uniform float uSettle;
uniform float uGloss;
uniform float uLens;
uniform float uShadow;
uniform vec2 uFrost;
uniform float uTexels;
out vec4 color;

vec3 frosted(vec2 p, vec2 size, float r) {
  if (r <= 0.05) return texture(uPhoto, clamp(p / size, 0.0, 1.0)).rgb;
  float lod = max(0.0, log2(max(r * uTexels, 1.0)) - 1.0);
  vec3 c = textureLod(uPhoto, clamp(p / size, 0.0, 1.0), lod).rgb;
  for (int k = 0; k < 8; k++) {
    float a = float(k) * 0.7854;
    c += textureLod(uPhoto, clamp((p + r * vec2(cos(a), sin(a))) / size, 0.0, 1.0), lod).rgb;
  }
  return c / 9.0;
}

void main() {
  vec2 p = gl_FragCoord.xy / uPixel;
  vec2 size = uResolution / uPixel;

  float field = 0.0;
  for (int i = 0; i < ${MAX_LIQUID_DROPS}; i++) {
    if (i >= uCount) break;
    vec2 d = p - uDrops[i].xy;
    field += uDrops[i].z * uDrops[i].z / (dot(d, d) + 1.0);
  }
  float w = max(fwidth(field), 1e-4);
  float inside = smoothstep(1.0 - w, 1.0 + w, field);

  float height = 1.0 - exp(-max(field - 1.0, 0.0) * 1.5);
  vec2 slope = vec2(dFdx(height), dFdy(height)) * uPixel;
  vec3 normal = normalize(vec3(-slope * 24.0 * (1.0 - uSettle), 1.0));

  vec2 seen = p + normal.xy * uLens * (1.0 - clamp(height, 0.0, 1.0));
  vec4 card = texture(uCard, clamp(seen / size, 0.0, 1.0));
  vec3 glass = mix(frosted(seen, size, mix(uFrost.x, uFrost.y, uSettle)), card.rgb, card.a);
  vec3 light = normalize(vec3(-0.5, 0.6, 0.65));
  float spec = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0);
  glass += uGloss * spec * (1.0 - uSettle);

  float shadow = uShadow * smoothstep(0.55, 1.0, field) * (1.0 - inside) * (1.0 - uSettle);
  color = vec4(glass, 1.0) * inside + vec4(0.0, 0.0, 0.0, shadow);
}`;

const CHANNEL_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uCard;
uniform vec2 uResolution;
uniform float uPixel;
uniform float uChanged;
uniform vec2 uBands;
uniform float uSettle;
uniform float uGrain;
uniform float uScatter;
uniform float uPhotoShare;
uniform float uDeal;
uniform float uFrame;
out vec4 color;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float r = mix(
    hash2(vec2(floor(uv.y * uBands.x), uDeal)),
    hash2(vec2(floor(uv.y * uBands.y), uDeal + 3.1)),
    0.5
  );
  float breaks = r * (1.0 - uSettle);
  float since = (uChanged - breaks) / uSettle;
  float changed = step(0.0, since) * step(0.001, uChanged);

  vec2 grain = floor(gl_FragCoord.xy / uPixel / uGrain);
  vec2 jump = (vec2(hash2(grain + uFrame * 1.31), hash2(grain - uFrame * 2.07 + 9.2)) - 0.5) * uScatter;
  vec2 from = clamp(uv + jump, 0.0, 1.0);
  float pick = hash2(grain + uFrame * 0.73 + 4.4);
  vec3 scrambled = pick < uPhotoShare ? texture(uPhoto, from).rgb : texture(uCard, from).rgb;
  float settled = step(hash2(grain + uFrame * 3.9 + 1.7), since);
  vec3 card = texture(uCard, uv).rgb;
  color = vec4(mix(scrambled, card, settled), 1.0) * changed;
}`;

function compileGlProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
) {
  const prog = gl.createProgram();
  if (!prog) throw new Error("Failed to create WebGL2 program");
  const shaders: WebGLShader[] = [];
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertSrc],
    [gl.FRAGMENT_SHADER, fragSrc],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) throw new Error("Failed to create shader");
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || "Shader compile error";
      gl.deleteShader(sh);
      throw new Error(log);
    }
    gl.attachShader(prog, sh);
    shaders.push(sh);
  }
  gl.linkProgram(prog);
  shaders.forEach((s) => gl.deleteShader(s));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || "Program link error");
  }
  return prog;
}

function getUniformMap(gl: WebGL2RenderingContext, prog: WebGLProgram) {
  const map: Record<string, WebGLUniformLocation | null> = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(prog, i);
    if (!info) continue;
    map[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(
      prog,
      info.name
    );
  }
  return map;
}

function uploadTexture(
  gl: WebGL2RenderingContext,
  unit: number,
  source: HTMLImageElement | HTMLCanvasElement,
  opts: { mipmaps?: boolean; tex?: WebGLTexture | null } = {}
) {
  const tex = opts.tex ?? gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (opts.mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    opts.mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function uploadFloatField(
  gl: WebGL2RenderingContext,
  unit: number,
  field: { data: Float32Array; w: number; h: number },
  opts: { channels?: 1 | 2; tex?: WebGLTexture | null } = {}
) {
  const tex = opts.tex ?? gl.createTexture();
  const channels = opts.channels ?? 1;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const internal = channels === 2 ? gl.RG16F : gl.R16F;
  const format = channels === 2 ? gl.RG : gl.RED;
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    internal,
    field.w,
    field.h,
    0,
    format,
    gl.FLOAT,
    field.data
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

function paintCardToCanvas(
  paper: HTMLCanvasElement,
  cardEl: HTMLElement,
  lookEl: HTMLElement,
  scale: number
) {
  const box = lookEl.getBoundingClientRect();
  if (box.width < 2 || box.height < 2) return;
  paper.width = Math.max(1, Math.round(box.width * scale));
  paper.height = Math.max(1, Math.round(box.height * scale));
  const ctx = paper.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, box.width, box.height);
  ctx.fillStyle = getComputedStyle(cardEl).backgroundColor;
  ctx.fillRect(0, 0, box.width, box.height);

  const walker = document.createTreeWalker(cardEl, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent || "").trim();
    if (!text || !node.parentElement) continue;
    const style = getComputedStyle(node.parentElement);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.fillStyle = style.color;
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    const metrics = ctx.measureText(text);
    const ascent =
      metrics.fontBoundingBoxAscent ??
      metrics.actualBoundingBoxAscent ??
      parseFloat(style.fontSize) * 0.85;
    ctx.fillText(text, r.left - box.left, r.top - box.top + ascent);
  }
}

function computeToneBounds(img: HTMLImageElement): [number, number] {
  const c = document.createElement("canvas");
  c.width = 40;
  c.height = 50;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [0.05, 0.95];
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const lum: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    lum.push(
      (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255
    );
  }
  lum.sort((a, b) => a - b);
  const lo = lum[Math.floor(lum.length * 0.02)] ?? 0;
  const hi = lum[Math.floor(lum.length * 0.98)] ?? 1;
  return [lo, Math.max(hi, lo + 0.05)];
}

function computeToneGrid(img: HTMLImageElement, w: number) {
  const ratio =
    img.naturalWidth > 0 ? img.naturalHeight / img.naturalWidth : 1.25;
  const h = Math.max(1, Math.round(w * ratio));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const data = new Float32Array(w * h);
  if (!ctx) return { data, w, h };
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((h - 1 - y) * w + x) * 4;
      data[y * w + x] =
        (0.2126 * pixels[i] +
          0.7152 * pixels[i + 1] +
          0.0722 * pixels[i + 2]) /
        255;
    }
  }
  const sorted = data.slice().sort();
  const dark = sorted[Math.floor(sorted.length * 0.02)] ?? 0;
  const light = Math.max(
    sorted[Math.floor(sorted.length * 0.98)] ?? 1,
    dark + 0.05
  );
  for (let i = 0; i < data.length; i++) {
    data[i] = gsap.utils.clamp(0, 1, (data[i] - dark) / (light - dark));
  }
  return { data, w, h };
}

function gaussianBlurField(
  src: Float32Array,
  w: number,
  h: number,
  sigma: number
) {
  const r = Math.ceil(sigma * 3);
  const kernel = new Float32Array(2 * r + 1);
  let total = 0;
  for (let i = -r; i <= r; i++) {
    const val = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + r] = val;
    total += val;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= total;

  const pass = (
    from: Float32Array,
    to: Float32Array,
    length: number,
    count: number,
    step: number,
    stride: number
  ) => {
    for (let line = 0; line < count; line++) {
      const start = line * stride;
      for (let i = 0; i < length; i++) {
        let sum = 0;
        for (let j = -r; j <= r; j++) {
          const at = i + j < 0 ? 0 : i + j >= length ? length - 1 : i + j;
          sum += from[start + at * step] * kernel[j + r];
        }
        to[start + i * step] = sum;
      }
    }
  };

  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  pass(src, tmp, w, h, 1, w);
  pass(tmp, out, h, w, w, 1);
  return out;
}

function attachLookbookEngine(
  look: HTMLElement,
  img: HTMLImageElement,
  card: HTMLElement,
  effect: LookbookHoverEffect,
  speedScale: number
): () => void {
  const cleanups: Array<() => void> = [];
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = reducedMotion ? 0 : 1 / Math.max(speedScale, 0.25);

  const addListener = <K extends keyof HTMLElementEventMap>(
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void
  ) => {
    look.addEventListener(type, fn);
    cleanups.push(() => look.removeEventListener(type, fn));
  };

  // Reset card clip path on start
  card.style.clipPath = "polygon(0 0, 0 0, 0 0)";

  // ==========================================================================
  // 03 · REACH (Pure GSAP quickTo jagged clip-path — no WebGL context needed)
  // ==========================================================================
  if (effect === "reach") {
    const POINTS = 8;
    const QUICKEST = 0.4 * motion;
    const SLOWEST = 1.0 * motion;
    const FILL = 0.5;
    const random = Array.from({ length: POINTS }, () => Math.random());
    const speeds = random.map((r, i) => {
      const near = (random[i - 1] ?? r) + r + (random[i + 1] ?? r);
      return gsap.utils.interpolate(
        QUICKEST,
        SLOWEST,
        gsap.utils.clamp(0, 1, gsap.utils.normalize(0.5, 2.5, near))
      );
    });

    interface ReachPt {
      d: number;
      to: (val: number, start?: number) => void;
    }

    let from: Side | null = null;
    let shown = false;
    let full = false;
    let ticking = false;

    const makeEdge = (): ReachPt[] =>
      Array.from({ length: POINTS }, (_, i) => {
        const pt: ReachPt = { d: 0, to: () => {} };
        if (motion === 0) {
          pt.to = (d: number) => {
            pt.d = d;
            request();
          };
        } else {
          const qt = gsap.quickTo(pt, "d", {
            duration: Math.max(speeds[i], 0.05),
            ease: "expo.out",
            onUpdate: request,
          });
          pt.to = (d: number, start?: number) => {
            if (start !== undefined) qt(d, start);
            else qt(d);
          };
        }
        return pt;
      });

    const lead = makeEdge();
    const trail = makeEdge();

    const render = () => {
      if (!from) return;
      const at = (p: ReachPt, i: number) =>
        CORNER_FN[from!](p.d, i / (POINTS - 1));
      card.style.clipPath = `polygon(${[
        ...lead.map(at),
        ...trail.map(at).reverse(),
      ].join(", ")})`;
    };

    const rest = () => {
      if (
        !from ||
        (!trail.every((p) => p.d >= 0.999) && !lead.every((p) => p.d <= 0.001))
      ) {
        return;
      }
      [...lead, ...trail].forEach((p) => {
        gsap.killTweensOf(p);
        p.d = 0;
      });
      from = null;
      full = false;
      card.style.clipPath = "polygon(0 0, 0 0, 0 0)";
    };

    function tick() {
      if (from) render();
      if (gsap.isTweening([...lead, ...trail])) return;
      gsap.ticker.remove(tick);
      ticking = false;
      rest();
    }

    function request() {
      if (ticking) return;
      ticking = true;
      gsap.ticker.add(tick);
    }

    const follow = (clientX: number, clientY: number) => {
      if (!shown || !from) return;
      const depth = inwardDepth(locatePointer(look, clientX, clientY), from);
      if (depth > FILL) full = true;
      lead.forEach((p) => p.to(full ? 1 : depth));
    };

    const enter = (clientX: number, clientY: number, forceFill = false) => {
      shown = true;
      if (!from) from = locatePointer(look, clientX, clientY).side;
      full = full || forceFill;
      trail.forEach((p) => p.to(0));
      follow(clientX, clientY);
    };

    const leave = (clientX: number, clientY: number) => {
      shown = false;
      if (!from) return;
      if (inwardDepth(locatePointer(look, clientX, clientY), from) > 0.5) {
        [...lead, ...trail].forEach((p) => p.to(1));
      } else {
        lead.forEach((p) => p.to(0));
      }
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY);
    });
    addListener("pointermove", (e) => {
      if (e.pointerType !== "touch") follow(e.clientX, e.clientY);
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave(e.clientX, e.clientY);
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (shown) leave(e.clientX, e.clientY);
      else enter(e.clientX, e.clientY, true);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + 2, r.top + r.height / 2, true);
    });
    addListener("blur", () => {
      const r = look.getBoundingClientRect();
      leave(r.right - 2, r.top + r.height / 2);
    });

    cleanups.push(() => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf([...lead, ...trail]);
      card.style.clipPath = "polygon(0 0, 0 0, 0 0)";
    });

    return () => cleanups.forEach((fn) => fn());
  }

  // ==========================================================================
  // WebGL 2 Overlay Setup for 01, 02, 04, 05, 06, 07, 08
  // ==========================================================================
  const canvas = document.createElement("canvas");
  canvas.className =
    "pointer-events-none absolute inset-0 h-full w-full block";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: true,
    premultipliedAlpha: true,
  });
  if (!gl) {
    // Graceful CSS fallback if WebGL2 is unavailable
    const show = () => {
      card.style.clipPath = "none";
    };
    const hide = () => {
      card.style.clipPath = "polygon(0 0, 0 0, 0 0)";
    };
    addListener("pointerenter", show);
    addListener("pointerleave", hide);
    return () => cleanups.forEach((fn) => fn());
  }

  img.after(canvas);

  const fragMap: Record<Exclude<LookbookHoverEffect, "reach">, string> = {
    "shadow-first": SHADOW_FIRST_FRAG,
    glass: GLASS_FRAG,
    lift: LIFT_FRAG,
    peel: PEEL_FRAG,
    melt: MELT_FRAG,
    liquid: LIQUID_FRAG,
    channel: CHANNEL_FRAG,
  };

  let prog: WebGLProgram;
  try {
    prog = compileGlProgram(gl, FULLSCREEN_VERT, fragMap[effect]);
  } catch {
    canvas.remove();
    return () => cleanups.forEach((fn) => fn());
  }

  gl.useProgram(prog);
  const u = getUniformMap(gl, prog);
  const photoTex = uploadTexture(gl, 0, img, { mipmaps: true });
  const paper = document.createElement("canvas");
  const cardTex = gl.createTexture();
  const extraTextures: WebGLTexture[] = [];

  cleanups.push(() => {
    if (photoTex) gl.deleteTexture(photoTex);
    if (cardTex) gl.deleteTexture(cardTex);
    extraTextures.forEach((t) => gl.deleteTexture(t));
    gl.deleteProgram(prog);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  });

  // Helper for directional wipe (used by 01 shadow-first)
  const attachWipe = (cfg: {
    duration: number;
    ease: string;
    start: (sweep: [number, number, number], side: Side) => void;
    update: () => void;
  }) => {
    const edges = { lead: 0, trail: 0 };
    let from: Side | null = null;
    let shown = false;

    const rest = () => {
      if (edges.lead > 0.0001 && edges.trail < 0.9999) return;
      gsap.killTweensOf(edges);
      edges.lead = 0;
      edges.trail = 0;
      from = null;
      cfg.update();
    };

    const move = (edge: "lead" | "trail", to: number) => {
      gsap.to(edges, {
        [edge]: to,
        duration: cfg.duration * motion,
        ease: cfg.ease,
        overwrite: "auto",
        onUpdate: cfg.update,
        onComplete: rest,
      });
    };

    const enter = (clientX: number, clientY: number) => {
      shown = true;
      if (from) {
        move("trail", 0);
      } else {
        from = locatePointer(look, clientX, clientY).side;
        cfg.start(SWEEPS[from], from);
      }
      move("lead", 1);
    };

    const leave = (clientX: number, clientY: number) => {
      shown = false;
      if (!from) return;
      if (inwardDepth(locatePointer(look, clientX, clientY), from) > 0.5) {
        move("trail", 1);
      } else {
        move("lead", 0);
      }
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY);
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave(e.clientX, e.clientY);
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (shown) leave(e.clientX, e.clientY);
      else enter(e.clientX, e.clientY);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + 2, r.top + r.height / 2);
    });
    addListener("blur", () => {
      const r = look.getBoundingClientRect();
      leave(r.right - 2, r.top + r.height / 2);
    });

    cleanups.push(() => gsap.killTweensOf(edges));
    return edges;
  };

  // Helper for symmetric toggle (used by 02 glass, 05 peel, 08 channel)
  const attachToggle = (cfg: {
    duration: number;
    ease: string;
    easeReverse?: string;
    start?: (clientX: number, clientY: number) => void;
    update: () => void;
  }) => {
    const state = { p: 0 };
    let shown = false;

    const enter = (clientX: number, clientY: number) => {
      shown = true;
      if (state.p <= 0.001) cfg.start?.(clientX, clientY);
      gsap.to(state, {
        p: 1,
        duration: cfg.duration * (1 - state.p) * motion,
        ease: cfg.ease,
        overwrite: true,
        onUpdate: cfg.update,
        onComplete: cfg.update,
      });
    };

    const leave = () => {
      shown = false;
      gsap.to(state, {
        p: 0,
        duration: cfg.duration * state.p * motion,
        ease: cfg.easeReverse ?? cfg.ease,
        overwrite: true,
        onUpdate: cfg.update,
        onComplete: cfg.update,
      });
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY);
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave();
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (shown) leave();
      else enter(e.clientX, e.clientY);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + 2, r.top + 2);
    });
    addListener("blur", () => leave());

    cleanups.push(() => gsap.killTweensOf(state));
    return state;
  };

  let size = { width: 1, height: 1 };
  let renderFn = () => {};
  let cardUnit = 1;

  // ==========================================================================
  // 01 · SHADOW-FIRST
  // ==========================================================================
  if (effect === "shadow-first") {
    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    const [lo, hi] = computeToneBounds(img);
    gl.uniform2f(u.uTones, lo, hi);
    gl.uniform1f(u.uPull, 0.75);
    gl.uniform1f(u.uLight, 0.2);

    const edges = attachWipe({
      duration: 0.8,
      ease: "power1.out",
      start: (sweep) => gl.uniform3f(u.uSweep, sweep[0], sweep[1], sweep[2]),
      update: () => renderFn(),
    });

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (edges.lead <= 0.0001 && edges.trail <= 0.0001) return;
      gl.uniform1f(u.uLead, edges.lead);
      gl.uniform1f(u.uTrail, edges.trail);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ==========================================================================
  // 02 · GLASS
  // ==========================================================================
  else if (effect === "glass") {
    const EDGE = 25;
    const BEND = 0.9;
    const PULL = 44;
    const PULL_BEND = 0.65;
    const FRINGE = 0.64;
    const DOME = 0.1;
    const WOBBLE = 0.1;
    const ROUND = 5;

    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    gl.uniform1f(u.uFringe, FRINGE);

    const state = attachToggle({
      duration: 1.3,
      ease: "power3.out",
      easeReverse: "power3.out",
      update: () => renderFn(),
    });

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      const { p } = state;
      if (p <= 0.0001) return;
      const { width: w, height: h } = size;
      const reach = 2 ** (1 / ROUND);
      const full0 = 0.5 * w * reach + EDGE + 2;
      const full1 = 0.5 * h * reach + EDGE + 2;
      const round = Math.min(full0, full1) * p;
      const half0 = gsap.utils.interpolate(round, full0, p * p);
      const half1 = gsap.utils.interpolate(round, full1, p * p);
      const small = Math.min(1, Math.min(half0, half1) / PULL);
      gl.uniform2f(u.uCenter, w / 2, h / 2);
      gl.uniform2f(u.uHalf, half0, half1);
      gl.uniform4f(u.uBend, EDGE * small, BEND, PULL * small, PULL_BEND);
      gl.uniform1f(u.uRound, gsap.utils.interpolate(2, ROUND, p));
      gl.uniform1f(u.uDome, DOME * (1 - p));
      gl.uniform1f(u.uWobble, WOBBLE * Math.sin(Math.PI * p));
      gl.uniform1f(u.uPhase, gsap.ticker.time * 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ==========================================================================
  // 04 · LIFT
  // ==========================================================================
  else if (effect === "lift") {
    cardUnit = 2;
    const DURATION = 1.4;
    const STAGGER = 0.1;
    const OFF = 1.02;
    const easeFn = gsap.parseEase("power2.inOut");

    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uTones, 1);
    gl.uniform1i(u.uCard, 2);

    const { data, w, h } = computeToneGrid(img, 240);
    const smooth = gaussianBlurField(data, w, h, 6);
    const toneTex = uploadFloatField(gl, 1, { data: smooth, w, h });
    if (toneTex) extraTextures.push(toneTex);
    const sorted = smooth.slice().sort();
    gl.uniform2f(
      u.uCuts,
      sorted[Math.floor(sorted.length / 3)] ?? 0.33,
      sorted[Math.floor((sorted.length * 2) / 3)] ?? 0.66
    );

    const shifts = (p: number): [number, number, number] => {
      const vals = [0, 1, 2].map((k) => {
        const own = (t: number) =>
          easeFn(
            gsap.utils.clamp(0, 1, (t - k * STAGGER) / (1 - 2 * STAGGER))
          );
        return p <= 1 ? OFF * own(p) : -OFF * (1 - own(p - 1));
      });
      return [vals[0], vals[1], vals[2]];
    };

    const state = { p: 0 };
    let from: Side | null = null;
    let shown = false;

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (state.p <= 0.0001) return;
      const [s0, s1, s2] = shifts(state.p);
      gl.uniform3f(u.uShift, s0, s1, s2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const rest = () => {
      if (state.p >= 1.9999) state.p = 0;
      if (state.p <= 0.0001) {
        state.p = 0;
        from = null;
      }
      renderFn();
    };

    const run = (target: number) => {
      gsap.to(state, {
        p: target,
        duration: DURATION * Math.abs(target - state.p) * motion,
        ease: "none",
        overwrite: true,
        onUpdate: renderFn,
        onComplete: rest,
      });
    };

    const enter = (clientX: number, clientY: number) => {
      shown = true;
      if (!from) {
        from = locatePointer(look, clientX, clientY).side;
        const s = SWEEPS[from];
        gl.uniform3f(u.uSweep, s[0], s[1], s[2]);
      }
      run(1);
    };

    const leave = (clientX: number, clientY: number) => {
      shown = false;
      if (!from) return;
      const near =
        state.p <= 1 &&
        inwardDepth(locatePointer(look, clientX, clientY), from) <= 0.5;
      run(near ? 0 : 2);
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY);
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave(e.clientX, e.clientY);
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (shown) leave(e.clientX, e.clientY);
      else enter(e.clientX, e.clientY);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + 2, r.top + r.height / 2);
    });
    addListener("blur", () => {
      const r = look.getBoundingClientRect();
      leave(r.right - 2, r.top + r.height / 2);
    });

    cleanups.push(() => gsap.killTweensOf(state));
  }

  // ==========================================================================
  // 05 · PEEL
  // ==========================================================================
  else if (effect === "peel") {
    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    const [pr, pg, pb] = parseCssRgb(getComputedStyle(card).color);
    gl.uniform3f(u.uPaper, pr, pg, pb);
    gl.uniform1f(u.uShowThrough, 0.38);
    gl.uniform1f(u.uShadow, 0.35);

    const corner = { x: 0, y: 1 };

    const state = attachToggle({
      duration: 0.7,
      ease: "power1.inOut",
      start: (clientX, clientY) => {
        const { x, y } = locatePointer(look, clientX, clientY);
        corner.x = x < 0.5 ? 0 : 1;
        corner.y = y < 0.5 ? 1 : 0;
      },
      update: () => renderFn(),
    });

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (state.p <= 0.0001) return;
      const x = corner.x * size.width;
      const y = corner.y * size.height;
      const nx = size.width / 2 - x;
      const ny = size.height / 2 - y;
      const len = Math.max(Math.hypot(nx, ny), 1);
      gl.uniform2f(u.uCorner, x, y);
      gl.uniform2f(u.uNormal, nx / len, ny / len);
      gl.uniform1f(u.uFold, state.p * (2 * len + 2));
      gl.uniform1f(u.uShade, 0.6 * (1 - state.p));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ==========================================================================
  // 06 · MELT
  // ==========================================================================
  else if (effect === "melt") {
    const COLS = 48;
    const ROWS = 60;
    const MOLTEN = 3;
    const HEAT = 30;
    const REACH = 0.2;
    const SPREAD = 0.2;
    const SOFTEN = 15;
    const WARM: [number, number] = [0.8, 1.6];
    const COOL = 2;
    const SAG = 0.3;

    const meltTex = gl.createTexture();
    if (meltTex) extraTextures.push(meltTex);

    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    gl.uniform1i(u.uMelt, 2);
    gl.uniform1f(u.uSag, SAG);

    let heat = new Float32Array(COLS * ROWS);
    let next = new Float32Array(COLS * ROWS);
    const melted = new Float32Array(COLS * ROWS);
    const upload = new Float32Array(COLS * ROWS * 2);

    const pointer = { x: 0.5, y: 0.5 };
    let hovering = false;
    let hovered = 0;
    let ticking = false;

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      let any = false;
      for (let i = 0; i < melted.length; i++) {
        if (melted[i] > 0) {
          any = true;
          break;
        }
      }
      if (!any) return;
      for (let x = 0; x < COLS; x++) {
        let above = 0;
        for (let y = ROWS - 1; y >= 0; y--) {
          const i = y * COLS + x;
          above += (melted[i] / MOLTEN) ** 2 / ROWS;
          upload[i * 2] = melted[i];
          upload[i * 2 + 1] = above;
        }
      }
      uploadFloatField(
        gl,
        2,
        { data: upload, w: COLS, h: ROWS },
        { channels: 2, tex: meltTex }
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(deltaTime / 1000, 0.05) * Math.max(speedScale, 0.25);
      let busy = false;

      if (hovering) {
        hovered += dt;
        const warm = gsap.utils.clamp(
          0,
          1,
          (hovered - WARM[0]) / (WARM[1] - WARM[0])
        );
        const r = REACH * COLS;
        const r2 = r * r;
        const px = pointer.x * (COLS - 1);
        const py = pointer.y * (ROWS - 1);
        for (let y = 0; y < ROWS; y++) {
          const dy = y - py;
          const yDown = Math.max(y - 1, 0) * COLS;
          const yUp = Math.min(y + 1, ROWS - 1) * COLS;
          const yRow = y * COLS;
          for (let x = 0; x < COLS; x++) {
            const i = yRow + x;
            const dx = x - px;
            const left = heat[yRow + Math.max(x - 1, 0)];
            const right = heat[yRow + Math.min(x + 1, COLS - 1)];
            const down = heat[yDown + x];
            const up = heat[yUp + x];
            const nVal =
              heat[i] +
              SPREAD * (left + right + down + up - 4 * heat[i]) +
              HEAT * dt * Math.exp(-(dx * dx + dy * dy) / r2);
            next[i] = nVal;
            melted[i] = Math.min(
              MOLTEN,
              melted[i] + dt * (SOFTEN * nVal + 2.5 * MOLTEN * warm * warm)
            );
            if (melted[i] < MOLTEN) busy = true;
          }
        }
        [heat, next] = [next, heat];
      } else {
        for (let i = 0; i < melted.length; i++) {
          heat[i] *= 0.9;
          melted[i] = Math.max(0, melted[i] - COOL * dt);
          if (melted[i] > 0) busy = true;
        }
      }

      renderFn();
      if (!busy) {
        gsap.ticker.remove(tick);
        ticking = false;
      }
    };

    const run = () => {
      if (motion === 0) {
        melted.fill(hovering ? MOLTEN : 0);
        heat.fill(0);
        renderFn();
        return;
      }
      if (ticking) return;
      ticking = true;
      gsap.ticker.add(tick);
    };

    const aim = (clientX: number, clientY: number) => {
      const { x, y } = locatePointer(look, clientX, clientY);
      pointer.x = x;
      pointer.y = 1 - y;
    };

    const enter = (clientX: number, clientY: number) => {
      hovering = true;
      hovered = 0;
      aim(clientX, clientY);
      run();
    };

    const leave = () => {
      hovering = false;
      run();
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY);
    });
    addListener("pointermove", (e) => {
      if (e.pointerType !== "touch") aim(e.clientX, e.clientY);
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave();
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (hovering) leave();
      else enter(e.clientX, e.clientY);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + r.width / 2, r.top + r.height / 2);
    });
    addListener("blur", () => leave());

    cleanups.push(() => gsap.ticker.remove(tick));
  }

  // ==========================================================================
  // 07 · LIQUID
  // ==========================================================================
  else if (effect === "liquid") {
    const SIZE = 0.14;
    const TAIL_COUNT = 3;
    const STIFFNESS = 60;
    const DAMPING = 12;
    const FLICK = 900;
    const GATHER = 1.2;
    const FLOW = 0.0012;
    const FLOOD = 1.0;
    const DRAIN = 0.6;
    const floodEaseFn = gsap.parseEase("power1.inOut");

    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    gl.uniform1f(u.uGloss, 0.1);
    gl.uniform1f(u.uLens, 30);
    gl.uniform1f(u.uShadow, 0.05);
    gl.uniform2f(u.uFrost, 0, 5);

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
    const head = { x: 0, y: 0, vx: 0, vy: 0 };
    let tail: Array<{ x: number; y: number }> = [];
    let loose: Array<{ x: number; y: number; vx: number; vy: number; r: number }> = [];
    let gathered = 0;
    let hovering = false;
    let cooldown = 0;
    let flooding = false;
    let ticking = false;
    const state = { presence: 0, flood: 0 };
    const drops = new Float32Array(MAX_LIQUID_DROPS * 3);

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (state.presence <= 0.0001) return;
      const base = SIZE * size.width * Math.sqrt(0.35 + gathered);
      const cornerDist = Math.max(
        Math.hypot(head.x, head.y),
        Math.hypot(size.width - head.x, head.y),
        Math.hypot(head.x, size.height - head.y),
        Math.hypot(size.width - head.x, size.height - head.y)
      );
      const fl = floodEaseFn(state.flood);
      const r =
        gsap.utils.interpolate(base, cornerDist * 1.6 + 20, fl) *
        state.presence;
      let n = 0;
      const add = (x: number, y: number, rad: number) => {
        if (n >= MAX_LIQUID_DROPS || rad <= 0.5) return;
        drops[n * 3] = x;
        drops[n * 3 + 1] = y;
        drops[n * 3 + 2] = rad;
        n++;
      };
      add(head.x, head.y, r);
      tail.forEach((t, i) =>
        add(t.x, t.y, base * 0.72 ** (i + 1) * state.presence * (1 - fl))
      );
      loose.forEach((d) => add(d.x, d.y, d.r * state.presence));
      gl.uniform3fv(u.uDrops, drops);
      gl.uniform1i(u.uCount, n);
      gl.uniform1f(u.uSettle, fl * state.presence);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const floodIt = () => {
      flooding = true;
      gsap.to(state, {
        flood: 1,
        duration: FLOOD * motion,
        ease: "none",
      });
    };

    const tick = (_time: number, deltaTime: number) => {
      const dt = Math.min(deltaTime / 1000, 1 / 30);

      head.vx += (pointer.x - head.x) * STIFFNESS * dt;
      head.vy += (pointer.y - head.y) * STIFFNESS * dt;
      const keep = Math.exp(-DAMPING * dt);
      head.vx *= keep;
      head.vy *= keep;
      head.x += head.vx * dt;
      head.y += head.vy * dt;

      tail.forEach((t, i) => {
        const lead = i ? tail[i - 1] : head;
        const k = 1 - Math.exp(-dt / (0.035 * (i + 1)));
        t.x += (lead.x - t.x) * k;
        t.y += (lead.y - t.y) * k;
      });

      const speed = Math.hypot(pointer.vx, pointer.vy);
      pointer.vx *= Math.exp(-dt / 0.08);
      pointer.vy *= Math.exp(-dt / 0.08);
      cooldown -= dt;
      const base = SIZE * size.width * Math.sqrt(0.35 + gathered);
      if (
        hovering &&
        !flooding &&
        speed > FLICK &&
        cooldown <= 0 &&
        loose.length < MAX_LIQUID_DROPS - 1 - TAIL_COUNT
      ) {
        cooldown = 0.06;
        const angle =
          Math.atan2(pointer.vy, pointer.vx) + gsap.utils.random(-0.5, 0.5);
        loose.push({
          x: head.x + Math.cos(angle) * base * 0.6,
          y: head.y + Math.sin(angle) * base * 0.6,
          vx: pointer.vx * 0.6 + gsap.utils.random(-120, 120),
          vy: pointer.vy * 0.6 + gsap.utils.random(-120, 120),
          r: base * gsap.utils.random(0.22, 0.38),
        });
      }

      loose = loose.filter((d) => {
        d.vx += (head.x - d.x) * 26 * dt;
        d.vy += (head.y - d.y) * 26 * dt;
        const k = Math.exp(-4 * dt);
        d.vx *= k;
        d.vy *= k;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        return Math.hypot(head.x - d.x, head.y - d.y) > base * 0.35;
      });

      if (hovering && gathered < 1) {
        gathered = Math.min(
          1,
          gathered +
            dt * (GATHER + FLOW * speed) * Math.max(speedScale, 0.25)
        );
        if (gathered >= 0.85 && !flooding) floodIt();
      }

      renderFn();
      const still = Math.hypot(head.vx, head.vy) < 2 && loose.length === 0;
      const done = hovering ? state.flood >= 0.999 : state.presence <= 0.001;
      if (done && still && !gsap.isTweening(state)) {
        gsap.ticker.remove(tick);
        ticking = false;
      }
    };

    const run = () => {
      if (ticking) return;
      ticking = true;
      gsap.ticker.add(tick);
    };

    const aim = (clientX: number, clientY: number, timeStamp: number) => {
      const { x, y } = locatePointer(look, clientX, clientY);
      const px = x * size.width;
      const py = (1 - y) * size.height;
      const dt = Math.max((timeStamp - pointer.t) / 1000, 0.008);
      if (pointer.t) {
        pointer.vx = (px - pointer.x) / dt;
        pointer.vy = (py - pointer.y) / dt;
      }
      pointer.x = px;
      pointer.y = py;
      pointer.t = timeStamp;
    };

    const enter = (clientX: number, clientY: number, timeStamp: number) => {
      hovering = true;
      pointer.t = 0;
      aim(clientX, clientY, timeStamp);
      if (state.presence <= 0.001) {
        head.x = pointer.x;
        head.y = pointer.y;
        head.vx = 0;
        head.vy = 0;
        tail = Array.from({ length: TAIL_COUNT }, () => ({
          x: pointer.x,
          y: pointer.y,
        }));
        loose = [];
        gathered = 0;
        gsap.killTweensOf(state, "flood");
        state.flood = 0;
        flooding = false;
      }
      if (motion === 0) {
        state.presence = 1;
        state.flood = 1;
        flooding = true;
        renderFn();
        return;
      }
      gsap.to(state, {
        presence: 1,
        duration: 0.35 * motion,
        ease: "power2.out",
        overwrite: "auto",
      });
      run();
    };

    const leave = () => {
      hovering = false;
      if (motion === 0) {
        state.presence = 0;
        renderFn();
        return;
      }
      gsap.to(state, {
        presence: 0,
        duration: DRAIN * motion,
        ease: "power2.in",
        overwrite: "auto",
      });
      run();
    };

    addListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") enter(e.clientX, e.clientY, e.timeStamp);
    });
    addListener("pointermove", (e) => {
      if (e.pointerType === "touch" || !hovering) return;
      aim(e.clientX, e.clientY, e.timeStamp);
      if (state.flood < 1) run();
    });
    addListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") leave();
    });
    addListener("pointerup", (e) => {
      if (e.pointerType !== "touch") return;
      if (hovering) leave();
      else enter(e.clientX, e.clientY, e.timeStamp);
    });
    addListener("focus", () => {
      const r = look.getBoundingClientRect();
      enter(r.left + r.width / 2, r.top + r.height / 2, performance.now());
    });
    addListener("blur", () => leave());

    cleanups.push(() => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(state);
    });
  }

  // ==========================================================================
  // 08 · CHANNEL
  // ==========================================================================
  else if (effect === "channel") {
    gl.uniform1i(u.uPhoto, 0);
    gl.uniform1i(u.uCard, 1);
    gl.uniform2f(u.uBands, 6, 14);
    gl.uniform1f(u.uSettle, 0.3);
    gl.uniform1f(u.uGrain, 3);
    gl.uniform1f(u.uScatter, 0.25);
    gl.uniform1f(u.uPhotoShare, 0.6);

    const change = attachToggle({
      duration: 1.0,
      ease: "power1.inOut",
      update: () => renderFn(),
    });

    renderFn = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (change.p <= 0.0001) return;
      gl.uniform1f(u.uChanged, change.p);
      gl.uniform1f(u.uDeal, Math.floor(gsap.ticker.time * 4) % 97);
      gl.uniform1f(u.uFrame, Math.floor(gsap.ticker.time * 30) % 97);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ==========================================================================
  // ResizeObserver & DPR-Crisp Card Painting
  // ==========================================================================
  const syncSize = () => {
    const { width, height } = look.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    size = { width, height };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    gl.canvas.width = Math.round(width * dpr);
    gl.canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    if (u.uResolution) {
      gl.uniform2f(u.uResolution, gl.canvas.width, gl.canvas.height);
    }
    const pixelRatio = gl.canvas.width / width;
    if (u.uPixel) gl.uniform1f(u.uPixel, pixelRatio);
    if (u.uTexels) {
      gl.uniform1f(
        u.uTexels,
        (img.naturalWidth || width) / Math.max(width, 1)
      );
    }
    paintCardToCanvas(paper, card, look, pixelRatio);
    uploadTexture(gl, cardUnit, paper, { tex: cardTex });
    renderFn();
  };

  const ro = new ResizeObserver(syncSize);
  ro.observe(look);
  syncSize();
  document.fonts?.ready.then(() => {
    if (canvas.isConnected) syncSize();
  });

  cleanups.push(() => ro.disconnect());

  return () => cleanups.forEach((fn) => fn());
}

/**
 * LookbookHoverCard
 *
 * Self-contained WebGL2 + GSAP interactive editorial lookbook plate supporting all
 * 8 physical hover transitions: shadow-first, glass, reach, lift, peel, melt, liquid,
 * and channel. Respects prefers-reduced-motion, touch tap toggling, and keyboard focus.
 */
export function LookbookHoverCard({
  src = "/art/hero-02.webp",
  alt = "Limestone monolith framed by fluted optical glass",
  effect = "glass",
  label = "Plate",
  indexLabel = "02",
  caption = "Fluted Glass Monolith",
  subcaption = "Travertine & optical rib",
  cardBg,
  cardText,
  speed = 1,
  className = "",
  onActivate,
}: LookbookHoverCardProps) {
  const lookRef = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  const meta = LOOKBOOK_EFFECT_META[effect];
  const resolvedBg = cardBg ?? meta.cardBg;
  const resolvedText = cardText ?? meta.cardText;

  useEffect(() => {
    const look = lookRef.current;
    const img = imgRef.current;
    const card = cardRef.current;
    if (!look || !img || !card) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    const boot = () => {
      if (cancelled) return;
      cleanup = attachLookbookEngine(look, img, card, effect, speed);
    };

    const waitImage = async () => {
      try {
        if (!img.complete || img.naturalWidth === 0) {
          await new Promise<void>((resolve) => {
            const onDone = () => {
              img.removeEventListener("load", onDone);
              img.removeEventListener("error", onDone);
              resolve();
            };
            img.addEventListener("load", onDone);
            img.addEventListener("error", onDone);
          });
        }
        if (img.decode) await img.decode().catch(() => {});
        if (document.fonts) await document.fonts.ready.catch(() => {});
      } catch {
        // Proceed with available state
      }
      boot();
    };

    waitImage();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [effect, src, resolvedBg, resolvedText, label, indexLabel, caption, subcaption, speed]);

  return (
    <figure
      ref={lookRef}
      tabIndex={0}
      role="button"
      aria-label={`${label} ${indexLabel}: ${caption}`}
      onClick={onActivate}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onActivate?.();
        }
      }}
      style={{ containerType: "inline-size" }}
      className={`group relative aspect-[4/5] w-full overflow-hidden select-none cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={1200}
        height={1500}
        crossOrigin="anonymous"
        className="block h-full w-full object-cover"
      />
      <figcaption
        ref={cardRef}
        style={{
          backgroundColor: resolvedBg,
          color: resolvedText,
          padding: "7cqw",
          clipPath: "polygon(0 0, 0 0, 0 0)",
        }}
        className="pointer-events-none absolute inset-0 flex flex-col"
      >
        <span
          style={{ fontSize: "clamp(11px, 4.6cqw, 15px)" }}
          className="font-sans tracking-wide opacity-90"
        >
          {label}
        </span>
        <span
          style={{
            fontSize: "38cqw",
            lineHeight: 0.82,
            marginTop: "2.5cqw",
          }}
          className="font-serif font-light tabular-nums tracking-tight"
        >
          {indexLabel}
        </span>
        <span
          style={{ fontSize: "clamp(11px, 4.5cqw, 14px)", lineHeight: 1.38 }}
          className="mt-auto font-sans"
        >
          <span className="block font-medium">{caption}</span>
          {subcaption ? (
            <span className="block opacity-80">{subcaption}</span>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Interactive Specimen Viewport
 */
const ALL_EFFECTS: LookbookHoverEffect[] = [
  "shadow-first",
  "glass",
  "reach",
  "lift",
  "peel",
  "melt",
  "liquid",
  "channel",
];

export function HoverLookbookCardDemo({
  effect = "glass",
  label = "Plate",
  indexLabel = "02",
  caption = "Fluted Glass Monolith",
  subcaption = "Travertine & optical rib",
  speed = 1,
}: Partial<LookbookHoverCardProps>) {
  const [activeEffect, setActiveEffect] =
    useState<LookbookHoverEffect>(effect);

  useEffect(() => {
    setActiveEffect(effect);
  }, [effect]);

  const meta = LOOKBOOK_EFFECT_META[activeEffect];

  return (
    <div className="relative flex min-h-[600px] w-full flex-col items-center justify-center gap-6 bg-background px-6 py-8 text-foreground">
      <div className="w-full max-w-[350px]">
        <LookbookHoverCard
          src="/art/hero-02.webp"
          alt="Chiseled limestone monolith framed by fluted glass refracting spectral caustics"
          effect={activeEffect}
          label={label}
          indexLabel={meta.code || indexLabel}
          caption={caption}
          subcaption={subcaption}
          speed={speed}
        />
      </div>

      <div className="flex max-w-[680px] flex-col items-center gap-2.5 text-center">
        <div
          role="tablist"
          aria-label="Lookbook shader variations"
          className="flex flex-wrap items-center justify-center gap-1.5"
        >
          {ALL_EFFECTS.map((key) => {
            const item = LOOKBOOK_EFFECT_META[key];
            const isSelected = key === activeEffect;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                data-tab={key}
                aria-selected={isSelected}
                onClick={() => setActiveEffect(key)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight transition-colors ${
                  isSelected
                    ? "bg-foreground text-background"
                    : "bg-foreground/[0.06] text-foreground/70 hover:bg-foreground/[0.12] hover:text-foreground"
                }`}
              >
                <span className="mr-1 tabular-nums opacity-65">{item.code}</span>
                {item.name}
              </button>
            );
          })}
        </div>
        <p className="max-w-md text-xs leading-relaxed text-foreground/60">
          {meta.summary}
        </p>
      </div>
    </div>
  );
}

export default LookbookHoverCard;
