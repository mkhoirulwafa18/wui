"use client";

import React, { useEffect, useRef, useState } from "react";

export interface ImageChromaticLensProps {
  /** Image URL to refract inside the WebGL2 shader */
  src?: string;
  /** Accessible alt description */
  alt?: string;
  /** Optical mode: "radial" (0), "uniform" (1), or "edges" (2, Curled Glass) */
  mode?: 0 | 1 | 2 | "radial" | "uniform" | "edges";
  /** Base radial/uniform dispersion radius (0 = razor-sharp at rest) */
  radius?: number;
  /** Radial field zoom scale */
  size?: number;
  /** Interactive cursor Gaussian bell chromatic refraction strength */
  mouseStrength?: number;
  /** Cursor influence radius in aspect-corrected space */
  mouseSize?: number;
  /** Curled glass swirl angle (used when mode === 2) */
  swirl?: number;
  /** Curled glass edge dispersion (used when mode === 2) */
  dispersion?: number;
  /** Spectral sampling step (0.03 = smooth 34-tap spectrum) */
  definition?: number;
  /** Subtle sinusoidal pulse animation */
  animate?: boolean;
  className?: string;
}

const VERT_GLSL = `#version 300 es
precision highp float;
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_uv;
void main() {
    v_uv = a_texCoord;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const MOUSE_FBO_GLSL = `#version 300 es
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

