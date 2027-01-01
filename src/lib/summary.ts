import { CATEGORY_LABELS, ROOT_CAUSE_LABELS, type Category, type FailureRootCause } from "./types";
import type { WinnerResult } from "./stats";

export interface WeeklyMetricRow {
  metric_type: string;
  label: string;
  prompt_code: string;
  value: number;
  sample_size: number;
}

export interface KpiRow {
  prompt_code: string;
  prompt_name: string;
  conversation_count: number;
  pass_rate: number;
  policy_compliance_rate: number;
  avg_score: number;
  avg_latency_ms: number;
  cost_per_1k: number;
  avg_accuracy: number;
  avg_policy: number;
  avg_tone: number;
  avg_escalation: number;
}

function categoryName(label: string): string {
  return CATEGORY_LABELS[label as Category] ?? label;
}

function causeName(label: string): string {
  return ROOT_CAUSE_LABELS[label as FailureRootCause] ?? label.replaceAll("_", " ");
}

export function buildWeeklySummary(options: {
  runName: string;
  modelName: string;
  kpi: KpiRow[];
  metrics: WeeklyMetricRow[];
  winner: WinnerResult;
}): { title: string; paragraphs: string[]; recommendation: string } {
  const a = options.kpi.find((row) => row.prompt_code === "A");
  const b = options.kpi.find((row) => row.prompt_code === "B");
  if (!a || !b) {
    return {
      title: "Weekly QA summary",
      paragraphs: ["This run does not yet have both prompts scored."],
      recommendation: "Rerun the evaluation after both prompt variants finish.",
    };
  }

  const passDelta = Number(b.pass_rate) - Number(a.pass_rate);
  const policyDelta = Number(b.policy_compliance_rate) - Number(a.policy_compliance_rate);
  const improved =
    passDelta >= 0
      ? `Prompt B passed ${Number(b.pass_rate).toFixed(1)} percent of conversations, ${passDelta.toFixed(1)} points above Prompt A.`
      : `Prompt B passed ${Number(b.pass_rate).toFixed(1)} percent of conversations, ${Math.abs(passDelta).toFixed(1)} points below Prompt A.`;

  const categoryRows = options.metrics.filter((row) => row.metric_type === "category");
  const categories = [...new Set(categoryRows.map((row) => row.label))];
  let weakest = categories[0] ?? "escalation_handoffs";
  let weakestGap = -Infinity;
  for (const category of categories) {
    const aRate = Number(categoryRows.find((row) => row.label === category && row.prompt_code === "A")?.value ?? 0);
    const bRate = Number(categoryRows.find((row) => row.label === category && row.prompt_code === "B")?.value ?? 0);
    const gap = bRate - aRate;
    if (bRate < (Number(categoryRows.find((row) => row.label === weakest && row.prompt_code === "B")?.value ?? 101))) {
      weakest = category;
    }
    if (gap > weakestGap) weakestGap = gap;
  }

  const failures = options.metrics
    .filter((row) => row.metric_type === "failure" && row.prompt_code === "B")
    .sort((left, right) => Number(right.value) - Number(left.value));
  const topFailure = failures[0];
  const aFailures = options.metrics
    .filter((row) => row.metric_type === "failure" && row.prompt_code === "A")
    .sort((left, right) => Number(right.value) - Number(left.value));
  const topAFailure = aFailures[0];

  const winnerLine = options.winner.significant
    ? `${options.winner.label} on pass rate (${options.winner.pValue < 0.001 ? "p < 0.001" : `p = ${options.winner.pValue.toFixed(3)}`}).`
    : `${options.winner.label}. The pass-rate gap is not statistically significant at 5 percent.`;

  const paragraphs = [
    `${options.runName} on ${options.modelName}. ${improved} Policy compliance moved from ${Number(a.policy_compliance_rate).toFixed(1)} percent to ${Number(b.policy_compliance_rate).toFixed(1)} percent (${policyDelta >= 0 ? "+" : ""}${policyDelta.toFixed(1)} points). ${winnerLine}`,
    topAFailure
      ? `Prompt A still fails most often on ${causeName(topAFailure.label).toLowerCase()} (${Number(topAFailure.value)} conversations). Prompt B's weakest category is ${categoryName(weakest).toLowerCase()}.`
      : `Prompt A produced no failed conversations in this run. Prompt B's weakest category is ${categoryName(weakest).toLowerCase()}.`,
    topFailure
      ? `The top remaining Prompt B failure mode is ${causeName(topFailure.label).toLowerCase()} (${Number(topFailure.value)} conversations). Average score is ${Number(b.avg_score).toFixed(2)} versus ${Number(a.avg_score).toFixed(2)} for Prompt A.`
      : `Prompt B cleared every scenario in this run. Average score is ${Number(b.avg_score).toFixed(2)} versus ${Number(a.avg_score).toFixed(2)} for Prompt A.`,
  ];

  const recommendation = topFailure
    ? `Add a harder stop for ${causeName(topFailure.label).toLowerCase()} in ${categoryName(weakest).toLowerCase()}, and require the assistant to name the policy rule before it offers a next step.`
    : "Keep the current policy stops, and add two harder edge-case scenarios so the eval set can still find regressions.";

  return {
    title: "Weekly QA summary",
    paragraphs,
    recommendation,
  };
}
