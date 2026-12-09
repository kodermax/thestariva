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

/** Close the singleton pool; scripts call this so the process can exit. */
export async function closeDb(): Promise<void> {
  await pool?.end();
}
