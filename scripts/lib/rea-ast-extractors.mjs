/**
 * scripts/lib/rea-ast-extractors.mjs
 *
 * Symbol-Alias & Pattern-Graph Analyzer for minified ES-module production bundles.
 * Resolves obfuscated/aliased imports (e.g. `import * as a from "three"`,
 * `import { gsap as t } from "gsap"`) and extracts:
 * - Aliased Three.js lights, materials, cameras, render targets, `onBeforeCompile` hooks
 * - Inline GLSL Vertex & Fragment shader template literals
 * - Aliased GSAP timelines, ScrollTriggers, SplitText, Flip, CustomEase, quickTo
 * - Spring / SmoothDamp / Lenis physics constants
 */

export function extractAliasedTelemetry(jsSource = "") {
  const result = {
    threeAliases: [],
    gsapAliases: [],
    lenisDetected: false,
    threeClassesUsed: [],
    aliasedLights: [],
    inlineShaders: [],
    gsapCallCount: 0,
    springConstants: {},
    viewTransitionDetected: false,
  };

  if (!jsSource || jsSource.length < 20) return result;

  // 1. Discover ES-module namespace/default aliases for Three.js & GSAP
  const threeAliasMatches = jsSource.matchAll(
    /import\s*(?:\*\s*as\s+(\w+)|(\w+))\s*from\s*["'][^"']*three[^"']*["']/gi
  );
  for (const m of threeAliasMatches) {
    const alias = m[1] || m[2];
    if (alias && !result.threeAliases.includes(alias)) result.threeAliases.push(alias);
  }
  if (/\bTHREE\./.test(jsSource) && !result.threeAliases.includes("THREE")) {
    result.threeAliases.push("THREE");
  }

  const gsapAliasMatches = jsSource.matchAll(
    /import\s*(?:\*\s*as\s+(\w+)|(\w+)|\{[^}]*\bgsap\s+as\s+(\w+)[^}]*\})\s*from\s*["'][^"']*gsap[^"']*["']/gi
  );
  for (const m of gsapAliasMatches) {
    const alias = m[1] || m[2] || m[3];
    if (alias && !result.gsapAliases.includes(alias)) result.gsapAliases.push(alias);
  }
  if (/\bgsap\./i.test(jsSource) && !result.gsapAliases.includes("gsap")) {
    result.gsapAliases.push("gsap");
  }

  // 2. Scan for Three.js class instantiations across ALL discovered aliases (plus bare constructor names)
  const threeClasses = [
    "WebGLRenderer",
    "WebGLRenderTarget",
    "PerspectiveCamera",
    "OrthographicCamera",
    "MeshPhysicalMaterial",
    "MeshStandardMaterial",
    "MeshLambertMaterial",
    "ShaderMaterial",
    "RawShaderMaterial",
    "PMREMGenerator",
    "PlaneGeometry",
    "SphereGeometry",
    "CylinderGeometry",
    "BufferGeometry",
    "InstancedMesh",
    "Raycaster",
    "EffectComposer",
    "CanvasTexture",
    "HalfFloatType",
  ];

  const foundClasses = new Set();
  for (const cls of threeClasses) {
    const aliasGroup = result.threeAliases.length
      ? `(?:${result.threeAliases.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\.${cls}`
      : `\\b${cls}\\b`;
    if (new RegExp(`(?:new\\s+)?(?:${aliasGroup}|\\b${cls}\\b)`).test(jsSource)) {
      foundClasses.add(cls);
    }
  }
  result.threeClassesUsed = Array.from(foundClasses);

  // 3. Aliased Lights (catches `new a.DirectionalLight(16777215, 0.5*Math.PI)`)
  const lightPrefixes = result.threeAliases.length
    ? `(?:${result.threeAliases.join("|")})\\.`
    : `(?:\\w+\\.)?`;
  const lightRegex = new RegExp(
    `new\\s+${lightPrefixes}(DirectionalLight|AmbientLight|PointLight|SpotLight|HemisphereLight|RectAreaLight)\\s*\\(([^)]{1,80})\\)`,
    "g"
  );
  let lCount = 0;
  for (const m of jsSource.matchAll(lightRegex)) {
    if (lCount++ >= 16) break;
    result.aliasedLights.push({ type: m[1], args: m[2].trim() });
  }

  // 4. Inline GLSL Shaders inside template literals or onBeforeCompile
  const glslMatches = jsSource.matchAll(/`([^`]{40,4000})`/g);
  for (const m of glslMatches) {
    const body = m[1];
    if (
      /void\s+main\s*\(|gl_Position|gl_FragColor|#include\s*<begin_vertex>|#include\s*<opaque_fragment>|uniform\s+(?:float|vec[234]|sampler2D)/i.test(
        body
      )
    ) {
      if (result.inlineShaders.length < 16) {
        result.inlineShaders.push({
          kind: /gl_Position|begin_vertex/.test(body)
            ? "VERTEX"
            : /gl_FragColor|opaque_fragment|alphatest_fragment/.test(body)
            ? "FRAGMENT"
            : "GLSL",
          snippet: body.trim().slice(0, 1400),
        });
      }
    }
  }

  // 5. Aliased GSAP tween/timeline call counter
  const gsapPrefixes = result.gsapAliases.length ? result.gsapAliases : ["gsap"];
  for (const gp of gsapPrefixes) {
    const re = new RegExp(
      `\\b${gp}\\.(?:to|from|fromTo|set|timeline|quickTo|quickSetter|matchMedia|context)\\s*\\(`,
      "g"
    );
    const hits = jsSource.match(re);
    if (hits) result.gsapCallCount += hits.length;
  }

  // 6. Lenis / View Transitions / Spring Physics Constants
  result.lenisDetected = /\bLenis\b|smoothWheel|wheelMultiplier|autoRaf/.test(jsSource);
  result.viewTransitionDetected = /startViewTransition|view-transition-name/.test(jsSource);

  const springKeys = [
    "lerp",
    "stiffness",
    "damping",
    "mass",
    "friction",
    "tension",
    "smoothTime",
    "scrub",
    "wheelMultiplier",
    "touchMultiplier",
  ];
  for (const key of springKeys) {
    const m = jsSource.match(new RegExp(`\\b${key}\\s*[:=]\\s*([0-9.]+)`));
    if (m) result.springConstants[key] = parseFloat(m[1]);
  }

  return result;
}
