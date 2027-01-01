import { NextRequest, NextResponse } from "next/server";
import { getDashboard } from "@/lib/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const runParam = request.nextUrl.searchParams.get("runId");
    const runId = runParam ? Number(runParam) : undefined;
    if (runParam && (!Number.isInteger(runId) || (runId ?? 0) <= 0)) {
      return NextResponse.json({ error: "Invalid runId" }, { status: 400 });
    }
    const data = await getDashboard(runId);
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Dashboard query failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
