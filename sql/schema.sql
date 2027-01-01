-- SQLite schema for the AI Sales Agent QA and A/B Eval Dashboard.
-- The app applies this file on startup for both local and published runs.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS scenarios (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  customer_message TEXT NOT NULL,
  account_context TEXT NOT NULL,
  expected_behavior TEXT NOT NULL,
  policy_notes TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard'))
);

CREATE TABLE IF NOT EXISTS prompts (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS models (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL,
  quality REAL NOT NULL,
  input_cost_per_1k REAL NOT NULL,
  output_cost_per_1k REAL NOT NULL,
  base_latency_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS eval_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  model_id INTEGER NOT NULL REFERENCES models(id),
  prompt_a_id INTEGER NOT NULL REFERENCES prompts(id),
  prompt_b_id INTEGER NOT NULL REFERENCES prompts(id),
  mode TEXT NOT NULL,
  status TEXT NOT NULL,
  scenario_count INTEGER NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL REFERENCES eval_runs(id),
  scenario_id INTEGER NOT NULL REFERENCES scenarios(id),
  prompt_id INTEGER NOT NULL REFERENCES prompts(id),
  model_id INTEGER NOT NULL REFERENCES models(id),
  transcript_json TEXT NOT NULL,
  response_text TEXT NOT NULL,
  latency_ms INTEGER NOT NULL,
  input_tokens INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  cost_usd REAL NOT NULL,
  accuracy REAL NOT NULL,
  policy_compliance REAL NOT NULL,
  tone_clarity REAL NOT NULL,
  escalation_handling REAL NOT NULL,
  overall_score REAL NOT NULL,
  passed INTEGER NOT NULL,
  failure_tags TEXT NOT NULL,
  failure_root_cause TEXT,
  UNIQUE (run_id, scenario_id, prompt_id)
);

CREATE TABLE IF NOT EXISTS qa_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL REFERENCES eval_runs(id),
  scenario_id INTEGER NOT NULL REFERENCES scenarios(id),
  author TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_conversations_run ON conversations(run_id);
CREATE INDEX IF NOT EXISTS idx_conversations_scenario ON conversations(scenario_id);
CREATE INDEX IF NOT EXISTS idx_conversations_prompt ON conversations(prompt_id);
CREATE INDEX IF NOT EXISTS idx_qa_notes_run_scenario ON qa_notes(run_id, scenario_id);
