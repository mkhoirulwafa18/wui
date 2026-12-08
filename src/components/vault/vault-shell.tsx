"use client";

import React, { Suspense } from "react";
import { useVault } from "./vault-context";
import { VaultSidebar } from "./vault-sidebar";
import { ProUnlockModal } from "./pro-unlock-modal";

export function VaultShell({ children }: { children: React.ReactNode }) {
  const { vaultTheme } = useVault();
  const isDark = vaultTheme === "dark";

  return (
    <div
      data-vault-theme={vaultTheme}
      className={`min-h-screen w-full flex overflow-hidden transition-colors duration-200 ${
        isDark
          ? "bg-[#0e0e0e] text-[#f4f4f5]"
          : "bg-[#F7F6F2] text-[#141311]"
      }`}
    >
      {/* Collapsible Left Rail Sidebar with Suspense for useSearchParams */}
      <Suspense fallback={<div className="w-[64px] h-screen bg-[#141414] shrink-0" />}>
        <VaultSidebar />
      </Suspense>

      {/* Main Workspace Stage */}
      <div className="flex-1 min-w-0 h-screen overflow-y-auto flex flex-col">
        {children}
      </div>

      {/* Global License Modal */}
      <ProUnlockModal />
    </div>
  );
}
