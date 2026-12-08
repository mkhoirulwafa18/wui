import React, { Suspense } from "react";
import { VaultView } from "./vault-view";

export const metadata = {
  title: "The Vault — WUI Creative Developer Vault",
  description:
    "Explore 24+ high-craft creative development primitives, micro-interactions, utilities, and Awwwards-grade composed blueprints for React, Tailwind CSS v4, GSAP, and Three.js.",
};

export default function VaultPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-12 text-xs font-mono text-zinc-500">
          Loading Vault Workspace...
        </div>
      }
    >
      <VaultView />
    </Suspense>
  );
}
