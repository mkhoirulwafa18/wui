import React from "react";
import { VaultProvider } from "@/components/vault/vault-context";
import { VaultShell } from "@/components/vault/vault-shell";

export const metadata = {
  title: "The Vault — WUI Creative Developer Vault",
  description:
    "Modular atomic resources, micro-interactions, utilities, and Awwwards-grade composed blueprints for Next.js, React, GSAP, Motion, and Three.js.",
};

export default function VaultRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <VaultProvider>
      <VaultShell>{children}</VaultShell>
    </VaultProvider>
  );
}
