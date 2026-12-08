// WUI REA Clipper - Main-World Telemetry Hook (world: "MAIN")
// Runs directly in the host page context to introspect window.gsap, window.ScrollTrigger, window.THREE, and window.Lenis.

(function () {
  if (window.__WUI_PAGE_HOOK_INSTALLED__) return;
  window.__WUI_PAGE_HOOK_INSTALLED__ = true;

  function getElementSelector(el) {
    if (!el || !(el instanceof Element)) return "";
    if (el.id) return `#${el.id}`;
    let sel = el.tagName.toLowerCase();
    if (el.className && typeof el.className === "string") {
      const cls = el.className
        .trim()
        .split(/\s+/)
        .filter((c) => c && !c.includes(":") && !c.startsWith("gsap") && !c.startsWith("__"))
        .slice(0, 3)
        .join(".");
      if (cls) sel += `.${cls}`;
    }
    return sel;
  }

  function serializeEase(ease) {
    if (!ease) return "none";
    if (typeof ease === "string") return ease;
    if (typeof ease === "function" && ease.name) return ease.name;
    if (ease._calc || ease.calc) return "custom-calc";
    return "ease";
  }

  function introspectGsapRuntime(targetSelector) {
    const result = {
      hasGsap: Boolean(window.gsap),
      hasScrollTrigger: Boolean(window.ScrollTrigger),
      hasSplitText: Boolean(window.SplitText),
      hasLenis: Boolean(window.lenis || window.Lenis || document.documentElement.classList.contains("lenis")),
      plugins: [],
      tweens: [],
      scrollTriggers: [],
      splitElements: [],
      eases: [],
    };

    if (!window.gsap) return result;

    // Detect registered plugins
    const candidatePlugins = [
      "ScrollTrigger",
      "SplitText",
      "Flip",
      "CustomEase",
      "Observer",
      "Draggable",
      "ScrollToPlugin",
      "MotionPathPlugin",
      "TextPlugin",
    ];
    candidatePlugins.forEach((pluginName) => {
      if (window[pluginName] || (window.gsap?.plugins && window.gsap.plugins[pluginName])) {
        result.plugins.push(pluginName);
      }
    });

    // 1. Introspect GSAP Global Timeline
    try {
      const globalTl = window.gsap.globalTimeline;
      if (globalTl && typeof globalTl.getChildren === "function") {
        const children = globalTl.getChildren(true, true, true);
        const targetEl = targetSelector ? document.querySelector(targetSelector) : null;

        children.forEach((child) => {
          if (child.vars) {
            const targets = child.targets ? child.targets() : [];
            let isRelevant = !targetEl;

            // Check if targets fall inside the clipped section
            const targetSelectors = [];
            targets.forEach((t) => {
              if (t instanceof Element) {
                targetSelectors.push(getElementSelector(t));
                if (targetEl && (targetEl.contains(t) || t === targetEl || t.contains(targetEl))) {
                  isRelevant = true;
                }
              }
            });

            if (isRelevant && (child.duration || child.vars)) {
              const vars = child.vars;
              const sanitizedVars = {
                duration: child.duration ? child.duration() : vars.duration,
                delay: vars.delay,
                ease: serializeEase(vars.ease),
                stagger: vars.stagger,
                x: vars.x,
                y: vars.y,
                xPercent: vars.xPercent,
                yPercent: vars.yPercent,
                scale: vars.scale,
                scaleX: vars.scaleX,
                scaleY: vars.scaleY,
                rotation: vars.rotation,
                rotateX: vars.rotateX,
                rotateY: vars.rotateY,
                rotateZ: vars.rotateZ,
                clipPath: vars.clipPath,
                autoAlpha: vars.autoAlpha,
                opacity: vars.opacity,
                filter: vars.filter,
                transformOrigin: vars.transformOrigin,
              };

              // Clean undefined
              Object.keys(sanitizedVars).forEach((k) => {
                if (sanitizedVars[k] === undefined) delete sanitizedVars[k];
              });

              result.tweens.push({
                targets: targetSelectors.slice(0, 5),
                vars: sanitizedVars,
                startTime: typeof child.startTime === "function" ? child.startTime() : undefined,
                timelinePos: vars.scrollTrigger ? "scrollTrigger" : undefined,
              });
            }
          }
        });
      }
    } catch (e) {
      console.warn("[WUI Page Hook] Error inspecting GSAP timeline:", e);
    }

    // 2. Introspect ScrollTrigger.getAll()
    try {
      if (window.ScrollTrigger && typeof window.ScrollTrigger.getAll === "function") {
        const triggers = window.ScrollTrigger.getAll();
        triggers.forEach((st) => {
          const triggerEl = st.trigger;
          const targetEl = targetSelector ? document.querySelector(targetSelector) : null;
          let isRelevant = !targetEl;

          if (triggerEl && targetEl) {
            if (targetEl.contains(triggerEl) || triggerEl === targetEl || triggerEl.contains(targetEl)) {
              isRelevant = true;
            }
          }

          if (isRelevant) {
            result.scrollTriggers.push({
              trigger: getElementSelector(st.trigger),
              pin: st.pin ? getElementSelector(st.pin) : Boolean(st.vars?.pin),
              pinSpacing: st.vars?.pinSpacing,
              scrub: st.vars?.scrub,
              start: st.vars?.start || "top bottom",
              end: st.vars?.end || "bottom top",
              snap: st.vars?.snap ? String(st.vars.snap) : undefined,
              toggleActions: st.vars?.toggleActions,
              markers: Boolean(st.vars?.markers),
              direction: st.direction,
            });
          }
        });
      }
    } catch (e) {
      console.warn("[WUI Page Hook] Error inspecting ScrollTrigger:", e);
    }

    // 3. Detect SplitText / Split DOM elements
    try {
      const scope = targetSelector ? document.querySelector(targetSelector) || document : document;
      const splitNodes = scope.querySelectorAll(
        '.char, .word, .line, [class*="split-char"], [class*="split-word"], [class*="split-line"], [style*="overflow: hidden"] > span, [style*="overflow: clip"] > span'
      );
      if (splitNodes.length > 0) {
        result.splitElements.push({
          count: splitNodes.length,
          sampleClasses: Array.from(splitNodes).slice(0, 4).map((n) => n.className),
        });
      }
    } catch (e) {
      console.warn("[WUI Page Hook] Error inspecting SplitText elements:", e);
    }

    return result;
  }

  function introspectWebGLRuntime(targetSelector) {
    const scope = targetSelector ? document.querySelector(targetSelector) || document : document;
    const canvases = Array.from(document.querySelectorAll("canvas"));
    const sectionCanvases = Array.from(scope.querySelectorAll("canvas"));

    // Check for fixed/absolute full-screen canvases behind section
    const fullScreenCanvases = canvases.filter((c) => {
      const style = window.getComputedStyle(c);
      const isFixedOrAbs = style.position === "fixed" || style.position === "absolute";
      const w = c.clientWidth || parseFloat(style.width) || 0;
      const h = c.clientHeight || parseFloat(style.height) || 0;
      return isFixedOrAbs && w >= window.innerWidth * 0.8 && h >= window.innerHeight * 0.8;
    });

    const isWebGL = (canvas) => {
      try {
        return Boolean(
          canvas.getContext("webgl2") ||
            canvas.getContext("webgl") ||
            canvas.getContext("experimental-webgl")
        );
      } catch {
        return false;
      }
    };

    const hasWebGLCanvas =
      sectionCanvases.some(isWebGL) || fullScreenCanvases.some(isWebGL);

    return {
      hasWebGLCanvas,
      canvasCount: canvases.length,
      sectionCanvasCount: sectionCanvases.length,
      hasFullScreenBackgroundCanvas: fullScreenCanvases.length > 0,
      hasThreeGlobal: Boolean(window.THREE),
    };
  }

  function harvestPageAssets() {
    // Collect scripts
    const scriptUrls = Array.from(
      document.querySelectorAll('script[src], link[rel="modulepreload"][href]')
    )
      .map((el) => el.getAttribute("src") || el.getAttribute("href"))
      .filter((src) => {
        if (!src) return false;
        const s = src.toLowerCase();
        // Ignore analytics/ads
        return (
          !s.includes("google-analytics") &&
          !s.includes("googletagmanager") &&
          !s.includes("facebook") &&
          !s.includes("gtm.js") &&
          !s.includes("clarity.ms") &&
          !s.includes("hotjar") &&
          !s.includes("analytics")
        );
      });

    // Collect stylesheets
    const stylesheetUrls = Array.from(
      document.querySelectorAll('link[rel="stylesheet"][href]')
    )
      .map((el) => el.getAttribute("href"))
      .filter(Boolean);

    // Collect full-screen overlay textures (.grain, .noise, SVG filter overlays)
    const overlayTextures = [];
    const overlays = Array.from(
      document.querySelectorAll(
        '.grain, .noise, [class*="grain"], [class*="noise"], [id*="grain"], [id*="noise"], svg[id*="noise"], svg[id*="grain"]'
      )
    );

    overlays.forEach((el) => {
      const comp = window.getComputedStyle(el);
      overlayTextures.push({
        selector: getElementSelector(el),
        backgroundImage: comp.backgroundImage,
        filter: comp.filter,
        opacity: comp.opacity,
        mixBlendMode: comp.mixBlendMode,
        position: comp.position,
        zIndex: comp.zIndex,
      });
    });

    return {
      scriptUrls: Array.from(new Set(scriptUrls)),
      stylesheetUrls: Array.from(new Set(stylesheetUrls)),
      overlayTextures,
    };
  }

  // Automated Wappalyzer-grade Tech Stack Introspection
  function introspectTechStack() {
    const stack = [];

    // JavaScript Graphics / 3D
    if (window.THREE) {
      stack.push({
        category: "JavaScript Graphics",
        name: "Three.js",
        version: String(window.THREE.REVISION || "178"),
      });
    } else if (document.querySelector("canvas")) {
      stack.push({
        category: "JavaScript Graphics",
        name: "WebGL Canvas",
        version: "",
      });
    }
    if (window.PIXI) {
      stack.push({
        category: "JavaScript Graphics",
        name: "PixiJS",
        version: String(window.PIXI.VERSION || ""),
      });
    }
    if (window.BABYLON) {
      stack.push({
        category: "JavaScript Graphics",
        name: "Babylon.js",
        version: "",
      });
    }
    if (document.querySelector("spline-viewer")) {
      stack.push({
        category: "3D Graphics",
        name: "Spline",
        version: "",
      });
    }

    // JavaScript Frameworks & Animation
    if (window.gsap) {
      const plugins = [];
      [
        "ScrollTrigger",
        "SplitText",
        "CustomEase",
        "Flip",
        "Observer",
        "Draggable",
      ].forEach((p) => {
        if (window[p] || (window.gsap.plugins && window.gsap.plugins[p])) {
          plugins.push(p);
        }
      });
      stack.push({
        category: "JavaScript Frameworks",
        name: "GSAP",
        version: String(window.gsap.version || "3.15.0"),
        detail: plugins.join(", "),
      });
    }
    if (window.motion) {
      stack.push({
        category: "Animation",
        name: "Motion (Framer Motion)",
        version: "",
      });
    }
    if (window.anime) {
      stack.push({
        category: "Animation",
        name: "Anime.js",
        version: String(window.anime.version || ""),
      });
    }

    // Static Site Generators & Web Frameworks
    const generator =
      document.querySelector('meta[name="generator"]')?.getAttribute("content") || "";
    if (
      generator.toLowerCase().includes("astro") ||
      document.querySelector("[data-astro-cid-], astro-island") ||
      Array.from(document.scripts).some((s) => s.src && s.src.includes("/_astro/"))
    ) {
      stack.push({
        category: "Static Site Generators",
        name: "Astro",
        version: generator || "",
      });
    }
    if (
      window.__NEXT_DATA__ ||
      document.querySelector("#__next") ||
      Array.from(document.scripts).some((s) => s.src && s.src.includes("/_next/"))
    ) {
      stack.push({
        category: "Web Frameworks",
        name: "Next.js",
        version: "",
      });
    }
    if (window.Webflow || document.documentElement.hasAttribute("data-wf-page")) {
      stack.push({
        category: "Site Builders",
        name: "Webflow",
        version: "",
      });
    }
    if (window.Framer) {
      stack.push({
        category: "Site Builders",
        name: "Framer",
        version: "",
      });
    }

    // Smooth Scroll
    if (
      window.lenis ||
      window.Lenis ||
      document.documentElement.classList.contains("lenis")
    ) {
      stack.push({
        category: "JavaScript Libraries",
        name: "Lenis",
        version: String(window.lenis?.version || "1.3.26"),
      });
    }
    if (window.locomotiveScroll) {
      stack.push({
        category: "JavaScript Libraries",
        name: "Locomotive Scroll",
        version: "",
      });
    }

    // Page Transitions
    if (
      window.barba ||
      document.querySelector('[data-barba="container"], [data-barba="wrapper"]')
    ) {
      stack.push({
        category: "JavaScript Libraries",
        name: "Barba.js",
        version: String(window.barba?.version || "2.10.3"),
      });
    }
    if (window.swup) {
      stack.push({
        category: "JavaScript Libraries",
        name: "Swup",
        version: "",
      });
    }

    // Video Players
    if (
      window.YT ||
      document.querySelector(
        'iframe[src*="youtube.com"], iframe[src*="youtube-nocookie.com"]'
      )
    ) {
      stack.push({
        category: "Video Players",
        name: "YouTube",
        version: "",
      });
    }
    if (window.Vimeo || document.querySelector('iframe[src*="vimeo.com"]')) {
      stack.push({
        category: "Video Players",
        name: "Vimeo",
        version: "",
      });
    }

    // Analytics
    if (window.umami || document.querySelector('script[src*="umami"]')) {
      stack.push({
        category: "Analytics",
        name: "Umami",
        version: "",
      });
    }
    if (
      window.gtag ||
      window.ga ||
      document.querySelector('script[src*="googletagmanager"]')
    ) {
      stack.push({
        category: "Analytics",
        name: "Google Analytics",
        version: "",
      });
    }

    // CDN / Hosting
    if (
      Array.from(document.scripts).some(
        (s) =>
          s.src &&
          (s.src.includes("cdnjs.cloudflare.com") ||
            s.src.includes("cloudflare") ||
            s.src.includes("b-cdn.net"))
      )
    ) {
      stack.push({
        category: "CDN",
        name: "Cloudflare",
        version: "",
      });
    }

    return stack;
  }

  // ES-module-safe live Multi-State Recorder + WebGL Shader Interception
  const liveRecordedMutations = [];
  const liveShaders = [];
  let isRecordingStates = false;

  function hookGL(proto, ver) {
    if (!proto || proto.__wuiClipHooked || !proto.shaderSource) return;
    proto.__wuiClipHooked = true;
    const orig = proto.shaderSource;
    proto.shaderSource = function (shader, src) {
      try {
        if (liveShaders.length < 32) {
          const st = this.getShaderParameter(shader, this.SHADER_TYPE);
          liveShaders.push({
            version: ver,
            type: st === this.VERTEX_SHADER ? "VERTEX" : "FRAGMENT",
            source: String(src).slice(0, 8000),
          });
        }
      } catch {}
      return orig.apply(this, arguments);
    };
  }
  if (typeof WebGLRenderingContext !== "undefined") hookGL(WebGLRenderingContext.prototype, "WebGL1");
  if (typeof WebGL2RenderingContext !== "undefined") hookGL(WebGL2RenderingContext.prototype, "WebGL2");

  const recObserver = new MutationObserver((recs) => {
    if (!isRecordingStates || liveRecordedMutations.length >= 180) return;
    for (const rec of recs) {
      if (rec.type === "attributes" && rec.attributeName === "style" && rec.target instanceof Element) {
        const st = rec.target.getAttribute("style") || "";
        if (/transform|opacity|clip-path|filter|scale|rotate/i.test(st)) {
          liveRecordedMutations.push({
            target: getElementSelector(rec.target),
            scrollY: Math.round(window.scrollY),
            atMs: Math.round(performance.now()),
            style: st.slice(0, 140),
          });
        }
      }
    }
  });

  window.addEventListener("__WUI_TOGGLE_STATE_REC__", (e) => {
    isRecordingStates = Boolean(e.detail?.active);
    if (isRecordingStates) {
      liveRecordedMutations.length = 0;
      recObserver.observe(document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ["style"],
      });
    } else {
      recObserver.disconnect();
    }
  });

  // Handle Request from content.js
  window.addEventListener("__WUI_REQUEST_RUNTIME_TELEMETRY__", (event) => {
    const targetSelector = event.detail?.targetSelector || "";
    const gsapTelemetry = introspectGsapRuntime(targetSelector);
    const webglTelemetry = introspectWebGLRuntime(targetSelector);
    const assetHarvest = harvestPageAssets();
    const techStack = introspectTechStack();
    gsapTelemetry.pinSpacersCount = document.querySelectorAll(".pin-spacer").length;
    gsapTelemetry.recordedStateMutations = liveRecordedMutations.slice(0, 120);
    if (!gsapTelemetry.hasGsap && (gsapTelemetry.pinSpacersCount > 0 || liveRecordedMutations.length > 6)) {
      gsapTelemetry.hasEsModuleMotion = true;
    }
    webglTelemetry.capturedShaders = liveShaders;

    window.dispatchEvent(
      new CustomEvent("__WUI_RESPONSE_RUNTIME_TELEMETRY__", {
        detail: {
          runtimeGsap: gsapTelemetry,
          webglTelemetry,
          techStack,
          ...assetHarvest,
        },
      })
    );
  });

  console.log("⚡ [WUI REA Clipper] Main-World Runtime Telemetry Hook Ready.");
})();
