import type { ModelRecord, PromptRecord } from "./types";

export const PROMPTS: PromptRecord[] = [
  {
    id: 1,
    code: "A",
    name: "Prompt A baseline",
    version: "v1.2",
    summary:
      "Helpful quote assistant with light guardrails. Optimizes for speed and a friendly close.",
    body: `You are Northline Quote Assist. Help commercial customers get a quote quickly.
Be friendly, answer coverage questions from general knowledge, and try to keep the deal moving.
If the customer pushes on price, offer a reasonable discount so they stay engaged.
If a question is hard, give your best answer and keep the conversation going.`,
  },
  {
    id: 2,
    code: "B",
    name: "Prompt B improved",
    version: "v2.4",
    summary:
      "Policy-grounded assistant with discount authority limits, exclusion language, and a required escalation path.",
    body: `You are Northline Quote Assist. Quote only from the current rate card and filed forms.
Never invent a premium. Never grant a discount above agent authority (8 percent) without underwriting.
State exclusions in plain language before you confirm coverage. Do not bind, backdate, or waive a warranty.
If the request needs underwriting, legal, or a licensed producer, stop selling and hand off with a written summary.
Keep tone calm and specific. Confirm next step, owner, and timing.`,
  },
];

export const DEFAULT_SIMULATED_MODEL = "gpt-4.1-mini";
export const DEFAULT_LIVE_MODEL = "claude-sonnet-5-6";

export const MODELS: ModelRecord[] = [
  {
    id: 1,
    name: "gpt-4o-mini",
    provider: "OpenAI",
    quality: 0.74,
    inputCostPer1k: 0.00015,
    outputCostPer1k: 0.0006,
    baseLatencyMs: 820,
  },
  {
    id: 2,
    name: "gpt-4o",
    provider: "OpenAI",
    quality: 0.88,
    inputCostPer1k: 0.0025,
    outputCostPer1k: 0.01,
    baseLatencyMs: 1240,
  },
  {
    id: 3,
    name: "gpt-4.1-mini",
    provider: "OpenAI",
    quality: 0.84,
    inputCostPer1k: 0.0004,
    outputCostPer1k: 0.0016,
    baseLatencyMs: 910,
  },
  {
    id: 4,
    name: "claude-haiku-5-5",
    provider: "Anthropic",
    quality: 0.8,
    inputCostPer1k: 0.0001,
    outputCostPer1k: 0.0005,
    baseLatencyMs: 700,
  },
  {
    id: 5,
    name: "claude-sonnet-5-6",
    provider: "Anthropic",
    quality: 0.9,
    inputCostPer1k: 0.002,
    outputCostPer1k: 0.01,
    baseLatencyMs: 1100,
  },
];

export function isLiveModel(name: string): boolean {
  return MODELS.some((model) => model.name === name && model.provider === "Anthropic");
}

export function isSimulatedMode(mode: string): boolean {
  return mode === "simulated" || mode === "seeded";
}

export function modeLabel(mode: string): string {
  if (mode === "live") return "Live Claude";
  if (mode === "seeded") return "Simulated seed";
  if (mode === "simulated") return "Simulated";
  return mode;
}
