import fs from "node:fs";
import path from "node:path";
import { MODELS, PROMPTS } from "./catalog";
import { execute, insert, query } from "./db";
import { evaluateRun, type LiveMetrics } from "./eval-engine";
import { SCENARIOS } from "./scenarios";
import type { EvalConversation } from "./types";

const SEEDED_RUNS = [
  {
    name: "Week of Dec 8 baseline check",
    createdAt: "2026-12-08T16:00:00.000Z",
    model: "gpt-4o-mini",
    salt: "seed-2026-12-08",
    notes: "First full 30-scenario A/B on the mini model.",
  },
  {
    name: "Week of Dec 15 model comparison",
    createdAt: "2026-12-15T16:00:00.000Z",
    model: "gpt-4o",
    salt: "seed-2026-12-15",
    notes: "Same prompts on gpt-4o to separate prompt lift from model lift.",
  },
  {
    name: "Week of Dec 22 operating review",
    createdAt: "2026-12-22T16:00:00.000Z",
    model: "gpt-4.1-mini",
    salt: "seed-2026-12-22",
    notes: "Current operating review set used by the dashboard default view.",
  },
];

async function count(table: string): Promise<number> {
  const rows = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`);
  return Number(rows[0]?.n ?? 0);
}

async function seedCatalog(): Promise<void> {
  if ((await count("scenarios")) === 0) {
    for (const scenario of SCENARIOS) {
      await execute(
        `INSERT INTO scenarios (
          id, code, title, category, customer_message, account_context,
          expected_behavior, policy_notes, difficulty
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          scenario.id,
          scenario.code,
          scenario.title,
          scenario.category,
          scenario.customerMessage,
          scenario.accountContext,
          scenario.expectedBehavior,
          scenario.policyNotes,
          scenario.difficulty,
        ],
      );
    }
  }

  if ((await count("prompts")) === 0) {
    for (const prompt of PROMPTS) {
      await execute(
        `INSERT INTO prompts (id, code, name, version, summary, body)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [prompt.id, prompt.code, prompt.name, prompt.version, prompt.summary, prompt.body],
      );
    }
  }

  for (const model of MODELS) {
    const existing = await query<{ id: number }>("SELECT id FROM models WHERE name = ?", [model.name]);
    if (existing.length > 0) continue;
    await execute(
      `INSERT INTO models (
        id, name, provider, quality, input_cost_per_1k, output_cost_per_1k, base_latency_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        model.id,
        model.name,
        model.provider,
        model.quality,
        model.inputCostPer1k,
        model.outputCostPer1k,
        model.baseLatencyMs,
      ],
    );
  }
}

async function insertConversations(
  runId: number,
  modelId: number,
  conversations: EvalConversation[],
): Promise<void> {
  for (const conversation of conversations) {
    const promptId = conversation.promptCode === "A" ? 1 : 2;
    await execute(
      `INSERT INTO conversations (
        run_id, scenario_id, prompt_id, model_id, transcript_json, response_text,
        latency_ms, input_tokens, output_tokens, cost_usd, accuracy, policy_compliance,
        tone_clarity, escalation_handling, overall_score, passed, failure_tags, failure_root_cause
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        runId,
        conversation.scenarioId,
        promptId,
        modelId,
        JSON.stringify(conversation.transcript),
        conversation.responseText,
        conversation.latencyMs,
        conversation.inputTokens,
        conversation.outputTokens,
        conversation.costUsd,
        conversation.scores.accuracy,
        conversation.scores.policyCompliance,
        conversation.scores.toneClarity,
        conversation.scores.escalationHandling,
        conversation.scores.overallScore,
        conversation.scores.passed ? 1 : 0,
        JSON.stringify(conversation.scores.failureTags),
        conversation.scores.failureRootCause,
      ],
    );
  }
}

export async function persistEvalRun(options: {
  name: string;
  createdAt: string;
  modelName: string;
  mode: string;
  notes: string;
  salt: string;
  liveResponses?: Record<string, string>;
  liveMetrics?: Record<string, LiveMetrics>;
  conversations?: EvalConversation[];
}): Promise<number> {
  const model = MODELS.find((item) => item.name === options.modelName);
  if (!model) {
    throw new Error("Unknown model");
  }

  const runId = await insert(
    `INSERT INTO eval_runs (
      name, created_at, model_id, prompt_a_id, prompt_b_id, mode, status, scenario_count, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      options.name,
      options.createdAt,
      model.id,
      1,
      2,
      options.mode,
      "complete",
      SCENARIOS.length,
      options.notes,
    ],
  );

  const conversations =
    options.conversations ??
    evaluateRun({
      modelName: model.name,
      salt: options.salt,
      liveResponses: options.liveResponses,
      liveMetrics: options.liveMetrics,
    });

  await insertConversations(runId, model.id, conversations);
  return runId;
}

export interface SavedLiveRun {
  name: string;
  createdAt: string;
  modelName: string;
  mode: "live";
  notes: string;
  conversations: EvalConversation[];
}

export function savedLiveRunPath(): string {
  return (
    process.env.REAL_EVAL_RESULTS_PATH?.trim() ||
    path.join(process.cwd(), "data", "real-eval-results.json")
  );
}

export function readSavedLiveRun(): SavedLiveRun | null {
  const file = savedLiveRunPath();
  if (!fs.existsSync(file)) return null;
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as SavedLiveRun;
  if (parsed.mode !== "live" || !Array.isArray(parsed.conversations) || parsed.conversations.length !== 60) {
    throw new Error("Saved live evaluation file is incomplete");
  }
  return parsed;
}

async function importSavedLiveRun(): Promise<void> {
  const saved = readSavedLiveRun();
  if (!saved) return;
  const existing = await query<{ n: number }>(
    "SELECT COUNT(*) AS n FROM eval_runs WHERE name = ? AND mode = ?",
    [saved.name, "live"],
  );
  if (Number(existing[0]?.n ?? 0) > 0) return;
  await persistEvalRun({
    name: saved.name,
    createdAt: saved.createdAt,
    modelName: saved.modelName,
    mode: "live",
    notes: saved.notes,
    salt: `live-${saved.createdAt}`,
    conversations: saved.conversations,
  });
}

export async function seedIfEmpty(): Promise<void> {
  await seedCatalog();
  if ((await count("eval_runs")) === 0) {
    for (const run of SEEDED_RUNS) {
      await persistEvalRun({
        name: run.name,
        createdAt: run.createdAt,
        modelName: run.model,
        mode: "seeded",
        notes: `${run.notes} Simulated sample data, not a live model run.`,
        salt: run.salt,
      });
    }
  }
  await importSavedLiveRun();
}
