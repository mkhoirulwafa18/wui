import { redirect } from "next/navigation";
import { registry } from "@/registry";

export function generateStaticParams() {
  return registry.map((item) => ({ slug: item.name }));
}

export default async function BlockDetailPageRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/vault/${slug}`);
}
