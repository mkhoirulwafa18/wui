import React from "react";
import { notFound } from "next/navigation";
import { registry } from "@/registry";
import { loadSectionWithHelpers } from "@/lib/registry-loader";
import { VaultDetailView } from "@/components/vault/vault-detail-view";
import type { Metadata } from "next";

export function generateStaticParams() {
  return registry.map((item) => ({ slug: item.name }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = registry.find((i) => i.name === slug);

  if (!item) {
    return {
      title: "Item Not Found | WUI Open-Source Vault",
    };
  }

  return {
    title: `${item.title} — WUI Open-Source Motion Vault`,
    description: item.description,
  };
}

export default async function VaultDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentIndex = registry.findIndex((i) => i.name === slug);

  if (currentIndex === -1) {
    notFound();
  }

  const item = registry[currentIndex];
  const total = registry.length;
  const prevItem = registry[(currentIndex - 1 + total) % total];
  const nextItem = registry[(currentIndex + 1) % total];
  const categoryIndex = String(currentIndex + 1).padStart(2, "0");

  // Open Source: serve full Shiki-highlighted Component.tsx + Usage.tsx for all 51 items
  const data = await loadSectionWithHelpers(item.name);
  const files = data?.files || [];
  const usageCode = data?.usageCode || "";
  const dependencies = data?.payload?.dependencies || [];
  const devDependencies = data?.payload?.devDependencies || [];
  const registryDependencies = data?.payload?.registryDependencies || [];

  // Recipe graph lookups
  const composedResources = (item.composedOf || [])
    .map((s) => registry.find((r) => r.name === s))
    .filter((r): r is (typeof registry)[number] => Boolean(r));

  const usedInSceneItems = (item.usedInScenes || [])
    .map((s) => registry.find((r) => r.name === s))
    .filter((r): r is (typeof registry)[number] => Boolean(r));

  const cliCommand = `npx shadcn@latest add @wui/${item.name}`;

  const toSerializable = (raw: (typeof registry)[number]) => {
    const { component: _, ...serializable } = raw;
    return serializable;
  };

  return (
    <VaultDetailView
      item={toSerializable(item)}
      files={files}
      usageCode={usageCode}
      composedResources={composedResources.map(toSerializable)}
      usedInSceneItems={usedInSceneItems.map(toSerializable)}
      categoryIndex={categoryIndex}
      total={total}
      prevItem={{ name: prevItem.name, title: prevItem.title }}
      nextItem={{ name: nextItem.name, title: nextItem.title }}
      cliCommand={cliCommand}
      dependencies={dependencies}
      devDependencies={devDependencies}
      registryDependencies={registryDependencies}
    />
  );
}
