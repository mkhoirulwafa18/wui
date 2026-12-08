"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

// ============================================================================
// TYPES & CONFIGURATION
// ============================================================================

export interface TemplateGenerativeStudioProps {
  /** Studio brand name rendered in the floating pill nav, hero, and footer */
  brandName?: string;
  /** Initial light/dark polarity of the editorial canvas */
  initialColorMode?: "light" | "dark";
  /** Whether to play the burnt-copper opening curtain preloader on initial load */
  showPreloader?: boolean;
  /** Interactive WebGL2 cursor chromatic refraction strength (0 - 300) */
  shaderMouseStrength?: number;
  /** Motion archive anamorphic radial chromatic aberration radius (0 - 70) */
  showreelChromaticRadius?: number;
  /** Optional className on outer template container */
  className?: string;
}

export interface WebGLChromaticLensProps {
  src: string;
  alt: string;
  /** 0 = Radial Prism, 1 = Uniform Shift, 2 = Curled Optical Glass Edges */
  mode?: 0 | 1 | 2;
  /** Base radial/uniform aberration radius (0 = razor-sharp at rest) */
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
// WEBGL2 SHADERS (2-PASS PING-PONG CURSOR FBO + 34-TAP SPECTRAL PRISM)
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

    if (length(disp) < 0.0001) {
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
// PRIMITIVE 1: WebGLChromaticLens
// ============================================================================

export function WebGLChromaticLens({
  src,
  alt,
  mode = 0,
  radius = 0,
  size = 2,
  mouseStrength = 220,
  mouseSize = 0.52,
  definition = 0.03,
  edge = 1.6,
  falloff = 2.8,
  swirl = 2.6,
  strength = 115,
  dispersion = 0.26,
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
// PRIMITIVE 2: ScrubbedSerifStatement
// ============================================================================

export interface ScrubbedSerifStatementProps {
  eyebrow: string;
  leadSentence: string;
  revealSentence: string;
  caption?: string;
  accentColor?: string;
  className?: string;
}

export function ScrubbedSerifStatement({
  eyebrow,
  leadSentence,
  revealSentence,
  caption,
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
          { opacity: 0.15 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 80%",
              end: "bottom 52%",
              scrub: 1.1,
            },
          }
        );
      });
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className={`text-center max-w-4xl mx-auto px-6 ${className}`}>
      <p
        className="text-sm sm:text-base uppercase tracking-[0.06em] mb-6"
        style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
      >
        {eyebrow}
      </p>

      <h2
        aria-label={`${leadSentence} ${revealSentence}`}
        className="text-[clamp(2.35rem,5.1vw,4.55rem)] leading-[1.06] tracking-[-0.03em] font-normal"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        <span aria-hidden="true" className="block italic" style={{ color: accentColor }}>
          {leadSentence}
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
        <p className="mt-8 mx-auto max-w-[38ch] text-xs uppercase tracking-[0.09em] leading-[1.6] opacity-60 font-medium">
          {caption}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// PRIMITIVE 3: EditorialDiagonalHeading (Quiet Editorial Typography, Zero HUD Slop)
// ============================================================================

export interface EditorialDiagonalHeadingProps {
  topLeftTag: string;
  headline: string;
  bottomRightTag: string;
  subtitle?: string;
  leftMeta?: string;
  rightMeta?: string;
  accentColor?: string;
  className?: string;
}

export function EditorialDiagonalHeading({
  topLeftTag,
  headline,
  bottomRightTag,
  subtitle,
  leftMeta,
  rightMeta,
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
          { opacity: 0.16, yPercent: 18 },
          {
            opacity: 1,
            yPercent: 0,
            stagger: 0.045,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ref.current,
              start: "top 82%",
              end: "top 38%",
              scrub: 1,
            },
          }
        );
      });
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={`w-full px-6 md:px-10 ${className}`}>
      <div className="max-w-5xl mx-auto flex flex-col items-center">
        <div className="relative inline-flex flex-col items-center">
          <span
            className="self-start -mb-2 sm:-mb-4 -ml-2 sm:-ml-10 text-sm sm:text-lg uppercase tracking-[0.04em]"
            style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
          >
            {topLeftTag}
          </span>

          <h2
            aria-label={headline}
            className="italic uppercase font-normal text-[clamp(3.4rem,10.5vw,9rem)] leading-[0.88] tracking-[-0.045em] select-none"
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

          <span
            className="self-end -mt-1 sm:-mt-2 -mr-2 sm:-mr-10 text-sm sm:text-lg uppercase tracking-[0.04em]"
            style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
          >
            {bottomRightTag}
          </span>
        </div>
      </div>

      {(leftMeta || subtitle || rightMeta) && (
        <div className="mt-10 grid grid-cols-3 items-end gap-4 text-[11px] uppercase tracking-[0.1em] font-medium">
          <span className="opacity-55 text-left">{leftMeta}</span>
          <p className="opacity-60 text-center max-w-[36ch] mx-auto leading-[1.5]">
            {subtitle}
          </p>
          <span className="opacity-55 text-right">{rightMeta}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// WAFASTARZ STUDIO CURATED DATA (NATIVE-RESOLUTION RAZOR-SHARP ASSETS)
// ============================================================================

// Hero floating marquee thumbnails (all portrait/crisp high-res)
const HERO_MARQUEE_COLS = {
  outerLeft: [
    "/art/hero-01.webp",
    "/art/hero-02.webp",
    "/art/hero-05.webp",
    "/art/wonjyou/slide-2.jpg",
  ],
  innerLeft: [
    "/art/hero-07.webp",
    "/art/hero-04.webp",
    "/art/hero-08.webp",
    "/art/sticky-cards/card_2.jpg",
  ],
  innerRight: [
    "/art/hero-03.webp",
    "/art/sticky-cards/card_4.jpg",
    "/art/hero-01.webp",
    "/art/hero-05.webp",
  ],
  outerRight: [
    "/art/hero-08.webp",
    "/art/sticky-cards/card_1.jpg",
    "/art/hero-07.webp",
    "/art/sticky-cards/card_3.jpg",
  ],
};

// 3D RotateX Flip Pillar Cards (portrait slots paired with 1200x1500+ portrait plates)
const STUDIO_PILLARS = [
  {
    label: "Optical",
    hoverLabel: "WebGL2 Prism",
    detail: "Real-time light refraction",
    image: "/art/hero-07.webp",
    hoverImage: "/art/hero-02.webp",
    elevated: false,
  },
  {
    label: "Kinetic",
    hoverLabel: "Weighted Motion",
    detail: "Inertial scroll choreography",
    image: "/art/hero-05.webp",
    hoverImage: "/art/hero-01.webp",
    elevated: true,
  },
  {
    label: "Spatial",
    hoverLabel: "Bespoke Systems",
    detail: "Architectural web craft",
    image: "/art/hero-08.webp",
    hoverImage: "/art/hero-04.webp",
    elevated: false,
  },
];

// Asymmetric 2-col Services (4:5 portrait frames using native 1200x1500 portrait plates = 2x sharp)
const CAPABILITIES_DATA = [
  {
    title: "Optical Direction",
    subtitle: "Custom refraction shaders and real-time lighting",
    image: "/art/hero-02.webp",
    column: "left" as const,
  },
  {
    title: "Kinetic Systems",
    subtitle: "Tactile motion choreography and spring interfaces",
    image: "/art/hero-01.webp",
    column: "right" as const,
  },
  {
    title: "Digital Objects",
    subtitle: "Sculptural product launches and interactive archives",
    image: "/art/hero-05.webp",
    column: "left" as const,
  },
  {
    title: "Exhibition Film",
    subtitle: "Moving lookbooks and spatial storytelling",
    image: "/art/hero-04.webp",
    column: "right" as const,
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

// Full-bleed 16:9 widescreen exhibition slides — strictly ultra-sharp 16:9 widescreen photography!
const EXHIBITION_SLIDES = [
  {
    title: "Monolith Sanctuary",
    date: "March 2026",
    discipline: "Spatial Web Experience",
    client: "Norva Architecture",
    image: "/art/sticky-cards/card_4.jpg",
    insetImage: "/art/hero-02.webp",
    glyph: "◈",
  },
  {
    title: "Titanium & Glass",
    date: "February 2026",
    discipline: "Optical Shader Launch",
    client: "Solaris Optics",
    image: "/art/sticky-cards/card_2.jpg",
    insetImage: "/art/hero-07.webp",
    glyph: "✳",
  },
  {
    title: "Concrete Pavilion",
    date: "January 2026",
    discipline: "Architectural Archive",
    client: "Aetheria Museum",
    image: "/art/sticky-cards/card_1.jpg",
    insetImage: "/art/hero-01.webp",
    glyph: "❖",
  },
  {
    title: "Optima Cinema",
    date: "December 2025",
    discipline: "Interactive Hardware Film",
    client: "Monolith Optics",
    image: "/art/sticky-cards/card_3.jpg",
    insetImage: "/art/hero-08.webp",
    glyph: "◇",
  },
];

const VOICES_DATA = [
  {
    stat: "3.4×",
    statLabel: "Longer Session Dwell",
    outcomeLead: "Elevated our flagship launch",
    outcomeRest: "into a tactile digital landmark.",
    quoteLead: "Every interaction felt weighted",
    quoteRest: "like milled brass and optical glass.",
    author: "Arif Pratama",
    role: "Principal, Norva Arch",
    avatar: "/art/wonjyou/img-3.jpg",
    visual: "/art/hero-01.webp",
  },
  {
    stat: "58%",
    statLabel: "Faster Concept to Code",
    outcomeLead: "Unified custom shader craft",
    outcomeRest: "with clean production React code.",
    quoteLead: "Zero compromises between art",
    quoteRest: "direction and 60fps engineering.",
    author: "Yuki Sato",
    role: "Design Director, Monolith",
    avatar: "/art/wonjyou/img-7.jpg",
    visual: "/art/hero-05.webp",
  },
  {
    stat: "99.9",
    statLabel: "Performance Score",
    outcomeLead: "Delivered a moving archive",
    outcomeRest: "that stayed fluid on every screen.",
    quoteLead: "Wafastarz Studio turned",
    quoteRest: "our collection into living light.",
    author: "Sophie Keller",
    role: "Partner, Aetheria",
    avatar: "/art/wonjyou/slide-2.jpg",
    visual: "/art/hero-08.webp",
  },
];

const METHOD_STEPS = [
  {
    title: "Discovery",
    tag: "Vision",
    summary: "Align on visual codes, spatial rhythm, and audience goals.",
  },
  {
    title: "Direction",
    tag: "Architecture",
    summary: "Craft editorial typography, lighting studies, and motion specs.",
  },
  {
    title: "Engineering",
    tag: "Production",
    summary: "Build 60fps WebGL2 optics, GSAP timelines, and clean React code.",
  },
  {
    title: "Release",
    tag: "Handoff",
    summary: "Verify performance, accessibility, and modular component systems.",
  },
];

const GALLERY_STRIP = [
  { src: "/art/hero-01.webp", caption: "Möbius Study" },
  { src: "/art/hero-02.webp", caption: "Fluted Glass" },
  { src: "/art/hero-04.webp", caption: "Travertine Silk" },
  { src: "/art/hero-05.webp", caption: "Brass Oscillator" },
  { src: "/art/hero-08.webp", caption: "Titanium Spiral" },
];

// ============================================================================
// SECTION 0: StudioPreloader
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
// SECTION 1: FloatingPillNav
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
    { label: "Home", href: "#wfs-hero" },
    { label: "Capabilities", href: "#wfs-capabilities" },
    { label: "Exhibitions", href: "#wfs-exhibitions" },
    { label: "Voices", href: "#wfs-voices" },
    { label: "Method", href: "#wfs-method" },
    { label: "Contact", href: "#wfs-contact" },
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
        className={`pointer-events-auto relative w-full max-w-[356px] backdrop-blur-md shadow-2xl transition-[border-radius,background-color,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${pillBg} ${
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
              <span className="text-[10px] uppercase tracking-[0.16em] opacity-45 mb-3 font-medium">
                Navigation
              </span>

              <ul className="space-y-1.5">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="group relative block h-[34px] overflow-hidden text-[26px] uppercase leading-[34px] tracking-[-0.01em]"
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
                <a
                  href="mailto:hello@wafastarz.site"
                  className="text-[11px] uppercase tracking-[0.12em] opacity-70 hover:opacity-100 hover:text-[#C84B24] transition-colors font-medium"
                >
                  hello@wafastarz.site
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
// SECTION 2: HeroChromaticStudio (Full-Bleed 3K Editorial WebGL2 Optical Hero)
// ============================================================================

export function HeroChromaticStudio({
  brandName = "WAFASTARZ STUDIO",
  mouseStrength = 220,
}: {
  brandName?: string;
  mouseStrength?: number;
}) {
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".wfs-hero-reveal",
          { yPercent: 26, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.05,
            stagger: 0.1,
            ease: "power4.out",
            delay: 0.12,
          }
        );

        // Differential Hero Parallax: WebGL2 canvas lags gently while typography glides up
        gsap.to(".wfs-hero-lens-wrap", {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });

        gsap.to(".wfs-hero-lockup", {
          yPercent: -10,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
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
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#A46C28] text-[#F6F3EC] flex flex-col justify-end"
    >
      {/* Left Floating Vertical Marquee Strips */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:flex absolute inset-y-0 left-3 lg:left-6 z-10 gap-3 items-start overflow-hidden"
      >
        <div className="w-[92px] lg:w-[112px] flex flex-col gap-20 wfs-vmarquee-up">
          {[...HERO_MARQUEE_COLS.outerLeft, ...HERO_MARQUEE_COLS.outerLeft].map((src, i) => (
            <div key={`ol-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
        <div className="w-[78px] lg:w-[94px] flex flex-col gap-24 mt-32 wfs-vmarquee-down">
          {[...HERO_MARQUEE_COLS.innerLeft, ...HERO_MARQUEE_COLS.innerLeft].map((src, i) => (
            <div key={`il-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
      </div>

      {/* Right Floating Vertical Marquee Strips */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:flex absolute inset-y-0 right-3 lg:right-6 z-10 gap-3 items-start overflow-hidden"
      >
        <div className="w-[78px] lg:w-[94px] flex flex-col gap-24 mt-20 wfs-vmarquee-down">
          {[...HERO_MARQUEE_COLS.innerRight, ...HERO_MARQUEE_COLS.innerRight].map((src, i) => (
            <div key={`ir-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
        <div className="w-[92px] lg:w-[112px] flex flex-col gap-20 wfs-vmarquee-up">
          {[...HERO_MARQUEE_COLS.outerRight, ...HERO_MARQUEE_COLS.outerRight].map((src, i) => (
            <div key={`or-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
      </div>

      {/* Centerpiece Razor-Sharp 3K WebGL2 Chromatic Refraction Canvas (radius=0 at rest) */}
      <div className="wfs-hero-lens-wrap absolute inset-0 flex items-center justify-center">
        <WebGLChromaticLens
          src="/art/wonjyou/slide-1.jpg"
          alt={`${brandName} sculptural kinetic figure on monolith`}
          mode={0}
          radius={0}
          size={2}
          mouseStrength={mouseStrength}
          mouseSize={0.52}
          definition={0.03}
          animate={true}
          objectPosition="center 22%"
          className="w-full h-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/45 via-black/15 to-transparent"
        />
      </div>

      {/* Foreground Monumental Editorial Typography */}
      <div className="wfs-hero-lockup relative z-20 w-full px-6 pb-8 sm:pb-12 pt-36 text-center pointer-events-none">
        <p
          className="wfs-hero-reveal text-base sm:text-xl uppercase tracking-[0.06em] mb-2"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          Light &amp; Form
        </p>

        <h1
          className="wfs-hero-reveal italic uppercase font-normal text-[clamp(3.3rem,10vw,8.5rem)] leading-[0.88] tracking-[-0.04em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.22)]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">SPATIAL</span>
          <span className="block">KINETIC STUDIO</span>
        </h1>

        <p className="wfs-hero-reveal mt-5 mx-auto max-w-[38ch] text-[10px] sm:text-xs uppercase tracking-[0.11em] leading-[1.6] font-medium text-[#F6F3EC]/90">
          AN INDEPENDENT DIGITAL PRACTICE SHAPING OPTICAL INTERFACES, WEIGHTED MOTION, AND ARCHITECTURAL WEB SYSTEMS.
        </p>

        <div className="mt-6 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] font-medium text-[#F6F3EC]/75">
          <span>Optical Studies</span>
          <span className="hidden sm:inline">Move cursor across canvas</span>
          <span>Jakarta &middot; Tokyo</span>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 3: SectionWhyManifesto (Scrubbed Statement + 3D RotateX Flip Pillars)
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
          ".wfs-pillar-center",
          { y: 38 },
          {
            y: -26,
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
    <section id="wfs-thesis" ref={sectionRef} className="relative z-10 w-full py-28 sm:py-40">
      <ScrubbedSerifStatement
        eyebrow={`Why ${brandName}`}
        leadSentence="Beyond static screens."
        revealSentence="We shape optical light, weighted motion, and digital craft built to endure."
        caption="UNIFYING REAL-TIME SHADERS, INERTIAL SCROLL CHOREOGRAPHY, AND DISCIPLINED EDITORIAL DESIGN."
      />

      {/* 3 Staggered Split Cards with 3D RotateX Fold-In + Image & Title Roll-Up Swap */}
      <div className="mt-20 sm:mt-28 max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {STUDIO_PILLARS.map((pillar) => (
          <article
            key={pillar.label}
            className={`group relative grid grid-cols-2 overflow-hidden bg-[#141413] text-[#F6F3EC] shadow-xl ${
              pillar.elevated ? "wfs-pillar-center md:-mt-10" : ""
            }`}
            style={{ perspective: "900px" }}
          >
            {/* Left: Cross-fading portrait photography */}
            <div className="relative aspect-[4/5] overflow-hidden bg-neutral-900">
              <img
                src={pillar.image}
                alt={pillar.label}
                className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:opacity-0"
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

            {/* Right: 3D RotateX Burnt-Copper Fold-In + Vertical Roll-Up Title */}
            <div className="relative flex flex-col items-center justify-center p-5 text-center overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#C84B24] origin-bottom transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:rotateX(90deg)] group-hover:[transform:rotateX(0deg)]"
              />

              <div
                className="relative z-10 h-9 overflow-hidden text-xl sm:text-2xl uppercase leading-9 tracking-[0.01em]"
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

              <span className="relative z-10 mt-2 text-[10px] uppercase tracking-[0.1em] opacity-65 group-hover:opacity-100 transition-opacity">
                {pillar.detail}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 4: SectionAsymmetricServices (Offset 2-Col Editorial Portraits)
// ============================================================================

export function SectionAsymmetricServices() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const imgs = sectionRef.current?.querySelectorAll(".wfs-service-img");
        imgs?.forEach((img) => {
          gsap.fromTo(
            img,
            { scale: 1.14 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: img,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.2,
              },
            }
          );
        });
      });
    },
    { scope: sectionRef }
  );

  const leftCards = CAPABILITIES_DATA.filter((s) => s.column === "left");
  const rightCards = CAPABILITIES_DATA.filter((s) => s.column === "right");

  return (
    <section id="wfs-capabilities" ref={sectionRef} className="w-full pt-12 pb-28 sm:pb-36">
      <EditorialDiagonalHeading
        topLeftTag="Practice"
        headline="CAPABILITIES"
        bottomRightTag="Since 2025"
        leftMeta="Capabilities"
        subtitle="OPTICAL SHADERS, INTERACTIVE PRODUCT LAUNCHES, AND MOVING ARCHIVES."
        rightMeta="Disciplines"
      />

      <div className="mt-14 w-full grid grid-cols-1 md:grid-cols-2">
        <div className="flex flex-col">
          {leftCards.map((service) => (
            <article
              key={service.title}
              className="group relative w-full aspect-[4/5] overflow-hidden bg-[#141413]"
            >
              <img
                src={service.image}
                alt={service.title}
                className="wfs-service-img w-full h-full object-cover will-change-transform"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-8 text-center px-6 space-y-1.5">
                <h3
                  className="text-3xl sm:text-4xl uppercase tracking-[-0.01em] text-[#F6F3EC] transition-transform duration-500 group-hover:-translate-y-1"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {service.title}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#F6F3EC]/75 opacity-0 translate-y-2 transition-all duration-400 group-hover:opacity-100 group-hover:translate-y-0">
                  {service.subtitle}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="flex flex-col md:mt-36">
          {rightCards.map((service) => (
            <article
              key={service.title}
              className="group relative w-full aspect-[4/5] overflow-hidden bg-[#141413]"
            >
              <img
                src={service.image}
                alt={service.title}
                className="wfs-service-img w-full h-full object-cover will-change-transform"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-8 text-center px-6 space-y-1.5">
                <h3
                  className="text-3xl sm:text-4xl uppercase tracking-[-0.01em] text-[#F6F3EC] transition-transform duration-500 group-hover:-translate-y-1"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {service.title}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.1em] text-[#F6F3EC]/75 opacity-0 translate-y-2 transition-all duration-400 group-hover:opacity-100 group-hover:translate-y-0">
                  {service.subtitle}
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
// SECTION 5: SectionStackedPortfolio (Luminous 16:9 Sticky Stack — Zero Active Dimming)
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
        // Never dim or darken the active slide; gently scale covered slide ONLY as the next slide enters from below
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
      <div className="max-w-3xl mx-auto px-6 mb-24 text-center">
        <p className="text-[11px] uppercase tracking-[0.14em] opacity-55 mb-6 font-medium">
          Selected Collaborators
        </p>
        <div
          className="overflow-hidden"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
          }}
        >
          <div className="flex items-center gap-12 w-max wfs-hmarquee">
            {[...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS].map(
              (partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex items-center gap-2.5 text-sm sm:text-base font-semibold tracking-tight opacity-80 whitespace-nowrap"
                >
                  <span className="text-[#C84B24] text-lg">{partner.glyph}</span>
                  <span>{partner.name}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <EditorialDiagonalHeading
        topLeftTag="Selected"
        headline="EXHIBITIONS"
        bottomRightTag="Collection"
        leftMeta="Projects"
        subtitle="INTERACTIVE ARCHIVES AND FLAGSHIP LAUNCHES CRAFTED WITH PRECISION."
        rightMeta="Case Studies"
        className="mb-14"
      />

      <div ref={deckRef} className="relative w-full">
        {EXHIBITION_SLIDES.map((project, idx) => (
          <div
            key={project.title}
            style={{ zIndex: idx + 1 }}
            className="wfs-exhibition-slide sticky top-0 h-[92svh] sm:h-[100svh] w-full overflow-hidden"
          >
            <div className="wfs-exhibition-inner group relative w-full h-full bg-[#141413] text-[#F6F3EC] overflow-hidden will-change-transform shadow-2xl">
              <img
                src={project.image}
                alt={project.title}
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                loading="lazy"
              />
              {/* Bottom-only subtle gradient so 85% of the photograph remains 100% crisp and luminous */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
              />

              {/* Centered Emblem, Title & Hover Inset Frame */}
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
                <div className="mb-5 w-[156px] sm:w-[190px] aspect-[4/5] overflow-hidden border border-white/25 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-translate-y-1">
                  <img
                    src={project.insetImage}
                    alt={`${project.title} detail study`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <span className="text-xl text-[#F6F3EC]/90 mb-1 drop-shadow">{project.glyph}</span>
                <h3
                  className="italic text-3xl sm:text-5xl uppercase tracking-[-0.01em] drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {project.title}
                </h3>
              </div>

              {/* Clean Bottom Metadata Strip */}
              <div className="absolute inset-x-0 bottom-0 px-6 md:px-10 py-6 grid grid-cols-3 items-center text-[11px] uppercase tracking-[0.12em] font-medium">
                <span className="opacity-85">{project.date}</span>
                <span className="text-center">{project.discipline}</span>
                <span className="text-right opacity-85">{project.client}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 6: SectionPinnedReviews (Sticky 3-Col Results | Portrait Stack | Quote)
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
        topLeftTag="Partner"
        headline="VOICES"
        bottomRightTag="Outcomes"
        leftMeta="Reviews"
        subtitle="TRUSTED BY STUDIOS AND FOUNDERS FOR LASTING VISUAL QUALITY."
        rightMeta="Impact"
        className="mb-16"
      />

      <div className="max-w-[1380px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Sticky Column */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col items-center text-center py-6 lg:py-16">
          <span className="text-[11px] uppercase tracking-[0.14em] opacity-55 font-medium mb-10">
            Impact
          </span>

          <div
            className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] italic max-w-[15ch]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span className="text-[#C84B24] block">{current.outcomeLead}</span>
            <span>{current.outcomeRest}</span>
          </div>

          <div className="mt-12">
            <div
              className="text-4xl sm:text-5xl text-[#C84B24] tracking-tight"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              {current.stat}
            </div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.14em] opacity-60 font-medium">
              {current.statLabel}
            </div>
          </div>

          <div className="mt-8 flex items-center gap-2">
            {VOICES_DATA.map((item, idx) => (
              <button
                key={item.author}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View note from ${item.author}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIdx ? "w-7 bg-[#C84B24]" : "w-2 bg-current opacity-25 hover:opacity-50"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Center Scrolling Portrait Plates */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {VOICES_DATA.map((item, idx) => (
            <div
              key={item.author}
              onClick={() => setActiveIdx(idx)}
              className={`wfs-voice-plate group relative aspect-[4/5] w-full overflow-hidden bg-[#141413] cursor-pointer transition-opacity duration-500 ${
                idx === activeIdx ? "opacity-100" : "opacity-65 hover:opacity-95"
              }`}
            >
              <img
                src={item.visual}
                alt={`${item.author} study plate`}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
            </div>
          ))}
        </div>

        {/* Right Sticky Column */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col items-center text-center py-6 lg:py-16">
          <span className="text-[11px] uppercase tracking-[0.14em] opacity-55 font-medium mb-10">
            Note
          </span>

          <blockquote
            className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] italic max-w-[15ch]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span className="text-[#C84B24] block">{current.quoteLead}</span>
            <span>{current.quoteRest}</span>
          </blockquote>

          <div className="mt-12 flex flex-col items-center gap-2.5">
            <img
              src={current.avatar}
              alt={current.author}
              className="h-11 w-11 rounded-full object-cover grayscale border border-current/15"
              loading="lazy"
            />
            <div className="text-[11px] uppercase tracking-[0.12em] font-semibold">
              {current.author}
            </div>
            <div className="text-[10px] uppercase tracking-[0.12em] opacity-55">
              {current.role}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 7: SectionShowreelExpansion (3.2K Widescreen WebGL2 Pinned Expansion)
// ============================================================================

export function SectionShowreelExpansion({
  chromaticRadius = 32,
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
          {/* Native 3200x1920 widescreen plate stays razor-sharp when expanded to full viewport */}
          <WebGLChromaticLens
            src="/art/wonjyou/img-7.jpg"
            alt="Wafastarz Studio 2026 motion archive frame"
            mode={0}
            radius={chromaticRadius}
            size={1.0}
            mouseStrength={110}
            mouseSize={0.95}
            definition={0.03}
            animate={false}
            className="w-full h-full"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/15" />
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div
            className="flex items-center justify-center gap-3 sm:gap-5 italic uppercase text-[clamp(2.8rem,9.2vw,8.6rem)] leading-none tracking-[-0.04em] text-[#F6F3EC] drop-shadow-[0_6px_30px_rgba(0,0,0,0.3)]"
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
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: SectionCreativeProcess (Scrubbed Thesis + Quiet Hover-Highlight Index)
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
              start: "top 82%",
              end: "bottom 65%",
              scrub: 1,
            },
          }
        );
      });
    },
    { scope: ref }
  );

  return (
    <section id="wfs-method" ref={ref} className="w-full py-28 sm:py-40">
      <ScrubbedSerifStatement
        eyebrow="Our Method"
        leadSentence="Clarity before code."
        revealSentence="A focused four-stage studio rhythm from visual concept to release."
        caption="EACH ENGAGEMENT MOVES DELIBERATELY FROM RESEARCH TO PRODUCTION ENGINEERING."
      />

      <div className="wfs-method-table mt-20 max-w-4xl mx-auto px-6">
        {METHOD_STEPS.map((step) => (
          <div
            key={step.title}
            className="wfs-method-row group relative py-6 border-b border-current/12 grid grid-cols-1 sm:grid-cols-12 items-baseline gap-2 sm:gap-4 transition-colors duration-300 hover:border-[#C84B24]"
          >
            <span
              aria-hidden="true"
              className="hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 h-0 w-[2px] bg-[#C84B24] transition-all duration-300 group-hover:h-7"
            />
            <h3
              className="sm:col-span-3 text-2xl sm:text-[28px] uppercase text-[#C84B24] tracking-[-0.01em] transition-transform duration-300 sm:group-hover:translate-x-3"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              {step.title}
            </h3>
            <span className="sm:col-span-3 text-[11px] uppercase tracking-[0.12em] opacity-55 font-medium">
              {step.tag}
            </span>
            <p className="sm:col-span-6 sm:text-right text-[11px] sm:text-xs uppercase tracking-[0.07em] font-medium">
              {step.summary}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 9: SectionImagineCurtain (Sticky 3K Curtain Wipe + Floating Satellites)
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
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto"
        >
          <div className="wfs-satellite absolute left-[6%] top-[34%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-01.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute right-[7%] top-[22%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-05.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute left-[12%] top-[68%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-02.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="wfs-satellite absolute right-[10%] top-[62%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/hero-04.webp" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
        </div>

        <div className="relative z-10 w-[210px] sm:w-[250px] lg:w-[280px] aspect-[4/5] overflow-hidden shadow-2xl bg-[#141413]">
          <img
            src="/art/wonjyou/slide-1.jpg"
            alt="Sculptural balance study frame one"
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div
            ref={secondPlateRef}
            className="absolute inset-0"
            style={{ clipPath: "inset(100% 0% 0% 0%)" }}
          >
            <img
              src="/art/wonjyou/slide-2.jpg"
              alt="Sculptural balance study frame two"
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

        <p
          className="relative z-10 mt-5 text-xs sm:text-sm uppercase tracking-[0.08em] text-[#C84B24]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          Jakarta &middot; Tokyo &middot; Zurich
        </p>

        <h2
          className="relative z-10 mt-2 italic uppercase text-center text-[clamp(2.8rem,7vw,6.2rem)] leading-[0.88] tracking-[-0.04em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">BUILD WHAT</span>
          <span className="block">ENDURES</span>
        </h2>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 10: SectionEditorialFilmstripFooter
// ============================================================================

export function SectionEditorialFilmstripFooter({
  brandName = "WAFASTARZ STUDIO",
}: {
  brandName?: string;
}) {
  return (
    <footer id="wfs-contact" className="w-full pt-16 pb-10">
      <EditorialDiagonalHeading
        topLeftTag="Start a Project"
        headline={brandName}
        bottomRightTag="Since 2025"
        leftMeta="Contact"
        subtitle="COMMISSION AN OPTICAL FLAGSHIP, DESIGN SYSTEM, OR INTERACTIVE LAUNCH."
        rightMeta="Worldwide"
        className="mb-12"
      />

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
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#F6F3EC] font-medium">
                {tile.caption}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="w-full px-6 md:px-10 pt-14 pb-12 grid grid-cols-1 md:grid-cols-3 gap-10 items-start text-center md:text-left">
        <div className="space-y-4">
          <h3
            className="text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            Get in Touch
          </h3>
          <div className="space-y-2 text-[11px] uppercase tracking-[0.1em] opacity-75 font-medium">
            <p>Available Monday &ndash; Friday</p>
            <p>
              <a
                href="mailto:hello@wafastarz.site"
                className="inline-flex items-center gap-1 hover:text-[#C84B24] transition-colors"
              >
                <span>hello@wafastarz.site</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </p>
            <p>wafastarz.site</p>
          </div>
        </div>

        <div className="space-y-4 text-center">
          <h3
            className="text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            Navigation
          </h3>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] uppercase tracking-[0.1em] font-medium opacity-80"
          >
            <a href="#wfs-hero" className="hover:text-[#C84B24] transition-colors">
              Home
            </a>
            <a href="#wfs-capabilities" className="hover:text-[#C84B24] transition-colors">
              Capabilities
            </a>
            <a href="#wfs-exhibitions" className="hover:text-[#C84B24] transition-colors">
              Exhibitions
            </a>
            <a href="#wfs-voices" className="hover:text-[#C84B24] transition-colors">
              Voices
            </a>
            <a href="#wfs-method" className="hover:text-[#C84B24] transition-colors">
              Method
            </a>
          </nav>
        </div>

        <div className="space-y-4 md:text-right">
          <h3
            className="text-xl uppercase text-[#C84B24]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            Studio
          </h3>
          <div className="space-y-2 text-[11px] uppercase tracking-[0.1em] opacity-75 font-medium">
            <p>South Jakarta, Indonesia</p>
            <p>Shibuya Ward, Tokyo</p>
            <p>Worldwide Collaborations</p>
          </div>
        </div>
      </div>

      <div className="w-full px-6 md:px-10 pt-6 border-t border-current/12 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] uppercase tracking-[0.12em] opacity-55 font-medium">
        <span>&copy; {new Date().getFullYear()} {brandName}</span>
        <span>Crafted with WUI Motion Vault</span>
        <a href="#wfs-hero" className="hover:opacity-100 transition-opacity">
          Back to top &uarr;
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
  showreelChromaticRadius = 32,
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
        @keyframes wfs-vmarquee-up {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(0, -50%, 0); }
        }
        @keyframes wfs-vmarquee-down {
          0% { transform: translate3d(0, -50%, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes wfs-hmarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-33.333%, 0, 0); }
        }
        .wfs-vmarquee-up {
          animation: wfs-vmarquee-up 34s linear infinite;
          will-change: transform;
        }
        .wfs-vmarquee-down {
          animation: wfs-vmarquee-down 38s linear infinite;
          will-change: transform;
        }
        .wfs-hmarquee {
          animation: wfs-hmarquee 24s linear infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .wfs-vmarquee-up,
          .wfs-vmarquee-down,
          .wfs-hmarquee {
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
