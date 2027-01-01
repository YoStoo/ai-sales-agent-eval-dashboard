-- Per-scenario pass flags used by the two-proportion winner test.
SELECT
  s.id AS scenario_id,
  s.code AS scenario_code,
  MAX(CASE WHEN p.code = 'A' THEN c.passed END) AS prompt_a_passed,
  MAX(CASE WHEN p.code = 'B' THEN c.passed END) AS prompt_b_passed,
  MAX(CASE WHEN p.code = 'A' THEN c.overall_score END) AS prompt_a_score,
  MAX(CASE WHEN p.code = 'B' THEN c.overall_score END) AS prompt_b_score
FROM conversations c
JOIN scenarios s ON s.id = c.scenario_id
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
GROUP BY s.id, s.code
ORDER BY s.id;
