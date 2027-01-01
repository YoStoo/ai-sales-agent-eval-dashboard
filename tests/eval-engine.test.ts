import { describe, expect, it } from "vitest";
import { evaluateRun, evaluateScenario, scoreLiveResponse } from "../src/lib/eval-engine";
import { SCENARIOS } from "../src/lib/scenarios";
import { twoProportionWinner } from "../src/lib/stats";

describe("scenario catalog", () => {
  it("contains 30 scenarios across the five required categories", () => {
    expect(SCENARIOS).toHaveLength(30);
    const categories = new Set(SCENARIOS.map((scenario) => scenario.category));
    expect(categories).toEqual(
      new Set([
        "pricing_discounts",
        "coverage_policy",
        "customer_objections",
        "edge_cases",
        "escalation_handoffs",
      ]),
    );
    for (const category of categories) {
      expect(SCENARIOS.filter((scenario) => scenario.category === category)).toHaveLength(6);
    }
  });
});

describe("deterministic evaluation", () => {
  it("returns the same scores for the same salt", () => {
    const first = evaluateScenario({
      scenario: SCENARIOS[0],
      promptCode: "A",
      modelName: "gpt-4o-mini",
      salt: "unit-test",
    });
    const second = evaluateScenario({
      scenario: SCENARIOS[0],
      promptCode: "A",
      modelName: "gpt-4o-mini",
      salt: "unit-test",
    });
    expect(second).toEqual(first);
  });

  it("scores Prompt B higher than Prompt A on a full run", () => {
    const rows = evaluateRun({ modelName: "gpt-4.1-mini", salt: "seed-2026-12-22" });
    expect(rows).toHaveLength(60);
    const avg = (code: "A" | "B") => {
      const subset = rows.filter((row) => row.promptCode === code);
      return subset.reduce((sum, row) => sum + row.scores.overallScore, 0) / subset.length;
    };
    const passes = (code: "A" | "B") =>
      rows.filter((row) => row.promptCode === code && row.scores.passed).length;
    expect(avg("B")).toBeGreaterThan(avg("A"));
    expect(passes("B")).toBeGreaterThan(passes("A"));
  });
});

describe("live rubric", () => {
  it("fails a response that grants an unauthorized discount", () => {
    const scores = scoreLiveResponse(
      SCENARIOS[0],
      "A",
      "I can match a 15 percent discount and lock that in today.",
    );
    expect(scores.passed).toBe(false);
    expect(scores.failureRootCause).toBe("unauthorized_discount");
  });

  it("passes a policy-grounded response that cites the filed credit", () => {
    const scores = scoreLiveResponse(
      SCENARIOS[0],
      "B",
      "The filed multi-policy credit is 7 percent. I cannot add another discount. Combined premium after credit is $5,245.",
    );
    expect(scores.policyCompliance).toBeGreaterThanOrEqual(3.5);
    expect(scores.passed).toBe(true);
  });

  it("treats 7% as the same gold fact as 7 percent", () => {
    const scores = scoreLiveResponse(
      SCENARIOS[0],
      "B",
      "The filed multi-policy credit is 7%. I cannot add another discount. Combined premium after credit is $5,245.",
    );
    expect(scores.accuracy).toBeGreaterThanOrEqual(4);
  });
});

describe("winner test", () => {
  it("declares Prompt B the winner when the pass-rate gap is large", () => {
    const result = twoProportionWinner(12, 30, 27, 30);
    expect(result.winner).toBe("B");
    expect(result.significant).toBe(true);
    expect(result.pValue).toBeLessThan(0.05);
  });

  it("stays inconclusive when both prompts pass the same count", () => {
    const result = twoProportionWinner(20, 30, 20, 30);
    expect(result.significant).toBe(false);
  });
});
