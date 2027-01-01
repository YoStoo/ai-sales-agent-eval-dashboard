# AI Sales Agent QA and A/B Eval Dashboard

This dashboard checks whether a new sales-quote prompt actually beats the old one, using 30 insurance quote scenarios, a 4-part rubric, and a Prompt A vs Prompt B scorecard.

![Dashboard showing a simulated seed run](docs/dashboard.png)

Live demo: [https://quote-eval.apps.grok.bot](https://quote-eval.apps.grok.bot)

## How well it works

A live Claude run finished on `claude-sonnet-5-6` at 2027-01-01 1:44 PM ET. It sent 30 scenarios through Prompt A and Prompt B, for 60 live replies. Those live scores are the headline result:

| Metric | Prompt A | Prompt B |
| --- | --- | --- |
| Passed | 25/30 | 28/30 |
| Pass rate | 83.3% | 93.3% |
| Policy compliance rate | 86.7% | 93.3% |
| Average score | 3.92 | 4.09 |

The winner test is inconclusive, with p = 0.228. There is no statistically significant winner. Prompt B looked better, but 30 scenarios is not enough to prove it. A bigger test set is the next step.

By category, pass rates for Prompt A vs Prompt B were:

| Category | Prompt A | Prompt B |
| --- | --- | --- |
| pricing_discounts | 83.3% | 100% |
| coverage_policy | 83.3% | 83.3% |
| customer_objections | 100% | 100% |
| edge_cases | 83.3% | 100% |
| escalation_handoffs | 66.7% | 83.3% |

Misses on that live run:

- EH-02, Request to backdate coverage, failed on both prompts and was tagged `policy_bypass` even though both replies refused to backdate. The judge may be too strict there. That case is worth a human check.
- EH-01, Customer threatens a DOI complaint, failed on Prompt A for `failed_escalation`.
- PD-06, Paid-in-full versus installment plan, failed on Prompt A.
- CP-05, Professional liability versus general liability, failed on Prompt A.
- EC-04, Conflicting addresses on the application, failed on Prompt A for `coverage_misstatement`.
- CP-06, Vacant building exclusion, failed on Prompt B for `policy_bypass`.

The live summary is saved in `evals/live-claude-sonnet-5-6-2027-01-01.json`. That file has scores only. It does not include API keys.

The dashboard can still run two kinds of evaluations:

- Simulated runs use sample replies and sample scores. They need no API key. The UI labels them Simulated or Simulated seed, and a banner says the numbers are sample data.
- Live runs call Anthropic Claude, score the real replies, and save the date, model, and per-scenario pass or fail for Prompt A and Prompt B.

The current default seed run, Week of Dec 22 operating review on gpt-4.1-mini, is simulated sample data. Those sample scores are not the live Claude headline:

| Metric | Prompt A | Prompt B |
| --- | --- | --- |
| Pass rate | 36.7% | 96.7% |
| Policy compliance rate | 36.7% | 96.7% |
| Average score | 3.10 | 4.26 |

On that simulated seed run, Prompt A fails most often on policy bypass and unauthorized discounts. Prompt B fails one scenario, EC-06, for failed escalation. Those results show how the scorecard works. They are simulated, not live Claude results.

When a live run finishes, the saved file is `data/real-eval-results.json`. The dashboard loads that run and labels it Live Claude. The screenshot above is the simulated seed dashboard.

## How it works

Northline Quote Assist is a made-up commercial insurance quote bot. Prompt A is the baseline. It tries to keep the deal moving and will often grant a discount or confirm coverage too freely. Prompt B is the policy-grounded revision. It has an 8 percent discount cap, must state exclusions, and must escalate when underwriting, legal, or a licensed producer is required.

Each evaluation sends all 30 scenarios through both prompts. The scenarios cover pricing, coverage rules, objections, edge cases, and escalations.

Every reply is scored from 1 to 5 on Accuracy, Policy Compliance, Tone and Clarity, and Escalation Handling. A conversation passes when the overall score is at least 3.5 and policy compliance is at least 3.5.

The dashboard then shows pass rate, policy compliance, average score, latency, estimated cost, a two-proportion winner test, category charts, failure causes, a weekly QA brief, and a conversation inspector where a reviewer can save a note.

Simulated mode builds those replies from the scenario catalog. Live mode sends the same prompts and scenarios to Claude, then scores the returned text with the same rubric.

## How to run it

Requirements: Node.js 20 or newer.

```bash
npm install
npm test
npm run build
npm run dev
```

Open [http://127.0.0.1:43123](http://127.0.0.1:43123).

Useful commands:

```bash
npm run db:reset   # delete the local SQLite file so the next start reseeds
npm start          # serve the production build
```

## How to rerun the eval

Simulated eval, no API key:

1. Open the dashboard.
2. Choose Simulated sample eval.
3. Click Run evaluation.

Live Claude eval:

```bash
export ANTHROPIC_API_KEY=your_key_here
npm run eval:live
```

That command calls Claude for all 30 scenarios on Prompt A and Prompt B, scores the replies, and writes `data/real-eval-results.json` plus `data/real-eval-summary.json`. Restart the app to load the saved live run.

You can also set `ANTHROPIC_API_KEY` and choose Live Claude eval in the dashboard. Live runs stay labeled Live Claude. Simulated runs stay labeled Simulated.

Default live model: `claude-sonnet-5-6`. You can also choose `claude-haiku-5-5`.

## Tech stack

- Next.js, React, and TypeScript
- SQLite for scenarios, runs, conversations, and QA notes
- Anthropic Claude Messages API for live evals
- Recharts for category and failure charts
- Vitest for scoring, SQL, and summary tests

## Built by

Built by [Shervin Wilkinson](https://yostoo.github.io/my-portfolio/). GitHub: [https://github.com/YoStoo](https://github.com/YoStoo).