const CHROMATIC_FRAG_GLSL = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_media;
uniform sampler2D u_mouseState_buffer;
uniform float u_mode;
uniform float u_size;
uniform float u_radius;
uniform float u_strength;
uniform float u_edge;
uniform float u_falloff;
uniform float u_swirl;
uniform float u_dispersion;
uniform float u_definition;
uniform float u_animate;
uniform float u_mouseStrength;
uniform float u_mouseSize;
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

    float pulse = (u_animate > 0.5) ? (1.0 + 0.35 * cos(u_time)) : 1.0;
    vec2 uvW = uv;
    vec2 disp = vec2(0.0);

    if (u_mode < 1.5) {
        float rad = u_radius * pulse;
        vec2 dir = (u_mode < 0.5)
            ? (p_aspect / max(u_size, 0.05))
            : vec2(0.0, 1.0);
        disp = dir * rad / 1600.0;
    } else {
        vec2 he = vec2(aspect, 1.0) / max(aspect, 1.0);
        float w = max(u_edge * min(he.x, he.y), 1e-3);
        float f = max(u_falloff, 1.0);
        float bendL = shape((p_aspect.x + he.x) / w, f);
        float bendR = shape((he.x - p_aspect.x) / w, f);
        vec2 warpA = rot2(vec2(bendL, 0.0), u_swirl * 0.5 * bendL)
                   + rot2(vec2(-bendR, 0.0), -u_swirl * 0.5 * bendR);
        float xs = pow((f - 1.0) / f, 1.0 / f);
        float gmax = (f > 1.001) ? (f * pow(xs, f - 1.0) * exp(-pow(xs, f))) : 1.0;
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
    fragColor = vec4(clamp(color, 0.0, 1.0), min(alphaAcc / max(n, 1.0), 1.0));
}
`;

function buildProgram(gl: WebGL2RenderingContext, vSrc: string, fSrc: string) {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

export function ImageChromaticLens({
  src = "/art/wonjyou/slide-1.jpg",
  alt = "Optical chromatic refraction plate",
  mode = "radial",
  radius = 0,
  size = 1.8,
  mouseStrength = 220,
  mouseSize = 0.52,
  swirl = 2.6,
  dispersion = 0.28,
  definition = 0.03,
  animate = true,
  className = "",
}: ImageChromaticLensProps) {
  const numericMode = mode === "edges" || mode === 2 ? 2 : mode === "uniform" || mode === 1 ? 1 : 0;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  const cfgRef = useRef({
    mode: numericMode,
    radius,
    size,
    mouseStrength,
    mouseSize,
    swirl,
    dispersion,
    definition,
    animate,
  });
  cfgRef.current = {
    mode: numericMode,
    radius,
    size,
    mouseStrength,
    mouseSize,
    swirl,
    dispersion,
    definition,
    animate,
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl) return;

    const mouseProg = buildProgram(gl, VERT_GLSL, MOUSE_FBO_GLSL);
    const mainProg = buildProgram(gl, VERT_GLSL, CHROMATIC_FRAG_GLSL);
    if (!mouseProg || !mainProg) return;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, -1, 1, 0, 1, 1, -1, 1, 0, 1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const bindAttribs = (prog: WebGLProgram) => {
      const pLoc = gl.getAttribLocation(prog, "a_position");
      const uvLoc = gl.getAttribLocation(prog, "a_texCoord");
      if (pLoc >= 0) {
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 16, 0);
      }
      if (uvLoc >= 0) {
        gl.enableVertexAttribArray(uvLoc);
        gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);
      }
    };
    bindAttribs(mainProg);
    bindAttribs(mouseProg);

    const makeTarget = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo };
    };
    const pingPong = [makeTarget(), makeTarget()];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const mediaTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, mediaTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let loaded = false;
    let disposed = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, mediaTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      loaded = true;
      setReady(true);
    };
    img.src = src;

    const mLoc = {
      buf: gl.getUniformLocation(mouseProg, "u_mouseState_buffer"),
      dt: gl.getUniformLocation(mouseProg, "u_deltaTime"),
      pos: gl.getUniformLocation(mouseProg, "u_mousePosition"),
      hover: gl.getUniformLocation(mouseProg, "u_mouseHover"),
    };
    const uLoc = {
      media: gl.getUniformLocation(mainProg, "u_media"),
      buf: gl.getUniformLocation(mainProg, "u_mouseState_buffer"),
      mode: gl.getUniformLocation(mainProg, "u_mode"),
      size: gl.getUniformLocation(mainProg, "u_size"),
      radius: gl.getUniformLocation(mainProg, "u_radius"),
      strength: gl.getUniformLocation(mainProg, "u_strength"),
      edge: gl.getUniformLocation(mainProg, "u_edge"),
      falloff: gl.getUniformLocation(mainProg, "u_falloff"),
      swirl: gl.getUniformLocation(mainProg, "u_swirl"),
      dispersion: gl.getUniformLocation(mainProg, "u_dispersion"),
      definition: gl.getUniformLocation(mainProg, "u_definition"),
      animate: gl.getUniformLocation(mainProg, "u_animate"),
      mouseStrength: gl.getUniformLocation(mainProg, "u_mouseStrength"),
      mouseSize: gl.getUniformLocation(mainProg, "u_mouseSize"),
      time: gl.getUniformLocation(mainProg, "u_time"),
      res: gl.getUniformLocation(mainProg, "u_resolution"),
      dpr: gl.getUniformLocation(mainProg, "u_pixelRatio"),
    };

    const ptr = { x: 0.5, y: 0.5, hover: 0 };
    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = 1.0 - (e.clientY - r.top) / r.height;
      const inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      ptr.hover = inside ? 1 : 0;
      if (inside) {
        ptr.x = nx;
        ptr.y = ny;
      }
    };
    const onLeave = () => {
      ptr.hover = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    wrap.addEventListener("pointerleave", onLeave, { passive: true });

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = wrap.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let visible = true;
    const io = new IntersectionObserver((e) => {
      visible = e[0]?.isIntersecting ?? true;
    });
    io.observe(wrap);

    let raf = 0;
    let idx = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      if (!loaded || !visible || document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const c = cfgRef.current;

      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pingPong[1 - idx].fbo);
      gl.viewport(0, 0, 1, 1);
      gl.useProgram(mouseProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pingPong[idx].tex);
      gl.uniform1i(mLoc.buf, 0);
      gl.uniform1f(mLoc.dt, dt);
      gl.uniform4f(mLoc.pos, ptr.x, ptr.y, 0, 0);
      gl.uniform1f(mLoc.hover, ptr.hover);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(mainProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mediaTex);
      gl.uniform1i(uLoc.media, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pingPong[1 - idx].tex);
      gl.uniform1i(uLoc.buf, 1);
      gl.uniform1f(uLoc.mode, c.mode);
      gl.uniform1f(uLoc.size, c.size);
      gl.uniform1f(uLoc.radius, c.radius);
      gl.uniform1f(uLoc.strength, 115);
      gl.uniform1f(uLoc.edge, 1.6);
      gl.uniform1f(uLoc.falloff, 2.8);
      gl.uniform1f(uLoc.swirl, c.swirl);
      gl.uniform1f(uLoc.dispersion, c.dispersion);
      gl.uniform1f(uLoc.definition, c.definition);
      gl.uniform1f(uLoc.animate, c.animate ? 1 : 0);
      gl.uniform1f(uLoc.mouseStrength, c.mouseStrength);
      gl.uniform1f(uLoc.mouseSize, c.mouseSize);
      gl.uniform1f(uLoc.time, (now - start) / 1000);
      gl.uniform2f(uLoc.res, canvas.width, canvas.height);
      gl.uniform1f(uLoc.dpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      idx = 1 - idx;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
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
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full block transition-opacity duration-500 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

export default ImageChromaticLens;

/**
 * Interactive Specimen Viewport
 */
export function ImageChromaticLensDemo(props: ImageChromaticLensProps) {
  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-4 p-4">
      <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-900 shadow-2xl">
        <ImageChromaticLens
          src={props.src || "/art/sticky-cards/card_4.jpg"}
          alt="Optical refraction specimen"
          mode={props.mode ?? 0}
          radius={props.radius ?? 0}
          mouseStrength={props.mouseStrength ?? 220}
          mouseSize={props.mouseSize ?? 0.52}
          swirl={props.swirl ?? 2.6}
          dispersion={props.dispersion ?? 0.28}
          className="w-full h-full"
        />
      </div>
      <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
        Move cursor across the frame to refract light
      </p>
    </div>
  );
}
