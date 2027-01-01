-- Filterable scenario rows for the QA inspector table.
-- Optional filters are applied in application code after this base query
-- so the SQL stays readable. Bind the run id as the only parameter.
SELECT
  s.id AS scenario_id,
  s.code AS scenario_code,
  s.title,
  s.category,
  s.difficulty,
  MAX(CASE WHEN p.code = 'A' THEN c.id END) AS prompt_a_conversation_id,
  MAX(CASE WHEN p.code = 'B' THEN c.id END) AS prompt_b_conversation_id,
  MAX(CASE WHEN p.code = 'A' THEN c.overall_score END) AS prompt_a_score,
  MAX(CASE WHEN p.code = 'B' THEN c.overall_score END) AS prompt_b_score,
  MAX(CASE WHEN p.code = 'A' THEN c.passed END) AS prompt_a_passed,
  MAX(CASE WHEN p.code = 'B' THEN c.passed END) AS prompt_b_passed,
  MAX(CASE WHEN p.code = 'A' THEN c.failure_root_cause END) AS prompt_a_root_cause,
  MAX(CASE WHEN p.code = 'B' THEN c.failure_root_cause END) AS prompt_b_root_cause,
  MAX(CASE WHEN p.code = 'A' THEN c.latency_ms END) AS prompt_a_latency_ms,
  MAX(CASE WHEN p.code = 'B' THEN c.latency_ms END) AS prompt_b_latency_ms,
  (
    SELECT COUNT(*)
    FROM qa_notes n
    WHERE n.run_id = c.run_id AND n.scenario_id = s.id
  ) AS note_count
FROM conversations c
JOIN scenarios s ON s.id = c.scenario_id
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
GROUP BY s.id, s.code, s.title, s.category, s.difficulty, c.run_id
ORDER BY s.id;
