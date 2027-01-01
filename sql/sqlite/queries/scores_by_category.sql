-- Average rubric scores by scenario category and prompt.
SELECT
  s.category,
  p.code AS prompt_code,
  COUNT(*) AS conversation_count,
  ROUND(AVG(c.accuracy), 2) AS avg_accuracy,
  ROUND(AVG(c.policy_compliance), 2) AS avg_policy,
  ROUND(AVG(c.tone_clarity), 2) AS avg_tone,
  ROUND(AVG(c.escalation_handling), 2) AS avg_escalation,
  ROUND(AVG(c.overall_score), 2) AS avg_score,
  ROUND(100.0 * SUM(c.passed) / COUNT(*), 1) AS pass_rate
FROM conversations c
JOIN scenarios s ON s.id = c.scenario_id
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
GROUP BY s.category, p.code
ORDER BY s.category, p.code;
