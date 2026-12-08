import React from "react";
import { SiteHeader } from "@/components/shell/site-header";
import { MarketingLenisProvider } from "@/components/shell/marketing-lenis-provider";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MarketingLenisProvider>
      <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-[#F2F2F0] overflow-x-clip">
        <SiteHeader />
        <main className="flex-1">{children}</main>
      </div>
    </MarketingLenisProvider>
  );
}
