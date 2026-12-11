import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import ws from "ws";
import { selectDbDriver } from "./driver";
import * as schema from "./schema";

/**
 * Unified database type used across the codebase.
 *
 * Both the `node-postgres` and Neon serverless drivers extend `PgDatabase`
 * with different query-result HKTs but share the same relational query API for a
 * given schema.  Using `PgDatabase` as the common interface avoids unsafe
 * double-casting while keeping full access to select/insert/update/delete and
 * the relational `query` builder.
 */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

let pool: NeonPool | Pool | undefined;

function silenceConnectionErrors(pool: NeonPool | Pool): void {
  const ignore = () => {};
  pool.on("error", ignore);
  pool.on("connect", (client: { on(event: "error", fn: () => void): void }) =>
    client.on("error", ignore),
  );
}

function createDatabase(): Database {
  const connectionString = process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error(
      "POSTGRES_URL environment variable is not set. Please configure it in your environment.",
    );
  }

  const driver = selectDbDriver(connectionString);

  if (driver === "neon-serverless") {
    neonConfig.webSocketConstructor = ws;
    pool = new NeonPool({ connectionString });
    silenceConnectionErrors(pool);
    return drizzleNeon(pool, {
      schema,
      casing: "snake_case",
    }) as Database;
  }

  pool = new Pool({ connectionString });
  silenceConnectionErrors(pool);
  return drizzlePg({ client: pool, schema, casing: "snake_case" });
}

export const db: Database = createDatabase();

type AdvisoryLockClient = {
  query: (text: string, values?: unknown[]) => Promise<unknown>;
  release: (error?: Error) => void;
};

/**
 * Runs `work` while holding a PostgreSQL session-level advisory lock on one
 * dedicated pooled connection. Unlike a transaction-level lock this does not
 * keep a transaction open while a long-running media job is in progress.
 */
export async function withAdvisoryLock<T>(
  key: string,
  work: () => Promise<T>,
): Promise<T> {
  if (!pool) throw new Error("Database pool is not initialized");
  const lockPool = pool as unknown as {
    connect: () => Promise<AdvisoryLockClient>;
  };
  const client = await lockPool.connect();

  try {
    await client.query("select pg_advisory_lock(hashtextextended($1, 0))", [
      key,
    ]);
  } catch (error) {
    client.release(error instanceof Error ? error : new Error(String(error)));
    throw error;
  }

  // No finally here on purpose: throwing from a finally would swallow the
  // work error, so the outcome is aggregated first and rethrown afterwards.
  let workResult: { ok: true; value: T } | { ok: false; error: unknown };
  try {
    workResult = { ok: true, value: await work() };
  } catch (error) {
    workResult = { ok: false, error };
  }

  let unlockError: unknown;
  try {
    await client.query("select pg_advisory_unlock(hashtextextended($1, 0))", [
      key,
    ]);
  } catch (error) {
    unlockError = error;
  }
  // A broken connection is destroyed rather than returned to the pool; ending
  // the session also releases the lock server-side if the unlock did not run.
  client.release(unlockError instanceof Error ? unlockError : undefined);

  if (!workResult.ok) throw workResult.error;
  if (unlockError) throw unlockError;
  return workResult.value;
}

/** Close the singleton pool; scripts call this so the process can exit. */
export async function closeDb(): Promise<void> {
  await pool?.end();
}
