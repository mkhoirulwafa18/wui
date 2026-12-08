"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Menu, Moon, Sparkles, Sun, X } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

// ============================================================================
// TYPES & CONFIGURATION
// ============================================================================

export interface TemplateGenerativeStudioProps {
  /** Studio brand name rendered in the floating pill nav, hero, and footer */
  brandName?: string;
  /** Initial light/dark polarity of the gallery canvas */
  initialColorMode?: "light" | "dark";
  /** Whether to play the burnt-copper opening curtain preloader on initial load */
  showPreloader?: boolean;
  /** Interactive WebGL2 cursor chromatic refraction strength (0 - 300) */
  shaderMouseStrength?: number;
  /** Motion archive anamorphic radial chromatic aberration radius (0 - 90) */
  showreelChromaticRadius?: number;
  /** Optional className on outer template container */
  className?: string;
}

export interface WebGLChromaticLensProps {
  src: string;
  alt: string;
  /** 0 = Radial Prism, 1 = Uniform Shift, 2 = Curled Optical Glass Edges */
  mode?: 0 | 1 | 2;
  /** Base radial/uniform aberration radius (0 = crisp at rest, 50 = anamorphic fringe) */
  radius?: number;
  /** Radial field scale (smaller = tighter center focus) */
  size?: number;
  /** Cursor Gaussian bell chromatic refraction strength */
  mouseStrength?: number;
  /** Cursor influence radius in aspect-corrected space */
  mouseSize?: number;
  /** Spectral sampling step (0.03 = ultra smooth 34-tap spectrum) */
  definition?: number;
  /** Curled glass edge warp parameters (used when mode === 2) */
  edge?: number;
  falloff?: number;
  swirl?: number;
  strength?: number;
  dispersion?: number;
  /** Subtle sinusoidal intensity breathing */
  animate?: boolean;
  /** Optional CSS object-position fallback for static poster */
  objectPosition?: string;
  className?: string;
}

// ============================================================================
// EXTRACTED WEBGL2 SHADERS (2-PASS PING-PONG CURSOR FBO + 34-TAP SPECTRUM)
// ============================================================================

const CHROMATIC_VERT_GLSL = `#version 300 es
precision highp float;

in vec2 a_position;
in vec2 a_texCoord;

out vec2 v_uv;

void main() {
    v_uv = a_texCoord;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const MOUSE_BUFFER_FRAG_GLSL = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_mouseState_buffer;
uniform float u_deltaTime;
uniform vec4 u_mousePosition;
uniform float u_mouseHover;

void main() {
    vec4 prev = texture(u_mouseState_buffer, vec2(0.5));
    vec2 target = u_mousePosition.xy;

    bool uninit = (prev == vec4(0.0));
    vec2 pos = uninit ? target : prev.xy;
    float ease = uninit ? 0.0 : prev.z;

    float r = min(u_deltaTime * 60.0, 3.0);

    if (u_mouseHover > 0.5) {
        float k = 1.0 - pow(1.0 - 0.2, r);
        pos += (target - pos) * k;
    }

    float kH = 1.0 - pow(0.85, r);
    ease += (u_mouseHover - ease) * kH;

    fragColor = vec4(pos, ease, 1.0);
}
`;

const CHROMATIC_MAIN_FRAG_GLSL = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_media;
uniform float u_mode;
uniform float u_size;
uniform float u_focusX;
uniform float u_focusY;
uniform float u_radius;
uniform float u_angle;
uniform float u_symmetry;
uniform float u_strength;
uniform float u_edge;
uniform float u_falloff;
uniform float u_swirl;
uniform float u_dispersion;
uniform float u_definition;
uniform float u_animate;
uniform float u_amount;
uniform float u_speed;
uniform float u_mouseStrength;
uniform float u_mouseSize;

uniform sampler2D u_mouseState_buffer;

uniform float u_time;
uniform vec2 u_resolution;
uniform float u_pixelRatio;

vec4 spectrum(float p) {
    return 2.6 * vec4(
        smoothstep(0.54, 0.24, p),
        smoothstep(0.38, 0.0, abs(p - 0.5)),
        smoothstep(0.47, 0.82, p),
        1.0
    );
}

vec2 coverFit(vec2 uv, vec2 res, vec2 texRes) {
    vec2 ratio = res / texRes;
    float m = max(ratio.x, ratio.y);
    uv = (uv - 0.5) * (ratio / m) + 0.5;
    return vec2(uv.x, 1.0 - uv.y);
}

vec4 sampleMedia(vec2 t) {
    vec4 s = texture(u_media, clamp(t, 0.0, 1.0));
    return vec4(s.rgb * s.a, s.a);
}

vec2 toAspect(vec2 uv, float aspect) {
    return (uv * 2.0 - 1.0) * vec2(aspect, 1.0) / max(aspect, 1.0);
}

vec2 aspectToUv(vec2 d, float aspect) {
    return d * max(aspect, 1.0) / vec2(aspect, 1.0) * 0.5;
}

vec2 rot2(vec2 v, float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c) * v;
}

float shape(float t, float f) {
    float x = max(t, 0.0) * 2.0;
    return exp(-pow(x, f));
}

