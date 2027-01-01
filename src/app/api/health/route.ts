import { NextResponse } from "next/server";
import { ensureSeeded, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const scenarios = await query<{ n: number }>("SELECT COUNT(*) AS n FROM scenarios");
  const runs = await query<{ n: number }>("SELECT COUNT(*) AS n FROM eval_runs");
  return NextResponse.json({
    ok: true,
    scenarios: Number(scenarios[0]?.n ?? 0),
    runs: Number(runs[0]?.n ?? 0),
  });
}
