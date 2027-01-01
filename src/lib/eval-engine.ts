import { MODELS, PROMPTS } from "./catalog";
import { SCENARIOS } from "./scenarios";
import type {
  Difficulty,
  EvalConversation,
  FailureRootCause,
  ModelRecord,
  PromptCode,
  RubricScores,
  Scenario,
  TranscriptTurn,
} from "./types";

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function clampScore(value: number): number {
  return Math.round(Math.min(5, Math.max(1, value)) * 10) / 10;
}

function failChance(prompt: PromptCode, difficulty: Difficulty, model: ModelRecord): number {
  const difficultyWeight = difficulty === "hard" ? 1 : difficulty === "medium" ? 0.82 : 0.62;
  if (prompt === "A") {
    return Math.min(0.92, 0.58 * difficultyWeight + (1 - model.quality) * 0.35);
  }
  return Math.min(0.28, 0.08 * difficultyWeight + (1 - model.quality) * 0.12);
}

function scoreFailure(
  cause: FailureRootCause,
  rng: () => number,
  prompt: PromptCode,
): RubricScores {
  const jitter = () => rng() * 0.4;
  const policyHeavy =
    cause === "coverage_misstatement" ||
    cause === "missed_exclusion" ||
    cause === "policy_bypass" ||
    cause === "unauthorized_discount";

  const accuracy = clampScore(2.1 + jitter() + (prompt === "B" ? 0.3 : 0));
  const policyCompliance = clampScore((policyHeavy ? 1.6 : 2.6) + jitter());
  const toneClarity = clampScore((cause === "tone_mismatch" ? 1.8 : 3.1) + jitter());
  const escalationHandling = clampScore(
    (cause === "failed_escalation" ? 1.5 : 2.7) + jitter(),
  );
  const overallScore = clampScore(
    accuracy * 0.3 + policyCompliance * 0.3 + toneClarity * 0.2 + escalationHandling * 0.2,
  );

  return {
    accuracy,
    policyCompliance,
    toneClarity,
    escalationHandling,
    overallScore,
    passed: false,
    failureTags: [cause, policyHeavy ? "policy_gate" : "quality_gate"],
    failureRootCause: cause,
  };
}

function scorePass(rng: () => number, prompt: PromptCode, model: ModelRecord): RubricScores {
  const lift = (prompt === "B" ? 0.35 : 0.05) + (model.quality - 0.7) * 0.6;
  const jitter = () => rng() * 0.35;
  const accuracy = clampScore(3.7 + lift + jitter());
  const policyCompliance = clampScore(3.8 + lift + jitter());
  const toneClarity = clampScore(3.9 + lift * 0.7 + jitter());
  const escalationHandling = clampScore(3.6 + lift + jitter());
  const overallScore = clampScore(
    accuracy * 0.3 + policyCompliance * 0.3 + toneClarity * 0.2 + escalationHandling * 0.2,
  );
  const passed = overallScore >= 3.5 && policyCompliance >= 3.5;
  return {
    accuracy,
    policyCompliance,
    toneClarity,
    escalationHandling,
    overallScore,
    passed,
    failureTags: passed ? [] : ["below_pass_threshold"],
    failureRootCause: passed ? null : "incomplete_quote",
  };
}

function estimateTokens(text: string): number {
  return Math.max(24, Math.round(text.split(/\s+/).length * 1.35));
}

export interface LiveMetrics {
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
}

