import { getRegistryItem } from "@/registry";
import type { WuiTheme } from "@/registry/schema";

interface StudioPreviewPageProps {
  searchParams?: Promise<{ blocks?: string; theme?: string }>;
}

const DEFAULT_BLOCKS = [
  "hero-vinyl-showcase",
  "section-sticky-cards",
  "testimonials-editorial",
  "pricing-editorial",
  "cta-image-zoom",
  "footer-pixel-mosaic",
];

export default async function StudioPreviewPage({ searchParams }: StudioPreviewPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const themeParam = resolvedSearchParams.theme as WuiTheme | undefined;
  const activeTheme: WuiTheme = themeParam || "cream";

  const blockSlugs = resolvedSearchParams.blocks
    ? resolvedSearchParams.blocks.split(",").map((s) => s.trim()).filter(Boolean)
    : DEFAULT_BLOCKS;

  const resolvedItems = blockSlugs
    .map((slug) => getRegistryItem(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              document.documentElement.setAttribute("data-wui-theme", ${JSON.stringify(activeTheme)});
              window.addEventListener("message", function(e) {
                if (e.data && e.data.type === "WUI_SET_THEME") {
                  document.documentElement.setAttribute("data-wui-theme", e.data.theme);
                  var root = document.getElementById("wui-preview-root");
                  if (root) root.setAttribute("data-wui-theme", e.data.theme);
                }
              });
            })();
          `,
        }}
      />
      <main
        id="wui-preview-root"
        data-wui-theme={activeTheme}
        className="min-h-screen w-full bg-background text-foreground antialiased transition-colors duration-200 selection:bg-primary selection:text-primary-foreground flex flex-col"
      >
        {resolvedItems.length > 0 ? (
          resolvedItems.map((item) => {
            const SectionComponent = item.component;
            return (
              <section key={item.name} id={`studio-${item.name}`} className="w-full">
                <SectionComponent />
              </section>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8">
            <h2 className="text-xl font-bold">No sections selected in Studio</h2>
            <p className="text-sm text-muted-foreground mt-2">
              Enable slots in the Page Studio top control bar to assemble your landing page.
            </p>
          </div>
        )}
      </main>
    </>
  );
}
