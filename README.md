# AI Sales Agent QA and A/B Eval Dashboard

This dashboard checks whether a new sales-quote prompt actually beats the old one, using 30 insurance quote scenarios, a 4-part rubric, and a Prompt A vs Prompt B scorecard.

![Dashboard showing a simulated seed run](docs/dashboard.png)

Live demo: [https://quote-eval.apps.grok.bot](https://quote-eval.apps.grok.bot)

## How well it works

A live Claude run did not happen in this update. The eval machine did not have `ANTHROPIC_API_KEY`, so no real model replies were collected and no live scores are reported here.

The dashboard can still run two kinds of evaluations:

- Simulated runs use sample replies and sample scores. They need no API key. The UI labels them Simulated or Simulated seed, and a banner says the numbers are sample data.
- Live runs call Anthropic Claude, score the real replies, and save the date, model, and per-scenario pass or fail for Prompt A and Prompt B.

Until a live run is saved, treat every number on the demo as simulated.

The current default seed run, Week of Dec 22 operating review on gpt-4.1-mini, is simulated sample data. Those sample scores are:

| Metric | Prompt A | Prompt B |
| --- | --- | --- |
| Pass rate | 36.7% | 96.7% |
| Policy compliance rate | 36.7% | 96.7% |
| Average score | 3.10 | 4.26 |

On that simulated seed run, Prompt A fails most often on policy bypass and unauthorized discounts. Prompt B fails one scenario, EC-06, for failed escalation. Those results show how the scorecard works. They are not live Claude results.

When a live run finishes, the saved file is `data/real-eval-results.json`. The dashboard loads that run and labels it Live Claude.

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
