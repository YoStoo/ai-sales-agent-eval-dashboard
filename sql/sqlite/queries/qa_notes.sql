-- Human QA notes for one scenario in a run, newest first.
SELECT
  id,
  run_id,
  scenario_id,
  author,
  note,
  created_at
FROM qa_notes
WHERE run_id = ?
  AND scenario_id = ?
ORDER BY created_at DESC, id DESC;
