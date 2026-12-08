// WUI REA Clipper - Isolated Shadow-DOM Content Script
(function () {
  if (window.__WUI_CLIPPER_LOADED__) {
    // If already loaded, toggle visibility
    const host = document.getElementById("__wui_clipper_host__");
    if (host) {
      host.style.display = host.style.display === "none" ? "block" : "none";
    }
    return;
  }
  window.__WUI_CLIPPER_LOADED__ = true;

  // Listen for background toggle commands
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "TOGGLE_HUD") {
      const host = document.getElementById("__wui_clipper_host__");
      if (host) {
        host.style.display = host.style.display === "none" ? "block" : "none";
      }
    }
  });

  // Inject Main-World Page Hook to introspect window.gsap, window.ScrollTrigger, and window.THREE
  function injectPageHook() {
    try {
      const script = document.createElement("script");
      script.src = chrome.runtime.getURL("page-hook.js");
      (document.head || document.documentElement).appendChild(script);
    } catch (e) {
      console.warn("[WUI Clipper] Could not inject page-hook.js:", e);
    }
  }
  injectPageHook();

  function requestPageTelemetry(targetSelector) {
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        window.removeEventListener("__WUI_RESPONSE_RUNTIME_TELEMETRY__", onResponse);
        resolve({
          runtimeGsap: null,
          webglTelemetry: null,
          techStack: [],
          scriptUrls: [],
          stylesheetUrls: [],
          overlayTextures: [],
        });
      }, 600);

      function onResponse(e) {
        clearTimeout(timeoutId);
        window.removeEventListener("__WUI_RESPONSE_RUNTIME_TELEMETRY__", onResponse);
        resolve(e.detail || {});
      }

      window.addEventListener("__WUI_RESPONSE_RUNTIME_TELEMETRY__", onResponse);
      window.dispatchEvent(
        new CustomEvent("__WUI_REQUEST_RUNTIME_TELEMETRY__", {
          detail: { targetSelector },
        })
      );
    });
  }

  // State
  let currentMode = "browse"; // "browse" | "pick" | "draw"
  let hoveredElement = null;
  let selectedElement = null;
  let isDraggingHud = false;
  let hudOffsetX = 0, hudOffsetY = 0;

  // Create isolated Shadow-DOM Host
  const host = document.createElement("div");
  host.id = "__wui_clipper_host__";
  host.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });

  // 23 Pre-seeded Categories
  const DEFAULT_CATEGORIES = [
    { slug: "sections-layouts", label: "Sections & Layouts" },
    { slug: "sliders-marquees", label: "Sliders & Marquees" },
    { slug: "scroll-animations", label: "Scroll & Parallax" },
    { slug: "utilities-scripts", label: "Utilities & Scripts" },
    { slug: "buttons", label: "Buttons & Links" },
    { slug: "gallery-images", label: "Gallery & Images" },
    { slug: "cursor-animations", label: "Cursor & Pointers" },
    { slug: "navigations-menus", label: "Menus & Navigation" },
    { slug: "page-transitions", label: "Page Transitions" },
    { slug: "text-animations", label: "Text Animations" },
    { slug: "video-audio", label: "Video & Audio" },
    { slug: "gimmicks", label: "Gimmicks" },
    { slug: "dropdowns-info", label: "Dropdowns & Information" },
    { slug: "hover-interactions", label: "Hover Interactions" },
    { slug: "loaders-intros", label: "Loaders & Intros" },
    { slug: "visual-effects", label: "Visual Effects" },
    { slug: "filter-sorting", label: "Filter & Sorting" },
    { slug: "forms", label: "Forms & Inputs" },
    { slug: "lists", label: "Lists & Directories" },
    { slug: "backgrounds", label: "Backgrounds" },
    { slug: "3d-webgl", label: "3D & WebGL" },
    { slug: "overlays-popovers", label: "Overlays & Popovers" },
    { slug: "templates", label: "Full-Page Templates" },
  ];

  // Compute default slug from hostname and page title
  const domain = window.location.hostname.replace(/^www\./, "").split(".")[0] || "section";
  const defaultSlug = `${domain}-section-01`.toLowerCase().replace(/[^a-z0-9_-]/g, "-");

  // In-Shadow Styles
  const style = document.createElement("style");
  style.textContent = `
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    
    .hud-bar {
      position: fixed;
      top: 14px;
      right: 18px;
      pointer-events: auto;
      background: rgba(9, 9, 11, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(20px);
      border-radius: 12px;
      padding: 10px 14px;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(168, 85, 247, 0.25);
      color: #fafafa;
      font-size: 11px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 320px;
      user-select: none;
      transition: opacity 0.1s ease;
    }

    .hud-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: move;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .hud-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      color: #c084fc;
      font-size: 11px;
    }

    .hud-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #a855f7;
      box-shadow: 0 0 8px #a855f7;
    }

    .hud-close {
      background: rgba(255, 255, 255, 0.1);
      border: none;
      color: #a1a1aa;
      width: 18px;
      height: 18px;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
    }
    .hud-close:hover { background: rgba(255, 255, 255, 0.2); color: #fff; }

    .mode-group {
      display: flex;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 6px;
      padding: 2px;
      gap: 2px;
    }

    .mode-btn {
      flex: 1;
      background: transparent;
      border: none;
      color: #a1a1aa;
      padding: 5px 6px;
      border-radius: 4px;
      font-size: 10px;
      cursor: pointer;
      text-align: center;
      transition: all 0.15s;
    }
    .mode-btn.active {
      background: #27272a;
      color: #fff;
      font-weight: 600;
    }
    .mode-btn.active.pick {
      background: #0284c7;
      color: #fff;
    }

    .meta-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .meta-field {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .meta-label {
      font-size: 9px;
      color: #a1a1aa;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .meta-input, .meta-select {
      width: 100%;
      background: #000;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 4px;
      padding: 4px 6px;
      color: #fff;
      font-size: 10px;
      outline: none;
    }
    .meta-input:focus, .meta-select:focus {
      border-color: #a855f7;
    }

    .clip-btn {
      width: 100%;
      background: linear-gradient(135deg, #9333ea, #06b6d4);
      color: #fff;
      font-weight: 700;
      border: none;
      padding: 8px 12px;
      border-radius: 6px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(147, 51, 234, 0.4);
      font-size: 11px;
      transition: opacity 0.15s, transform 0.1s;
    }
    .clip-btn:hover { opacity: 0.95; transform: translateY(-1px); }
    .clip-btn:active { transform: translateY(0); }
    .clip-btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .status-banner {
      font-size: 10px;
      padding: 6px 8px;
      border-radius: 4px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.3);
      color: #34d399;
      display: none;
      text-align: center;
    }

    /* Target Element Live Outline */
    .highlight-overlay {
      position: fixed;
      display: none;
      pointer-events: none;
      border: 2px solid #06b6d4;
      background: rgba(6, 182, 212, 0.12);
      box-shadow: 0 0 16px rgba(6, 182, 212, 0.4);
      z-index: 2147483640;
      transition: all 0.05s ease-out;
      border-radius: 4px;
    }

    .highlight-badge {
      position: fixed;
      display: none;
      pointer-events: none;
      background: #09090b;
      color: #38bdf8;
      border: 1px solid #0284c7;
      border-radius: 4px;
      padding: 2px 7px;
      font-size: 10px;
      font-weight: 700;
      z-index: 2147483641;
      box-shadow: 0 4px 12px rgba(0,0,0,0.6);
      white-space: nowrap;
    }
  `;

  shadow.appendChild(style);

  // Outline Overlays in Shadow DOM
  const overlay = document.createElement("div");
  overlay.className = "highlight-overlay";
  shadow.appendChild(overlay);

  const badge = document.createElement("div");
  badge.className = "highlight-badge";
  shadow.appendChild(badge);

  // HUD Bar Container
  const hud = document.createElement("div");
  hud.className = "hud-bar";
  hud.innerHTML = `
    <div class="hud-header" id="__wui_drag_handle">
      <div class="hud-title">
        <span class="hud-dot"></span>
        <span>WUI CLIPPER // 99.9%</span>
      </div>
      <button class="hud-close" id="__wui_close_btn" title="Hide (Alt+S to toggle)">✕</button>
    </div>

    <div class="mode-group">
      <button class="mode-btn active" id="__wui_btn_browse">Browse</button>
      <button class="mode-btn" id="__wui_btn_pick">Pick</button><button class="mode-btn" id="__wui_btn_rec" title="Record live hover/click/scroll DOM state mutations">● REC</button>
    </div>

    <div class="meta-field">
      <label class="meta-label">Block Slug</label>
      <input type="text" class="meta-input" id="__wui_slug_input" value="${defaultSlug}" />
    </div>

    <div class="meta-row">
      <div class="meta-field">
        <label class="meta-label">Type</label>
        <select class="meta-select" id="__wui_item_type_select">
          <option value="primitive">⚡ Primitive</option>
          <option value="section" selected>📐 Section</option>
          <option value="template">🖥️ Full Template</option>
        </select>
      </div>

      <div class="meta-field">
        <label class="meta-label">Category</label>
        <select class="meta-select" id="__wui_cat_select">
          <!-- Populated dynamically -->
        </select>
      </div>
    </div>

    <div class="meta-row">
      <div class="meta-field" style="grid-column: span 2;">
        <label class="meta-label">Theme</label>
        <select class="meta-select" id="__wui_theme_select">
          <option value="original" selected>original (bespoke)</option><option value="obsidian">obsidian</option>
          <option value="cream">cream</option>
          <option value="alabaster">alabaster</option>
          <option value="stone">stone</option>
          <option value="cobalt">cobalt</option>
        </select>
      </div>
    </div>

    <button class="clip-btn" id="__wui_btn_clip">⚡ Clip to WUI Lab</button>
    <div class="status-banner" id="__wui_status"></div>
  `;

  shadow.appendChild(hud);

  // Dragging logic
  const handle = hud.querySelector("#__wui_drag_handle");
  handle.addEventListener("mousedown", (e) => {
    if (e.target.tagName === "BUTTON") return;
    isDraggingHud = true;
    hudOffsetX = e.clientX - hud.offsetLeft;
    hudOffsetY = e.clientY - hud.offsetTop;
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDraggingHud) return;
    hud.style.left = `${e.clientX - hudOffsetX}px`;
    hud.style.top = `${e.clientY - hudOffsetY}px`;
    hud.style.right = "auto";
  });

  window.addEventListener("mouseup", () => {
    isDraggingHud = false;
  });

  // Mode button handlers
  const btnBrowse = hud.querySelector("#__wui_btn_browse");
  const btnPick = hud.querySelector("#__wui_btn_pick"); const btnRec = hud.querySelector("#__wui_btn_rec"); let isRecordingStates = false;
  const slugInput = hud.querySelector("#__wui_slug_input");
  const itemTypeSelect = hud.querySelector("#__wui_item_type_select");
  const catSelect = hud.querySelector("#__wui_cat_select");
  const themeSelect = hud.querySelector("#__wui_theme_select");
  const btnClip = hud.querySelector("#__wui_btn_clip");
  const statusBanner = hud.querySelector("#__wui_status");
  const closeBtn = hud.querySelector("#__wui_close_btn");

  // Dynamic Categories Management
  function populateCategories(cats, selectedSlug) {
    if (!catSelect) return;
    const current = selectedSlug || catSelect.value || "sections-layouts";
    catSelect.innerHTML = "";
    cats.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.slug;
      opt.textContent = c.label || c.slug;
      if (c.slug === current) opt.selected = true;
      catSelect.appendChild(opt);
    });
    const newOpt = document.createElement("option");
    newOpt.value = "__new__";
    newOpt.textContent = "+ New Category...";
    catSelect.appendChild(newOpt);
  }

  // Pre-seed categories immediately
  populateCategories(DEFAULT_CATEGORIES, "sections-layouts");

  // Fetch dynamic categories from background bridge
  try {
    chrome.runtime.sendMessage({ action: "FETCH_CATEGORIES" }, (res) => {
      if (res && res.ok && Array.isArray(res.data?.categories)) {
        populateCategories(res.data.categories, catSelect.value);
      }
    });
  } catch (e) {}

  // Handle + New Category creation in extension
  catSelect.addEventListener("change", () => {
    if (catSelect.value === "__new__") {
      const label = window.prompt("Enter new WUI Category label (e.g. Audio Visualizer):");
      if (!label || !label.trim()) {
        catSelect.value = "sections-layouts";
        return;
      }
      chrome.runtime.sendMessage(
        { action: "CREATE_CATEGORY", payload: { label: label.trim() } },
        (res) => {
          if (res && res.ok && res.data?.category) {
            const newCat = res.data.category;
            if (Array.isArray(res.data.categories)) {
              populateCategories(res.data.categories, newCat.slug);
            } else {
              const opt = document.createElement("option");
              opt.value = newCat.slug;
              opt.textContent = newCat.label;
              catSelect.insertBefore(opt, catSelect.lastElementChild);
              catSelect.value = newCat.slug;
            }
          } else {
            alert("Could not register category with WUI server. Check if http://localhost:3000 is running.");
            catSelect.value = "sections-layouts";
          }
        }
      );
    }
  });

  // Handle Target Granularity Switching
  itemTypeSelect.addEventListener("change", () => {
    const val = itemTypeSelect.value;
    if (val === "template") {
      selectedElement = document.body;
      catSelect.value = "templates";
      slugInput.value = `${domain}-template-01`.toLowerCase();
      overlay.style.display = "block";
      overlay.style.top = "0px";
      overlay.style.left = "0px";
      overlay.style.width = "100vw";
      overlay.style.height = "100vh";
      overlay.style.borderColor = "#06b6d4";
      badge.style.display = "block";
      badge.style.top = "8px";
      badge.style.left = "8px";
      badge.textContent = "SELECTED: <FULL-PAGE TEMPLATE>";
    } else if (val === "primitive") {
      if (catSelect.value === "templates" || catSelect.value === "sections-layouts") {
        catSelect.value = "buttons";
      }
      slugInput.value = `${domain}-primitive-01`.toLowerCase();
    } else {
      if (catSelect.value === "buttons" || catSelect.value === "templates") {
        catSelect.value = "sections-layouts";
      }
      slugInput.value = `${domain}-section-01`.toLowerCase();
    }
  });

  closeBtn.addEventListener("click", () => {
    host.style.display = "none";
  });

  btnBrowse.addEventListener("click", () => {
    currentMode = "browse";
    btnBrowse.className = "mode-btn active";
    btnPick.className = "mode-btn";
    overlay.style.display = "none";
    badge.style.display = "none";
  });

  btnRec.addEventListener("click", () => { isRecordingStates = !isRecordingStates; btnRec.style.background = isRecordingStates ? "#dc2626" : "transparent"; btnRec.style.color = isRecordingStates ? "#ffffff" : "#a1a1aa"; btnRec.textContent = isRecordingStates ? "■ REC ON" : "● REC"; window.dispatchEvent(new CustomEvent("__WUI_TOGGLE_STATE_REC__", { detail: { active: isRecordingStates } })); }); btnPick.addEventListener("click", () => {
    currentMode = "pick";
    btnPick.className = "mode-btn active pick";
    btnBrowse.className = "mode-btn";
  });

  // Helper to find closest semantic container
  function findSemanticSection(el) {
    if (!el || el === document.body || el === document.documentElement) return null;
    if (el.closest("#__wui_clipper_host__")) return null;

    const semantic = el.closest("section, header, footer, nav, main, [data-section]");
    if (semantic && semantic !== document.body) return semantic;

    const classContainer = el.closest("[class*='section'], [class*='hero'], [class*='footer'], [class*='header'], [class*='banner'], [class*='grid']");
    if (classContainer && classContainer !== document.body) return classContainer;

    return el;
  }

  function getSelector(el) {
    if (!el || el === document.body) return "body";
    if (el.id) return `#${el.id}`;
    const tag = el.tagName.toLowerCase();
    if (["section", "header", "footer", "nav", "main"].includes(tag)) {
      if (el.className && typeof el.className === "string") {
        const first = el.className.trim().split(/\s+/)[0];
        if (first && !first.startsWith("__wui")) return `${tag}.${first}`;
      }
      return tag;
    }
    return tag;
  }

  // Hover detection in Pick Mode
  window.addEventListener("mousemove", (e) => {
    if (currentMode !== "pick") return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const sec = findSemanticSection(target);
    if (!sec || sec === hoveredElement) return;

    hoveredElement = sec;
    const rect = sec.getBoundingClientRect();
    overlay.style.display = "block";
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${Math.max(20, rect.width)}px`;
    overlay.style.height = `${Math.max(20, rect.height)}px`;

    badge.style.display = "block";
    badge.style.top = `${Math.max(8, rect.top - 24)}px`;
    badge.style.left = `${Math.max(8, rect.left)}px`;
    badge.textContent = `<${getSelector(sec)}> ${Math.round(rect.width)}×${Math.round(rect.height)}`;
  }, true);

  // Click to select section
  window.addEventListener("click", (e) => {
    if (currentMode !== "pick") return;
    if (e.target.closest("#__wui_clipper_host__")) return;

    e.preventDefault();
    e.stopPropagation();

    const target = hoveredElement || findSemanticSection(e.target);
    if (!target) return;

    selectedElement = target;

    // Auto-detect category
    const tag = target.tagName.toLowerCase();
    const sel = getSelector(target).toLowerCase();
    if (tag === "footer" || sel.includes("footer")) catSelect.value = "footers";
    else if (tag === "header" || tag === "nav" || sel.includes("header") || sel.includes("nav")) catSelect.value = "headers";
    else if (sel.includes("hero") || sel.includes("banner")) catSelect.value = "heroes";
    else if (sel.includes("price") || sel.includes("pricing")) catSelect.value = "pricing";
    else if (sel.includes("testimonial")) catSelect.value = "testimonials";
    else if (sel.includes("about") || sel.includes("bento")) catSelect.value = "about";

    // Auto-suggest slug
    slugInput.value = `${domain}-${catSelect.value.replace(/s$/, "")}-01`.toLowerCase();

    // Pulse green border
    overlay.style.borderColor = "#10b981";
    overlay.style.background = "rgba(16, 185, 129, 0.2)";
    badge.textContent = `SELECTED: <${getSelector(target)}>`;

    // Switch back to Browse mode so user can interact
    setTimeout(() => {
      currentMode = "browse";
      btnBrowse.className = "mode-btn active";
      btnPick.className = "mode-btn";
    }, 400);
  }, true);

  // Extract cleaned HTML
  function cleanHtml(el) {
    const clone = el.cloneNode(true);
    // Remove scripts, noscripts, iframes
    clone.querySelectorAll("script, noscript, iframe").forEach((n) => n.remove());
    // Remove tracking attributes
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (const attr of Array.from(node.attributes)) {
        if (attr.name.startsWith("on") || attr.name.includes("track") || attr.name.startsWith("data-ga")) {
          node.removeAttribute(attr.name);
        }
      }
    }
    return clone.outerHTML;
  }

  // Extract active animations
  function getElementAnimations(el) {
    const anims = [];
    try {
      if (el.getAnimations) {
        el.getAnimations({ subtree: true }).forEach((a) => {
          if (a.effect && a.effect.getComputedTiming) {
            const timing = a.effect.getComputedTiming();
            anims.push({
              id: a.id || "animation",
              duration: timing.duration,
              easing: timing.easing,
              delay: timing.delay,
              playState: a.playState,
            });
          }
        });
      }
    } catch {}
    return anims.slice(0, 10);
  }

  // Crop element screenshot from full tab screenshot using offscreen canvas
  function cropScreenshot(fullDataUrl, rect, dpr) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const cropW = Math.max(10, Math.round(rect.width * dpr));
        const cropH = Math.max(10, Math.round(rect.height * dpr));
        canvas.width = cropW;
        canvas.height = cropH;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(
            img,
            Math.round(rect.left * dpr),
            Math.round(rect.top * dpr),
            cropW,
            cropH,
            0,
            0,
            cropW,
            cropH
          );
          resolve(canvas.toDataURL("image/png"));
        } else {
          resolve(fullDataUrl);
        }
      };
      img.onerror = () => resolve(fullDataUrl);
      img.src = fullDataUrl;
    });
  }

  // Handle Clip Button Action
  btnClip.addEventListener("click", async () => {
    const target = selectedElement || hoveredElement || document.querySelector("footer, main > section, section") || document.body;
    const slug = slugInput.value.trim() || defaultSlug;
    const category = catSelect.value;
    const theme = themeSelect.value;

    btnClip.disabled = true;
    btnClip.textContent = "⏳ Capturing Native Brave Tab...";
    statusBanner.style.display = "block";
    statusBanner.style.background = "rgba(168, 85, 247, 0.15)";
    statusBanner.style.color = "#c084fc";
    statusBanner.textContent = "Hiding HUD & taking high-res screenshot...";

    // 1. Temporarily hide HUD & overlays for clean screenshot
    hud.style.opacity = "0";
    overlay.style.display = "none";
    badge.style.display = "none";

    await new Promise((r) => setTimeout(r, 60));

    // 2. Request native screenshot from background service worker
    chrome.runtime.sendMessage({ action: "CAPTURE_VISIBLE_TAB" }, async (capRes) => {
      hud.style.opacity = "1";

      const fullDataUrl = capRes?.ok ? capRes.dataUrl : null;
      const rect = target.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      let cropDataUrl = null;
      if (fullDataUrl && rect.width > 0 && rect.height > 0) {
        cropDataUrl = await cropScreenshot(fullDataUrl, rect, dpr);
      }

      // 3. Extract computed styles & typography
      const computed = window.getComputedStyle(target);
      const computedStyles = {
        display: computed.display,
        gridTemplateColumns: computed.gridTemplateColumns,
        gridTemplateRows: computed.gridTemplateRows,
        flexDirection: computed.flexDirection,
        gap: computed.gap,
        padding: computed.padding,
        margin: computed.margin,
        color: computed.color,
        backgroundColor: computed.backgroundColor,
        fontFamily: computed.fontFamily,
        fontSize: computed.fontSize,
        lineHeight: computed.lineHeight,
        letterSpacing: computed.letterSpacing,
        backdropFilter: computed.backdropFilter,
        transform: computed.transform,
        transition: computed.transition,
      };

      // 4. Preceding sibling entrance context
      const prevSibling = target.previousElementSibling;
      const surroundingContext = prevSibling
        ? {
            tag: prevSibling.tagName.toLowerCase(),
            height: prevSibling.getBoundingClientRect().height,
            classes: prevSibling.className,
          }
        : null;

      statusBanner.textContent = "Introspecting live GSAP, Three.js & bundle URLs...";
      const telemetry = await requestPageTelemetry(getSelector(target));

      // 5. Assemble payload with Dual-Engine Runtime Telemetry
      const payload = {
        slug,
        itemType: itemTypeSelect ? itemTypeSelect.value : "section",
        url: window.location.href,
        category,
        tier: "pro",
        defaultTheme: theme,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: dpr,
        },
        selector: getSelector(target),
        html: cleanHtml(target),
        computedStyles,
        animations: getElementAnimations(target),
        surroundingContext,
        runtimeGsap: telemetry.runtimeGsap,
        runtimeScrollTriggers: telemetry.runtimeGsap?.scrollTriggers || [],
        hasWebGLCanvas: Boolean(telemetry.webglTelemetry?.hasWebGLCanvas),
        webglTelemetry: telemetry.webglTelemetry,
        techStack: telemetry.techStack || [],
        scriptUrls: telemetry.scriptUrls || [],
        stylesheetUrls: telemetry.stylesheetUrls || [],
        overlayTextures: telemetry.overlayTextures || [], recordedStateMutations: telemetry.recordedStateMutations || [], pinSpacersCount: telemetry.pinSpacersCount || 0, hasEsModuleMotion: Boolean(telemetry.hasEsModuleMotion),
        fullScreenshotDataUrl: fullDataUrl,
        cropScreenshotDataUrl: cropDataUrl,
      };

      statusBanner.textContent = "Posting telemetry to http://localhost:3000/api/rea/clip...";

      // 6. Send to WUI Lab via background service worker
      chrome.runtime.sendMessage({ action: "SEND_CLIP_TO_WUI", payload }, (res) => {
        btnClip.disabled = false;
        btnClip.textContent = "⚡ Clip to WUI Lab";

        if (res && res.ok) {
          statusBanner.style.background = "rgba(16, 185, 129, 0.15)";
          statusBanner.style.color = "#34d399";
          statusBanner.innerHTML = `✅ Clipped to REA Lab! <a href="http://localhost:3000/rea-lab" target="_blank" style="color:#67e8f9;text-decoration:underline;">Open Lab</a>`;
        } else {
          statusBanner.style.background = "rgba(239, 68, 68, 0.15)";
          statusBanner.style.color = "#f87171";
          statusBanner.textContent = `❌ ${res?.error || "Check if WUI server is running on :3000"}`;
        }
      });
    });
  });

  console.log("⚡ WUI REA Clipper HUD injected. Press Alt+S to toggle.");
})();
