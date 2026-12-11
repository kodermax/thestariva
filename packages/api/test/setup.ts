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
delete process.env.TRIGGER_SECRET_KEY;
process.env.LOG_LEVEL = "warn";
process.env.BLOB_STORE_ID = "store_test";
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
delete process.env.BLOB_PUBLIC_STORE_ID;
delete process.env.BLOB_PUBLIC_READ_WRITE_TOKEN;
delete process.env.VERCEL_OIDC_TOKEN;

delete process.env.R2_ACCOUNT_ID;
delete process.env.R2_ACCESS_KEY_ID;
delete process.env.R2_SECRET_ACCESS_KEY;
delete process.env.R2_BUCKET;
process.env.AWS_ACCESS_KEY_ID = "test-access-key";
process.env.AWS_SECRET_ACCESS_KEY = "test-secret-key";
process.env.AWS_REGION = "us-east-1";
process.env.AWS_S3_BUCKET = "test-bucket";
process.env.AWS_S3_ENDPOINT = "http://localhost:9000";
process.env.AWS_S3_FORCE_PATH_STYLE = "true";
