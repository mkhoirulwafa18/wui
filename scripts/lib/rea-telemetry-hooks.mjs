/**
 * scripts/lib/rea-telemetry-hooks.mjs
 *
 * Pre-boot CDP / InitScript instrumentation injected BEFORE host scripts execute.
 * Works on ES-module bundled sites (Vite, Next.js, Astro, Nuxt) even when GSAP,
 * Three.js, or Lenis are NEVER exposed on `window`.
 *
 * Captures:
 * 1. WebGL1 & WebGL2 compiled GLSL shaders, uniform names, textures & draw calls
 * 2. WAAPI (`Element.prototype.animate`) timelines & easing curves
 * 3. Entry/Boot DOM style mutations (`transform`, `opacity`, `clip-path`, `filter`)
 * 4. Page Transitions (`document.startViewTransition`, `history.pushState`, Barba, Swup, `::view-transition-*`)
 * 5. Runtime Performance (`FPS`, `LCP`, `CLS`, `Long Tasks`, GPU composite layers, DOM count)
 */

export const REA_PREBOOT_TELEMETRY_SCRIPT = `
(() => {
  if (window.__WUI_REA_V2_INSTALLED__) return;
  window.__WUI_REA_V2_INSTALLED__ = true;

  const t0 = performance.now();

  const state = (window.__WUI_REA_TELEMETRY__ = {
    bootTime: t0,
    shaders: [],
    webglStats: {
      contexts: 0,
      versions: [],
      drawCalls: 0,
      texturesUploaded: 0,
      uniformNames: [],
    },
    canvas2dStats: {
      contexts: 0,
      drawOps: 0,
    },
    waapiCalls: [],
    entryMutations: [],
    pageTransitions: {
      viewTransitionCalls: 0,
      pushStateCalls: 0,
      hasBarba: false,
      hasSwup: false,
      viewTransitionCssRules: [],
      events: [],
    },
    performance: {
      lcpMs: null,
      cls: 0,
      longTasks: 0,
      fpsSamples: [],
      avgFps: null,
      minFps: null,
      domNodeCount: 0,
      willChangeCount: 0,
    },
  });

  const uniformSet = new Set();
  const shaderHashes = new Set();

  function shortSelector(el) {
    if (!el || !(el instanceof Element)) return "";
    if (el.id) return "#" + el.id;
    let s = el.tagName.toLowerCase();
    if (typeof el.className === "string" && el.className.trim()) {
      const cls = el.className.trim().split(/\\s+/).slice(0, 2).join(".");
      if (cls) s += "." + cls;
    }
    return s;
  }

  // 1. WebGL1 & WebGL2 Shader, Uniform, Texture & Draw Call Interception
  function hookWebGL(proto, versionLabel) {
    if (!proto || proto.__wuiHooked) return;
    proto.__wuiHooked = true;

    const origShaderSource = proto.shaderSource;
    if (origShaderSource) {
      proto.shaderSource = function (shader, source) {
        try {
          const src = String(source || "");
          const key = versionLabel + ":" + src.length + ":" + src.slice(0, 80);
          if (!shaderHashes.has(key) && state.shaders.length < 48) {
            shaderHashes.add(key);
            let typeStr = "UNKNOWN";
            try {
              const st = this.getShaderParameter(shader, this.SHADER_TYPE);
              if (st === this.VERTEX_SHADER) typeStr = "VERTEX";
              else if (st === this.FRAGMENT_SHADER) typeStr = "FRAGMENT";
            } catch {}
            // Extract uniform declarations directly from GLSL
            const uMatches = src.matchAll(/uniform\\s+(?:highp|mediump|lowp)?\\s*(\\w+)\\s+(\\w+)/g);
            const uniforms = [];
            for (const m of uMatches) {
              uniforms.push(m[1] + " " + m[2]);
              if (uniformSet.size < 120) uniformSet.add(m[2]);
            }
            state.shaders.push({
              version: versionLabel,
              type: typeStr,
              uniforms: uniforms.slice(0, 24),
              length: src.length,
              source: src.slice(0, 12000),
              atMs: Math.round(performance.now() - t0),
            });
            state.webglStats.uniformNames = Array.from(uniformSet);
          }
        } catch {}
        return origShaderSource.apply(this, arguments);
      };
    }

    const origTexImage2D = proto.texImage2D;
    if (origTexImage2D) {
      proto.texImage2D = function () {
        state.webglStats.texturesUploaded++;
        return origTexImage2D.apply(this, arguments);
      };
    }

    const origDrawArrays = proto.drawArrays;
    if (origDrawArrays) {
      proto.drawArrays = function () {
        if (state.webglStats.drawCalls < 100000) state.webglStats.drawCalls++;
        return origDrawArrays.apply(this, arguments);
      };
    }

    const origDrawElements = proto.drawElements;
    if (origDrawElements) {
      proto.drawElements = function () {
        if (state.webglStats.drawCalls < 100000) state.webglStats.drawCalls++;
        return origDrawElements.apply(this, arguments);
      };
    }
  }

  if (typeof WebGLRenderingContext !== "undefined") hookWebGL(WebGLRenderingContext.prototype, "WebGL1");
  if (typeof WebGL2RenderingContext !== "undefined") hookWebGL(WebGL2RenderingContext.prototype, "WebGL2");

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  if (origGetContext) {
    HTMLCanvasElement.prototype.getContext = function (type) {
      const t = String(type || "").toLowerCase();
      if (t.includes("webgl")) {
        state.webglStats.contexts++;
        if (!state.webglStats.versions.includes(t)) state.webglStats.versions.push(t);
      } else if (t === "2d") {
        state.canvas2dStats.contexts++;
      }
      return origGetContext.apply(this, arguments);
    };
  }

  // 2. WAAPI Interception (catches Motion/Framer Motion, CSS-in-JS, native WAAPI)
  const origAnimate = Element.prototype.animate;
  if (origAnimate) {
    Element.prototype.animate = function (keyframes, options) {
      try {
        if (state.waapiCalls.length < 80) {
          state.waapiCalls.push({
            target: shortSelector(this),
            atMs: Math.round(performance.now() - t0),
            duration: typeof options === "number" ? options : options?.duration,
            easing: typeof options === "object" ? options?.easing : "linear",
            delay: typeof options === "object" ? options?.delay : 0,
            keyframesSample: Array.isArray(keyframes) ? keyframes.slice(0, 3) : keyframes,
          });
        }
      } catch {}
      return origAnimate.apply(this, arguments);
    };
  }

  // 3. Page Transition Interception (View Transitions API + SPA pushState)
  if (typeof Document !== "undefined" && Document.prototype.startViewTransition) {
    const origVT = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function () {
      state.pageTransitions.viewTransitionCalls++;
      state.pageTransitions.events.push({
        type: "startViewTransition",
        url: location.href,
        atMs: Math.round(performance.now() - t0),
      });
      return origVT.apply(this, arguments);
    };
  }

  const origPushState = History.prototype.pushState;
  if (origPushState) {
    History.prototype.pushState = function (_st, _title, url) {
      state.pageTransitions.pushStateCalls++;
      state.pageTransitions.events.push({
        type: "pushState",
        url: String(url || ""),
        atMs: Math.round(performance.now() - t0),
      });
      return origPushState.apply(this, arguments);
    };
  }

  // 4. Entry / Boot Style Mutation Observer (first 4.5s captures GSAP ES-module tweens too!)
  const startObserver = () => {
    try {
      const mo = new MutationObserver((records) => {
        const elapsed = performance.now() - t0;
        if (elapsed > 4500 || state.entryMutations.length >= 160) return;
        for (const rec of records) {
          if (rec.type === "attributes" && rec.attributeName === "style" && rec.target instanceof Element) {
            const st = rec.target.getAttribute("style") || "";
            if (/transform|translate|opacity|clip-path|scale|rotate|filter/i.test(st)) {
              state.entryMutations.push({
                target: shortSelector(rec.target),
                atMs: Math.round(elapsed),
                style: st.slice(0, 160),
              });
              if (state.entryMutations.length >= 160) break;
            }
          }
        }
      });
      mo.observe(document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ["style"],
      });
    } catch {}
  };
  if (document.documentElement) startObserver();
  else window.addEventListener("DOMContentLoaded", startObserver, { once: true });

  // 5. Runtime Performance Observers (LCP, CLS, Long Tasks, Real rAF FPS)
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) state.performance.lcpMs = Math.round(last.startTime);
    }).observe({ type: "largest-contentful-paint", buffered: true });
  } catch {}

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) state.performance.cls += entry.value || 0;
      }
      state.performance.cls = Number(state.performance.cls.toFixed(4));
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}

  try {
    new PerformanceObserver((list) => {
      state.performance.longTasks += list.getEntries().length;
    }).observe({ type: "longtask", buffered: true });
  } catch {}

  // FPS Sampler via rAF
  let lastFrame = performance.now();
  let frameCount = 0;
  let bucketStart = lastFrame;
  const sampleFps = (now) => {
    frameCount++;
    if (now - bucketStart >= 500) {
      const fps = Math.round((frameCount * 1000) / (now - bucketStart));
      state.performance.fpsSamples.push(fps);
      if (state.performance.fpsSamples.length > 30) state.performance.fpsSamples.shift();
      const sum = state.performance.fpsSamples.reduce((a, b) => a + b, 0);
      state.performance.avgFps = Math.round(sum / state.performance.fpsSamples.length);
      state.performance.minFps = Math.min(...state.performance.fpsSamples);
      frameCount = 0;
      bucketStart = now;
    }
    lastFrame = now;
    requestAnimationFrame(sampleFps);
  };
  requestAnimationFrame(sampleFps);

  // Snapshot collector callable at end of sweep
  window.__WUI_COLLECT_REA_TELEMETRY__ = () => {
    try {
      state.performance.domNodeCount = document.querySelectorAll("*").length;
      let wc = 0;
      const sampleNodes = document.querySelectorAll("section, div, canvas, img, h1, h2, span");
      for (let i = 0; i < Math.min(sampleNodes.length, 400); i++) {
        const cs = getComputedStyle(sampleNodes[i]);
        if (cs.willChange && cs.willChange !== "auto") wc++;
      }
      state.performance.willChangeCount = wc;

      state.pageTransitions.hasBarba = Boolean(
        window.barba || document.querySelector('[data-barba="container"], [data-barba="wrapper"]')
      );
      state.pageTransitions.hasSwup = Boolean(window.swup || document.querySelector("#swup, .transition-fade"));

      const vtRules = [];
      for (const sheet of Array.from(document.styleSheets || [])) {
        try {
          for (const rule of Array.from(sheet.cssRules || [])) {
            const txt = rule.cssText || "";
            if (/view-transition/i.test(txt)) {
              vtRules.push(txt.slice(0, 220));
            }
          }
        } catch {}
      }
      state.pageTransitions.viewTransitionCssRules = vtRules.slice(0, 20);
    } catch {}

    // Detect ES-module GSAP / Lenis / SplitText / Pin Spacers from DOM signatures
    const domMotionSignatures = {
      pinSpacers: document.querySelectorAll(".pin-spacer").length,
      splitTextNodes: document.querySelectorAll(
        '.char, .word, .line, [class*="split-"], [data-split]'
      ).length,
      hasLenisDom: Boolean(
        window.lenis ||
          window.Lenis ||
          document.documentElement.classList.contains("lenis") ||
          document.querySelector("[data-lenis-prevent]")
      ),
      hasGsapGlobal: Boolean(window.gsap),
      hasScrollTriggerGlobal: Boolean(window.ScrollTrigger),
      hasThreeGlobal: Boolean(window.THREE),
      scrollTriggersGlobal: (() => {
        try {
          if (window.ScrollTrigger && typeof window.ScrollTrigger.getAll === "function") {
            return window.ScrollTrigger.getAll().slice(0, 24).map((st) => ({
              trigger: shortSelector(st.trigger),
              pin: Boolean(st.pin || st.vars?.pin),
              scrub: st.vars?.scrub ?? false,
              start: st.vars?.start || "top bottom",
              end: st.vars?.end || "bottom top",
            }));
          }
        } catch {}
        return [];
      })(),
    };

    return {
      ...state,
      domMotionSignatures,
    };
  };
})();
`;
