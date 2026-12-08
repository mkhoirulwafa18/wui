"use client";

import React, { useState, useEffect, useMemo } from "react";
import { getRegistryItem } from "@/registry";
import { type WuiTheme, getNormalizedItemType } from "@/registry/schema";
import { LenisSmoothScroll } from "@/components/shell/lenis-smooth-scroll";

interface ViewRendererProps {
  slug: string;
  initialTheme: WuiTheme;
  initialZoom?: number;
  initialProps?: Record<string, unknown>;
  initialDisplayMode?: "primitive" | "applied";
  initialLenis?: boolean;
}

export function ViewRenderer({
  slug,
  initialTheme,
  initialZoom,
  initialProps = {},
  initialDisplayMode = "primitive",
  initialLenis = true,
}: ViewRendererProps) {
  const item = getRegistryItem(slug);
  if (!item) return null;

  const SectionComponent = item.component;
  const normalizedType = getNormalizedItemType(item.itemType);
  const isResource = normalizedType === "primitive";

  // Build default control props from registry definition
  const defaultProps: Record<string, unknown> = {};
  if (item.controls) {
    for (const [key, ctrl] of Object.entries(item.controls)) {
      defaultProps[key] = ctrl.defaultValue;
    }
  }

  const [controlProps, setControlProps] = useState<Record<string, unknown>>({
    ...defaultProps,
    ...initialProps,
  });

  const [activeZoom, setActiveZoom] = useState<number>(
    initialZoom || item.defaultZoom || (isResource ? 1.15 : 1)
  );

  const [isMobileScreen, setIsMobileScreen] = useState<boolean>(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobileScreen(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [displayMode, setDisplayMode] = useState<"primitive" | "applied">(
    initialDisplayMode
  );

  const [theme, setTheme] = useState<WuiTheme>(initialTheme);
  const [lenisEnabled, setLenisEnabled] = useState<boolean>(initialLenis);

  useEffect(() => {
    document.documentElement.setAttribute("data-wui-theme", theme);
  }, [theme]);


  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (!e.data || typeof e.data !== "object") return;

      if (e.data.type === "WUI_UPDATE_PROPS" && e.data.props) {
        setControlProps((prev) => ({
          ...prev,
          ...e.data.props,
        }));
      }

      if (e.data.type === "WUI_SET_ZOOM" && typeof e.data.zoom === "number") {
        setActiveZoom(e.data.zoom);
      }

      if (e.data.type === "WUI_SET_THEME" && e.data.theme) {
        setTheme(e.data.theme);
        document.documentElement.setAttribute("data-wui-theme", e.data.theme);
      }

      if (
        e.data.type === "WUI_SET_DISPLAY_MODE" &&
        (e.data.mode === "primitive" || e.data.mode === "applied")
      ) {
        setDisplayMode(e.data.mode);
      }

      if (e.data.type === "WUI_SET_LENIS" && typeof e.data.enabled === "boolean") {
        setLenisEnabled(e.data.enabled);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  const propsKey = useMemo(() => JSON.stringify(controlProps), [controlProps]);

  const isSectionOrApplied = !isResource || displayMode === "applied";
  const effectiveControlProps = useMemo(() => ({
    ...controlProps,
    ...(isSectionOrApplied ? { trigger: "view" } : {}),
  }), [controlProps, isSectionOrApplied]);

  // Only isolated primitives can display the simulator fold when explicitly toggled to "view"
  const isViewTriggerActive = !isSectionOrApplied && controlProps.trigger === "view";

  useEffect(() => {
    // Unconstrain html & body so the window can always scroll naturally in both load and view modes
    document.documentElement.classList.remove("h-full");
    document.body.classList.remove("h-full");
    document.documentElement.style.minHeight = "100%";
    document.body.style.minHeight = "100%";
    document.body.style.height = "auto";
    document.body.style.overflowY = "auto";

    const timer = setTimeout(() => {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("resize"));
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [isViewTriggerActive, propsKey]);


  const viewportSimulatorFold = isViewTriggerActive ? (
    <div className="w-full h-screen min-h-screen flex flex-col items-center justify-center p-6 sm:p-10 border-b border-border/40 text-center select-none bg-muted/10 relative overflow-hidden shrink-0">
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
          backgroundSize: "3rem 3rem",
        }}
      />
      <div className="relative z-10 flex flex-col items-center space-y-3 max-w-md mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/80 backdrop-blur-md font-mono text-[10px] text-muted-foreground uppercase tracking-widest shadow-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>Viewport Trigger Simulator</span>
        </div>

        <h2 className="font-clash text-2xl sm:text-3xl font-bold uppercase tracking-tight text-foreground">
          Scroll Down to Trigger Reveal
        </h2>

        <p className="font-mono text-xs text-muted-foreground leading-relaxed">
          Simulating real-world scroll depth. Scroll down past this boundary to activate the entrance choreography on view.
        </p>

        <div className="pt-4 flex flex-col items-center gap-1 text-primary animate-bounce">
          <span className="font-mono text-[10px] uppercase tracking-widest font-bold">Scroll Down ↓</span>
        </div>
      </div>
    </div>
  ) : null;

  const viewportSimulatorFooter = isViewTriggerActive ? (
    <div className="w-full min-h-[60vh] sm:min-h-[75vh] flex items-center justify-center p-6 border-t border-border/40 text-center font-mono text-xs text-muted-foreground bg-muted/10 shrink-0">
      <span>[ END OF VIEWPORT SIMULATOR ]</span>
    </div>
  ) : null;


  if (isResource) {
    if (displayMode === "applied") {
      return (
        <main
          id="wui-preview-root"
          data-wui-theme={theme}
          className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col relative"
        >
          <LenisSmoothScroll enabled={lenisEnabled} />
          <SectionComponent key={propsKey} {...effectiveControlProps} displayMode="applied" />
        </main>
      );
    }

    const isFullScreenResource =
      item.category === "loaders-intros" ||
      item.category === "page-transitions" ||
      item.category === "utilities-scripts" ||
      item.category === "navigations-menus";

    if (isFullScreenResource) {
      return (
        <main
          id="wui-preview-root"
          data-wui-theme={theme}
          className="h-screen min-h-full w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col relative overflow-hidden"
        >
          <SectionComponent key={propsKey} {...effectiveControlProps} displayMode={displayMode} />
        </main>
      );
    }

    const isScrollResource = item.category === "scroll-animations";
    if (isScrollResource) {
      return (
        <main
          id="wui-preview-root"
          data-wui-theme={theme}
          className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground relative"
        >
          <LenisSmoothScroll enabled={lenisEnabled} />
          <SectionComponent key={propsKey} {...effectiveControlProps} displayMode={displayMode} />
        </main>
      );
    }

    // On mobile viewports (e.g. inside iPhone 393px frame), normalize zoom to 1 to guarantee responsive layout
    const effectiveZoom = isMobileScreen ? 1 : activeZoom;
    const shouldZoom = displayMode === "primitive" && effectiveZoom !== 1;

    if (isViewTriggerActive) {
      return (
        <main
          id="wui-preview-root"
          data-wui-theme={theme}
          className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col overflow-x-hidden"
        >
          <LenisSmoothScroll enabled={lenisEnabled} />
          {viewportSimulatorFold}
          <div className="w-full py-16 flex flex-col items-center justify-center">
            <SectionComponent key={propsKey} {...effectiveControlProps} displayMode={displayMode} />
          </div>
          {viewportSimulatorFooter}
        </main>
      );
    }

    return (
      <main
        id="wui-preview-root"
        data-wui-theme={theme}
        className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col items-center justify-center overflow-x-hidden p-3 sm:p-6"
      >
        <div
          style={{
            transform: shouldZoom ? `scale(${effectiveZoom})` : undefined,
            transformOrigin: "center center",
            transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
          className="w-full max-w-full my-auto flex flex-col items-center justify-center"
        >
          <SectionComponent key={propsKey} {...effectiveControlProps} displayMode={displayMode} />
        </div>
      </main>
    );
  }

  return (
    <main
      id="wui-preview-root"
      data-wui-theme={theme}
      className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col"
    >
      <LenisSmoothScroll enabled={lenisEnabled} />
      <SectionComponent key={propsKey} {...effectiveControlProps} displayMode={displayMode} />
    </main>
  );
}

export default ViewRenderer;
