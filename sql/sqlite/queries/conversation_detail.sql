-- Side-by-side Prompt A and Prompt B detail for one scenario in a run.
SELECT
  c.id AS conversation_id,
  c.run_id,
  c.scenario_id,
  p.code AS prompt_code,
  p.name AS prompt_name,
  p.version AS prompt_version,
  m.name AS model_name,
  s.code AS scenario_code,
  s.title,
  s.category,
  s.difficulty,
  s.customer_message,
  s.account_context,
  s.expected_behavior,
  s.policy_notes,
  c.transcript_json,
  c.response_text,
  c.latency_ms,
  c.input_tokens,
  c.output_tokens,
  c.cost_usd,
  c.accuracy,
  c.policy_compliance,
  c.tone_clarity,
  c.escalation_handling,
  c.overall_score,
  c.passed,
  c.failure_tags,
  c.failure_root_cause
FROM conversations c
JOIN prompts p ON p.id = c.prompt_id
JOIN models m ON m.id = c.model_id
JOIN scenarios s ON s.id = c.scenario_id
WHERE c.run_id = ?
  AND c.scenario_id = ?
ORDER BY p.code;
