"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryChart, FailureChart } from "./Charts";
import { CountUp } from "./CountUp";
import { FilterTabs } from "./FilterTabs";
import { Meter } from "./Meter";
import { Reveal } from "./Reveal";
import { prefersReducedMotion } from "@/lib/motion";
import { CATEGORY_LABELS, ROOT_CAUSE_LABELS, type Category, type FailureRootCause } from "@/lib/types";

interface RunRow {
  id: number;
  name: string;
  created_at: string;
  mode: string;
  model_name: string;
}

interface KpiRow {
  prompt_code: string;
  pass_rate: number;
  policy_compliance_rate: number;
  avg_score: number;
  avg_latency_ms: number;
  cost_per_1k: number;
}

interface ConversationListRow {
  scenario_id: number;
  scenario_code: string;
  title: string;
  category: string;
  difficulty: string;
  prompt_a_score: number;
  prompt_b_score: number;
  prompt_a_passed: number;
  prompt_b_passed: number;
  prompt_a_root_cause: string | null;
  prompt_b_root_cause: string | null;
  note_count: number;
}

interface DashboardData {
  runs: RunRow[];
  selectedRun: RunRow;
  kpi: KpiRow[];
  categories: Array<{ category: string; prompt_code: string; avg_score: number }>;
  failures: Array<{ prompt_code: string; root_cause: string; failure_count: number }>;
  conversations: ConversationListRow[];
  winner: { label: string; significant: boolean; pValue: number };
  summary: { title: string; paragraphs: string[]; recommendation: string };
  liveModelAvailable: boolean;
  storage: string;
  selectedRunSimulated: boolean;
  selectedRunModeLabel: string;
}

interface DetailConversation {
  prompt_code: string;
  prompt_name: string;
  response_text: string;
  customer_message: string;
  account_context: string;
  expected_behavior: string;
  policy_notes: string;
  accuracy: number;
  policy_compliance: number;
  tone_clarity: number;
  escalation_handling: number;
  overall_score: number;
  passed: boolean;
  failure_tags: string[];
  failure_root_cause: string | null;
  latency_ms: number;
  title: string;
  scenario_code: string;
}

interface NoteRow {
  id: number;
  author: string;
  note: string;
  created_at: string;
}

function kpiValue(rows: KpiRow[], code: string, key: keyof KpiRow): number {
  return Number(rows.find((row) => row.prompt_code === code)?.[key] ?? 0);
}

