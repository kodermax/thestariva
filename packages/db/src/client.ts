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

type AdvisoryLockClient = {
  connect: () => Promise<unknown>;
  query: (text: string, values?: unknown[]) => Promise<unknown>;
  end: () => Promise<void>;
};

function createAdvisoryLockClient(): AdvisoryLockClient {
  const connectionString = databaseConnectionString;
  if (!connectionString) {
    throw new Error("POSTGRES_URL environment variable is not set");
  }
  if (selectDbDriver(connectionString) === "neon-serverless") {
    return new NeonClient({ connectionString }) as AdvisoryLockClient;
  }
  return new PgClient({ connectionString });
}

/**
 * Runs `work` while holding a PostgreSQL session-level advisory lock on one
 * dedicated connection. The lock client is outside the shared pool, so a
 * long-running media job cannot exhaust the pool and deadlock its own queries.
 */
export async function withAdvisoryLock<T>(
  key: string,
  work: () => Promise<T>,
): Promise<T> {
  const client = createAdvisoryLockClient();
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(hashtextextended($1, 0))", [
      key,
    ]);
    try {
      return await work();
    } finally {
      // Closing the dedicated session below is the actual lock-release
      // guarantee; this explicit unlock is best-effort.
      await client
        .query("select pg_advisory_unlock(hashtextextended($1, 0))", [key])
        .catch(() => {});
    }
  } finally {
    await client.end().catch(() => {});
  }
}

/** Close the singleton pool; scripts call this so the process can exit. */
export async function closeDb(): Promise<void> {
  await pool?.end();
}
