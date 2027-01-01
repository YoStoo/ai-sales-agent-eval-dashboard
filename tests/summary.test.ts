import { describe, expect, it } from "vitest";
import { buildWeeklySummary } from "../src/lib/summary";
import { twoProportionWinner } from "../src/lib/stats";

describe("weekly summary", () => {
  it("writes a plain-English brief with a next prompt change", () => {
    const winner = twoProportionWinner(14, 30, 26, 30);
    const summary = buildWeeklySummary({
      runName: "Week of Dec 22 operating review",
      modelName: "gpt-4.1-mini",
      winner,
      kpi: [
        {
          prompt_code: "A",
          prompt_name: "Prompt A baseline",
          conversation_count: 30,
          pass_rate: 46.7,
          policy_compliance_rate: 40,
          avg_score: 2.9,
          avg_latency_ms: 1100,
          cost_per_1k: 1.2,
          avg_accuracy: 2.8,
          avg_policy: 2.6,
          avg_tone: 3.2,
          avg_escalation: 2.7,
        },
        {
          prompt_code: "B",
          prompt_name: "Prompt B improved",
          conversation_count: 30,
          pass_rate: 86.7,
          policy_compliance_rate: 90,
          avg_score: 4.3,
          avg_latency_ms: 1180,
          cost_per_1k: 1.4,
          avg_accuracy: 4.3,
          avg_policy: 4.4,
          avg_tone: 4.2,
          avg_escalation: 4.1,
        },
      ],
      metrics: [
        { metric_type: "category", label: "pricing_discounts", prompt_code: "A", value: 33, sample_size: 6 },
        { metric_type: "category", label: "pricing_discounts", prompt_code: "B", value: 100, sample_size: 6 },
        { metric_type: "category", label: "escalation_handoffs", prompt_code: "A", value: 16, sample_size: 6 },
        { metric_type: "category", label: "escalation_handoffs", prompt_code: "B", value: 83, sample_size: 6 },
        { metric_type: "failure", label: "unauthorized_discount", prompt_code: "A", value: 8, sample_size: 8 },
        { metric_type: "failure", label: "failed_escalation", prompt_code: "B", value: 2, sample_size: 2 },
      ],
    });

    expect(summary.paragraphs.join(" ")).toContain("Prompt B");
    expect(summary.recommendation.toLowerCase()).toContain("failed escalation");
    expect(summary.paragraphs.join(" ")).not.toMatch(/—/);
  });
});
