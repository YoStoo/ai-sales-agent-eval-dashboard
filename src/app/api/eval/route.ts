import { NextRequest, NextResponse } from "next/server";
import { runLiveCompletions } from "@/lib/anthropic";
import { DEFAULT_LIVE_MODEL, DEFAULT_SIMULATED_MODEL, isLiveModel, MODELS } from "@/lib/catalog";
import { persistEvalRun } from "@/lib/seed";
import { ensureSeeded, query } from "@/lib/db";
import { hasAnthropicKey } from "@/lib/anthropic";
import { getDashboard } from "@/lib/dashboard";
import { consumeRateLimit, rejectCrossSiteWrite, requireLiveEvalCaller } from "@/lib/write-guard";
import type { LiveMetrics } from "@/lib/eval-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

let inFlight = false;

export async function POST(request: NextRequest) {
  const crossSite = rejectCrossSiteWrite(request);
  if (crossSite) return crossSite;

  if (inFlight) {
    return NextResponse.json({ error: "An evaluation is already running" }, { status: 429 });
  }

  inFlight = true;

  try {
    const allowed = await consumeRateLimit("eval", 4, 60_000);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many evaluation runs. Wait a minute and try again." },
        { status: 429 },
      );
    }

    const body = (await request.json()) as { model?: string; mode?: string; name?: string };
    const requestedMode = body.mode === "live" ? "live" : "simulated";
    const requestedModel = MODELS.find((item) => item.name === body.model)?.name;
    const model =
      requestedMode === "live"
        ? requestedModel && isLiveModel(requestedModel)
          ? requestedModel
          : DEFAULT_LIVE_MODEL
        : requestedModel && !isLiveModel(requestedModel)
          ? requestedModel
          : DEFAULT_SIMULATED_MODEL;

    if (requestedMode === "live") {
      const caller = await requireLiveEvalCaller(request);
      if (caller instanceof Response) return caller;
      if (!hasAnthropicKey()) {
        return NextResponse.json(
          {
            error:
              "Live evaluation needs ANTHROPIC_API_KEY. Simulated mode works without it and is labeled as simulated.",
          },
          { status: 400 },
        );
      }
      const liveAllowed = await consumeRateLimit("eval-live", 2, 60 * 60_000);
      if (!liveAllowed) {
        return NextResponse.json(
          { error: "Live evaluation limit reached. Try again later." },
          { status: 429 },
        );
      }
    }

    const mode = requestedMode === "live" ? "live" : "simulated";

    await ensureSeeded();
    const runCount = await query<{ n: number }>("SELECT COUNT(*) AS n FROM eval_runs");
    if (Number(runCount[0]?.n ?? 0) >= 200) {
      return NextResponse.json({ error: "Evaluation run limit reached" }, { status: 429 });
    }

    let liveResponses: Record<string, string> | undefined;
    let liveMetrics: Record<string, LiveMetrics> | undefined;
    if (mode === "live") {
      const completions = await runLiveCompletions(model);
      liveResponses = {};
      liveMetrics = {};
      for (const [key, completion] of Object.entries(completions)) {
        liveResponses[key] = completion.text;
        liveMetrics[key] = {
          latencyMs: completion.latencyMs,
          inputTokens: completion.inputTokens,
          outputTokens: completion.outputTokens,
        };
      }
    }

    const createdAt = new Date().toISOString();
    const name =
      (body.name ?? "").trim().slice(0, 80) ||
      (mode === "live"
        ? `Live Claude run ${createdAt.slice(0, 19).replace("T", " ")}`
        : `Simulated run ${createdAt.slice(0, 19).replace("T", " ")}`);

    const runId = await persistEvalRun({
      name,
      createdAt,
      modelName: model,
      mode,
      notes:
        mode === "live"
          ? "Live Claude responses scored with the automated rubric."
          : "Simulated sample evaluation. These scores are not from a live model.",
      salt: mode === "simulated" ? `simulated-${model}` : `${mode}-${createdAt}`,
      liveResponses,
      liveMetrics,
    });

    const dashboard = await getDashboard(runId);
    return NextResponse.json({ runId, mode, dashboard });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Evaluation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    inFlight = false;
  }
}
