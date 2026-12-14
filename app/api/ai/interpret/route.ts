import { NextResponse } from "next/server";
import { interpretQueryToTemplate } from "@/lib/ai-interpreter";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { query?: string };
    const query = body.query?.trim() ?? "";

    if (!query) {
      return NextResponse.json(
        { error: "Please describe what you want to visualize." },
        { status: 400 }
      );
    }

    const result = interpretQueryToTemplate(query);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to interpret query." },
      { status: 400 }
    );
  }
}
