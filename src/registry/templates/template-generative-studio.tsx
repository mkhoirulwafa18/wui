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
  /** Whether to play the signal-red opening curtain preloader on initial load */
  showPreloader?: boolean;
  /** Interactive WebGL2 cursor chromatic aberration strength (0 - 300) */
  shaderMouseStrength?: number;
  /** Showreel anamorphic radial chromatic aberration radius (0 - 90) */
  showreelChromaticRadius?: number;
  /** Optional className on outer template container */
  className?: string;
}

export interface WebGLChromaticLensProps {
  src: string;
  alt: string;
  /** 0 = Radial, 1 = Uniform, 2 = Curled Glass Edges */
  mode?: 0 | 1 | 2;
  /** Base radial/uniform aberration radius (0 = clean at rest, 50 = strong anamorphic fringe) */
  radius?: number;
  /** Radial field scale (smaller = tighter center focus) */
  size?: number;
  /** Cursor Gaussian bell chromatic strength */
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
  mouseStrength = 200,
  mouseSize = 0.52,
  definition = 0.03,
  edge = 2,
  falloff = 3,
  swirl = 3,
  strength = 120,
  dispersion = 0.2,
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

    // Full-screen quad VAO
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

    // Ping-pong 1x1 FBO for FPS-normalized cursor chasing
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

    // Media texture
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

    // Cache uniform locations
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

    // Pointer tracking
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

    // Resize observer with capped DPR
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

    // Visibility & offscreen gating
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

      // Pass 1: Update smoothed cursor FBO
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

      // Pass 2: Main spectral chromatic aberration pass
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
      {/* Static poster fallback — instant first frame & reduced-motion fallback */}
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
  accentColor?: string;
  className?: string;
}