void main() {
    vec2 res = u_resolution.xy / max(u_pixelRatio, 1.0);
    vec2 texRes = vec2(textureSize(u_media, 0));
    float aspect = res.x / max(res.y, 1.0);
    vec2 uv = v_uv;

    vec2 p_aspect = toAspect(uv, aspect);

    float pulse = 1.0;
    if (u_animate > 0.5) {
        pulse = 1.0 + u_amount * 0.01 * cos(u_time * u_speed);
    }

    vec2 uvW = uv;
    vec2 disp = vec2(0.0);

    if (u_mode < 1.5) {
        float rad = u_radius * pulse;
        vec2 dir;
        if (u_mode < 0.5) {
            vec2 f_aspect = toAspect(vec2(u_focusX, 1.0 - u_focusY), aspect);
            dir = (p_aspect - f_aspect) / max(u_size, 0.05);
        } else {
            float a = radians(u_angle);
            dir = vec2(cos(a), sin(a));
        }
        disp = dir * rad / 1600.0;
    } else {
        vec2 he = vec2(aspect, 1.0) / max(aspect, 1.0);
        float w = max(u_edge * min(he.x, he.y), 1e-3);
        float f = max(u_falloff, 1.0);

        float bendL = shape((p_aspect.x + he.x) / w, f);
        float bendR = shape((he.x - p_aspect.x) / w, f);
        float handR = (u_symmetry > 0.5) ? -1.0 : 1.0;

        vec2 warpA = vec2(0.0);
        warpA += rot2(vec2(bendL, 0.0), u_swirl * 0.5 * bendL);
        warpA += rot2(vec2(-bendR, 0.0), u_swirl * 0.5 * bendR * handR);

        float gmax = 1.0;
        if (f > 1.001) {
            float xs = pow((f - 1.0) / f, 1.0 / f);
            gmax = f * pow(xs, f - 1.0) * exp(-pow(xs, f));
        }

        float ampMax = 0.95 * w / (2.0 * gmax * (1.0 + u_dispersion));
        float s = (u_strength * pulse) / 120.0;
        float amp = ampMax * s / pow(1.0 + s * s * s * s, 0.25);

        vec2 warpUV = aspectToUv(warpA * amp, aspect);
        uvW = uv + warpUV;
        disp = warpUV * u_dispersion;
    }

    if (u_mouseStrength > 0.001) {
        vec4 ms = texture(u_mouseState_buffer, vec2(0.5));
        float easeH = ms.z;
        vec2 m_aspect = toAspect(ms.xy, aspect);
        vec2 relM = p_aspect - m_aspect;
        float sigma = max(u_mouseSize * 0.5, 0.02);
        float fall = exp(-dot(relM, relM) / (2.0 * sigma * sigma));
        disp += relM * fall * easeH * u_mouseStrength / 1600.0;
    }

    bool noFringe = (u_mode > 1.5) && (u_dispersion < 0.001) && (u_mouseStrength <= 0.001);
    if (noFringe) {
        fragColor = sampleMedia(coverFit(uvW, res, texRes));
        return;
    }

    float k = clamp(u_definition, 0.03, 0.2);
    vec3 color = vec3(0.0);
    vec3 wsum = vec3(0.0);
    float alphaAcc = 0.0;
    float n = 0.0;
    for (int j = 0; j < 34; j++) {
        float i = float(j) * k;
        if (i >= 1.0) break;
        vec4 s2 = sampleMedia(coverFit(uvW + disp * i, res, texRes));
        vec3 wgt = spectrum(i).rgb;
        color += s2.rgb * wgt;
        wsum += wgt;
        alphaAcc += s2.a;
        n += 1.0;
    }
    color /= max(wsum, vec3(1e-4));
    float alpha = min(alphaAcc / max(n, 1.0), 1.0);

    fragColor = vec4(clamp(color, 0.0, 1.0), alpha);
}
`;

function compileWebGLShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createWebGLProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const vs = compileWebGLShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileWebGLShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

// ============================================================================
// PRIMITIVE 1: WebGLChromaticLens (Extractable Standalone WebGL2 Primitive)
// ============================================================================

export function WebGLChromaticLens({
  src,
  alt,
  mode = 0,
  radius = 0,
  size = 2,
  mouseStrength = 220,
  mouseSize = 0.55,
  definition = 0.03,
  edge = 1.6,
  falloff = 2.8,
  swirl = 2.6,
  strength = 115,
  dispersion = 0.28,
  animate = true,
  objectPosition = "center center",
  className = "",
}: WebGLChromaticLensProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(false);

  const propsRef = useRef({
    mode,
    radius,
    size,
    mouseStrength,
    mouseSize,
    definition,
    edge,
    falloff,
    swirl,
    strength,
    dispersion,
    animate,
  });
  propsRef.current = {
    mode,
    radius,
    size,
    mouseStrength,
    mouseSize,
    definition,
    edge,
    falloff,
    swirl,
    strength,
    dispersion,
    animate,
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setWebglReady(false);
      return;
    }

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const mouseProg = createWebGLProgram(gl, CHROMATIC_VERT_GLSL, MOUSE_BUFFER_FRAG_GLSL);
    const mainProg = createWebGLProgram(gl, CHROMATIC_VERT_GLSL, CHROMATIC_MAIN_FRAG_GLSL);
    if (!mouseProg || !mainProg) {
      setWebglReady(false);
      return;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const quadData = new Float32Array([
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
      -1,  1, 0, 1,
       1, -1, 1, 0,
       1,  1, 1, 1,
    ]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

    const bindAttribs = (prog: WebGLProgram) => {
      const posLoc = gl.getAttribLocation(prog, "a_position");
      const uvLoc = gl.getAttribLocation(prog, "a_texCoord");
      if (posLoc >= 0) {
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
      }
      if (uvLoc >= 0) {
        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);
      }
    };
    bindAttribs(mainProg);
    bindAttribs(mouseProg);

    const createStateTarget = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([0, 0, 0, 0])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    };

    const pingPong = [createStateTarget(), createStateTarget()];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const mediaTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, mediaTex);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let textureLoaded = false;
    let disposed = false;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, mediaTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      textureLoaded = true;
      setWebglReady(true);
    };
    img.src = src;

    const mLoc = {
      buffer: gl.getUniformLocation(mouseProg, "u_mouseState_buffer"),
      dt: gl.getUniformLocation(mouseProg, "u_deltaTime"),
      pos: gl.getUniformLocation(mouseProg, "u_mousePosition"),
      hover: gl.getUniformLocation(mouseProg, "u_mouseHover"),
    };

    const uLoc = {
      media: gl.getUniformLocation(mainProg, "u_media"),
      mouseBuf: gl.getUniformLocation(mainProg, "u_mouseState_buffer"),
      mode: gl.getUniformLocation(mainProg, "u_mode"),
      size: gl.getUniformLocation(mainProg, "u_size"),
      focusX: gl.getUniformLocation(mainProg, "u_focusX"),
      focusY: gl.getUniformLocation(mainProg, "u_focusY"),
      radius: gl.getUniformLocation(mainProg, "u_radius"),
      angle: gl.getUniformLocation(mainProg, "u_angle"),
      symmetry: gl.getUniformLocation(mainProg, "u_symmetry"),
      strength: gl.getUniformLocation(mainProg, "u_strength"),
      edge: gl.getUniformLocation(mainProg, "u_edge"),
      falloff: gl.getUniformLocation(mainProg, "u_falloff"),
      swirl: gl.getUniformLocation(mainProg, "u_swirl"),
      dispersion: gl.getUniformLocation(mainProg, "u_dispersion"),
      definition: gl.getUniformLocation(mainProg, "u_definition"),
      animate: gl.getUniformLocation(mainProg, "u_animate"),
      amount: gl.getUniformLocation(mainProg, "u_amount"),
      speed: gl.getUniformLocation(mainProg, "u_speed"),
      mouseStrength: gl.getUniformLocation(mainProg, "u_mouseStrength"),
      mouseSize: gl.getUniformLocation(mainProg, "u_mouseSize"),
      time: gl.getUniformLocation(mainProg, "u_time"),
      resolution: gl.getUniformLocation(mainProg, "u_resolution"),
      pixelRatio: gl.getUniformLocation(mainProg, "u_pixelRatio"),
    };

    const pointer = { x: 0.5, y: 0.5, hover: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = 1.0 - (e.clientY - r.top) / r.height;
      const inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      pointer.hover = inside ? 1 : 0;
      if (inside) {
        pointer.x = Math.min(1, Math.max(0, nx));
        pointer.y = Math.min(1, Math.max(0, ny));
      }
    };
    const onPointerLeave = () => {
      pointer.hover = 0;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    wrap.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "200px" }
    );
    io.observe(wrap);

    let tabVisible = !document.hidden;
    const onVisibility = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    let rafId = 0;
    let pingIdx = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const render = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(render);
      if (!textureLoaded || !isVisible || !tabVisible) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const elapsed = (now - startTs) / 1000;
      const p = propsRef.current;

      const srcState = pingPong[pingIdx];
      const dstState = pingPong[1 - pingIdx];

      gl.bindVertexArray(vao);

      // Pass 1: Update smoothed ping-pong cursor state FBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstState.fbo);
      gl.viewport(0, 0, 1, 1);
      gl.useProgram(mouseProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcState.tex);
      gl.uniform1i(mLoc.buffer, 0);
      gl.uniform1f(mLoc.dt, dt);
      gl.uniform4f(mLoc.pos, pointer.x, pointer.y, 0, 0);
      gl.uniform1f(mLoc.hover, pointer.hover);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Pass 2: Spectral chromatic refraction + optional curled glass edge warp
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(mainProg);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mediaTex);
      gl.uniform1i(uLoc.media, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, dstState.tex);
      gl.uniform1i(uLoc.mouseBuf, 1);

      gl.uniform1f(uLoc.mode, p.mode);
      gl.uniform1f(uLoc.size, p.size);
      gl.uniform1f(uLoc.focusX, 0.5);
      gl.uniform1f(uLoc.focusY, 0.5);
      gl.uniform1f(uLoc.radius, p.radius);
      gl.uniform1f(uLoc.angle, 90);
      gl.uniform1f(uLoc.symmetry, 1);
      gl.uniform1f(uLoc.strength, p.strength);
      gl.uniform1f(uLoc.edge, p.edge);
      gl.uniform1f(uLoc.falloff, p.falloff);
      gl.uniform1f(uLoc.swirl, p.swirl);
      gl.uniform1f(uLoc.dispersion, p.dispersion);
      gl.uniform1f(uLoc.definition, p.definition);
      gl.uniform1f(uLoc.animate, p.animate ? 1 : 0);
      gl.uniform1f(uLoc.amount, 50);
      gl.uniform1f(uLoc.speed, 1);
      gl.uniform1f(uLoc.mouseStrength, p.mouseStrength);
      gl.uniform1f(uLoc.mouseSize, p.mouseSize);
      gl.uniform1f(uLoc.time, elapsed);
      gl.uniform2f(uLoc.resolution, canvas.width, canvas.height);
      gl.uniform1f(uLoc.pixelRatio, dpr);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      pingIdx = 1 - pingIdx;
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      io.disconnect();
      gl.deleteTexture(mediaTex);
      pingPong.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(mouseProg);
      gl.deleteProgram(mainProg);
    };
  }, [src]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        style={{ objectPosition }}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          webglReady ? "opacity-0" : "opacity-100"
        }`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full block transition-opacity duration-500 ${
          webglReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

// ============================================================================
// PRIMITIVE 2: ScrubbedSerifStatement (Extractable GSAP Word-Reveal Primitive)
// ============================================================================

export interface ScrubbedSerifStatementProps {
  eyebrow: string;
  leadSentence: string;
  revealSentence: string;
  caption?: string;
  align?: "left" | "center";
  accentColor?: string;
  className?: string;
}

export function ScrubbedSerifStatement({
  eyebrow,
  leadSentence,
  revealSentence,
  caption,
  align = "left",
  accentColor = "#C84B24",
  className = "",
}: ScrubbedSerifStatementProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => revealSentence.trim().split(/\s+/), [revealSentence]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const wordNodes = containerRef.current?.querySelectorAll(".wfs-scrub-word");
        if (!wordNodes?.length) return;
        gsap.fromTo(
          wordNodes,
          { opacity: 0.16 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 82%",
              end: "bottom 54%",
              scrub: 1.1,
            },
          }
        );
      });
    },
    { scope: containerRef }
  );

  const alignCls = align === "center" ? "text-center mx-auto" : "text-left";

  return (
    <div ref={containerRef} className={`max-w-4xl ${alignCls} ${className}`}>
      <p
        className="text-xs uppercase tracking-[0.16em] mb-5 font-mono font-medium"
        style={{ color: accentColor }}
      >
        {eyebrow}
      </p>

      <h2
        aria-label={`${leadSentence} ${revealSentence}`}
        className="text-[clamp(2.2rem,4.8vw,4.3rem)] leading-[1.06] tracking-[-0.03em] font-normal"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        <span aria-hidden="true" className="italic" style={{ color: accentColor }}>
          {leadSentence}{" "}
        </span>
        <span aria-hidden="true" className="inline">
          {words.map((word, idx) => (
            <React.Fragment key={`${word}-${idx}`}>
              <span className="wfs-scrub-word inline-block will-change-[opacity]">
                {word}
              </span>
              {idx < words.length - 1 ? " " : ""}
            </React.Fragment>
          ))}
        </span>
      </h2>

      {caption && (
        <p
          className={`mt-6 max-w-[46ch] text-xs uppercase tracking-[0.09em] leading-[1.65] opacity-65 font-medium ${
            align === "center" ? "mx-auto" : ""
          }`}
        >
          {caption}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// PRIMITIVE 3: EditorialDiagonalHeading (Extractable Architectural Header)
// ============================================================================

export interface EditorialDiagonalHeadingProps {
  indexTag: string;
  headline: string;
  accentNote: string;
  subtitle?: string;
  accentColor?: string;
  className?: string;
}

export function EditorialDiagonalHeading({
  indexTag,
  headline,
  accentNote,
  subtitle,
  accentColor = "#C84B24",
  className = "",
}: EditorialDiagonalHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chars = useMemo(() => Array.from(headline), [headline]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const nodes = ref.current?.querySelectorAll(".wfs-diag-char");
        if (!nodes?.length) return;
        gsap.fromTo(
          nodes,
          { opacity: 0.14, yPercent: 22 },
          {
            opacity: 1,
            yPercent: 0,
            stagger: 0.04,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ref.current,
              start: "top 84%",
              end: "top 40%",
              scrub: 1,
            },
          }
        );
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={`w-full max-w-[1400px] mx-auto px-6 md:px-10 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-current/12">
        <div className="space-y-2">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em]">
            <span style={{ color: accentColor }}>{indexTag}</span>
            <span className="opacity-35">/</span>
            <span className="opacity-65">{accentNote}</span>
          </div>
          <h2
            aria-label={headline}
            className="italic uppercase font-normal text-[clamp(3rem,8.5vw,7.5rem)] leading-[0.88] tracking-[-0.04em] select-none"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span aria-hidden="true">
              {chars.map((c, idx) => (
                <span
                  key={`${c}-${idx}`}
                  className="wfs-diag-char inline-block will-change-transform"
                >
                  {c === " " ? "\u00A0" : c}
                </span>
              ))}
            </span>
          </h2>
        </div>

        {subtitle && (
          <p className="max-w-[34ch] text-[11px] sm:text-xs uppercase tracking-[0.09em] leading-[1.6] opacity-65 font-medium md:text-right">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// WAFASTARZ STUDIO DATA (100% ORIGINAL SPATIAL OPTICS & ARCHITECTURAL CONCEPT)
// ============================================================================

const HERO_SPECIMENS = [
  { label: "01 // PRISM STUDY", image: "/art/hero-07.webp" },
  { label: "02 // MÖBIUS LOOP", image: "/art/hero-01.webp" },
  { label: "03 // BRASS PENDULUM", image: "/art/hero-05.webp" },
  { label: "04 // TITANIUM SPIRAL", image: "/art/hero-08.webp" },
  { label: "05 // SILK ARCHWAY", image: "/art/hero-04.webp" },
];

const STUDIO_PILLARS = [
  {
    index: "01",
    label: "OPTICAL",
    hoverLabel: "WEBGL2 SHADERS",
    detail: "REAL-TIME SPECTRAL REFRACTION",
    image: "/art/hero-07.webp",
    hoverImage: "/art/hero-02.webp",
  },
  {
    index: "02",
    label: "KINETIC",
    hoverLabel: "60FPS PHYSICS",
    detail: "INERTIAL SCROLL CHOREOGRAPHY",
    image: "/art/hero-05.webp",
    hoverImage: "/art/hero-01.webp",
  },
  {
    index: "03",
    label: "SPATIAL",
    hoverLabel: "BESPOKE SYSTEMS",
    detail: "ARCHITECTURAL COMPONENT CRAFT",
    image: "/art/hero-08.webp",
    hoverImage: "/art/hero-04.webp",
  },
];

const CAPABILITIES_DATA = [
  {
    index: "01",
    title: "OPTICAL SYSTEMS",
    subtitle: "CUSTOM GLSL SHADERS, REFRACTION LENSES & REAL-TIME LIGHTING",
    image: "/art/hero-07.webp",
    span: "lg:col-span-7 aspect-[16/11]",
  },
  {
    index: "02",
    title: "KINETIC OBJECTS",
    subtitle: "PHYSICAL MOTION DESIGN & TACTILE MICRO-INTERACTIONS",
    image: "/art/hero-01.webp",
    span: "lg:col-span-5 aspect-[4/5]",
  },
  {
    index: "03",
    title: "SPATIAL INTERFACES",
    subtitle: "FLAGSHIP WEB ARCHITECTURE & EDITORIAL DESIGN SYSTEMS",
    image: "/art/hero-05.webp",
    span: "lg:col-span-5 aspect-[4/5]",
  },
  {
    index: "04",
    title: "MOVING EXHIBITIONS",
    subtitle: "CINEMATIC LAUNCH EXPERIENCES & INTERACTIVE ARCHIVES",
    image: "/art/hero-04.webp",
    span: "lg:col-span-7 aspect-[16/11]",
  },
];

const PARTNER_SPECIMENS = [
  { name: "NORVA ARCH", glyph: "◇" },
  { name: "SOLARIS OPTICS", glyph: "✳" },
  { name: "KINETA LAB", glyph: "◈" },
  { name: "MONOLITH", glyph: "❖" },
  { name: "AETHERIA", glyph: "✦" },
  { name: "VELOR STUDIO", glyph: "▣" },
];

const EXHIBITION_SLIDES = [
  {
    index: "01 / 04",
    title: "MONOLITH PAVILION",
    year: "2026",
    discipline: "SPATIAL WEB EXPERIENCE",
    client: "NORVA ARCHITECTURE",
    summary: "Interactive concrete geometry archive with real-time daylight scrubbing.",
    image: "/art/sticky-cards/card_1.jpg",
    previewImage: "/art/hero-02.webp",
  },
  {
    index: "02 / 04",
    title: "TITANIUM RESONANCE",
    year: "2026",
    discipline: "OPTICAL SHADER LAUNCH",
    client: "SOLARIS ACOUSTICS",
    summary: "Anodized spectral reflections driven by cursor inertia and WebGL2 FBOs.",
    image: "/art/hero-08.webp",
    previewImage: "/art/hero-07.webp",
  },
  {
    index: "03 / 04",
    title: "GALLERY TWELVE",
    year: "2025",
    discipline: "DIGITAL EXHIBITION",
    client: "AETHERIA MUSEUM",
    summary: "Prismatic glass curation system unifying 3D physics with editorial typography.",
    image: "/art/hero-07.webp",
    previewImage: "/art/hero-01.webp",
  },
  {
    index: "04 / 04",
    title: "TRAVERTINE SILK",
    year: "2025",
    discipline: "INTERACTIVE FILM & IDENTITY",
    client: "MONOLITH MILAN",
    summary: "Cloth dynamics and architectural framing crafted for seasonal campaign release.",
    image: "/art/hero-04.webp",
    previewImage: "/art/hero-05.webp",
  },
];

const VOICES_DATA = [
  {
    stat: "3.4×",
    statLabel: "LONGER SESSION DWELL",
    outcomeLead: "Elevated our flagship launch",
    outcomeRest: "into a tactile digital landmark.",
    quoteLead: "Every interaction felt weighted",
    quoteRest: "like milled brass and optical glass.",
    author: "ARIF PRATAMA",
    role: "PRINCIPAL, NORVA ARCH",
    avatar: "/art/wonjyou/img-3.jpg",
    visual: "/art/hero-01.webp",
  },
  {
    stat: "58%",
    statLabel: "FASTER DESIGN-TO-CODE",
    outcomeLead: "Unified shader craft",
    outcomeRest: "with clean production React code.",
    quoteLead: "Zero compromises between art",
    quoteRest: "direction and 60fps engineering.",
    author: "YUKI SATO",
    role: "HEAD OF DESIGN, MONOLITH",
    avatar: "/art/wonjyou/img-7.jpg",
    visual: "/art/hero-05.webp",
  },
  {
    stat: "99.9",
    statLabel: "LIGHTHOUSE & FPS SCORE",
    outcomeLead: "Delivered an exhibition",
    outcomeRest: "that ran smoothly on every device.",
    quoteLead: "Wafastarz Studio turned",
    quoteRest: "our archive into a living sculpture.",
    author: "SOPHIE KELLER",
    role: "PARTNER, AETHERIA",
    avatar: "/art/wonjyou/slide-2.jpg",
    visual: "/art/hero-08.webp",
  },
];

const METHOD_STEPS = [
  {
    num: "01",
    title: "AUDIT",
    tag: "FOUNDATION",
    summary: "DECONSTRUCT BRAND CODES, SPATIAL GOALS & MOTION VOCABULARY.",
    deliverable: "THESIS DECK",
  },
  {
    num: "02",
    title: "ARCHITECTURE",
    tag: "SYSTEMS",
    summary: "CHOREOGRAPH LAYOUT GRIDS, TYPOGRAPHY CONTRAST & SHADER SPECS.",
    deliverable: "PROTOTYPE",
  },
  {
    num: "03",
    title: "ENGINEERING",
    tag: "PRODUCTION",
    summary: "BUILD 60FPS WEBGL2, GSAP SCROLLTRIGGERS & ACCESSIBLE REACT CODE.",
    deliverable: "LIVE BUILD",
  },
  {
    num: "04",
    title: "LAUNCH",
    tag: "HANDOFF",
    summary: "PERFORMANCE TUNING, REDUCED-MOTION QA & LONG-TERM COMPONENT KIT.",
    deliverable: "DEPLOYED",
  },
];

const GALLERY_STRIP = [
  { src: "/art/hero-01.webp", caption: "01 / MÖBIUS" },
  { src: "/art/hero-02.webp", caption: "02 / FLUTED PRISM" },
  { src: "/art/hero-04.webp", caption: "03 / TRAVERTINE SILK" },
  { src: "/art/hero-05.webp", caption: "04 / BRASS OSCILLATOR" },
  { src: "/art/hero-08.webp", caption: "05 / TITANIUM DISC" },
];

// ============================================================================
// SECTION 0: StudioPreloader (Burnt-Copper Opening Curtain)
// ============================================================================

export function StudioPreloader({
  phrase = "WAFASTARZ STUDIO",
  onComplete,
}: {
  phrase?: string;
  onComplete?: () => void;
}) {
  const curtainRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useGSAP(
    () => {
      if (typeof window !== "undefined") {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
          setDone(true);
          onComplete?.();
          return;
        }
      }

      const chars = curtainRef.current?.querySelectorAll(".wfs-pre-char");
      const tl = gsap.timeline({
        onComplete: () => {
          setDone(true);
          onComplete?.();
        },
      });

      if (chars?.length) {
        tl.fromTo(
          chars,
          { yPercent: 120, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.035,
            ease: "power4.out",
          }
        )
          .to(chars, {
            yPercent: -85,
            opacity: 0,
            duration: 0.35,
            stagger: 0.015,
            ease: "power3.in",
            delay: 0.3,
          })
          .to(
            curtainRef.current,
            {
              yPercent: -100,
              duration: 0.8,
              ease: "power4.inOut",
            },
            "-=0.12"
          );
      }
    },
    { scope: curtainRef }
  );

  if (done) return null;

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      className="fixed inset-0 z-[70] flex flex-col items-center justify-end pb-16 bg-[#C84B24] text-[#F6F3EC] pointer-events-none select-none"
    >
      <div
        className="flex items-baseline gap-[0.05em] text-2xl sm:text-4xl italic uppercase tracking-[0.03em] overflow-hidden py-2"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        {Array.from(phrase).map((ch, idx) => (
          <span key={`${ch}-${idx}`} className="wfs-pre-char inline-block">
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// SECTION 1: FloatingPillNav (Fixed Pill + Polarity Toggle + Roll-Up Menu Links)
// ============================================================================

export function FloatingPillNav({
  brandName = "WAFASTARZ STUDIO",
  colorMode,
  onToggleColorMode,
  onNavigate,
}: {
  brandName?: string;
  colorMode: "light" | "dark";
  onToggleColorMode: () => void;
  onNavigate?: (id: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { label: "INDEX", href: "#wfs-hero" },
    { label: "THESIS", href: "#wfs-thesis" },
    { label: "CAPABILITIES", href: "#wfs-capabilities" },
    { label: "EXHIBITIONS", href: "#wfs-exhibitions" },
    { label: "VOICES", href: "#wfs-voices" },
    { label: "METHOD", href: "#wfs-method" },
    { label: "INQUIRE", href: "#wfs-contact" },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMenuOpen(false);
    const id = href.replace("#", "");
    onNavigate?.(id);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const isDarkPage = colorMode === "dark";
  const pillBg = isDarkPage
    ? "bg-[#F6F3EC]/95 text-[#111110] border border-black/10"
    : "bg-[#111110]/95 text-[#F6F3EC] border border-white/10";
  const toggleBg = isDarkPage
    ? "bg-[#111110]/10 hover:bg-[#111110]/20 text-[#111110]"
    : "bg-[#F6F3EC]/12 hover:bg-[#F6F3EC]/22 text-[#F6F3EC]";

  return (
    <header className="fixed top-5 inset-x-0 z-50 w-full flex justify-center px-4 pointer-events-none">
      <div
        className={`pointer-events-auto relative w-full max-w-[360px] backdrop-blur-md shadow-2xl transition-[border-radius,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${pillBg} ${
          menuOpen ? "rounded-[28px]" : "rounded-full"
        }`}
      >
        <div className="flex items-center justify-between p-1.5 pl-2 pr-2">
          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={isDarkPage ? "Switch to light mode" : "Switch to dark mode"}
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${toggleBg}`}
          >
            {isDarkPage ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <a
            href="#wfs-hero"
            onClick={(e) => handleLinkClick(e, "#wfs-hero")}
            className="italic uppercase text-lg sm:text-[21px] tracking-[-0.02em] px-3 select-none whitespace-nowrap"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            {brandName}
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="h-10 w-10 rounded-full bg-[#C84B24] hover:bg-[#b2401c] text-[#F6F3EC] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <nav
              aria-label="Primary studio navigation"
              className="px-6 pt-5 pb-7 flex flex-col items-center text-center"
            >
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-45 mb-3">
                DIRECTORY
              </span>

              <ul className="space-y-1.5">
                {navItems.map((item) => (
                  <li key={item.href}>
                    {/* Dual-layer vertical roll-up link hover */}
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="group relative block h-[32px] overflow-hidden text-2xl leading-[32px] tracking-[-0.01em]"
                      style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                    >
                      <span className="block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="block italic text-[#C84B24] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
                      >
                        {item.label}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-5 border-t border-current/12 w-full flex flex-col items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-45">
                  DIRECT STUDIO LINE
                </span>
                <a
                  href="mailto:hello@wafastarz.site"
                  className="font-mono text-[11px] uppercase tracking-[0.1em] opacity-75 hover:opacity-100 hover:text-[#C84B24] transition-colors"
                >
                  HELLO@WAFASTARZ.SITE
                </a>
              </div>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}

// ============================================================================
// SECTION 2: HeroChromaticStudio (Re-Architected Asymmetric Split-Stage Hero)
// ============================================================================

export function HeroChromaticStudio({
  brandName = "WAFASTARZ STUDIO",
  mouseStrength = 220,
}: {
  brandName?: string;
  mouseStrength?: number;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const [lensMode, setLensMode] = useState<0 | 2>(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".wfs-hero-enter",
          { yPercent: 26, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.0,
            stagger: 0.09,
            ease: "power4.out",
            delay: 0.1,
          }
        );

        // Differential Hero Parallax: optical lens lags (0.88x) while typographic stage rises (1.08x)
        gsap.to(".wfs-hero-lens-parallax", {
          yPercent: 12,
          scale: 1.05,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.1,
          },
        });

        gsap.to(".wfs-hero-type-parallax", {
          yPercent: -10,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.1,
          },
        });
      });
    },
    { scope: heroRef }
  );

  return (
    <section
      id="wfs-hero"
      ref={heroRef}
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#111110] text-[#F6F3EC] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left 7 Columns: Architectural Editorial Stage */}
      <div className="wfs-hero-type-parallax relative z-10 lg:col-span-7 flex flex-col justify-between px-6 sm:px-10 lg:px-14 pt-28 pb-8 border-b lg:border-b-0 lg:border-r border-white/10">
        {/* Top Studio Telemetry Row */}
        <div className="wfs-hero-enter flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#F6F3EC]/60">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C84B24]" />
            <span>{brandName} // EDITION 2026</span>
          </span>
          <span>JAKARTA &bull; TOKYO &bull; ZURICH</span>
        </div>

        {/* Center Monumental Left-Aligned Display Lockup */}
        <div className="my-12 lg:my-auto py-4 space-y-6">
          <p className="wfs-hero-enter font-mono text-[11px] uppercase tracking-[0.18em] text-[#E05A2B]">
            [ 00 // SPATIAL OPTICS &amp; KINETIC INTERFACES ]
          </p>

          <h1
            className="wfs-hero-enter font-normal uppercase text-[clamp(3.3rem,7.8vw,7.4rem)] leading-[0.88] tracking-[-0.04em]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span className="block italic">SCULPTING</span>
            <span className="block">LIGHT &amp;</span>
            <span className="block italic text-[#E05A2B]">MOTION.</span>
          </h1>

          <div className="wfs-hero-enter pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-6 max-w-2xl">
            <p className="max-w-[38ch] text-xs sm:text-[13px] leading-[1.65] text-[#F6F3EC]/72">
              An independent digital practice uniting real-time WebGL2 refraction shaders, tactile GSAP physics, and architectural design systems for ambitious brands.
            </p>

            {/* Dual-layer roll-up CTA pill */}
            <a
              href="#wfs-exhibitions"
              className="group inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-[#F6F3EC] hover:bg-[#C84B24] text-[#111110] hover:text-[#F6F3EC] px-6 text-xs font-mono uppercase tracking-[0.12em] font-semibold transition-colors duration-300 active:scale-[0.97]"
            >
              <span className="relative h-4 overflow-hidden block">
                <span className="block leading-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                  EXPLORE ARCHIVE
                </span>
                <span
                  aria-hidden="true"
                  className="block leading-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
                >
                  EXPLORE ARCHIVE
                </span>
              </span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>

        {/* Bottom Horizontal Architectural Specimen Filmstrip */}
        <div className="wfs-hero-enter pt-6 border-t border-white/10">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.15em] text-[#F6F3EC]/50 mb-3">
            <span>RECENT OPTICAL STUDIES</span>
            <span>HOVER RIGHT APERTURE TO REFRACT</span>
          </div>
          <div className="overflow-hidden">
            <div className="flex items-center gap-3 w-max wfs-hmarquee-slow">
              {[...HERO_SPECIMENS, ...HERO_SPECIMENS].map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className="group relative w-[148px] h-[82px] overflow-hidden border border-white/12 bg-neutral-900 shrink-0"
                >
                  <img
                    src={spec.image}
                    alt={spec.label}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                    loading="eager"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1 font-mono text-[8px] tracking-[0.12em] text-white/85">
                    {spec.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 Columns: Full-Height Interactive WebGL2 Refracting Aperture */}
      <div className="relative lg:col-span-5 min-h-[62svh] lg:min-h-[100svh] overflow-hidden bg-[#1A1917]">
        <div className="wfs-hero-lens-parallax absolute inset-0">
          <WebGLChromaticLens
            src="/art/hero-02.webp"
            alt="Fluted optical glass and limestone architectural prism"
            mode={lensMode}
            radius={lensMode === 0 ? 12 : 0}
            size={1.6}
            mouseStrength={mouseStrength}
            mouseSize={0.55}
            definition={0.03}
            edge={1.6}
            falloff={2.6}
            swirl={2.8}
            strength={120}
            dispersion={0.32}
            animate={true}
            objectPosition="center center"
            className="w-full h-full"
          />
        </div>

        {/* Subtle top/bottom vignette for interactive HUD clarity */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/65 to-transparent"
        />

        {/* Interactive Optical Lens Mode Switcher */}
        <div className="absolute bottom-6 inset-x-6 z-20 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F3EC]">
            <Sparkles className="h-3 w-3 text-[#E05A2B]" />
            <span>WEBGL2 34-TAP PRISM</span>
          </div>

          <div className="inline-flex items-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 p-1 font-mono text-[10px] uppercase tracking-[0.12em]">
            <button
              type="button"
              onClick={() => setLensMode(0)}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                lensMode === 0
                  ? "bg-[#C84B24] text-[#F6F3EC]"
                  : "text-[#F6F3EC]/70 hover:text-white"
              }`}
            >
              RADIAL
            </button>
            <button
              type="button"
              onClick={() => setLensMode(2)}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                lensMode === 2
                  ? "bg-[#C84B24] text-[#F6F3EC]"
                  : "text-[#F6F3EC]/70 hover:text-white"
              }`}
            >
              CURLED GLASS
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 3: SectionWhyManifesto (Asymmetric Thesis + 3D RotateX Hover Flip Cards)
// ============================================================================

export function SectionWhyManifesto({
  brandName = "WAFASTARZ STUDIO",
}: {
  brandName?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".wfs-pillar-mid",
          { y: 36 },
          {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
            },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section id="wfs-thesis" ref={sectionRef} className="relative z-10 w-full py-24 sm:py-36">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-9">
            <ScrubbedSerifStatement
              eyebrow={`01 // ${brandName} THESIS`}
              leadSentence="Beyond flat templates."
              revealSentence="We engineer optical depth, tactile motion physics, and editorial web systems built to endure."
              align="left"
            />
          </div>
          <div className="lg:col-span-3 lg:text-right space-y-2 pb-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C84B24]">
              STUDIO METRIC
            </p>
            <p className="text-xs uppercase tracking-[0.08em] leading-[1.6] opacity-65 font-medium">
              EVERY PIXEL IS BACKED BY GENUINE WEBGL2 SHADERS, GSAP INERTIA &amp; ZERO-SLOP ACCESSIBILITY.
            </p>
          </div>
        </div>

        {/* 3 Interactive Split Pillar Cards with Real 3D rotateX Fold-In + Image/Title Hover Swap */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {STUDIO_PILLARS.map((pillar, idx) => (
            <article
              key={pillar.label}
              className={`group relative grid grid-cols-12 overflow-hidden bg-[#141413] text-[#F6F3EC] border border-current/10 shadow-xl ${
                idx === 1 ? "wfs-pillar-mid md:mt-10" : ""
              }`}
              style={{ perspective: "900px" }}
            >
              {/* Left 5 Cols: Cross-Fading Hover Photography */}
              <div className="col-span-5 relative aspect-[3/4] overflow-hidden bg-neutral-900">
                <img
                  src={pillar.image}
                  alt={pillar.label}
                  className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 group-hover:opacity-0"
                  loading="lazy"
                />
                <img
                  src={pillar.hoverImage}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:scale-100"
                  loading="lazy"
                />
              </div>

              {/* Right 7 Cols: 3D RotateX Copper Hover Fold-In + Roll-Up Title Swap */}
              <div className="col-span-7 relative flex flex-col justify-between p-5 sm:p-6 overflow-hidden">
                {/* 3D Fold-In Accent Plane (rotateX 90deg -> 0deg on hover) */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#C84B24] origin-bottom transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:rotateX(90deg)] group-hover:[transform:rotateX(0deg)]"
                />

                <div className="relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-65 group-hover:opacity-100">
                  <span>{pillar.index}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>

                <div className="relative z-10 my-auto py-4">
                  <div
                    className="relative h-9 overflow-hidden text-2xl sm:text-[28px] uppercase leading-9 tracking-[-0.01em]"
                    style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                  >
                    <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                      {pillar.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="block italic transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
                    >
                      {pillar.hoverLabel}
                    </span>
                  </div>
                </div>

                <p className="relative z-10 font-mono text-[9px] uppercase tracking-[0.14em] opacity-65 group-hover:opacity-100">
                  {pillar.detail}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 4: SectionAsymmetricServices (12-Column Architectural Bento Grid)
// ============================================================================

export function SectionAsymmetricServices() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const imgs = sectionRef.current?.querySelectorAll(".wfs-cap-img");
        imgs?.forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.15, yPercent: -4 },
            {
              scale: 1,
              yPercent: 4,
              ease: "none",
              scrollTrigger: {
                trigger: img,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.15,
              },
            }
          );
        });
      });
    },
    { scope: sectionRef }
  );

  return (
    <section id="wfs-capabilities" ref={sectionRef} className="w-full py-20 sm:py-28">
      <EditorialDiagonalHeading
        indexTag="02 // CAPABILITIES"
        headline="CRAFT & SYSTEMS"
        accentNote="4 DISCIPLINES"
        subtitle="CUSTOM SHADER ENGINEERING, KINETIC INTERFACES, AND SPATIAL DIGITAL ARCHIVES."
      />

      <div className="mt-14 max-w-[1400px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {CAPABILITIES_DATA.map((item) => (
          <article
            key={item.title}
            className={`group relative overflow-hidden bg-[#141413] text-[#F6F3EC] ${item.span}`}
          >
            <img
              src={item.image}
              alt={item.title}
              className="wfs-cap-img w-full h-full object-cover will-change-transform transition-transform duration-700 ease-out"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent transition-opacity duration-500 group-hover:from-black/85" />

            {/* Top Technical Bar */}
            <div className="absolute top-5 inset-x-5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em]">
              <span className="rounded-full bg-black/45 backdrop-blur-md border border-white/15 px-3 py-1">
                {item.index} // STUDIO
              </span>
              <span className="h-9 w-9 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-300 group-hover:bg-[#C84B24] group-hover:border-[#C84B24] group-hover:scale-105">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>

            {/* Bottom Title & Hover Slide-Up Description */}
            <div className="absolute inset-x-6 bottom-6 space-y-2">
              <h3
                className="italic uppercase text-3xl sm:text-4xl tracking-[-0.02em] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
                style={{ fontFamily: "var(--font-instrument-serif), serif" }}
              >
                {item.title}
              </h3>
              <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[#F6F3EC]/80 max-w-[44ch] translate-y-2 opacity-80 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100">
                {item.subtitle}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 5: SectionStackedPortfolio (FIXED Crisp Sticky Stack — Zero Active Dimming!)
// ============================================================================

export function SectionStackedPortfolio() {
  const deckRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const slides = Array.from(
          deckRef.current?.querySelectorAll(".wfs-exhibition-slide") ?? []
        );
        // CRITICAL FIX: Never darken or animate the CURRENT active slide.
        // Only apply subtle scale & rounded-edge recession to `slides[idx]`
        // when the *NEXT* slide (`slides[idx + 1]`) physically enters from the bottom!
        slides.forEach((slide, idx) => {
          const nextSlide = slides[idx + 1];
          if (!nextSlide) return;
          const inner = slide.querySelector(".wfs-exhibition-inner");
          if (!inner) return;

          gsap.fromTo(
            inner,
            { scale: 1, borderRadius: "0px" },
            {
              scale: 0.96,
              borderRadius: "24px",
              ease: "none",
              scrollTrigger: {
                trigger: nextSlide,
                start: "top bottom",
                end: "top top",
                scrub: 1,
              },
            }
          );
        });
      });
    },
    { scope: deckRef }
  );

  return (
    <section id="wfs-exhibitions" className="w-full pt-8 pb-16">
      {/* Edge-Faded Specimen Partner Marquee */}
      <div className="max-w-4xl mx-auto px-6 mb-20 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] opacity-55 mb-5">
          SPECIMEN COLLABORATORS &amp; ARCHIVE PARTNERS
        </p>
        <div
          className="overflow-hidden"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 16%, black 84%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 16%, black 84%, transparent)",
          }}
        >
          <div className="flex items-center gap-12 w-max wfs-hmarquee">
            {[...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS].map(
              (partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex items-center gap-2.5 text-sm sm:text-base font-semibold tracking-tight opacity-80 whitespace-nowrap"
                >
                  <span className="text-[#C84B24] text-base">{partner.glyph}</span>
                  <span>{partner.name}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <EditorialDiagonalHeading
        indexTag="03 // EXHIBITIONS"
        headline="SELECTED WORKS"
        accentNote="ARCHIVE 2025–2026"
        subtitle="FULL-BLEED INTERACTIVE CASE STUDIES WITH ZERO ACTIVE OVERLAY DIMMING."
        className="mb-12"
      />

      {/* Sticky 100svh Exhibition Deck — Active slide stays 100% vibrant & luminous */}
      <div ref={deckRef} className="relative w-full">
        {EXHIBITION_SLIDES.map((project, idx) => (
          <div
            key={project.title}
            style={{ zIndex: idx + 1 }}
            className="wfs-exhibition-slide sticky top-0 h-[92svh] sm:h-[100svh] w-full overflow-hidden"
          >
            <div className="wfs-exhibition-inner group relative w-full h-full bg-[#141413] text-[#F6F3EC] overflow-hidden will-change-transform shadow-2xl">
              {/* Crisp 100% Vibrant Un-dimmed Exhibition Plate */}
              <img
                src={project.image}
                alt={project.title}
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />

              {/* Localized corner scrim ONLY behind bottom-left dossier text so 85% of photograph stays untouched */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
              />

              {/* Top-Right Hover Specimen Inset Plate */}
              <div className="hidden sm:block absolute top-24 right-8 lg:right-12 w-[156px] lg:w-[190px] aspect-[4/5] overflow-hidden border border-white/25 bg-black/30 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2 group-hover:scale-[1.04]">
                <img
                  src={project.previewImage}
                  alt={`${project.title} detail plate`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-sm px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#F6F3EC]">
                  DETAIL PLATE
                </div>
              </div>

              {/* Bottom Editorial Dossier Bar */}
              <div className="absolute inset-x-0 bottom-0 px-6 md:px-10 lg:px-14 pb-8 pt-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <div className="flex items-center gap-3 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#F6F3EC]/85">
                    <span className="text-[#E05A2B] font-semibold">{project.index}</span>
                    <span>&bull;</span>
                    <span>{project.discipline}</span>
                  </div>
                  <h3
                    className="italic uppercase text-[clamp(2.4rem,5.8vw,5rem)] leading-[0.9] tracking-[-0.03em]"
                    style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                  >
                    {project.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#F6F3EC]/85 max-w-[46ch]">
                    {project.summary}
                  </p>
                </div>

                <div className="flex items-center gap-6 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#F6F3EC]/85 shrink-0">
                  <div>
                    <span className="block opacity-55 text-[9px]">CLIENT</span>
                    <span>{project.client}</span>
                  </div>
                  <div>
                    <span className="block opacity-55 text-[9px]">YEAR</span>
                    <span>{project.year}</span>
                  </div>
                  <span className="h-11 w-11 rounded-full bg-[#F6F3EC] text-[#111110] group-hover:bg-[#C84B24] group-hover:text-[#F6F3EC] flex items-center justify-center transition-colors duration-300">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 6: SectionPinnedReviews (Hairline-Framed 3-Col Pinned Voices Ledger)
// ============================================================================

export function SectionPinnedReviews() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useGSAP(
    () => {
      const cards = sectionRef.current?.querySelectorAll(".wfs-voice-plate");
      cards?.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: "top 58%",
          end: "bottom 42%",
          onEnter: () => setActiveIdx(idx),
          onEnterBack: () => setActiveIdx(idx),
        });
      });
    },
    { scope: sectionRef }
  );

  const current = VOICES_DATA[activeIdx] ?? VOICES_DATA[0];

  return (
    <section id="wfs-voices" ref={sectionRef} className="w-full py-24 sm:py-32">
      <EditorialDiagonalHeading
        indexTag="04 // VOICES"
        headline="CLIENT IMPACT"
        accentNote="MEASURED OUTCOMES"
        subtitle="PARTNERSHIPS BUILT ON OPTICAL PRECISION, PERFORMANCE, AND LASTING CRAFT."
        className="mb-14"
      />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Column: Outcome & Metric */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 border border-current/12 p-8 flex flex-col justify-between min-h-[420px]">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
            <span>MEASURED IMPACT</span>
            <span>0{activeIdx + 1} / 0{VOICES_DATA.length}</span>
          </div>

          <div className="my-8 space-y-4">
            <div
              className="text-5xl sm:text-6xl text-[#C84B24] tracking-[-0.03em]"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              {current.stat}
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
              {current.statLabel}
            </p>
            <p
              className="text-2xl sm:text-3xl italic leading-[1.15] tracking-[-0.02em] pt-2"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              <span className="text-[#C84B24]">{current.outcomeLead}</span>{" "}
              <span>{current.outcomeRest}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 pt-4 border-t border-current/10">
            {VOICES_DATA.map((item, idx) => (
              <button
                key={item.author}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  idx === activeIdx
                    ? "bg-[#C84B24] text-[#F6F3EC]"
                    : "border border-current/15 opacity-60 hover:opacity-100"
                }`}
              >
                0{idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Center Scrolling Sculpture Plates */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {VOICES_DATA.map((item, idx) => (
            <div
              key={item.author}
              onClick={() => setActiveIdx(idx)}
              className={`wfs-voice-plate group relative aspect-[4/5] w-full overflow-hidden bg-neutral-900 cursor-pointer border-2 transition-all duration-500 ${
                idx === activeIdx
                  ? "border-[#C84B24] opacity-100"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={item.visual}
                alt={`${item.author} studio artifact`}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
            </div>
          ))}
        </div>

        {/* Right Sticky Column: Quote & Real Photographic Avatar */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 border border-current/12 p-8 flex flex-col justify-between min-h-[420px]">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-60">
            PARTNER NOTE
          </span>

          <blockquote
            className="my-8 text-3xl sm:text-[36px] italic leading-[1.12] tracking-[-0.02em]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            &ldquo;<span className="text-[#C84B24]">{current.quoteLead}</span>{" "}
            <span>{current.quoteRest}</span>&rdquo;
          </blockquote>

          <div className="flex items-center gap-4 pt-5 border-t border-current/10">
            <img
              src={current.avatar}
              alt={current.author}
              className="h-12 w-12 rounded-full object-cover grayscale border border-current/20"
              loading="lazy"
            />
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] font-semibold">
                {current.author}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] opacity-55">
                {current.role}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 7: SectionShowreelExpansion (Burnt-Copper Pinned WebGL2 Scale + MOTION|ARCHIVE)
// ============================================================================

export function SectionShowreelExpansion({
  chromaticRadius = 50,
}: {
  chromaticRadius?: number;
}) {
  const wrapRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const leftWordRef = useRef<HTMLSpanElement>(null);
  const rightWordRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });

        tl.fromTo(mediaRef.current, { scale: 0.42 }, { scale: 1, ease: "none" }, 0)
          .fromTo(leftWordRef.current, { xPercent: -55 }, { xPercent: 0, ease: "none" }, 0)
          .fromTo(rightWordRef.current, { xPercent: 55 }, { xPercent: 0, ease: "none" }, 0);
      });
    },
    { scope: wrapRef }
  );

  return (
    <section
      ref={wrapRef}
      aria-label="Motion Archive"
      className="relative w-full h-[220svh] bg-[#C84B24] text-[#F6F3EC]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center justify-center">
        <div
          ref={mediaRef}
          className="w-full h-full will-change-transform origin-center overflow-hidden shadow-2xl"
        >
          <WebGLChromaticLens
            src="/art/hero-07.webp"
            alt="Wafastarz Studio optical crystal prism motion archive"
            mode={0}
            radius={chromaticRadius}
            size={0.85}
            mouseStrength={110}
            mouseSize={1.0}
            definition={0.03}
            animate={false}
            className="w-full h-full"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/20" />
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div
            className="flex items-center justify-center gap-3 sm:gap-5 italic uppercase text-[clamp(2.6rem,8.8vw,8.2rem)] leading-none tracking-[-0.04em] text-[#F6F3EC] drop-shadow-[0_6px_30px_rgba(0,0,0,0.35)]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span ref={leftWordRef} className="inline-block will-change-transform">
              MOTION
            </span>
            <span ref={rightWordRef} className="inline-block will-change-transform">
              ARCHIVE
            </span>
          </div>
        </div>

        <span className="pointer-events-none absolute bottom-6 left-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F6F3EC]/85">
          05 // OPTICAL REEL 2026
        </span>
        <span className="pointer-events-none absolute bottom-6 right-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#F6F3EC]/85">
          SCROLL TO EXPAND
        </span>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: SectionCreativeProcess (Scrubbed Thesis + Interactive 4-Row Cadence)
// ============================================================================

export function SectionCreativeProcess() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rows = ref.current?.querySelectorAll(".wfs-method-row");
        if (!rows?.length) return;
        gsap.fromTo(
          rows,
          { opacity: 0.14, y: 24 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ref.current?.querySelector(".wfs-method-table"),
              start: "top 84%",
              end: "bottom 66%",
              scrub: 1,
            },
          }
        );
      });
    },
    { scope: ref }
  );

  return (
    <section id="wfs-method" ref={ref} className="w-full py-28 sm:py-36">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10">
        <ScrubbedSerifStatement
          eyebrow="06 // STUDIO METHOD"
          leadSentence="Architecture before pixels."
          revealSentence="Every engagement follows a disciplined four-stage cadence from optical thesis to shipped code."
          align="left"
        />

        <div className="wfs-method-table mt-16 border-t border-current/15">
          {METHOD_STEPS.map((step) => (
            <div
              key={step.title}
              className="wfs-method-row group relative py-7 border-b border-current/12 grid grid-cols-1 md:grid-cols-12 items-baseline gap-3 md:gap-4 transition-colors duration-300 hover:border-[#C84B24]"
            >
              {/* Animated hover left copper bar */}
              <span
                aria-hidden="true"
                className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[3px] bg-[#C84B24] transition-all duration-300 group-hover:h-8"
              />

              <div className="md:col-span-4 flex items-baseline gap-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:group-hover:translate-x-4">
                <span className="font-mono text-[11px] opacity-45">{step.num}</span>
                <h3
                  className="italic text-2xl sm:text-3xl uppercase text-[#C84B24] tracking-[-0.01em]"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {step.title}
                </h3>
              </div>

              <span className="md:col-span-2 font-mono text-[10px] uppercase tracking-[0.16em] opacity-55">
                {step.tag}
              </span>

              <p className="md:col-span-4 text-[11px] sm:text-xs uppercase tracking-[0.07em] font-medium opacity-85">
                {step.summary}
              </p>

              <div className="md:col-span-2 md:text-right">
                <span className="inline-block font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border border-current/15 transition-colors duration-300 group-hover:border-[#C84B24] group-hover:bg-[#C84B24] group-hover:text-[#F6F3EC]">
                  {step.deliverable}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 9: SectionImagineCurtain (Sticky Optical Wipe + Parallax Satellites)
// ============================================================================

export function SectionImagineCurtain() {
  const wrapRef = useRef<HTMLElement>(null);
  const copperWipeRef = useRef<HTMLDivElement>(null);
  const secondPlateRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });

        tl.fromTo(
          copperWipeRef.current,
          { yPercent: 105 },
          { yPercent: -105, duration: 1, ease: "power2.inOut" },
          0.1
        ).fromTo(
          secondPlateRef.current,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.65, ease: "power2.inOut" },
          0.26
        );

        const satellites = wrapRef.current?.querySelectorAll(".wfs-satellite");
        satellites?.forEach((sat, idx) => {
          gsap.fromTo(
            sat,
            { yPercent: 85 + idx * 30 },
            {
              yPercent: -135 - idx * 20,
              ease: "none",
              scrollTrigger: {
                trigger: wrapRef.current,
                start: "top bottom",
                end: "bottom top",
                scrub: 1,
              },
            }
          );
        });
      });
    },
    { scope: wrapRef }
  );

  return (
    <section ref={wrapRef} className="relative w-full h-[200svh]">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center px-6">
        {/* Floating Parallax Architectural Specimens */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto"
        >
          <div className="wfs-satellite absolute left-[5%] top-[34%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-01.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute right-[6%] top-[22%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-05.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute left-[11%] top-[68%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-03.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute right-[9%] top-[62%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-04.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
        </div>

        {/* Center Monolith Frame with Burnt-Copper Vertical Curtain Wipe */}
        <div className="relative z-10 w-[210px] sm:w-[250px] lg:w-[280px] aspect-[4/5] overflow-hidden shadow-2xl bg-neutral-900">
          <img
            src="/art/hero-02.webp"
            alt="Fluted glass architectural study"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div
            ref={secondPlateRef}
            className="absolute inset-0"
            style={{ clipPath: "inset(100% 0% 0% 0%)" }}
          >
            <img
              src="/art/hero-08.webp"
              alt="Anodized titanium spiral sculpture"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div
            ref={copperWipeRef}
            aria-hidden="true"
            className="absolute inset-0 bg-[#C84B24] will-change-transform"
          />
        </div>

        <p className="relative z-10 mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84B24]">
          JAKARTA &bull; TOKYO &bull; ZURICH
        </p>

        <h2
          className="relative z-10 mt-2 italic uppercase text-center text-[clamp(2.8rem,7vw,6.2rem)] leading-[0.88] tracking-[-0.04em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">BUILD WHAT</span>
          <span className="block">ENDURES.</span>
        </h2>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 10: SectionEditorialFilmstripFooter (5-Panel Strip + Wafastarz Footer)
// ============================================================================

export function SectionEditorialFilmstripFooter({
  brandName = "WAFASTARZ STUDIO",
}: {
  brandName?: string;
}) {
  return (
    <footer id="wfs-contact" className="w-full pt-16 pb-10">
      <EditorialDiagonalHeading
        indexTag="07 // INQUIRE"
        headline={brandName}
        accentNote="OPEN FOR Q2–Q3"
        subtitle="COMMISSION AN OPTICAL FLAGSHIP, DESIGN SYSTEM, OR INTERACTIVE LAUNCH."
        className="mb-12"
      />

      {/* Full-Bleed 5-Panel Sculptural Gallery Strip with Hover Zoom & Label Reveal */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {GALLERY_STRIP.map((tile) => (
          <div
            key={tile.caption}
            className="group relative aspect-square sm:aspect-[5/4] overflow-hidden bg-[#141413]"
          >
            <img
              src={tile.src}
              alt={tile.caption}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
              loading="lazy"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 to-transparent opacity-0 translate-y-2 transition-all duration-400 group-hover:opacity-100 group-hover:translate-y-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6F3EC]">
                {tile.caption}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 3-Column Architectural Footer */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-14 pb-12 grid grid-cols-1 md:grid-cols-3 gap-10 items-start text-center md:text-left">
        <div className="space-y-4">
          <h3
            className="italic text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            COMMISSION A PROJECT
          </h3>
          <div className="space-y-2 font-mono text-[11px] uppercase tracking-[0.12em] opacity-75">
            <p>MONDAY &ndash; FRIDAY // GMT+7</p>
            <p>
              <a
                href="mailto:hello@wafastarz.site"
                className="inline-flex items-center gap-1 hover:text-[#C84B24] transition-colors"
              >
                <span>HELLO@WAFASTARZ.SITE</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </p>
            <p>WAFASTARZ.SITE</p>
          </div>
        </div>

        <div className="space-y-4 text-center">
          <h3
            className="italic text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            DIRECTORY
          </h3>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-[0.12em] opacity-80"
          >
            <a href="#wfs-hero" className="hover:text-[#C84B24] transition-colors">
              INDEX
            </a>
            <a href="#wfs-capabilities" className="hover:text-[#C84B24] transition-colors">
              CAPABILITIES
            </a>
            <a href="#wfs-exhibitions" className="hover:text-[#C84B24] transition-colors">
              EXHIBITIONS
            </a>
            <a href="#wfs-voices" className="hover:text-[#C84B24] transition-colors">
              VOICES
            </a>
            <a href="#wfs-method" className="hover:text-[#C84B24] transition-colors">
              METHOD
            </a>
          </nav>
        </div>

        <div className="space-y-4 md:text-right">
          <h3
            className="italic text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            PRACTICE
          </h3>
          <div className="space-y-2 font-mono text-[11px] uppercase tracking-[0.12em] opacity-75">
            <p>SOUTH JAKARTA, INDONESIA</p>
            <p>SHIBUYA WARD, TOKYO</p>
            <p>WORLDWIDE COLLABORATIONS</p>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 pt-6 border-t border-current/12 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.14em] opacity-55">
        <span>&copy; {new Date().getFullYear()} {brandName}</span>
        <span>ENGINEERED WITH WUI MOTION VAULT</span>
        <a href="#wfs-hero" className="hover:opacity-100 transition-opacity">
          RETURN TO TOP &uarr;
        </a>
      </div>
    </footer>
  );
}

// ============================================================================
// MAIN FULL-PAGE TEMPLATE COMPOSITION
// ============================================================================

export function TemplateGenerativeStudio({
  brandName = "WAFASTARZ STUDIO",
  initialColorMode = "light",
  showPreloader = false,
  shaderMouseStrength = 220,
  showreelChromaticRadius = 50,
  className = "",
}: TemplateGenerativeStudioProps) {
  const [colorMode, setColorMode] = useState<"light" | "dark">(initialColorMode);
  const [manualToggle, setManualToggle] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setColorMode(initialColorMode);
    setManualToggle(false);
  }, [initialColorMode]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);
    return () => window.clearTimeout(timer);
  }, []);

  const toggleColorMode = useCallback(() => {
    setManualToggle(true);
    setColorMode((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const isDark = colorMode === "dark";

  return (
    <div
      ref={rootRef}
      data-wfs-manual={manualToggle ? "true" : "false"}
      className={`wfs-template-root relative min-h-screen w-full transition-colors duration-500 selection:bg-[#C84B24] selection:text-[#F6F3EC] ${
        isDark ? "bg-[#0D0D0C] text-[#F6F3EC]" : "bg-[#F6F3EC] text-[#111110]"
      } ${className}`}
    >
      <style>{`
        [data-wui-theme]:not([data-wui-theme="original"]) .wfs-template-root[data-wfs-manual="false"] {
          background-color: var(--background);
          color: var(--foreground);
        }
        @keyframes wfs-hmarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-33.333%, 0, 0); }
        }
        @keyframes wfs-hmarquee-half {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
        .wfs-hmarquee {
          animation: wfs-hmarquee 24s linear infinite;
          will-change: transform;
        }
        .wfs-hmarquee-slow {
          animation: wfs-hmarquee-half 28s linear infinite;
          will-change: transform;
        }
        .wfs-hmarquee-slow:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .wfs-hmarquee,
          .wfs-hmarquee-slow {
            animation: none;
          }
        }
      `}</style>

      {showPreloader && <StudioPreloader phrase={brandName} />}

      <FloatingPillNav
        brandName={brandName}
        colorMode={colorMode}
        onToggleColorMode={toggleColorMode}
      />

      <main className="relative w-full">
        <HeroChromaticStudio
          brandName={brandName}
          mouseStrength={shaderMouseStrength}
        />
        <SectionWhyManifesto brandName={brandName} />
        <SectionAsymmetricServices />
        <SectionStackedPortfolio />
        <SectionPinnedReviews />
        <SectionShowreelExpansion chromaticRadius={showreelChromaticRadius} />
        <SectionCreativeProcess />
        <SectionImagineCurtain />
      </main>

      <SectionEditorialFilmstripFooter brandName={brandName} />
    </div>
  );
}

export default TemplateGenerativeStudio;
