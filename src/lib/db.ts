import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";

export type SqlParam = string | number | null;

type SqliteDb = Database.Database;

const cache = globalThis as unknown as {
  sqliteDb?: SqliteDb;
  sqliteFile?: string;
  dbReady?: Promise<void>;
};

function canWriteDir(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.write-probe-${process.pid}`);
    fs.writeFileSync(probe, "ok");
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

export function sqlitePath(): string {
  if (cache.sqliteFile) {
    return cache.sqliteFile;
  }
  if (process.env.SQLITE_PATH?.trim()) {
    cache.sqliteFile = process.env.SQLITE_PATH.trim();
    return cache.sqliteFile;
  }

  const preferredDir = path.join(process.cwd(), "data");
  if (canWriteDir(preferredDir)) {
    cache.sqliteFile = path.join(preferredDir, "eval.sqlite");
    return cache.sqliteFile;
  }

  const fallbackDir = path.join(os.tmpdir(), "quote-eval");
  fs.mkdirSync(fallbackDir, { recursive: true });
  cache.sqliteFile = path.join(fallbackDir, "eval.sqlite");
  return cache.sqliteFile;
}

function getSqlite(): SqliteDb {
  if (!cache.sqliteDb) {
    const file = sqlitePath();
    if (file !== ":memory:") {
      fs.mkdirSync(path.dirname(file), { recursive: true });
    }
    cache.sqliteDb = new Database(file);
    cache.sqliteDb.pragma("foreign_keys = ON");
    cache.sqliteDb.pragma("journal_mode = WAL");
  }
  return cache.sqliteDb;
}

export async function query<T = Record<string, unknown>>(
  sqlText: string,
  params: SqlParam[] = [],
): Promise<T[]> {
  await ready();
  const stmt = getSqlite().prepare(sqlText);
  return stmt.all(...params) as T[];
}

export async function execute(sqlText: string, params: SqlParam[] = []): Promise<void> {
  await ready();
  getSqlite().prepare(sqlText).run(...params);
}

export async function insert(sqlText: string, params: SqlParam[] = []): Promise<number> {
  await ready();
  const info = getSqlite().prepare(sqlText).run(...params);
  return Number(info.lastInsertRowid);
}

export async function execScript(sqlText: string): Promise<void> {
  getSqlite().exec(sqlText);
}

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  await ready();
  const db = getSqlite();
  db.exec("BEGIN");
  try {
    const result = await fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

async function initSqlite(): Promise<void> {
  const schema = fs.readFileSync(path.join(process.cwd(), "sql", "schema.sql"), "utf8");
  getSqlite().exec(schema);
}

export async function ready(): Promise<void> {
  if (!cache.dbReady) {
    cache.dbReady = initSqlite().catch((error: unknown) => {
      cache.dbReady = undefined;
      throw error;
    });
  }
  await cache.dbReady;
}

export async function ensureSeeded(): Promise<void> {
  await ready();
  const { seedIfEmpty } = await import("./seed");
  await seedIfEmpty();
}

export async function closeDb(): Promise<void> {
  if (cache.sqliteDb) {
    cache.sqliteDb.close();
    cache.sqliteDb = undefined;
  }
  cache.sqliteFile = undefined;
  cache.dbReady = undefined;
}

export function loadSql(name: string): string {
  return fs.readFileSync(path.join(process.cwd(), "sql", "sqlite", "queries", name), "utf8");
}
