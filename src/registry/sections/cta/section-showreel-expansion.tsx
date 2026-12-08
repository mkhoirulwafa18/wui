"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

export interface SectionShowreelExpansionProps {
  /** Left half of converging display headline */
  leftWord?: string;
  /** Right half of converging display headline */
  rightWord?: string;
  /** High-resolution widescreen media plate */
  src?: string;
  /** Background color behind the expanding frame */
  backdropColor?: string;
  /** Radial chromatic edge aberration radius */
  chromaticRadius?: number;
  className?: string;
}

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_uv;
void main() {
  v_uv = a_texCoord;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;
uniform sampler2D u_media;
uniform float u_radius;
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

void main() {
  vec2 res = u_resolution / max(u_pixelRatio, 1.0);
  vec2 texRes = vec2(textureSize(u_media, 0));
  float aspect = res.x / max(res.y, 1.0);
  vec2 p = (v_uv * 2.0 - 1.0) * vec2(aspect, 1.0) / max(aspect, 1.0);
  vec2 disp = p * (u_radius / 1600.0);

  if (length(disp) < 0.0001) {
    fragColor = texture(u_media, clamp(coverFit(v_uv, res, texRes), 0.0, 1.0));
    return;
  }

  vec3 col = vec3(0.0);
  vec3 wsum = vec3(0.0);
  for (int j = 0; j < 28; j++) {
    float i = float(j) * 0.036;
    if (i >= 1.0) break;
    vec4 s = texture(u_media, clamp(coverFit(v_uv + disp * i, res, texRes), 0.0, 1.0));
    vec3 w = spectrum(i).rgb;
    col += s.rgb * w;
    wsum += w;
  }
  fragColor = vec4(clamp(col / max(wsum, vec3(1e-4)), 0.0, 1.0), 1.0);
}
`;

export function SectionShowreelExpansion({
  leftWord = "MOTION",
  rightWord = "ARCHIVE",
  src = "/art/wonjyou/img-7.jpg",
  backdropColor = "#C84B24",
  chromaticRadius = 32,
  className = "",
}: SectionShowreelExpansionProps) {
  const wrapRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const leftWordRef = useRef<HTMLSpanElement>(null);
  const rightWordRef = useRef<HTMLSpanElement>(null);
  const [webglReady, setWebglReady] = useState(false);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = mediaRef.current;
    if (!canvas || !host || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) return;

    const compile = (type: number, code: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, code);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, -1, 1, 0, 1, 1, -1, 1, 0, 1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    const pLoc = gl.getAttribLocation(prog, "a_position");
    const uvLoc = gl.getAttribLocation(prog, "a_texCoord");
    gl.enableVertexAttribArray(pLoc);
    gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const uMedia = gl.getUniformLocation(prog, "u_media");
    const uRadius = gl.getUniformLocation(prog, "u_radius");
    const uRes = gl.getUniformLocation(prog, "u_resolution");
    const uDpr = gl.getUniformLocation(prog, "u_pixelRatio");

    let disposed = false;
    let loaded = false;

    const draw = () => {
      if (disposed || !loaded) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = host.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uMedia, 0);
      gl.uniform1f(uRadius, chromaticRadius);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      loaded = true;
      setWebglReady(true);
      draw();
    };
    img.src = src;

    const ro = new ResizeObserver(draw);
    ro.observe(host);

    return () => {
      disposed = true;
      ro.disconnect();
      gl.deleteTexture(tex);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, [src, chromaticRadius]);

  return (
    <section
      ref={wrapRef}
      aria-label={`${leftWord} ${rightWord}`}
      style={{ backgroundColor: backdropColor }}
      className={`relative w-full h-[220svh] text-[#F6F3EC] ${className}`}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex items-center justify-center">
        <div
          ref={mediaRef}
          className="relative w-full h-full will-change-transform origin-center overflow-hidden shadow-2xl"
        >
          <img
            src={src}
            alt={`${leftWord} ${rightWord}`}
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
          <div className="pointer-events-none absolute inset-0 bg-black/15" />
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <div
            className="flex items-center justify-center gap-3 sm:gap-5 italic uppercase text-[clamp(2.8rem,9.2vw,8.6rem)] leading-none tracking-[-0.04em] text-[#F6F3EC] drop-shadow-[0_6px_30px_rgba(0,0,0,0.3)]"
            style={{ fontFamily: "var(--font-instrument-serif), serif" }}
          >
            <span ref={leftWordRef} className="inline-block will-change-transform">
              {leftWord}
            </span>
            <span ref={rightWordRef} className="inline-block will-change-transform">
              {rightWord}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SectionShowreelExpansion;
