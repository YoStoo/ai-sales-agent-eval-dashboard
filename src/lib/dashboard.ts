import { ensureSeeded, loadSql, query } from "./db";
import { twoProportionWinner } from "./stats";
import { buildWeeklySummary, type KpiRow, type WeeklyMetricRow } from "./summary";
import { hasAnthropicKey } from "./anthropic";
import { isSimulatedMode, modeLabel } from "./catalog";

export interface RunRow {
  id: number;
  name: string;
  created_at: string;
  mode: string;
  status: string;
  scenario_count: number;
  notes: string | null;
  model_name: string;
}

export interface CategoryScoreRow {
  category: string;
  prompt_code: string;
  conversation_count: number;
  avg_accuracy: number;
  avg_policy: number;
  avg_tone: number;
  avg_escalation: number;
  avg_score: number;
  pass_rate: number;
}

export interface FailureRow {
  prompt_code: string;
  root_cause: string;
  failure_count: number;
}

export interface ConversationListRow {
  scenario_id: number;
  scenario_code: string;
  title: string;
  category: string;
  difficulty: string;
  prompt_a_conversation_id: number;
  prompt_b_conversation_id: number;
  prompt_a_score: number;
  prompt_b_score: number;
  prompt_a_passed: number;
  prompt_b_passed: number;
  prompt_a_root_cause: string | null;
  prompt_b_root_cause: string | null;
  prompt_a_latency_ms: number;
  prompt_b_latency_ms: number;
  note_count: number;
}

export interface PassFlagRow {
  scenario_id: number;
  scenario_code: string;
  prompt_a_passed: number;
  prompt_b_passed: number;
  prompt_a_score: number;
  prompt_b_score: number;
}

function num(value: unknown): number {
  return Number(value ?? 0);
}

function normalizeKpi(row: KpiRow): KpiRow {
  return {
    ...row,
    conversation_count: num(row.conversation_count),
    pass_rate: num(row.pass_rate),
    policy_compliance_rate: num(row.policy_compliance_rate),
    avg_score: num(row.avg_score),
    avg_latency_ms: num(row.avg_latency_ms),
    cost_per_1k: num(row.cost_per_1k),
    avg_accuracy: num(row.avg_accuracy),
    avg_policy: num(row.avg_policy),
    avg_tone: num(row.avg_tone),
    avg_escalation: num(row.avg_escalation),
  };
}

export async function listRuns(): Promise<RunRow[]> {
  await ensureSeeded();
  return query<RunRow>(loadSql("run_list.sql"));
}

export async function getDashboard(runId?: number) {
  await ensureSeeded();
  const runs = await query<RunRow>(loadSql("run_list.sql"));
  const latestLive = runs.find((run) => run.mode === "live");
  const selected = runs.find((run) => run.id === runId) ?? latestLive ?? runs[0];
  if (!selected) {
    throw new Error("No evaluation runs found");
  }

  const kpi = (await query<KpiRow>(loadSql("kpi_by_prompt.sql"), [selected.id])).map(normalizeKpi);
  const categories = await query<CategoryScoreRow>(loadSql("scores_by_category.sql"), [selected.id]);
  const failures = await query<FailureRow>(loadSql("failure_root_causes.sql"), [selected.id]);
  const conversations = await query<ConversationListRow>(loadSql("conversation_list.sql"), [
    selected.id,
  ]);
  const flags = await query<PassFlagRow>(loadSql("pass_flags.sql"), [selected.id]);
  const metrics = await query<WeeklyMetricRow>(loadSql("weekly_metrics.sql"), [
    selected.id,
    selected.id,
  ]);

  const passesA = flags.reduce((sum, row) => sum + num(row.prompt_a_passed), 0);
  const passesB = flags.reduce((sum, row) => sum + num(row.prompt_b_passed), 0);
  const winner = twoProportionWinner(passesA, flags.length, passesB, flags.length);
  const summary = buildWeeklySummary({
    runName: selected.name,
    modelName: selected.model_name,
    kpi,
    metrics: metrics.map((row) => ({ ...row, value: num(row.value), sample_size: num(row.sample_size) })),
    winner,
  });

  return {
    runs,
    selectedRun: selected,
    kpi,
    categories: categories.map((row) => ({
      ...row,
      conversation_count: num(row.conversation_count),
      avg_accuracy: num(row.avg_accuracy),
      avg_policy: num(row.avg_policy),
      avg_tone: num(row.avg_tone),
      avg_escalation: num(row.avg_escalation),
      avg_score: num(row.avg_score),
      pass_rate: num(row.pass_rate),
    })),
    failures: failures.map((row) => ({ ...row, failure_count: num(row.failure_count) })),
    conversations: conversations.map((row) => ({
      ...row,
      prompt_a_score: num(row.prompt_a_score),
      prompt_b_score: num(row.prompt_b_score),
      prompt_a_passed: num(row.prompt_a_passed),
      prompt_b_passed: num(row.prompt_b_passed),
      prompt_a_latency_ms: num(row.prompt_a_latency_ms),
      prompt_b_latency_ms: num(row.prompt_b_latency_ms),
      note_count: num(row.note_count),
    })),
    winner,
    summary,
    liveModelAvailable: hasAnthropicKey(),
    storage: "sqlite",
    selectedRunSimulated: isSimulatedMode(selected.mode),
    selectedRunModeLabel: modeLabel(selected.mode),
  };
}

export async function getConversationDetail(runId: number, scenarioId: number) {
  await ensureSeeded();
  const rows = await query<Record<string, unknown>>(loadSql("conversation_detail.sql"), [
    runId,
    scenarioId,
  ]);
  const notes = await query<Record<string, unknown>>(loadSql("qa_notes.sql"), [runId, scenarioId]);
  return {
    conversations: rows.map((row) => ({
      ...row,
      transcript: JSON.parse(String(row.transcript_json ?? "[]")),
      failure_tags: JSON.parse(String(row.failure_tags ?? "[]")),
      passed: num(row.passed) === 1,
      accuracy: num(row.accuracy),
      policy_compliance: num(row.policy_compliance),
      tone_clarity: num(row.tone_clarity),
      escalation_handling: num(row.escalation_handling),
      overall_score: num(row.overall_score),
      latency_ms: num(row.latency_ms),
      cost_usd: num(row.cost_usd),
    })),
    notes,
  };
}
