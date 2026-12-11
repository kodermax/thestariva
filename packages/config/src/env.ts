import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  server: {
    // Node environment
    NODE_ENV: z.enum(["development", "production", "test"]).optional(),

    // Vercel
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
    VERCEL_URL: z.string().optional(),
    VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),

    // Database
    POSTGRES_URL: z.url().optional(),
    POSTGRES_URL_NON_POOLING: z.url().optional(),

    // App
    APP_URL: z.url().default("http://localhost:3000"),

    // Email, sent via Resend.
    RESEND_API_KEY: z.string().optional(),
    EMAIL_SANDBOX_ENABLED: z.coerce.boolean().optional().default(false),
    EMAIL_SANDBOX_HOST: z.string().default("localhost"),
    EMAIL_FROM: z.string().default("Acme <onboarding@resend.dev>"),

    TRUSTED_PROXY_CLIENT_IP_HEADER: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .optional(),

    // Auth
    AUTH_SECRET: z.string().optional(),
    AUTH_GOOGLE_ID: z.string().optional(),
    AUTH_GOOGLE_SECRET: z.string().optional(),
    // Comma-separated list of emails granted `adminProcedure` access
    ADMIN_EMAILS: z.string().optional(),

    // Vercel Blob public image storage. On Vercel the SDK prefers managed
    // OIDC credentials; static tokens are for local runs and migrations.
    // BLOB_PUBLIC_* is the custom env prefix of the public store connection.
    BLOB_STORE_ID: z.string().optional(),
    BLOB_READ_WRITE_TOKEN: z.string().optional(),
    BLOB_PUBLIC_STORE_ID: z.string().optional(),
    BLOB_PUBLIC_READ_WRITE_TOKEN: z.string().optional(),

    // Trigger.dev (background jobs). Unset: @thestariva/jobs runs work inline.
    TRIGGER_SECRET_KEY: z.string().optional(),
    TRIGGER_PROJECT_REF: z.string().optional(),
    TRIGGER_API_URL: z.url().optional(),
    // `local`: uploads are only marked `processing`; a separately running
    // worker on the owner's machine transcodes them instead of Trigger.dev.
    VIDEO_TRANSCODE_MODE: z.enum(["trigger", "local"]).optional(),

    // ffmpeg binaries. Trigger.dev's deployed image provides these through
    // its ffmpeg build extension; locally the ffmpeg-static packages are used.
    FFMPEG_PATH: z.string().optional(),
    FFPROBE_PATH: z.string().optional(),

    // Boosty integration: access token of the blog owner's web session
    // (the private api.boosty.to API has no official author tokens). The
    // token expires — rotate it by copying a fresh one from the browser.
    BOOSTY_ACCESS_TOKEN: z.string().optional(),
    BOOSTY_BLOG_NAME: z.string().optional(),
    // Signing secret (`whsec_…`) of the Resend inbound webhook that triggers
    // the Boosty sales sync when a purchase notification email arrives.
    RESEND_INBOUND_WEBHOOK_SECRET: z.string().optional(),
    // Public marketing site URL, used in buyer-facing emails.
    WEBSITE_URL: z.string().optional(),

    // Object storage. Cloudflare R2 is the primary provider;
    // the AWS_* variables below are the fallback (MinIO locally / AWS S3).
    // R2 credentials: Cloudflare dashboard → R2 → Manage R2 API Tokens.
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    // Defaults to AWS_S3_BUCKET when unset.
    R2_BUCKET: z.string().optional(),

    // AWS S3
    AWS_S3_ENDPOINT: z.string().optional(),
    AWS_S3_FORCE_PATH_STYLE: z.string().optional(),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_REGION: z.string().default("us-east-1"),
    AWS_S3_BUCKET: z.string().default("acme-bucket"),
  },
  client: {
    NEXT_PUBLIC_APP_NAME: z.string().default("Acme Inc."),
    NEXT_PUBLIC_APP_SHORT_NAME: z.string().default("Acme"),
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  },
  clientPrefix: "NEXT_PUBLIC_",
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_URL: process.env.VERCEL_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    POSTGRES_URL: process.env.POSTGRES_URL,
    POSTGRES_URL_NON_POOLING: process.env.POSTGRES_URL_NON_POOLING,
    APP_URL: process.env.APP_URL,
    TRUSTED_PROXY_CLIENT_IP_HEADER: process.env.TRUSTED_PROXY_CLIENT_IP_HEADER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_SANDBOX_ENABLED: process.env.EMAIL_SANDBOX_ENABLED === "true",
    EMAIL_SANDBOX_HOST: process.env.EMAIL_SANDBOX_HOST,
    EMAIL_FROM: process.env.EMAIL_FROM,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    BLOB_STORE_ID: process.env.BLOB_STORE_ID,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
    BLOB_PUBLIC_STORE_ID: process.env.BLOB_PUBLIC_STORE_ID,
    BLOB_PUBLIC_READ_WRITE_TOKEN: process.env.BLOB_PUBLIC_READ_WRITE_TOKEN,
    TRIGGER_SECRET_KEY: process.env.TRIGGER_SECRET_KEY,
    TRIGGER_PROJECT_REF: process.env.TRIGGER_PROJECT_REF,
    TRIGGER_API_URL: process.env.TRIGGER_API_URL,
    VIDEO_TRANSCODE_MODE: process.env.VIDEO_TRANSCODE_MODE,
    FFMPEG_PATH: process.env.FFMPEG_PATH,
    FFPROBE_PATH: process.env.FFPROBE_PATH,
    BOOSTY_ACCESS_TOKEN: process.env.BOOSTY_ACCESS_TOKEN,
    BOOSTY_BLOG_NAME: process.env.BOOSTY_BLOG_NAME,
    RESEND_INBOUND_WEBHOOK_SECRET: process.env.RESEND_INBOUND_WEBHOOK_SECRET,
    WEBSITE_URL: process.env.WEBSITE_URL,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET: process.env.R2_BUCKET,
    AWS_S3_ENDPOINT: process.env.AWS_S3_ENDPOINT,
    AWS_S3_FORCE_PATH_STYLE: process.env.AWS_S3_FORCE_PATH_STYLE,
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    AWS_REGION: process.env.AWS_REGION,
    AWS_S3_BUCKET: process.env.AWS_S3_BUCKET,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_SHORT_NAME: process.env.NEXT_PUBLIC_APP_SHORT_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
});
