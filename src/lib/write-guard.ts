import { NextResponse } from "next/server";
import { requireIdentity } from "../../cursor/identity";
import { ensureSeeded, execute, query } from "./db";

export function rejectCrossSiteWrite(request: Request): NextResponse | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") {
    return null;
  }
  if (site) {
    return NextResponse.json({ error: "Cross-site writes are not allowed" }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    return NextResponse.json({ error: "Cross-site writes are not allowed" }, { status: 403 });
  }
  return null;
}

export async function consumeRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  await ensureSeeded();
  const windowStart = Math.floor(Date.now() / windowMs);
  await execute(
    `INSERT INTO rate_limits (bucket, window_start, count)
     VALUES (?, ?, 1)
     ON CONFLICT(bucket) DO UPDATE SET
       count = CASE
         WHEN rate_limits.window_start = excluded.window_start THEN rate_limits.count + 1
         ELSE 1
       END,
       window_start = excluded.window_start`,
    [bucket, windowStart],
  );
  const rows = await query<{ count: number; window_start: number }>(
    "SELECT count, window_start FROM rate_limits WHERE bucket = ?",
    [bucket],
  );
  const row = rows[0];
  if (!row) return false;
  return Number(row.window_start) === windowStart && Number(row.count) <= limit;
}

export async function requireLiveEvalCaller(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }
  if (identity.kind !== "person") {
    return NextResponse.json(
      { error: "Live evaluation is limited to a signed-in person" },
      { status: 403 },
    );
  }
  return identity;
}