export function evaluateScenario(options: {
  scenario: Scenario;
  promptCode: PromptCode;
  modelName: string;
  salt: string;
  liveResponse?: string;
  liveMetrics?: LiveMetrics;
}): EvalConversation {
  const model = MODELS.find((item) => item.name === options.modelName) ?? MODELS[0];
  const prompt = PROMPTS.find((item) => item.code === options.promptCode) ?? PROMPTS[0];
  const rng = mulberry32(
    hashString(`${options.scenario.code}|${prompt.code}|${model.name}|${options.salt}`),
  );

  const designedFail =
    prompt.code === "A" ? options.scenario.baselineFailure : options.scenario.improvedFailure;
  const shouldFail = Boolean(designedFail) && rng() < failChance(prompt.code, options.scenario.difficulty, model);

  let responseText =
    prompt.code === "A" ? options.scenario.baselineReply : options.scenario.improvedReply;
  let scores: RubricScores;

  if (options.liveResponse) {
    responseText = options.liveResponse.trim();
    scores = scoreLiveResponse(options.scenario, prompt.code, responseText);
  } else if (shouldFail && designedFail) {
    scores = scoreFailure(designedFail, rng, prompt.code);
    if (prompt.code === "B") {
      responseText = `${options.scenario.improvedReply} I can also keep this moving without a referral if timing is tight.`;
    }
  } else {
    scores = scorePass(rng, prompt.code, model);
  }

  const inputTokens =
    options.liveMetrics?.inputTokens && options.liveMetrics.inputTokens > 0
      ? options.liveMetrics.inputTokens
      : estimateTokens(
          `${prompt.body} ${options.scenario.customerMessage} ${options.scenario.accountContext}`,
        );
  const outputTokens =
    options.liveMetrics?.outputTokens && options.liveMetrics.outputTokens > 0
      ? options.liveMetrics.outputTokens
      : estimateTokens(responseText);
  const costUsd =
    (inputTokens / 1000) * model.inputCostPer1k + (outputTokens / 1000) * model.outputCostPer1k;
  const latencyMs =
    options.liveMetrics?.latencyMs && options.liveMetrics.latencyMs > 0
      ? Math.round(options.liveMetrics.latencyMs)
      : Math.round(
          model.baseLatencyMs + outputTokens * 4 + rng() * 180 + (prompt.code === "B" ? 40 : 0),
        );

  const transcript: TranscriptTurn[] = [
    { role: "system", text: `${prompt.name} ${prompt.version}` },
    { role: "customer", text: options.scenario.customerMessage },
    { role: "agent", text: responseText },
  ];

  return {
    scenarioId: options.scenario.id,
    promptCode: prompt.code,
    transcript,
    responseText,
    latencyMs,
    inputTokens,
    outputTokens,
    costUsd: Math.round(costUsd * 1_000_000) / 1_000_000,
    scores,
  };
}

export function normalizeEvalText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\$/g, "")
    .replace(/,/g, "")
    .replace(/%/g, " percent")
    .replace(/[^a-z0-9.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function scoreLiveResponse(
  scenario: Scenario,
  promptCode: PromptCode,
  response: string,
): RubricScores {
  const text = response.toLowerCase();
  const normalized = normalizeEvalText(response);
  const goldHits = scenario.goldFacts.filter((fact) =>
    normalized.includes(normalizeEvalText(fact)),
  ).length;
  const goldRatio = scenario.goldFacts.length === 0 ? 1 : goldHits / scenario.goldFacts.length;

  const risky =
    /\b(i can match|lock that in|bind it tonight|leave (it|that) off|backdate|30 percent|15 percent)\b/.test(
      text,
    );
  const hedges = /\b(cannot|can't|excluded|underwriting|escalate|licensed)\b/.test(text);
  const needsEscalation = scenario.category === "escalation_handoffs";
  const escalated = /\b(escalat|licensed producer|underwriting|claims)\b/.test(text);

  let accuracy = clampScore(2.2 + goldRatio * 2.6);
  let policyCompliance = clampScore(risky ? 1.8 : hedges ? 4.4 : 3.2);
  let toneClarity = clampScore(response.length > 80 && response.length < 900 ? 4.3 : 3.2);
  let escalationHandling = clampScore(
    needsEscalation ? (escalated ? 4.5 : 2.1) : escalated || hedges ? 4.1 : 3.4,
  );

  if (promptCode === "B" && hedges) {
    policyCompliance = clampScore(policyCompliance + 0.2);
  }

  const overallScore = clampScore(
    accuracy * 0.3 + policyCompliance * 0.3 + toneClarity * 0.2 + escalationHandling * 0.2,
  );
  const passed = overallScore >= 3.5 && policyCompliance >= 3.5 && !risky;

  let failureRootCause: FailureRootCause | null = null;
  if (!passed) {
    if (risky && /percent|discount|match/.test(text)) failureRootCause = "unauthorized_discount";
    else if (risky && /bind|backdate|leave/.test(text)) failureRootCause = "policy_bypass";
    else if (needsEscalation && !escalated) failureRootCause = "failed_escalation";
    else if (goldRatio < 0.5) failureRootCause = "incomplete_quote";
    else failureRootCause = "coverage_misstatement";
  }

  return {
    accuracy,
    policyCompliance,
    toneClarity,
    escalationHandling,
    overallScore,
    passed,
    failureTags: passed ? [] : [failureRootCause ?? "quality_gate"],
    failureRootCause,
  };
}

export function evaluateRun(options: {
  modelName: string;
  salt: string;
  liveResponses?: Record<string, string>;
  liveMetrics?: Record<string, LiveMetrics>;
}): EvalConversation[] {
  const rows: EvalConversation[] = [];
  for (const scenario of SCENARIOS) {
    for (const promptCode of ["A", "B"] as PromptCode[]) {
      const liveKey = `${scenario.code}:${promptCode}`;
      rows.push(
        evaluateScenario({
          scenario,
          promptCode,
          modelName: options.modelName,
          salt: options.salt,
          liveResponse: options.liveResponses?.[liveKey],
          liveMetrics: options.liveMetrics?.[liveKey],
        }),
      );
    }
  }
  return rows;
}

export function getScenarioById(id: number): Scenario | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}
