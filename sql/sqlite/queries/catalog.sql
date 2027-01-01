-- Prompt and model catalog for the simulator controls.
SELECT 'prompt' AS kind, id, code AS key, name, version AS extra
FROM prompts
UNION ALL
SELECT 'model' AS kind, id, name AS key, provider AS name, CAST(quality AS TEXT) AS extra
FROM models
ORDER BY kind, id;
