import { Suspense } from "react";
import { notFound } from "next/navigation";
import { EmbedClient, type EmbedSearchParams } from "@/components/EmbedClient";
import { getTemplateBySlug } from "@/lib/templates";

async function EmbedContent({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<EmbedSearchParams>;
}) {
  const { name } = await params;
  const resolvedSearchParams = await searchParams;
  const template = getTemplateBySlug(name);

  if (!template) {
    notFound();
  }

  return (
    <EmbedClient template={template} searchParams={resolvedSearchParams} />
  );
}

export default function EmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<EmbedSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh p-4">
          <div className="h-[420px] animate-pulse rounded-xl border border-border bg-card" />
        </div>
      }
    >
      <EmbedContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
