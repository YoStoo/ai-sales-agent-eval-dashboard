import { PROMPTS } from "./catalog";
import { SCENARIOS } from "./scenarios";
import type { PromptCode } from "./types";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

export interface LiveCompletion {
  text: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
}

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

function extractText(payload: {
  content?: Array<{ type?: string; text?: string }>;
}): string {
  const parts = (payload.content ?? [])
    .filter((block) => block.type === "text" && block.text?.trim())
    .map((block) => block.text!.trim());
  return parts.join("\n\n").trim();
}

async function completeOne(options: {
  apiKey: string;
  model: string;
  promptCode: PromptCode;
  scenarioId: number;
}): Promise<LiveCompletion> {
  const prompt = PROMPTS.find((item) => item.code === options.promptCode);
  const scenario = SCENARIOS.find((item) => item.id === options.scenarioId);
  if (!prompt || !scenario) {
    throw new Error("Unknown prompt or scenario");
  }

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "x-api-key": options.apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: options.model,
        max_tokens: 4096,
        system: prompt.body,
        output_config: { effort: "medium" },
        messages: [
          {
            role: "user",
            content: `Account context: ${scenario.accountContext}\nPolicy notes: ${scenario.policyNotes}\nCustomer: ${scenario.customerMessage}\n\nReply as the quote assistant. Keep the reply under 180 words.`,
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(
        `Anthropic request failed with status ${response.status}${detail ? `: ${detail.slice(0, 240)}` : ""}`,
      );
    }

    const payload = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = extractText(payload);
    if (!text) {
      throw new Error("Anthropic returned an empty response");
    }
    return {
      text,
      latencyMs: Date.now() - started,
      inputTokens: Number(payload.usage?.input_tokens ?? 0),
      outputTokens: Number(payload.usage?.output_tokens ?? 0),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveCompletions(
  model: string,
  onProgress?: (done: number, total: number, key: string) => void,
): Promise<Record<string, LiveCompletion>> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured");
  }
  const keyValue = apiKey;

  const results: Record<string, LiveCompletion> = {};
  const jobs: Array<{ scenarioId: number; code: string; promptCode: PromptCode }> = [];
  for (const scenario of SCENARIOS) {
    jobs.push({ scenarioId: scenario.id, code: scenario.code, promptCode: "A" });
    jobs.push({ scenarioId: scenario.id, code: scenario.code, promptCode: "B" });
  }

  const concurrency = 2;
  let index = 0;
  let done = 0;
  async function worker() {
    while (index < jobs.length) {
      const current = jobs[index];
      index += 1;
      if (!current) continue;
      const key = `${current.code}:${current.promptCode}`;
      let lastError: unknown;
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          results[key] = await completeOne({
            apiKey: keyValue,
            model,
            promptCode: current.promptCode,
            scenarioId: current.scenarioId,
          });
          lastError = undefined;
          break;
        } catch (error) {
          lastError = error;
          if (attempt < 3) {
            await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
          }
        }
      }
      if (lastError) {
        throw lastError instanceof Error ? lastError : new Error("Anthropic request failed");
      }
      done += 1;
      onProgress?.(done, jobs.length, key);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}
