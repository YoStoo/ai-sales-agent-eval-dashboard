-- Prompt A vs Prompt B KPI rollup for one evaluation run.
-- Pass rate and policy compliance rate are percentages.
-- Cost per 1k conversations scales the average conversation cost.
SELECT
  p.code AS prompt_code,
  p.name AS prompt_name,
  COUNT(*) AS conversation_count,
  ROUND(100.0 * SUM(c.passed) / COUNT(*), 1) AS pass_rate,
  ROUND(
    100.0 * SUM(CASE WHEN c.policy_compliance >= 3.5 THEN 1 ELSE 0 END) / COUNT(*),
    1
  ) AS policy_compliance_rate,
  ROUND(AVG(c.overall_score), 2) AS avg_score,
  ROUND(AVG(c.latency_ms), 0) AS avg_latency_ms,
  ROUND(AVG(c.cost_usd) * 1000, 2) AS cost_per_1k,
  ROUND(AVG(c.accuracy), 2) AS avg_accuracy,
  ROUND(AVG(c.policy_compliance), 2) AS avg_policy,
  ROUND(AVG(c.tone_clarity), 2) AS avg_tone,
  ROUND(AVG(c.escalation_handling), 2) AS avg_escalation
FROM conversations c
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
GROUP BY p.code, p.name
ORDER BY p.code;
