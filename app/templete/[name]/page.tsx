import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TemplateSetupClient } from "@/components/TemplateSetupClient";
import { getTemplateBySlug } from "@/lib/templates";

export type TemplateSearchParams = {
  assets?: string | string[];
  metric?: string | string[];
  range?: string | string[];
  chart?: string | string[];
  generated?: string | string[];
};

async function TemplateSetupContent({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<TemplateSearchParams>;
}) {
  const { name } = await params;
  const resolvedSearchParams = await searchParams;
  const template = getTemplateBySlug(name);

  if (!template) {
    notFound();
  }

  return (
    <TemplateSetupClient
      template={template}
      initialSearchParams={resolvedSearchParams}
    />
  );
}

export default function TemplateSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<TemplateSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-dvh w-full max-w-7xl px-4 py-8 sm:px-6">
          <div className="h-10 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_5fr]">
            <div className="h-[440px] animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-[540px] animate-pulse rounded-xl border border-border bg-card" />
          </div>
        </div>
      }
    >
      <TemplateSetupContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
