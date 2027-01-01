import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dbFile = path.join(os.tmpdir(), `eval-test-${process.pid}.sqlite`);
process.env.SQLITE_PATH = dbFile;
process.env.REAL_EVAL_RESULTS_PATH = path.join(os.tmpdir(), `eval-test-${process.pid}-missing-live.json`);
delete process.env.DATABASE_URL;

describe("sqlite evaluation store", () => {
  beforeAll(async () => {
    for (const suffix of ["", "-wal", "-shm"]) {
      const target = `${dbFile}${suffix}`;
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
  });

  afterAll(async () => {
    const { closeDb } = await import("../src/lib/db");
    await closeDb();
    for (const suffix of ["", "-wal", "-shm"]) {
      const target = `${dbFile}${suffix}`;
      if (fs.existsSync(target)) fs.unlinkSync(target);
    }
  });

  it("seeds 30 scenarios and three evaluation runs", async () => {
    const { ensureSeeded, query } = await import("../src/lib/db");
    await ensureSeeded();
    const scenarios = await query<{ n: number }>("SELECT COUNT(*) AS n FROM scenarios");
    const runs = await query<{ n: number }>("SELECT COUNT(*) AS n FROM eval_runs");
    const conversations = await query<{ n: number }>("SELECT COUNT(*) AS n FROM conversations");
    expect(Number(scenarios[0].n)).toBe(30);
    expect(Number(runs[0].n)).toBe(3);
    expect(Number(conversations[0].n)).toBe(180);
  });

  it("runs the KPI and inspector SQL for the latest run", async () => {
    const { getDashboard, getConversationDetail } = await import("../src/lib/dashboard");
    const dashboard = await getDashboard();
    expect(dashboard.kpi).toHaveLength(2);
    expect(dashboard.conversations).toHaveLength(30);
    expect(dashboard.categories.length).toBeGreaterThan(0);
    const promptB = dashboard.kpi.find((row) => row.prompt_code === "B");
    const promptA = dashboard.kpi.find((row) => row.prompt_code === "A");
    expect(Number(promptB?.pass_rate)).toBeGreaterThan(Number(promptA?.pass_rate));
    expect(dashboard.summary.paragraphs.length).toBeGreaterThan(1);

    const detail = await getConversationDetail(dashboard.selectedRun.id, 1);
    expect(detail.conversations).toHaveLength(2);
  });

  it("persists a new simulated run and a human QA note", async () => {
    const { persistEvalRun } = await import("../src/lib/seed");
    const { execute, query } = await import("../src/lib/db");
    const { getDashboard } = await import("../src/lib/dashboard");

    const runId = await persistEvalRun({
      name: "Unit test simulator run",
      createdAt: "2026-12-28T00:00:00.000Z",
      modelName: "gpt-4o",
      mode: "simulated",
      notes: "test",
      salt: "unit-sim-1",
    });

    await execute(
      `INSERT INTO qa_notes (run_id, scenario_id, author, note, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [runId, 4, "RevOps reviewer", "Prompt A granted a 30 percent credit with no underwriting.", "2026-12-28T00:01:00.000Z"],
    );

    const notes = await query<{ n: number }>("SELECT COUNT(*) AS n FROM qa_notes WHERE run_id = ?", [runId]);
    expect(Number(notes[0].n)).toBe(1);

    const dashboard = await getDashboard(runId);
    expect(dashboard.selectedRun.id).toBe(runId);
    expect(dashboard.conversations).toHaveLength(30);
  });
});