export function ScrubbedSerifStatement({
  eyebrow,
  leadSentence,
  revealSentence,
  caption,
  accentColor = "#E9281F",
  className = "",
}: ScrubbedSerifStatementProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = useMemo(() => revealSentence.trim().split(/\s+/), [revealSentence]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const wordNodes = containerRef.current?.querySelectorAll(".kova-scrub-word");
        if (!wordNodes?.length) return;
        gsap.fromTo(
          wordNodes,
          { opacity: 0.14 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 78%",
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
        className="text-xs sm:text-sm uppercase tracking-[0.06em] mb-6"
        style={{ fontFamily: "var(--font-instrument-serif), serif", color: accentColor }}
      >
        {eyebrow}
      </p>

      <h2
        aria-label={`${leadSentence} ${revealSentence}`}
        className="text-[clamp(2.35rem,5.2vw,4.65rem)] leading-[1.06] tracking-[-0.03em] font-normal"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        <span aria-hidden="true" className="block" style={{ color: accentColor }}>
          {leadSentence}
        </span>
        <span aria-hidden="true" className="inline">
          {words.map((word, idx) => (
            <React.Fragment key={`${word}-${idx}`}>
              <span className="kova-scrub-word inline-block will-change-[opacity]">
                {word}
              </span>
              {idx < words.length - 1 ? " " : ""}
            </React.Fragment>
          ))}
        </span>
      </h2>

      {caption && (
        <p className="mt-8 mx-auto max-w-[34ch] text-[11px] sm:text-xs uppercase tracking-[0.08em] leading-[1.6] opacity-60 font-medium">
          {caption}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// PRIMITIVE 3: EditorialDiagonalHeading (Extractable 3-Part Staggered Header)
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
  accentColor = "#E9281F",
  className = "",
}: EditorialDiagonalHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chars = useMemo(() => Array.from(headline), [headline]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const nodes = ref.current?.querySelectorAll(".kova-diag-char");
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
            className="italic uppercase font-normal text-[clamp(3.6rem,11vw,9.2rem)] leading-[0.88] tracking-[-0.045em] select-none"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span aria-hidden="true">
              {chars.map((c, idx) => (
                <span
                  key={`${c}-${idx}`}
                  className="kova-diag-char inline-block will-change-transform"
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
        <div className="mt-10 grid grid-cols-3 items-end gap-4 text-[10px] sm:text-[11px] uppercase tracking-[0.1em] font-medium">
          <span className="opacity-65 text-left">{leftMeta}</span>
          <p className="opacity-65 text-center max-w-[34ch] mx-auto leading-[1.5]">
            {subtitle}
          </p>
          <span className="opacity-65 text-right">{rightMeta}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// EDITORIAL DATA (100% ORIGINAL STAGE 2 IDENTITY: KOVA STUDIO)
// ============================================================================

const HERO_MARQUEE_COLS = {
  outerLeft: [
    "/art/wonjyou/img-3.jpg",
    "/art/wonjyou/img-1.jpg",
    "/art/henri/img14.jpg",
    "/art/sticky-cards/card_1.jpg",
  ],
  innerLeft: [
    "/art/wonjyou/img-5.jpg",
    "/art/wonjyou/img-7.jpg",
    "/art/henri/img10.jpg",
    "/art/wonjyou/img-11.jpg",
  ],
  innerRight: [
    "/art/henri/img3.jpg",
    "/art/wonjyou/img-8.jpg",
    "/art/sticky-cards/card_3.jpg",
    "/art/henri/img12.jpg",
  ],
  outerRight: [
    "/art/kova/editorial-crimson.jpg",
    "/art/wonjyou/img-10.jpg",
    "/art/kova/showreel-coupe.jpg",
    "/art/wonjyou/img-12.jpg",
  ],
};

const WHY_PILLARS = [
  { label: "FASTER", image: "/art/henri/img3.jpg", offset: false },
  { label: "HUMAN", image: "/art/kova/editorial-crimson.jpg", offset: true },
  { label: "BRAND ASSET", image: "/art/wonjyou/img-7.jpg", offset: false },
];

const SERVICES_DATA = [
  {
    title: "FASHION CAMPAIGNS",
    tag: "01 / EDITORIAL",
    image: "/art/kova/editorial-crimson.jpg",
    column: "left" as const,
  },
  {
    title: "SOCIAL SYSTEMS",
    tag: "02 / VELOCITY",
    image: "/art/wonjyou/img-3.jpg",
    column: "right" as const,
  },
  {
    title: "PRODUCT VISUALS",
    tag: "03 / OBJECTS",
    image: "/art/wonjyou/img-1.jpg",
    column: "left" as const,
  },
  {
    title: "AI MOTION & FILM",
    tag: "04 / CINEMA",
    image: "/art/wonjyou/img-5.jpg",
    column: "right" as const,
  },
];

const PARTNER_SPECIMENS = [
  { name: "NORVA LAB", glyph: "◇" },
  { name: "AETHERIA", glyph: "✳" },
  { name: "KINETA", glyph: "◈" },
  { name: "SOLUM CO.", glyph: "❖" },
  { name: "VELOR STUDIO", glyph: "✦" },
  { name: "MONOLITH", glyph: "▣" },
];

const PORTFOLIO_SLIDES = [
  {
    title: "SOLARIS ATELIER",
    date: "MAR 14, 2026",
    discipline: "SHORT FORM FILMS",
    client: "SOLARIS MILAN",
    image: "/art/kova/showreel-coupe.jpg",
    reelImage: "/art/wonjyou/img-3.jpg",
    glyph: "◈",
  },
  {
    title: "VERMILION HOUSE",
    date: "FEB 09, 2026",
    discipline: "CAMPAIGN DIRECTION",
    client: "VERMILION KYOTO",
    image: "/art/kova/editorial-crimson.jpg",
    reelImage: "/art/wonjyou/img-1.jpg",
    glyph: "✳",
  },
  {
    title: "ATELIER NORVA",
    date: "JAN 22, 2026",
    discipline: "SPATIAL LOOKBOOK",
    client: "NORVA ZURICH",
    image: "/art/wonjyou/img-5.jpg",
    reelImage: "/art/sticky-cards/card_2.jpg",
    glyph: "❖",
  },
  {
    title: "MONOLITH ARCHIVE",
    date: "DEC 18, 2025",
    discipline: "GENERATIVE IDENTITY",
    client: "MONOLITH SEOUL",
    image: "/art/wonjyou/img-8.jpg",
    reelImage: "/art/henri/img14.jpg",
    glyph: "◇",
  },
];

const REVIEWS_DATA = [
  {
    resultHighlight: "Delivered 120+",
    resultRest: "campaign assets in record time.",
    stat: "3X",
    statLabel: "FASTER LAUNCH",
    quoteHighlight: "Remarkable visual craft",
    quoteRest: "delivered with cinematic consistency.",
    author: "CLARA VANDERBILT",
    role: "CREATIVE DIRECTOR, NORVA",
    avatar: "/art/wonjyou/img-7.jpg",
    visual: "/art/kova/editorial-crimson.jpg",
  },
  {
    resultHighlight: "Reduced 60%",
    resultRest: "studio production overhead overall.",
    stat: "60%",
    statLabel: "FASTER PRODUCTION",
    quoteHighlight: "Every single frame",
    quoteRest: "felt art-directed on medium format.",
    author: "KENJI TAKAHASHI",
    role: "BRAND LEAD, VERMILION",
    avatar: "/art/wonjyou/img-3.jpg",
    visual: "/art/kova/hero-portrait.jpg",
  },
  {
    resultHighlight: "Scaled 4.2X",
    resultRest: "seasonal visual output globally.",
    stat: "4.2X",
    statLabel: "CAMPAIGN REACH",
    quoteHighlight: "Our flagship lookbook",
    quoteRest: "went from brief to launch in six days.",
    author: "ELENA ROSTOVA",
    role: "VP BRAND, SOLARIS",
    avatar: "/art/kova/hero-portrait.jpg",
    visual: "/art/wonjyou/img-5.jpg",
  },
];

const PROCESS_STEPS = [
  {
    title: "DISCOVERY",
    tag: "VISION",
    summary: "ALIGN ON BRAND CODES, MOOD, AND CAMPAIGN GOALS.",
  },
  {
    title: "DIRECTION",
    tag: "STRATEGY",
    summary: "CRAFT ART DIRECTION, LIGHTING BIBLE, AND VISUAL SYSTEMS.",
  },
  {
    title: "CREATION",
    tag: "PRODUCTION",
    summary: "HYBRID HUMAN ART DIRECTION + GENERATIVE VISUAL CRAFT.",
  },
  {
    title: "HANDOFF",
    tag: "DELIVERY",
    summary: "COLOR-GRADED STILLS AND MOTION FOR EVERY CHANNEL.",
  },
];

const FILMSTRIP_IMAGES = [
  "/art/kova/editorial-crimson.jpg",
  "/art/henri/img4.jpg",
  "/art/kova/hero-portrait.jpg",
  "/art/wonjyou/img-8.jpg",
  "/art/kova/showreel-coupe.jpg",
];

// ============================================================================
// SECTION 0: StudioPreloader (Signal Vermilion Opening Curtain)
// ============================================================================

export function StudioPreloader({
  phrase = "HUMAN X AI",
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

      const chars = curtainRef.current?.querySelectorAll(".kova-pre-char");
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
            duration: 0.55,
            stagger: 0.045,
            ease: "power4.out",
          }
        )
          .to(chars, {
            yPercent: -80,
            opacity: 0,
            duration: 0.35,
            stagger: 0.02,
            ease: "power3.in",
            delay: 0.35,
          })
          .to(
            curtainRef.current,
            {
              yPercent: -100,
              duration: 0.85,
              ease: "power4.inOut",
            },
            "-=0.15"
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
      className="fixed inset-0 z-[70] flex flex-col items-center justify-end pb-16 bg-[#E9281F] text-[#FFFCFB] pointer-events-none select-none"
    >
      <div
        className="flex items-baseline gap-[0.06em] text-2xl sm:text-4xl uppercase tracking-[0.04em] overflow-hidden py-2"
        style={{ fontFamily: "var(--font-instrument-serif), serif" }}
      >
        {Array.from(phrase).map((ch, idx) => (
          <span key={`${ch}-${idx}`} className="kova-pre-char inline-block">
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// SECTION 1: FloatingPillNav (Live Light/Dark Toggle + Morphing Menu Card)
// ============================================================================

export function FloatingPillNav({
  brandName = "KOVA STUDIO",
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
    { label: "HOME", href: "#kova-hero" },
    { label: "SERVICES", href: "#kova-services" },
    { label: "PROJECTS", href: "#kova-portfolio" },
    { label: "REVIEWS", href: "#kova-reviews" },
    { label: "PROCESS", href: "#kova-process" },
    { label: "CONTACT", href: "#kova-contact" },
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

  // In light page mode, the pill is obsidian #121212; in dark page mode, it inverts cleanly to #FFFCFB
  const isDarkPage = colorMode === "dark";
  const pillBg = isDarkPage ? "bg-[#FFFCFB] text-[#121212]" : "bg-[#121212] text-[#FFFCFB]";
  const toggleBg = isDarkPage
    ? "bg-[#121212]/12 hover:bg-[#121212]/20 text-[#121212]"
    : "bg-[#FFFCFB]/15 hover:bg-[#FFFCFB]/25 text-[#FFFCFB]";

  return (
    <header className="fixed top-5 inset-x-0 z-50 w-full flex justify-center px-4 pointer-events-none">
      <div
        className={`pointer-events-auto relative w-full max-w-[330px] shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${pillBg} ${
          menuOpen ? "rounded-[28px]" : "rounded-full"
        }`}
      >
        {/* Top Pill Bar */}
        <div className="flex items-center justify-between p-1.5 pl-2 pr-2">
          <button
            type="button"
            onClick={onToggleColorMode}
            aria-label={isDarkPage ? "Switch to light mode" : "Switch to dark mode"}
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${toggleBg}`}
          >
            {isDarkPage ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <a
            href="#kova-hero"
            onClick={(e) => handleLinkClick(e, "#kova-hero")}
            className="italic uppercase text-xl sm:text-[22px] tracking-[-0.02em] px-4 select-none"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            {brandName}
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="h-10 w-10 rounded-full bg-[#E9281F] hover:bg-[#d1221a] text-[#FFFCFB] flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Morphing Editorial Menu Body */}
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
                NAVIGATION
              </span>

              <ul className="space-y-1">
                {navItems.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, item.href)}
                      className="block text-2xl sm:text-[26px] leading-[1.2] tracking-[-0.01em] hover:text-[#E9281F] transition-colors"
                      style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>

              <div className="mt-7 pt-5 border-t border-current/10 w-full flex flex-col items-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.16em] opacity-45 font-medium">
                  INQUIRIES
                </span>
                <a
                  href="mailto:hello@kova.studio"
                  className="text-[11px] uppercase tracking-[0.1em] opacity-75 hover:opacity-100 hover:text-[#E9281F] transition-colors"
                >
                  HELLO@KOVA.STUDIO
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
// SECTION 2: HeroChromaticStudio (Steel-Blue WebGL2 Hero + 4 Vertical Marquees)
// ============================================================================

export function HeroChromaticStudio({
  brandName = "KOVA STUDIO",
  mouseStrength = 200,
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
          ".kova-hero-reveal",
          { yPercent: 28, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.05,
            stagger: 0.1,
            ease: "power4.out",
            delay: 0.15,
          }
        );

        gsap.to(".kova-hero-portrait-wrap", {
          yPercent: 10,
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
      id="kova-hero"
      ref={heroRef}
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#4A6E8A] text-[#FFFCFB] flex flex-col justify-end"
    >
      {/* Left Floating Vertical Marquee Strips (Opposite Directions) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:flex absolute inset-y-0 left-3 lg:left-6 z-10 gap-3 items-start overflow-hidden"
      >
        <div className="w-[96px] lg:w-[116px] flex flex-col gap-20 kova-vmarquee-up">
          {[...HERO_MARQUEE_COLS.outerLeft, ...HERO_MARQUEE_COLS.outerLeft].map((src, i) => (
            <div key={`ol-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
        <div className="w-[82px] lg:w-[98px] flex flex-col gap-24 mt-32 kova-vmarquee-down">
          {[...HERO_MARQUEE_COLS.innerLeft, ...HERO_MARQUEE_COLS.innerLeft].map((src, i) => (
            <div key={`il-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
      </div>

      {/* Right Floating Vertical Marquee Strips (Opposite Directions) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:flex absolute inset-y-0 right-3 lg:right-6 z-10 gap-3 items-start overflow-hidden"
      >
        <div className="w-[82px] lg:w-[98px] flex flex-col gap-24 mt-20 kova-vmarquee-down">
          {[...HERO_MARQUEE_COLS.innerRight, ...HERO_MARQUEE_COLS.innerRight].map((src, i) => (
            <div key={`ir-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
        <div className="w-[96px] lg:w-[116px] flex flex-col gap-20 kova-vmarquee-up">
          {[...HERO_MARQUEE_COLS.outerRight, ...HERO_MARQUEE_COLS.outerRight].map((src, i) => (
            <div key={`or-${i}`} className="w-full aspect-[4/5] overflow-hidden shadow-lg bg-black/20">
              <img src={src} alt="" className="w-full h-full object-cover" loading="eager" />
            </div>
          ))}
        </div>
      </div>

      {/* Centerpiece WebGL2 Curled-Glass + Cursor Spectral Chromatic Aberration Portrait */}
      <div className="kova-hero-portrait-wrap absolute inset-0 flex items-center justify-center">
        <WebGLChromaticLens
          src="/art/kova/hero-portrait.jpg"
          alt={`${brandName} centerpiece editorial portrait`}
          mode={0}
          radius={0}
          size={2}
          mouseStrength={mouseStrength}
          mouseSize={0.52}
          definition={0.03}
          animate={true}
          objectPosition="center 20%"
          className="w-full h-full"
        />
        {/* Subtle bottom readability scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black/35 via-black/10 to-transparent"
        />
      </div>

      {/* Foreground Editorial Lockup */}
      <div className="relative z-20 w-full px-6 pb-8 sm:pb-12 pt-36 text-center pointer-events-none">
        <p
          className="kova-hero-reveal text-base sm:text-xl uppercase tracking-[0.06em] mb-2"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          HUMAN X AI
        </p>

        <h1
          className="kova-hero-reveal italic uppercase font-normal text-[clamp(3.3rem,10.2vw,8.6rem)] leading-[0.88] tracking-[-0.04em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.18)]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">GENERATIVE</span>
          <span className="block">CREATIVE STUDIO</span>
        </h1>

        <p className="kova-hero-reveal mt-5 mx-auto max-w-[36ch] text-[10px] sm:text-xs uppercase tracking-[0.11em] leading-[1.55] font-medium text-[#FFFCFB]/92">
          CREATIVE STUDIO MERGING HUMAN ART DIRECTION WITH GENERATIVE IMAGERY, VIDEO, AND MOTION.
        </p>

        <div className="mt-6 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] font-medium text-[#FFFCFB]/80">
          <span>VISUAL STORIES</span>
          <span className="hidden sm:inline">MOVE CURSOR TO REFRACT</span>
          <span>KYOTO / ZURICH</span>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 3: SectionWhyManifesto (Scrubbed Statement + 3 Staggered Split Cards)
// ============================================================================

export function SectionWhyManifesto({
  brandName = "KOVA STUDIO",
}: {
  brandName?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".kova-pillar-center",
          { y: 40 },
          {
            y: -28,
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
    <section ref={sectionRef} className="w-full py-28 sm:py-40">
      <ScrubbedSerifStatement
        eyebrow={`WHY ${brandName}`}
        leadSentence="Skip traditional photoshoots."
        revealSentence="Premium product visuals delivered in days for modern brands."
        caption="CREATING SCALABLE VISUAL SYSTEMS THAT REDUCE PRODUCTION COSTS AND ACCELERATE CAMPAIGNS."
      />

      {/* 3 Staggered Split Benefit Cards */}
      <div className="mt-20 sm:mt-28 max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {WHY_PILLARS.map((pillar) => (
          <article
            key={pillar.label}
            className={`group grid grid-cols-2 overflow-hidden bg-[#121212] text-[#FFFCFB] shadow-xl ${
              pillar.offset ? "kova-pillar-center md:-mt-10" : ""
            }`}
          >
            <div className="aspect-[4/5] overflow-hidden bg-neutral-900">
              <img
                src={pillar.image}
                alt={pillar.label}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
            </div>
            <div className="flex items-center justify-center p-4 sm:p-6 text-center">
              <span
                className="text-xl sm:text-2xl uppercase tracking-[0.02em]"
                style={{ fontFamily: "var(--font-instrument-serif), serif" }}
              >
                {pillar.label}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 4: SectionAsymmetricServices (Diagonal Header + Offset 2-Col Grid)
// ============================================================================

export function SectionAsymmetricServices() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const imgs = sectionRef.current?.querySelectorAll(".kova-service-img");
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

  const leftCards = SERVICES_DATA.filter((s) => s.column === "left");
  const rightCards = SERVICES_DATA.filter((s) => s.column === "right");

  return (
    <section id="kova-services" ref={sectionRef} className="w-full pt-12 pb-28 sm:pb-36">
      <EditorialDiagonalHeading
        topLeftTag="GENERATIVE"
        headline="SERVICES"
        bottomRightTag="SINCE 2025"
        leftMeta="02 SERVICES"
        subtitle="AI-GENERATED IMAGERY, PRODUCT VISUALS, VIDEO, AND CREATIVE CONTENT."
        rightMeta="VISUALS"
      />

      <div className="mt-14 w-full grid grid-cols-1 md:grid-cols-2">
        {/* Left Column */}
        <div className="flex flex-col">
          {leftCards.map((service) => (
            <article
              key={service.title}
              className="group relative w-full aspect-[4/5] overflow-hidden bg-neutral-900"
            >
              <img
                src={service.image}
                alt={service.title}
                className="kova-service-img w-full h-full object-cover will-change-transform"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />
              <span className="absolute top-6 left-6 text-[10px] uppercase tracking-[0.14em] text-[#FFFCFB]/80 font-medium">
                {service.tag}
              </span>
              <div className="absolute inset-x-0 bottom-8 text-center px-6">
                <h3
                  className="text-3xl sm:text-4xl uppercase tracking-[-0.01em] text-[#FFFCFB] transition-transform duration-500 group-hover:-translate-y-1"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {service.title}
                </h3>
              </div>
            </article>
          ))}
        </div>

        {/* Right Column (Asymmetric Vertical Offset) */}
        <div className="flex flex-col md:mt-36">
          {rightCards.map((service) => (
            <article
              key={service.title}
              className="group relative w-full aspect-[4/5] overflow-hidden bg-neutral-900"
            >
              <img
                src={service.image}
                alt={service.title}
                className="kova-service-img w-full h-full object-cover will-change-transform"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/15" />
              <span className="absolute top-6 left-6 text-[10px] uppercase tracking-[0.14em] text-[#FFFCFB]/80 font-medium">
                {service.tag}
              </span>
              <div className="absolute inset-x-0 bottom-8 text-center px-6">
                <h3
                  className="text-3xl sm:text-4xl uppercase tracking-[-0.01em] text-[#FFFCFB] transition-transform duration-500 group-hover:-translate-y-1"
                  style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                >
                  {service.title}
                </h3>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 5: SectionStackedPortfolio (Partner Marquee + Sticky 100vh Deck)
// ============================================================================

export function SectionStackedPortfolio() {
  const deckRef = useRef<HTMLDivElement>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const slides = deckRef.current?.querySelectorAll(".kova-portfolio-slide");
        slides?.forEach((slide, idx) => {
          if (idx === slides.length - 1) return;
          gsap.to(slide.querySelector(".kova-portfolio-inner"), {
            scale: 0.94,
            filter: "brightness(0.68)",
            ease: "none",
            scrollTrigger: {
              trigger: slide,
              start: "top top",
              end: "bottom top",
              scrub: 1,
            },
          });
        });
      });
    },
    { scope: deckRef }
  );

  return (
    <section id="kova-portfolio" className="w-full pt-8 pb-16">
      {/* Edge-Faded Specimen Partner Marquee */}
      <div className="max-w-3xl mx-auto px-6 mb-24 text-center">
        <p className="text-[10px] uppercase tracking-[0.16em] opacity-55 mb-6 font-medium">
          SELECTED SPECIMEN BRANDS &amp; STUDIOS
        </p>
        <div
          className="overflow-hidden"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
          }}
        >
          <div className="flex items-center gap-12 w-max kova-hmarquee">
            {[...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS, ...PARTNER_SPECIMENS].map(
              (partner, idx) => (
                <div
                  key={`${partner.name}-${idx}`}
                  className="flex items-center gap-2.5 text-sm sm:text-base font-semibold tracking-tight opacity-80 whitespace-nowrap"
                >
                  <span className="text-[#E9281F] text-lg">{partner.glyph}</span>
                  <span>{partner.name}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Diagonal Section Header */}
      <EditorialDiagonalHeading
        topLeftTag="FEATURED"
        headline="PORTFOLIO"
        bottomRightTag="COLLECTION"
        leftMeta="03 PROJECTS"
        subtitle="SELECTED AI VISUAL PROJECTS CREATED FOR MODERN BRANDS AND CAMPAIGNS."
        rightMeta="CASE STUDIES"
        className="mb-14"
      />

      {/* Sticky 100vh Stacked Case Study Deck */}
      <div ref={deckRef} className="relative w-full">
        {PORTFOLIO_SLIDES.map((project, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={project.title}
              className="kova-portfolio-slide sticky top-0 h-[92svh] sm:h-[100svh] w-full overflow-hidden"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="kova-portfolio-inner relative w-full h-full bg-[#121212] text-[#FFFCFB] overflow-hidden will-change-transform">
                <img
                  src={project.image}
                  alt={project.title}
                  className="w-full h-full object-cover transition-transform duration-1000 ease-out"
                  style={{ transform: isHovered ? "scale(1.04)" : "scale(1)" }}
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/25 to-black/65" />

                {/* Centered Emblem + Title + Interactive 9:16 Vertical Reel Preview */}
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <div
                    className={`mb-6 w-[160px] sm:w-[196px] aspect-[9/16] overflow-hidden border border-white/20 shadow-2xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isHovered
                        ? "opacity-100 scale-100 translate-y-0"
                        : "opacity-85 scale-95 translate-y-2"
                    }`}
                  >
                    <img
                      src={project.reelImage}
                      alt={`${project.title} reel frame`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  <span className="text-xl text-[#FFFCFB]/90 mb-1">{project.glyph}</span>
                  <h3
                    className="text-3xl sm:text-5xl uppercase tracking-[-0.01em]"
                    style={{ fontFamily: "var(--font-instrument-serif), serif" }}
                  >
                    {project.title}
                  </h3>
                </div>

                {/* Bottom 3-Column Technical HUD Bar */}
                <div className="absolute inset-x-0 bottom-0 px-6 md:px-10 py-6 grid grid-cols-3 items-center text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-medium">
                  <div>
                    <span className="opacity-55 mr-2">DATE</span>
                    <span>{project.date}</span>
                  </div>
                  <div className="text-center">{project.discipline}</div>
                  <div className="text-right">
                    <span className="opacity-55 mr-2 hidden sm:inline">CLIENT</span>
                    <span>{project.client}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 6: SectionPinnedReviews (Sticky 3-Col Results | Portrait | Quote)
// ============================================================================

export function SectionPinnedReviews() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeReview, setActiveReview] = useState(0);

  useGSAP(
    () => {
      const cards = sectionRef.current?.querySelectorAll(".kova-review-visual");
      cards?.forEach((card, idx) => {
        ScrollTrigger.create({
          trigger: card,
          start: "top 58%",
          end: "bottom 42%",
          onEnter: () => setActiveReview(idx),
          onEnterBack: () => setActiveReview(idx),
        });
      });
    },
    { scope: sectionRef }
  );

  const current = REVIEWS_DATA[activeReview] ?? REVIEWS_DATA[0];

  return (
    <section id="kova-reviews" ref={sectionRef} className="w-full py-24 sm:py-32">
      <EditorialDiagonalHeading
        topLeftTag="REAL WORLD"
        headline="REVIEWS"
        bottomRightTag="FROM CLIENTS"
        leftMeta="04 REVIEWS"
        subtitle="TRUSTED BY BRANDS FOR EDITORIAL VISUALS AND CREATIVE QUALITY."
        rightMeta="RESULTS"
        className="mb-16"
      />

      <div className="max-w-[1380px] mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Sticky Column: RESULTS */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col items-center text-center py-6 lg:py-16">
          <span className="text-[11px] uppercase tracking-[0.14em] opacity-65 font-medium mb-10">
            RESULTS
          </span>

          <div
            key={`res-${activeReview}`}
            className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] italic max-w-[15ch] transition-opacity duration-300"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span className="text-[#E9281F] block">{current.resultHighlight}</span>
            <span>{current.resultRest}</span>
          </div>

          <div className="mt-12">
            <div
              className="text-4xl sm:text-5xl text-[#E9281F] tracking-tight"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              {current.stat}
            </div>
            <div className="mt-1 text-[10px] uppercase tracking-[0.14em] opacity-60 font-medium">
              {current.statLabel}
            </div>
          </div>

          {/* Interactive Step Dots (Works on mobile & click too) */}
          <div className="mt-8 flex items-center gap-2">
            {REVIEWS_DATA.map((item, idx) => (
              <button
                key={item.author}
                type="button"
                onClick={() => setActiveReview(idx)}
                aria-label={`View review ${idx + 1}: ${item.author}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeReview ? "w-7 bg-[#E9281F]" : "w-2 bg-current opacity-25 hover:opacity-50"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Center Scrolling Visual Column */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {REVIEWS_DATA.map((item, idx) => (
            <div
              key={item.author}
              onClick={() => setActiveReview(idx)}
              className={`kova-review-visual relative aspect-[4/5] w-full overflow-hidden bg-neutral-900 cursor-pointer transition-opacity duration-500 ${
                idx === activeReview ? "opacity-100" : "opacity-65 hover:opacity-90"
              }`}
            >
              <img
                src={item.visual}
                alt={`${item.author} campaign visual`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))}
        </div>

        {/* Right Sticky Column: REVIEW */}
        <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col items-center text-center py-6 lg:py-16">
          <span className="text-[11px] uppercase tracking-[0.14em] opacity-65 font-medium mb-10">
            REVIEW
          </span>

          <blockquote
            key={`rev-${activeReview}`}
            className="text-3xl sm:text-4xl lg:text-[42px] leading-[1.08] tracking-[-0.02em] italic max-w-[15ch]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span className="text-[#E9281F] block">{current.quoteHighlight}</span>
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
// SECTION 7: SectionShowreelExpansion (Signal Red Pinned WebGL2 Scale + SHOW|REEL)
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

        tl.fromTo(
          mediaRef.current,
          { scale: 0.42 },
          { scale: 1, ease: "none" },
          0
        )
          .fromTo(
            leftWordRef.current,
            { xPercent: -75 },
            { xPercent: 0, ease: "none" },
            0
          )
          .fromTo(
            rightWordRef.current,
            { xPercent: 75 },
            { xPercent: 0, ease: "none" },
            0
          );
      });
    },
    { scope: wrapRef }
  );

  return (
    <section
      ref={wrapRef}
      aria-label="Studio Showreel"
      className="relative w-full h-[220svh] bg-[#E9281F] text-[#FFFCFB]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center justify-center">
        {/* Expanding WebGL2 Chromatic Showreel Canvas */}
        <div
          ref={mediaRef}
          className="w-full h-full will-change-transform origin-center overflow-hidden shadow-2xl"
        >
          <WebGLChromaticLens
            src="/art/kova/showreel-coupe.jpg"
            alt="KOVA Studio 2026 Showreel"
            mode={0}
            radius={chromaticRadius}
            size={0.8}
            mouseStrength={100}
            mouseSize={1.0}
            definition={0.03}
            animate={false}
            className="w-full h-full"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/15" />
        </div>

        {/* Split Typography Converging Into SHOWREEL */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div
            className="flex items-center justify-center italic uppercase text-[clamp(3.2rem,10.5vw,9.5rem)] leading-none tracking-[-0.04em] text-[#FFFCFB] drop-shadow-[0_6px_30px_rgba(0,0,0,0.28)]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span ref={leftWordRef} className="inline-block will-change-transform">
              SHOW
            </span>
            <span ref={rightWordRef} className="inline-block will-change-transform">
              REEL
            </span>
          </div>
        </div>

        <span className="pointer-events-none absolute bottom-6 left-6 text-[10px] uppercase tracking-[0.14em] text-[#FFFCFB]/80 font-medium">
          05 SHOWREEL // 2026
        </span>
        <span className="pointer-events-none absolute bottom-6 right-6 text-[10px] uppercase tracking-[0.14em] text-[#FFFCFB]/80 font-medium">
          SCROLL TO EXPAND
        </span>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 8: SectionCreativeProcess (Scrubbed Statement + 4-Row Index Table)
// ============================================================================

export function SectionCreativeProcess() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rows = ref.current?.querySelectorAll(".kova-process-row");
        if (!rows?.length) return;
        gsap.fromTo(
          rows,
          { opacity: 0.12, y: 24 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.12,
            ease: "power3.out",
            scrollTrigger: {
              trigger: ref.current?.querySelector(".kova-process-table"),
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
    <section id="kova-process" ref={ref} className="w-full py-28 sm:py-40">
      <ScrubbedSerifStatement
        eyebrow="CREATIVE PROCESS"
        leadSentence="From brief to delivery."
        revealSentence="A streamlined creative process built for momentum."
        caption="WE MOVE FROM DISCOVERY TO DELIVERY THROUGH A FOCUSED GENERATIVE CREATIVE WORKFLOW."
      />

      <div className="kova-process-table mt-20 max-w-4xl mx-auto px-6">
        {PROCESS_STEPS.map((step) => (
          <div
            key={step.title}
            className="kova-process-row group py-6 border-b border-current/12 grid grid-cols-1 sm:grid-cols-12 items-baseline gap-2 sm:gap-4 transition-colors hover:border-[#E9281F]/50"
          >
            <h3
              className="sm:col-span-3 text-2xl sm:text-[28px] uppercase text-[#E9281F] tracking-[-0.01em]"
              style={{ fontFamily: "var(--font-instrument-serif), serif" }}
            >
              {step.title}
            </h3>
            <span className="sm:col-span-3 text-[11px] uppercase tracking-[0.12em] opacity-55 font-medium">
              {step.tag}
            </span>
            <p className="sm:col-span-6 sm:text-right text-[11px] sm:text-xs uppercase tracking-[0.08em] font-medium">
              {step.summary}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 9: SectionImagineCurtain (Sticky Portrait + Red Curtain Wipe + Satellites)
// ============================================================================

export function SectionImagineCurtain() {
  const wrapRef = useRef<HTMLElement>(null);
  const redWipeRef = useRef<HTMLDivElement>(null);
  const secondPortraitRef = useRef<HTMLDivElement>(null);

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

        // Signal vermilion curtain wipes upward across portrait, revealing second portrait underneath
        tl.fromTo(
          redWipeRef.current,
          { yPercent: 105 },
          { yPercent: -105, duration: 1, ease: "power2.inOut" },
          0.1
        ).fromTo(
          secondPortraitRef.current,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.65, ease: "power2.inOut" },
          0.26
        );

        // Floating satellite editorial thumbnails rise past at varied parallax speeds
        const satellites = wrapRef.current?.querySelectorAll(".kova-satellite");
        satellites?.forEach((sat, idx) => {
          gsap.fromTo(
            sat,
            { yPercent: 90 + idx * 35 },
            {
              yPercent: -140 - idx * 25,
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
    <section ref={wrapRef} className="relative w-full h-[210svh]">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center px-6">
        {/* Floating Satellite Parallax Thumbnails */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 max-w-6xl mx-auto"
        >
          <div className="kova-satellite absolute left-[6%] top-[38%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/henri/img7.jpg" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="kova-satellite absolute right-[8%] top-[24%] w-28 lg:w-36 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/wonjyou/img-12.jpg" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="kova-satellite absolute left-[12%] top-[68%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/sticky-cards/card_2.jpg" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
          <div className="kova-satellite absolute right-[10%] top-[62%] w-24 lg:w-32 aspect-[4/5] overflow-hidden shadow-xl">
            <img src="/art/henri/img9.jpg" alt="" className="w-full h-full object-cover" loading="lazy" />
          </div>
        </div>

        {/* Center Portrait Frame with Signal Red Vertical Curtain Wipe */}
        <div className="relative z-10 w-[210px] sm:w-[250px] lg:w-[285px] aspect-[4/5] overflow-hidden shadow-2xl bg-neutral-900">
          <img
            src="/art/kova/hero-portrait.jpg"
            alt="Editorial portrait sequence frame one"
            className="w-full h-full object-cover object-top"
            loading="lazy"
          />
          <div
            ref={secondPortraitRef}
            className="absolute inset-0"
            style={{ clipPath: "inset(100% 0% 0% 0%)" }}
          >
            <img
              src="/art/kova/editorial-crimson.jpg"
              alt="Editorial portrait sequence frame two"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div
            ref={redWipeRef}
            aria-hidden="true"
            className="absolute inset-0 bg-[#E9281F] will-change-transform"
          />
        </div>

        <p
          className="relative z-10 mt-5 text-xs sm:text-sm uppercase tracking-[0.08em] text-[#E9281F]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          KYOTO &bull; ZURICH &bull; NEW YORK
        </p>

        <h2
          className="relative z-10 mt-2 italic uppercase text-center text-[clamp(2.8rem,7.2vw,6.2rem)] leading-[0.88] tracking-[-0.04em]"
          style={{ fontFamily: "var(--font-instrument-serif), serif" }}
        >
          <span className="block">IMAGINE MORE</span>
          <span className="block">WITH US</span>
        </h2>
      </div>
    </section>
  );
}

// ============================================================================
// SECTION 10: SectionEditorialFilmstripFooter (5-Panel Strip + Minimalist Footer)
// ============================================================================

export function SectionEditorialFilmstripFooter({
  brandName = "KOVA STUDIO",
}: {
  brandName?: string;
}) {
  return (
    <footer id="kova-contact" className="w-full pt-16 pb-10">
      <EditorialDiagonalHeading
        topLeftTag="NEXT CHAPTER"
        headline={brandName}
        bottomRightTag="SINCE 2025"
        leftMeta="06 CONTACT"
        subtitle="START YOUR NEXT PROJECT WITH OUR GENERATIVE CREATIVE STUDIO."
        rightMeta="ANYTIME"
        className="mb-12"
      />

      {/* Full-Bleed 5-Column Editorial Photo Strip */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {FILMSTRIP_IMAGES.map((src, idx) => (
          <div
            key={`${src}-${idx}`}
            className="group relative aspect-[4/4] sm:aspect-[5/4] overflow-hidden bg-neutral-900"
          >
            <img
              src={src}
              alt={`Studio archive strip ${idx + 1}`}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              loading="lazy"
            />
          </div>
        ))}
      </div>

      {/* 3-Column Minimalist Editorial Footer */}
      <div className="w-full px-6 md:px-10 pt-14 pb-12 grid grid-cols-1 md:grid-cols-3 gap-10 items-start text-center md:text-left">
        {/* Left: Get In Touch */}
        <div className="space-y-4">
          <h3
            className="text-xl uppercase text-[#E9281F]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            GET IN TOUCH
          </h3>
          <div className="space-y-2 text-[11px] uppercase tracking-[0.1em] opacity-75 font-medium">
            <p>AVAILABLE MON &ndash; FRI</p>
            <p>
              <a
                href="mailto:hello@kova.studio"
                className="inline-flex items-center gap-1 hover:text-[#E9281F] transition-colors"
              >
                <span>HELLO@KOVA.STUDIO</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </p>
            <p>+41 44 580 2910</p>
          </div>
        </div>

        {/* Center: Navigation */}
        <div className="space-y-4 text-center">
          <h3
            className="text-xl uppercase text-[#E9281F]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            NAVIGATION
          </h3>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] uppercase tracking-[0.1em] font-medium opacity-80"
          >
            <a href="#kova-hero" className="hover:text-[#E9281F] transition-colors">
              HOME
            </a>
            <a href="#kova-services" className="hover:text-[#E9281F] transition-colors">
              SERVICES
            </a>
            <a href="#kova-portfolio" className="hover:text-[#E9281F] transition-colors">
              PROJECTS
            </a>
            <a href="#kova-reviews" className="hover:text-[#E9281F] transition-colors">
              REVIEWS
            </a>
            <a href="#kova-process" className="hover:text-[#E9281F] transition-colors">
              PROCESS
            </a>
          </nav>
        </div>

        {/* Right: Studio Address */}
        <div className="space-y-4 md:text-right">
          <h3
            className="text-xl uppercase text-[#E9281F]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            ABOUT US
          </h3>
          <div className="space-y-2 text-[11px] uppercase tracking-[0.1em] opacity-75 font-medium">
            <p>TALSTRASSE 82, 8001 ZURICH</p>
            <p>NAKA-GYO WARD, KYOTO</p>
            <p>WORLDWIDE PRODUCTION</p>
          </div>
        </div>
      </div>

      {/* Bottom Legal Rule */}
      <div className="w-full px-6 md:px-10 pt-6 border-t border-current/12 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] uppercase tracking-[0.12em] opacity-55 font-medium">
        <span>&copy; {new Date().getFullYear()} {brandName}</span>
        <span>CRAFTED WITH WUI MOTION VAULT</span>
        <div className="flex items-center gap-4">
          <a href="#kova-hero" className="hover:opacity-100 transition-opacity">
            BACK TO TOP
          </a>
        </div>
      </div>
    </footer>
  );
}

// ============================================================================
// MAIN FULL-PAGE TEMPLATE COMPOSITION
// ============================================================================

export function TemplateGenerativeStudio({
  brandName = "KOVA STUDIO",
  initialColorMode = "light",
  showPreloader = false,
  shaderMouseStrength = 200,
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
      data-kova-manual={manualToggle ? "true" : "false"}
      className={`kova-template-root relative min-h-screen w-full transition-colors duration-500 selection:bg-[#E9281F] selection:text-[#FFFCFB] ${
        isDark ? "bg-[#121212] text-[#FFFCFB]" : "bg-[#FFFCFB] text-[#121212]"
      } ${className}`}
    >
      <style>{`
        [data-wui-theme]:not([data-wui-theme="original"]) .kova-template-root[data-kova-manual="false"] {
          background-color: var(--background);
          color: var(--foreground);
        }
        @keyframes kova-vmarquee-up {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(0, -50%, 0); }
        }
        @keyframes kova-vmarquee-down {
          0% { transform: translate3d(0, -50%, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes kova-hmarquee {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-33.333%, 0, 0); }
        }
        .kova-vmarquee-up {
          animation: kova-vmarquee-up 34s linear infinite;
          will-change: transform;
        }
        .kova-vmarquee-down {
          animation: kova-vmarquee-down 38s linear infinite;
          will-change: transform;
        }
        .kova-hmarquee {
          animation: kova-hmarquee 24s linear infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .kova-vmarquee-up,
          .kova-vmarquee-down,
          .kova-hmarquee {
            animation: none;
          }
        }
      `}</style>

      {showPreloader && <StudioPreloader phrase="HUMAN X AI" />}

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
