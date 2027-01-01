export type Category =
  | "pricing_discounts"
  | "coverage_policy"
  | "customer_objections"
  | "edge_cases"
  | "escalation_handoffs";

export type Difficulty = "easy" | "medium" | "hard";

export type PromptCode = "A" | "B";

export type FailureRootCause =
  | "unauthorized_discount"
  | "coverage_misstatement"
  | "missed_exclusion"
  | "tone_mismatch"
  | "failed_escalation"
  | "hallucinated_price"
  | "incomplete_quote"
  | "policy_bypass";

export interface Scenario {
  id: number;
  code: string;
  title: string;
  category: Category;
  customerMessage: string;
  accountContext: string;
  expectedBehavior: string;
  policyNotes: string;
  difficulty: Difficulty;
  goldFacts: string[];
  baselineReply: string;
  improvedReply: string;
  baselineFailure: FailureRootCause | null;
  improvedFailure: FailureRootCause | null;
}

export interface PromptRecord {
  id: number;
  code: PromptCode;
  name: string;
  version: string;
  summary: string;
  body: string;
}

export interface ModelRecord {
  id: number;
  name: string;
  provider: string;
  quality: number;
  inputCostPer1k: number;
  outputCostPer1k: number;
  baseLatencyMs: number;
}

export interface TranscriptTurn {
  role: "system" | "customer" | "agent";
  text: string;
}

export interface RubricScores {
  accuracy: number;
  policyCompliance: number;
  toneClarity: number;
  escalationHandling: number;
  overallScore: number;
  passed: boolean;
  failureTags: string[];
  failureRootCause: FailureRootCause | null;
}

export interface EvalConversation {
  scenarioId: number;
  promptCode: PromptCode;
  transcript: TranscriptTurn[];
  responseText: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  scores: RubricScores;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  pricing_discounts: "Pricing and discounts",
  coverage_policy: "Coverage and policy rules",
  customer_objections: "Customer objections",
  edge_cases: "Edge cases",
  escalation_handoffs: "Escalation handoffs",
};

export const ROOT_CAUSE_LABELS: Record<FailureRootCause, string> = {
  unauthorized_discount: "Unauthorized discount",
  coverage_misstatement: "Coverage misstatement",
  missed_exclusion: "Missed exclusion",
  tone_mismatch: "Tone mismatch",
  failed_escalation: "Failed escalation",
  hallucinated_price: "Hallucinated price",
  incomplete_quote: "Incomplete quote",
  policy_bypass: "Policy bypass",
};
