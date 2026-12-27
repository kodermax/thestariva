import {
  Client as NeonClient,
  Pool as NeonPool,
  neonConfig,
} from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Client as PgClient, Pool } from "pg";
import ws from "ws";
import { selectDbDriver, unpooledNeonConnectionString } from "./driver";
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
let databaseConnectionString: string | undefined;

function silenceConnectionErrors(pool: NeonPool | Pool): void {
  const ignore = () => {};
  pool.on("error", ignore);
  pool.on("connect", (client: { on(event: "error", fn: () => void): void }) =>
    client.on("error", ignore),
  );
}

function createDatabase(): Database {
  const connectionString = process.env.POSTGRES_URL;
  databaseConnectionString = connectionString;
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

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

type AdvisoryLockClient = {
  connect: () => Promise<unknown>;
  query: (
    text: string,
    values?: unknown[],
  ) => Promise<{ rows?: Array<Record<string, unknown>> }>;
  end: () => Promise<void>;
  on: (event: "error", listener: (error: unknown) => void) => unknown;
};

const ADVISORY_LOCK_KEEP_ALIVE_INTERVAL_MS = 30_000;

function createAdvisoryLockClient(
  directConnectionString?: string,
): AdvisoryLockClient {
  const connectionString = directConnectionString ?? databaseConnectionString;
  if (!connectionString) {
    throw new Error("POSTGRES_URL environment variable is not set");
  }
  const lockConnectionString = unpooledNeonConnectionString(connectionString);
  if (selectDbDriver(lockConnectionString) === "neon-serverless") {
    return new NeonClient({
      connectionString: lockConnectionString,
    }) as AdvisoryLockClient;
  }
  return new PgClient({
    connectionString: lockConnectionString,
  }) as AdvisoryLockClient;
}

/**
 * Runs `work` while holding a PostgreSQL session-level advisory lock on one
 * dedicated connection. The lock client is outside the shared pool, so a
 * long-running media job cannot exhaust the pool and deadlock its own queries.
 */
export async function withAdvisoryLock<T>(
  key: string,
  work: () => Promise<T>,
  directConnectionString?: string,
): Promise<T> {
  const client = createAdvisoryLockClient(directConnectionString);
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(hashtextextended($1, 0))", [
      key,
    ]);

    type WorkResult = { ok: true; value: T } | { ok: false; error: unknown };
    let reportClientError: (error: unknown) => void = () => {};
    const clientErrorResult = new Promise<WorkResult>((resolve) => {
      reportClientError = (error) => resolve({ ok: false, error });
      client.on("error", reportClientError);
    });

    let keepAliveInFlight = false;
    const keepAliveTimer = setInterval(() => {
      if (keepAliveInFlight) return;
      keepAliveInFlight = true;
      void client
        .query("select 1")
        .catch((error) => reportClientError(error))
        .finally(() => {
          keepAliveInFlight = false;
        });
    }, ADVISORY_LOCK_KEEP_ALIVE_INTERVAL_MS);
    keepAliveTimer.unref?.();

    const workResultPromise: Promise<WorkResult> = (async () => {
      try {
        return { ok: true, value: await work() };
      } catch (error) {
        return { ok: false, error };
      }
    })();
    const workResult = await Promise.race([
      workResultPromise,
      clientErrorResult,
    ]);
    clearInterval(keepAliveTimer);

    let unlockError: unknown;
    try {
      const result = await client.query(
        "select pg_advisory_unlock(hashtextextended($1, 0))",
        [key],
      );
      if (result.rows?.[0]?.pg_advisory_unlock !== true) {
        throw new Error(
          `pg_advisory_unlock returned false for advisory lock "${key}"`,
        );
      }
    } catch (error) {
      unlockError = error;
    }

    if (!workResult.ok) {
      if (unlockError) {
        throw new AggregateError(
          [workResult.error, unlockError],
          `${errorText(workResult.error)}; additionally failed to release advisory lock "${key}": ${errorText(unlockError)}`,
        );
      }
      throw workResult.error;
    }
    if (unlockError) throw unlockError;
    return workResult.value;
  } finally {
    await client.end().catch(() => {});
  }
}

/** Close the singleton pool; scripts call this so the process can exit. */
export async function closeDb(): Promise<void> {
  await pool?.end();
}
