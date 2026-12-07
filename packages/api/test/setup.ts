/**
 * Preloaded by `bun test` (see bunfig.toml) before any test module, so the
 * env-reading modules (`@thestariva/config`, `@thestariva/db`, `adminProcedure`) see
 * deterministic values instead of whatever a local `.env` contains.
 *
 * Nothing connects to POSTGRES_URL: tests run procedures against PGlite.
 */
process.env.POSTGRES_URL = "postgres://test:test@localhost:5432/test";
process.env.AUTH_SECRET = "test-media-token-secret";
process.env.ADMIN_EMAILS = "admin@test.local";
process.env.TRUSTED_PROXY_CLIENT_IP_HEADER = "cf-connecting-ip";
process.env.VIDEO_TRANSCODE_MODE = "local";
process.env.LOG_LEVEL = "warn";
process.env.BLOB_STORE_ID = "store_test";
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
delete process.env.BLOB_PUBLIC_STORE_ID;
delete process.env.BLOB_PUBLIC_READ_WRITE_TOKEN;
delete process.env.VERCEL_OIDC_TOKEN;
