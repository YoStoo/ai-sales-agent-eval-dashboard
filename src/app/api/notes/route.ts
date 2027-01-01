import { NextRequest, NextResponse } from "next/server";
import { ensureSeeded, execute, query } from "@/lib/db";
import { consumeRateLimit, rejectCrossSiteWrite } from "@/lib/write-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const crossSite = rejectCrossSiteWrite(request);
  if (crossSite) return crossSite;

  try {
    const allowed = await consumeRateLimit("notes", 20, 60_000);
    if (!allowed) {
      return NextResponse.json({ error: "Too many notes. Wait a minute and try again." }, { status: 429 });
    }

    const body = (await request.json()) as {
      runId?: number;
      scenarioId?: number;
      author?: string;
      note?: string;
    };
    const runId = Number(body.runId);
    const scenarioId = Number(body.scenarioId);
    const author = (body.author ?? "RevOps reviewer").trim().slice(0, 80);
    const note = (body.note ?? "").trim();

    if (!Number.isInteger(runId) || runId <= 0 || !Number.isInteger(scenarioId) || scenarioId <= 0) {
      return NextResponse.json({ error: "runId and scenarioId are required" }, { status: 400 });
    }
    if (note.length < 3 || note.length > 2000) {
      return NextResponse.json({ error: "Note must be between 3 and 2000 characters" }, { status: 400 });
    }

    await ensureSeeded();
    const existing = await query<{ id: number }>(
      "SELECT id FROM conversations WHERE run_id = ? AND scenario_id = ? LIMIT 1",
      [runId, scenarioId],
    );
    if (existing.length === 0) {
      return NextResponse.json({ error: "Scenario is not part of this run" }, { status: 404 });
    }

    const noteCount = await query<{ n: number }>("SELECT COUNT(*) AS n FROM qa_notes");
    if (Number(noteCount[0]?.n ?? 0) >= 2000) {
      return NextResponse.json({ error: "QA note limit reached" }, { status: 429 });
    }

    await execute(
      `INSERT INTO qa_notes (run_id, scenario_id, author, note, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [runId, scenarioId, author || "RevOps reviewer", note, new Date().toISOString()],
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save note";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
