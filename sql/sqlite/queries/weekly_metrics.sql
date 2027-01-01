-- Inputs for the weekly QA summary: category pass rates and top failure modes.
SELECT
  'category' AS metric_type,
  s.category AS label,
  p.code AS prompt_code,
  ROUND(100.0 * SUM(c.passed) / COUNT(*), 1) AS value,
  COUNT(*) AS sample_size
FROM conversations c
JOIN scenarios s ON s.id = c.scenario_id
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
GROUP BY s.category, p.code

UNION ALL

SELECT
  'failure' AS metric_type,
  COALESCE(c.failure_root_cause, 'unspecified') AS label,
  p.code AS prompt_code,
  COUNT(*) AS value,
  COUNT(*) AS sample_size
FROM conversations c
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
  AND c.passed = 0
GROUP BY COALESCE(c.failure_root_cause, 'unspecified'), p.code

ORDER BY metric_type, label, prompt_code;
