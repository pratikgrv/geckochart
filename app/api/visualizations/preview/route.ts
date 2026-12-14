import { NextResponse } from "next/server";
import { fetchTemplateVisualizationData } from "@/lib/coingecko";
import { getTemplateBySlug } from "@/lib/templates";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      slug?: string;
      assets?: string[];
      metric?: string;
      timeRange?: string;
    };

    if (!body.slug) {
      return NextResponse.json(
        { error: "Missing template slug." },
        { status: 400 }
      );
    }

    const template = getTemplateBySlug(body.slug);
    if (!template) {
      return NextResponse.json(
        { error: `Unknown template: ${body.slug}` },
        { status: 404 }
      );
    }

    const assets =
      Array.isArray(body.assets) && body.assets.length > 0
        ? body.assets.map((a) => String(a).trim()).filter(Boolean)
        : template.defaultAssets;

    const metric =
      body.metric && template.metrics.includes(body.metric)
        ? body.metric
        : template.defaultMetric;

    const timeRange =
      body.timeRange && template.timeRanges.includes(body.timeRange)
        ? body.timeRange
        : template.defaultTimeRange;

    const data = await fetchTemplateVisualizationData({
      template,
      assets,
      metric,
      timeRange,
    });

    return NextResponse.json({ data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load visualization data.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
