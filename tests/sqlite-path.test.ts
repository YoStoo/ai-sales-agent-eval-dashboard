import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

describe("sqlite path", () => {
  afterEach(async () => {
    delete process.env.SQLITE_PATH;
    const { closeDb } = await import("../src/lib/db");
    await closeDb();
  });

  it("uses SQLITE_PATH when it is set", async () => {
    const file = path.join(os.tmpdir(), `eval-path-${process.pid}.sqlite`);
    process.env.SQLITE_PATH = file;
    const { sqlitePath, closeDb } = await import("../src/lib/db");
    await closeDb();
    process.env.SQLITE_PATH = file;
    expect(sqlitePath()).toBe(file);
  });

  it("falls back to the temp directory when the preferred data directory is not writable", async () => {
    const { closeDb, sqlitePath } = await import("../src/lib/db");
    await closeDb();
    delete process.env.SQLITE_PATH;

    const dataDir = path.join(process.cwd(), "data");
    const originalMode = fs.existsSync(dataDir) ? fs.statSync(dataDir).mode : null;
    fs.mkdirSync(dataDir, { recursive: true });
    fs.chmodSync(dataDir, 0o555);
    try {
      await closeDb();
      const resolved = sqlitePath();
      expect(resolved.startsWith(path.join(os.tmpdir(), "quote-eval"))).toBe(true);
    } finally {
      if (originalMode !== null) {
        fs.chmodSync(dataDir, originalMode);
      } else {
        fs.chmodSync(dataDir, 0o755);
      }
    }
  });
});
