import fs from "node:fs";
import path from "node:path";
import { runLiveCompletions } from "../src/lib/anthropic";
import { DEFAULT_LIVE_MODEL } from "../src/lib/catalog";
import { evaluateRun, type LiveMetrics } from "../src/lib/eval-engine";
import { twoProportionWinner } from "../src/lib/stats";
import { SCENARIOS } from "../src/lib/scenarios";
import type { EvalConversation } from "../src/lib/types";

function summarize(conversations: EvalConversation[]) {
  const byPrompt = (code: "A" | "B") => conversations.filter((row) => row.promptCode === code);
  const stats = (code: "A" | "B") => {
    const rows = byPrompt(code);
    const passes = rows.filter((row) => row.scores.passed).length;
    const policy = rows.filter((row) => row.scores.policyCompliance >= 3.5).length;
    const avg =
      rows.reduce((sum, row) => sum + row.scores.overallScore, 0) / Math.max(rows.length, 1);
    return {
      conversations: rows.length,
      passes,
      passRate: Math.round((1000 * passes) / Math.max(rows.length, 1)) / 10,
      policyComplianceRate: Math.round((1000 * policy) / Math.max(rows.length, 1)) / 10,
      avgScore: Math.round(avg * 100) / 100,
    };
  };

  const a = stats("A");
  const b = stats("B");
  const winner = twoProportionWinner(a.passes, a.conversations, b.passes, b.conversations);

  const categories = [...new Set(SCENARIOS.map((scenario) => scenario.category))].map((category) => {
    const ids = new Set(SCENARIOS.filter((scenario) => scenario.category === category).map((s) => s.id));
    const slice = (code: "A" | "B") =>
      conversations.filter((row) => row.promptCode === code && ids.has(row.scenarioId));
    const avg = (code: "A" | "B") => {
      const rows = slice(code);
      return Math.round((rows.reduce((sum, row) => sum + row.scores.overallScore, 0) / rows.length) * 100) / 100;
    };
    const passRate = (code: "A" | "B") => {
      const rows = slice(code);
      return Math.round((1000 * rows.filter((row) => row.scores.passed).length) / rows.length) / 10;
    };
    return {
      category,
      promptAAvg: avg("A"),
      promptBAvg: avg("B"),
      promptAPassRate: passRate("A"),
      promptBPassRate: passRate("B"),
    };
  });

  const failures = conversations
    .filter((row) => !row.scores.passed)
    .map((row) => {
      const scenario = SCENARIOS.find((item) => item.id === row.scenarioId);
      return {
        scenario: scenario?.code ?? String(row.scenarioId),
        title: scenario?.title ?? "",
        category: scenario?.category ?? "",
        prompt: row.promptCode,
        score: row.scores.overallScore,
        policyCompliance: row.scores.policyCompliance,
        rootCause: row.scores.failureRootCause,
        response: row.responseText,
      };
    });

  return { promptA: a, promptB: b, winner, categories, failures };
}

async function main() {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) {
    console.error("ANTHROPIC_API_KEY is not set. Real evaluation cannot run.");
    process.exit(2);
  }

  const model = process.env.EVAL_MODEL?.trim() || DEFAULT_LIVE_MODEL;
  const createdAt = new Date().toISOString();
  console.log(`Running live A/B evaluation on ${model} across ${SCENARIOS.length} scenarios`);

  const completions = await runLiveCompletions(model, (done, total, key) => {
    console.log(`Completed ${done}/${total}: ${key}`);
  });

  const liveResponses: Record<string, string> = {};
  const liveMetrics: Record<string, LiveMetrics> = {};
  for (const [key, completion] of Object.entries(completions)) {
    liveResponses[key] = completion.text;
    liveMetrics[key] = {
      latencyMs: completion.latencyMs,
      inputTokens: completion.inputTokens,
      outputTokens: completion.outputTokens,
    };
  }

  const conversations = evaluateRun({
    modelName: model,
    salt: `live-${createdAt}`,
    liveResponses,
    liveMetrics,
  });

  const summary = summarize(conversations);
  const payload = {
    name: `Live Claude A/B eval ${createdAt.slice(0, 10)}`,
    createdAt,
    modelName: model,
    mode: "live" as const,
    notes: `Live ${model} responses for Prompt A and Prompt B, scored with the automated rubric.`,
    summary,
    conversations,
  };

  const outFile = path.join(process.cwd(), "data", "real-eval-results.json");
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`);
  fs.writeFileSync(
    path.join(process.cwd(), "data", "real-eval-summary.json"),
    `${JSON.stringify({ ...summary, name: payload.name, createdAt, modelName: model, mode: "live" }, null, 2)}\n`,
  );

  console.log(JSON.stringify(summary, null, 2));
  console.log(`Saved ${outFile}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
