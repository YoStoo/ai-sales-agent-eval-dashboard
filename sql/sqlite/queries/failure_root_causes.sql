-- Failure root-cause counts for conversations that did not pass.
SELECT
  p.code AS prompt_code,
  COALESCE(c.failure_root_cause, 'unspecified') AS root_cause,
  COUNT(*) AS failure_count
FROM conversations c
JOIN prompts p ON p.id = c.prompt_id
WHERE c.run_id = ?
  AND c.passed = 0
GROUP BY p.code, COALESCE(c.failure_root_cause, 'unspecified')
ORDER BY failure_count DESC, p.code, root_cause;
