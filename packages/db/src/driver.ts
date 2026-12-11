export type DbDriver = "node" | "neon-serverless";

/**
 * Pure driver-selection logic, extracted so it can be unit tested without
 * triggering any database connection side effects.
 *
 * - Explicit `DB_DRIVER` always wins (`node` | `neon-serverless`). The legacy
 *   `neon-http` value maps to `neon-serverless` here: the main app runs on
 *   Node.js and needs interactive transactions, which the HTTP driver lacks.
 * - Otherwise Neon connection strings (`*.neon.tech`) use the Neon WebSocket
 *   driver, which supports transactions over port 443.
 * - Everything else (local Docker Postgres, Supabase, self-hosted) uses the
 *   standard `node-postgres` TCP driver so local development works out of
 *   the box.
 */
export function selectDbDriver(
  connectionString: string | undefined,
  override: string | undefined = process.env.DB_DRIVER,
): DbDriver {
  if (override === "node" || override === "neon-serverless") {
    return override;
  }
  if (override === "neon-http") {
    return "neon-serverless";
  }
  if (connectionString && /\.neon\.tech/i.test(connectionString)) {
    return "neon-serverless";
  }
  return "node";
}

export function unpooledNeonConnectionString(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    if (!/\.neon\.tech$/i.test(url.hostname)) return connectionString;
    url.hostname = url.hostname.replace("-pooler.", ".");
    return url.toString();
  } catch {
    return connectionString;
  }
}
