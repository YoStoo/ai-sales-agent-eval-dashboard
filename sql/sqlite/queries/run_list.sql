-- List evaluation runs, newest first, with the model used for the A/B pair.
SELECT
  r.id,
  r.name,
  r.created_at,
  r.mode,
  r.status,
  r.scenario_count,
  r.notes,
  m.name AS model_name
FROM eval_runs r
JOIN models m ON m.id = r.model_id
ORDER BY r.created_at DESC, r.id DESC;