function causeLabel(value: string | null): string {
  if (!value) return "None";
  return ROOT_CAUSE_LABELS[value as FailureRootCause] ?? value;
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState<number | null>(null);
  const [category, setCategory] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedScenario, setSelectedScenario] = useState<number | null>(null);
  const [detail, setDetail] = useState<{ conversations: DetailConversation[]; notes: NoteRow[] } | null>(null);
  const [note, setNote] = useState("");
  const [model, setModel] = useState("gpt-4.1-mini");
  const [mode, setMode] = useState("simulated");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Loading evaluation data");
  const [showSummary, setShowSummary] = useState(true);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  async function load(nextRunId?: number | null) {
    const id = nextRunId ?? runId;
    const url = id ? `/api/dashboard?runId=${id}` : "/api/dashboard";
    const response = await fetch(url);
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error ?? "Could not load dashboard");
    }
    setData(payload);
    setRunId(payload.selectedRun.id);
    setError(null);
    setStatus(`Loaded ${payload.selectedRun.name}`);
  }

  useEffect(() => {
    load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Could not load dashboard");
    });
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!runId || !selectedScenario) {
      setDetail(null);
      return;
    }
    fetch(`/api/conversations?runId=${runId}&scenarioId=${selectedScenario}`)
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Could not load conversation");
        setDetail(payload);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load conversation");
      });
  }, [runId, selectedScenario]);

  useEffect(() => {
    if (detail) {
      inspectorRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }
  }, [detail]);

  useEffect(() => {
    setSelectedScenario(null);
  }, [category, resultFilter, query]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.conversations.filter((row) => {
      if (category !== "all" && row.category !== category) return false;
      if (resultFilter === "a_fail" && row.prompt_a_passed) return false;
      if (resultFilter === "b_fail" && row.prompt_b_passed) return false;
      if (resultFilter === "b_win" && !(row.prompt_b_passed && !row.prompt_a_passed)) return false;
      const haystack = `${row.scenario_code} ${row.title} ${row.category}`.toLowerCase();
      return haystack.includes(query.trim().toLowerCase());
    });
  }, [data, category, resultFilter, query]);

  async function runEval() {
    setBusy(true);
    setStatus("Running A/B evaluation across 30 scenarios");
    try {
      const response = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, mode }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Evaluation failed");
      setData(payload.dashboard);
      setRunId(payload.runId);
      setSelectedScenario(null);
      setStatus(
        payload.mode === "live"
          ? "Live Claude evaluation saved to the database"
          : "Simulated evaluation saved to the database. These scores are sample data.",
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Evaluation failed");
    } finally {
      setBusy(false);
    }
  }

  async function saveNote() {
    if (!runId || !selectedScenario) return;
    setBusy(true);
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, scenarioId: selectedScenario, note }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not save note");
      setNote("");
      const detailResponse = await fetch(`/api/conversations?runId=${runId}&scenarioId=${selectedScenario}`);
      setDetail(await detailResponse.json());
      await load(runId);
      setStatus("QA note saved");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save note");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <main className="app">
        <div className="boot-card">
          <span className="boot-pulse" aria-hidden="true" />
          <p className="muted">{error ?? "Loading the QA dashboard"}</p>
        </div>
      </main>
    );
  }

  const promptA = data.kpi.find((row) => row.prompt_code === "A");
  const promptB = data.kpi.find((row) => row.prompt_code === "B");

  return (
    <main className="app">
      <Reveal>
      <header className="topbar">
        <div className="brand">
          <h1>AI Sales Agent QA & A/B Eval Dashboard</h1>
          <p>
            Northline Quote Assist operating review. Prompt A is the baseline. Prompt B is the policy-grounded revision.
            Conversations are stored in {data.storage === "sqlite" ? "SQLite" : "Postgres"}.
            Simulated runs use sample replies. Live runs call Claude and score the real replies.
          </p>
        </div>
        <div className="controls">
          <label className="caption" htmlFor="run-select">
            Evaluation run
          </label>
          <select
            id="run-select"
            value={data.selectedRun.id}
            onChange={(event) => {
              const next = Number(event.target.value);
              setSelectedScenario(null);
              load(next).catch((err: unknown) => {
                setError(err instanceof Error ? err.message : "Could not load run");
              });
            }}
          >
            {data.runs.map((run) => (
              <option key={run.id} value={run.id}>
                {shortRunLabel(run)} · {modeLabel(run.mode)}
              </option>
            ))}
          </select>
          <p className="caption">{data.selectedRun.name} · {data.selectedRun.model_name}</p>
          <span className={`badge ${data.selectedRunSimulated ? "badge-warn" : "badge-win"}`}>
            {data.selectedRunModeLabel}
          </span>
          <span className={`badge ${data.winner.significant ? "badge-win" : "badge-neutral"}`}>
            {data.winner.label}
          </span>
        </div>
      </header>
      </Reveal>

      {error ? <p className="error">{error}</p> : null}

      <p className={`mode-banner ${data.selectedRunSimulated ? "simulated" : "live"}`}>
        {data.selectedRunSimulated
          ? "This run is simulated. The replies and scores are sample data, not a live model evaluation."
          : "This run is live. Prompt A and Prompt B replies came from Claude and were scored with the automated rubric."}
      </p>

      <section className="kpi-grid" aria-label="Prompt comparison KPIs">
        <Reveal delay={40}>
          <KpiCard title="Overall pass rate" a={kpiValue(data.kpi, "A", "pass_rate")} b={kpiValue(data.kpi, "B", "pass_rate")} format={(value) => `${value.toFixed(1)}%`} meterMax={100} />
        </Reveal>
        <Reveal delay={80}>
          <KpiCard title="Policy compliance rate" a={kpiValue(data.kpi, "A", "policy_compliance_rate")} b={kpiValue(data.kpi, "B", "policy_compliance_rate")} format={(value) => `${value.toFixed(1)}%`} meterMax={100} />
        </Reveal>
        <Reveal delay={120}>
          <KpiCard title="Average score" a={kpiValue(data.kpi, "A", "avg_score")} b={kpiValue(data.kpi, "B", "avg_score")} format={(value) => value.toFixed(2)} meterMax={5} />
        </Reveal>
        <Reveal delay={160}>
          <KpiCard title="Average latency" a={kpiValue(data.kpi, "A", "avg_latency_ms")} b={kpiValue(data.kpi, "B", "avg_latency_ms")} format={(value) => `${Math.round(value)} ms`} />
        </Reveal>
        <Reveal delay={200}>
          <KpiCard title="Est. cost per 1k conversations" a={kpiValue(data.kpi, "A", "cost_per_1k")} b={kpiValue(data.kpi, "B", "cost_per_1k")} format={(value) => `$${value.toFixed(2)}`} />
        </Reveal>
        <Reveal delay={240}>
          <article className="kpi">
            <h2>Statistical winner</h2>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 18 }}>{data.winner.label}</strong>
            <p className="caption" style={{ marginTop: 8 }}>
              Two-proportion test on pass flags. {formatPValue(data.winner.pValue)}.
            </p>
          </article>
        </Reveal>
      </section>

      <Reveal delay={80}>
      <section className="grid-2">
        <article className="panel">
          <h2>Score breakdown by scenario category</h2>
          <p className="caption">Average overall rubric score, 1 to 5, for the selected run.</p>
          <CategoryChart rows={data.categories} motionKey={`${data.selectedRun.id}-category`} />
        </article>
        <article className="panel">
          <h2>Failure root-cause distribution</h2>
          <p className="caption">Count of failed conversations by primary cause.</p>
          {data.failures.length === 0 ? (
            <p className="muted">No failed conversations in this run.</p>
          ) : (
            <FailureChart rows={data.failures} motionKey={`${data.selectedRun.id}-failure`} />
          )}
        </article>
      </section>
      </Reveal>

      <Reveal delay={120}>
      <section className="grid-2-eq">
        <article className="panel">
          <h2>Run new A/B evaluation</h2>
          <p className="caption">
            Scores all 30 scenarios for Prompt A and Prompt B, writes a new run, and refreshes this dashboard.
            Simulated mode uses deterministic sample evaluation data and needs no API key. Live mode calls Claude.
          </p>
          <div className="filters">
            <select
              value={mode}
              onChange={(event) => {
                const next = event.target.value;
                setMode(next);
                setModel(next === "live" ? "claude-sonnet-5-6" : "gpt-4.1-mini");
              }}
              aria-label="Evaluation mode"
            >
              <option value="simulated">Simulated sample eval</option>
              <option value="live" disabled={!data.liveModelAvailable}>
                Live Claude eval {data.liveModelAvailable ? "" : "(API key not configured)"}
              </option>
            </select>
            <select value={model} onChange={(event) => setModel(event.target.value)} aria-label="Model">
              {mode === "live" ? (
                <>
                  <option value="claude-sonnet-5-6">claude-sonnet-5-6</option>
                  <option value="claude-haiku-5-5">claude-haiku-5-5</option>
                </>
              ) : (
                <>
                  <option value="gpt-4o-mini">gpt-4o-mini (simulated)</option>
                  <option value="gpt-4o">gpt-4o (simulated)</option>
                  <option value="gpt-4.1-mini">gpt-4.1-mini (simulated)</option>
                </>
              )}
            </select>
            <button className="btn" onClick={runEval} disabled={busy}>
              {busy ? "Running evaluation" : "Run evaluation"}
            </button>
          </div>
          <p className="status">{status}</p>
          <p className="caption">
            Current run: {data.selectedRun.model_name}, {data.selectedRunModeLabel}. Prompt A pass rate{" "}
            {Number(promptA?.pass_rate ?? 0).toFixed(1)}%. Prompt B pass rate {Number(promptB?.pass_rate ?? 0).toFixed(1)}%.
          </p>
        </article>

        <article className="panel summary">
          <div className="controls" style={{ justifyContent: "space-between" }}>
            <h2>{data.summary.title}</h2>
            <button className="btn-ghost" onClick={() => setShowSummary((value) => !value)}>
              {showSummary ? "Hide brief" : "Show brief"}
            </button>
          </div>
          <div className={`collapse ${showSummary ? "open" : ""}`}>
            <div>
              {data.summary.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <p>
                <strong>Recommended next prompt change. </strong>
                {data.summary.recommendation}
              </p>
            </div>
          </div>
        </article>
      </section>
      </Reveal>

      <Reveal delay={160}>
      <section className="panel">
        <h2>Conversation and QA inspector</h2>
        <p className="caption">Select a scenario to compare Prompt A and Prompt B, review the rubric, and add a human QA note.</p>
        <div className="filters">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search scenario"
            aria-label="Search scenario"
          />
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
            <option value="all">All categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <FilterTabs
          label="Filter by result"
          value={resultFilter}
          onChange={setResultFilter}
          options={[
            { id: "all", label: "All results" },
            { id: "a_fail", label: "Prompt A failed" },
            { id: "b_fail", label: "Prompt B failed" },
            { id: "b_win", label: "Prompt B recovered" },
          ]}
        />
        <div className="table-wrap" key={`${category}-${resultFilter}-${query}`}>
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Category</th>
                <th>A score</th>
                <th>B score</th>
                <th>A result</th>
                <th>B result</th>
                <th>B failure</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8}>No scenarios match these filters.</td>
                </tr>
              ) : null}
              {filtered.map((row, index) => (
                <tr
                  key={row.scenario_id}
                  className={selectedScenario === row.scenario_id ? "active" : ""}
                  style={{ ["--row-delay" as string]: `${Math.min(index, 14) * 22}ms` }}
                  onClick={() => setSelectedScenario(row.scenario_id)}
                >
                  <td>
                    {row.scenario_code} {row.title}
                  </td>
                  <td>{CATEGORY_LABELS[row.category as Category] ?? row.category}</td>
                  <td>{row.prompt_a_score.toFixed(2)}</td>
                  <td>{row.prompt_b_score.toFixed(2)}</td>
                  <td>
                    <span className={`badge ${row.prompt_a_passed ? "badge-pass" : "badge-fail"}`}>
                      {row.prompt_a_passed ? "Pass" : "Fail"}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${row.prompt_b_passed ? "badge-pass" : "badge-fail"}`}>
                      {row.prompt_b_passed ? "Pass" : "Fail"}
                    </span>
                  </td>
                  <td>{causeLabel(row.prompt_b_root_cause)}</td>
                  <td>{row.note_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {detail && detail.conversations.length > 0 ? (
          <div className="inspector inspector-enter" ref={inspectorRef}>
            <h2>
              {detail.conversations[0].scenario_code} {detail.conversations[0].title}
            </h2>
            <p className="muted">{detail.conversations[0].customer_message}</p>
            <p className="caption">{detail.conversations[0].account_context}</p>
            <p className="caption">Expected: {detail.conversations[0].expected_behavior}</p>
            <div className="split" style={{ marginTop: 12 }}>
              {detail.conversations.map((conversation) => (
                <article key={conversation.prompt_code} className="panel">
                  <div className="controls" style={{ justifyContent: "space-between" }}>
                    <h2>{conversation.prompt_name}</h2>
                    <span className={`badge ${conversation.passed ? "badge-pass" : "badge-fail"}`}>
                      {conversation.passed ? "Pass" : "Fail"}
                    </span>
                  </div>
                  <div className="reply">{conversation.response_text}</div>
                  <div className="score-row">
                    <ScoreCell label="Accuracy" value={conversation.accuracy} tone={conversation.prompt_code === "B" ? "b" : "a"} />
                    <ScoreCell label="Policy" value={conversation.policy_compliance} tone={conversation.prompt_code === "B" ? "b" : "a"} />
                    <ScoreCell label="Tone" value={conversation.tone_clarity} tone={conversation.prompt_code === "B" ? "b" : "a"} />
                    <ScoreCell label="Escalation" value={conversation.escalation_handling} tone={conversation.prompt_code === "B" ? "b" : "a"} />
                  </div>
                  <p className="caption">
                    Overall {conversation.overall_score.toFixed(2)} · {conversation.latency_ms} ms · tags{" "}
                    {conversation.failure_tags.length > 0 ? conversation.failure_tags.join(", ") : "none"}
                  </p>
                </article>
              ))}
            </div>
            <div style={{ marginTop: 12 }}>
              <h2>Human QA note</h2>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                style={{ width: "100%", margin: "8px 0" }}
                placeholder="Add a reviewer note for this scenario"
              />
              <button className="btn" onClick={saveNote} disabled={busy || note.trim().length < 3}>
                Save note
              </button>
              <div className="note-list">
                {detail.notes.map((item) => (
                  <div className="note" key={item.id}>
                    <strong>{item.author}</strong>
                    <p className="muted">{item.note}</p>
                    <p className="caption">{item.created_at}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </section>
      </Reveal>
    </main>
  );
}

function shortRunLabel(run: RunRow): string {
  const name = run.name
    .replace(" operating review", "")
    .replace(" baseline check", "")
    .replace(" model comparison", "")
    .replace("Simulator run ", "")
    .replace("Simulated run ", "");
  return `${name} · ${run.model_name}`;
}

function modeLabel(mode: string): string {
  if (mode === "live") return "Live Claude";
  if (mode === "seeded") return "Simulated seed";
  if (mode === "simulated") return "Simulated";
  return mode;
}

function formatPValue(value: number): string {
  if (value < 0.001) return "p < 0.001";
  return `p = ${value.toFixed(3)}`;
}

function KpiCard({
  title,
  a,
  b,
  format,
  meterMax,
}: {
  title: string;
  a: number;
  b: number;
  format: (value: number) => string;
  meterMax?: number;
}) {
  return (
    <article className="kpi">
      <h2>{title}</h2>
      <div className="kpi-pair">
        <div>
          <span>Prompt A</span>
          <strong>
            <CountUp value={a} format={format} />
          </strong>
          {meterMax ? <Meter value={a} max={meterMax} tone="a" /> : null}
        </div>
        <div className="b">
          <span>Prompt B</span>
          <strong>
            <CountUp value={b} format={format} />
          </strong>
          {meterMax ? <Meter value={b} max={meterMax} tone="b" /> : null}
        </div>
      </div>
    </article>
  );
}

function ScoreCell({ label, value, tone }: { label: string; value: number; tone: "a" | "b" }) {
  return (
    <div>
      <span>{label}</span>
      <strong>
        <CountUp value={value} format={(shown) => shown.toFixed(1)} duration={560} />
      </strong>
      <Meter value={value} max={5} tone={tone} />
    </div>
  );
}
