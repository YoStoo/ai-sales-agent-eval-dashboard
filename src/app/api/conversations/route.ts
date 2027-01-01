import { NextRequest, NextResponse } from "next/server";
import { getConversationDetail } from "@/lib/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const runId = Number(request.nextUrl.searchParams.get("runId"));
    const scenarioId = Number(request.nextUrl.searchParams.get("scenarioId"));
    if (!Number.isInteger(runId) || runId <= 0 || !Number.isInteger(scenarioId) || scenarioId <= 0) {
      return NextResponse.json({ error: "runId and scenarioId are required" }, { status: 400 });
    }
    const data = await getConversationDetail(runId, scenarioId);
    if (data.conversations.length === 0) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Conversation query failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
