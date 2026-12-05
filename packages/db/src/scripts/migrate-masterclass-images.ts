import { createHash } from "node:crypto";

import { put } from "@vercel/blob";
import { eq } from "drizzle-orm";

import { db } from "../client";
import { Masterclass } from "../schema";

/**
 * `bun db:migrate-masterclass-images`: copies masterclass images still hosted
 * on the legacy CDN (`cdn.stariva.ru`) into the public Vercel Blob store and
 * rewrites `coverUrl` / `briefImageUrl` to the immutable Blob URLs.
 *
 * Blob paths are content-addressed, so re-running the script is idempotent:
 * the same bytes always produce the same pathname and do not create duplicate
 * objects. Rows whose images already point anywhere else are left untouched.
 *
 * Locally this needs `BLOB_READ_WRITE_TOKEN` in the root `.env` (plus
 * `POSTGRES_URL`); on Vercel the SDK can use the connected store's OIDC env.
 */
const LEGACY_CDN_HOST = "cdn.stariva.ru";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const CACHE_ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  "image/avif": ".avif",
  "image/gif": ".gif",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function blobCredentials() {
  const token =
    process.env.BLOB_PUBLIC_READ_WRITE_TOKEN ??
    process.env.BLOB_READ_WRITE_TOKEN;
  const storeId = process.env.BLOB_PUBLIC_STORE_ID ?? process.env.BLOB_STORE_ID;
  return {
    ...(token ? { token } : {}),
    ...(storeId ? { storeId } : {}),
  };
}

function isLegacyCdnUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    return new URL(value).hostname === LEGACY_CDN_HOST;
  } catch {
    return false;
  }
}

function imageExtension(sourceUrl: string, contentType: string): string {
  const byType = EXTENSION_BY_CONTENT_TYPE[contentType];
  if (byType) return byType;

  const pathnameExtension = new URL(sourceUrl).pathname.match(/\.[a-z0-9]+$/i);
  if (pathnameExtension) return pathnameExtension[0].toLowerCase();
  return ".img";
}

async function copyImageToBlob(sourceUrl: string): Promise<string> {
  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while downloading ${sourceUrl}`);
  }

  const contentType = response.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  if (!contentType?.startsWith("image/")) {
    throw new Error(
      `Unexpected content type '${contentType ?? "unknown"}' for ${sourceUrl}`,
    );
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength === 0) {
    throw new Error(`Empty image at ${sourceUrl}`);
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error(
      `Image at ${sourceUrl} is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MiB`,
    );
  }

  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 24);
  const extension = imageExtension(sourceUrl, contentType);
  const blob = await put(`masterclass-images/${hash}${extension}`, bytes, {
    access: "public",
    allowOverwrite: true,
    cacheControlMaxAge: CACHE_ONE_YEAR_SECONDS,
    contentType,
    ...blobCredentials(),
  });
  return blob.url;
}

async function main() {
  const rows = await db.query.Masterclass.findMany({
    columns: {
      id: true,
      slug: true,
      coverUrl: true,
      briefImageUrl: true,
    },
  });

  const copiedBySourceUrl = new Map<string, Promise<string>>();
  let copiedUniqueImages = 0;
  let migratedImages = 0;
  let failedImages = 0;
  let migratedRows = 0;

  const copyOnce = (sourceUrl: string) => {
    let copy = copiedBySourceUrl.get(sourceUrl);
    if (!copy) {
      copy = copyImageToBlob(sourceUrl).then((url) => {
        copiedUniqueImages += 1;
        return url;
      });
      copiedBySourceUrl.set(sourceUrl, copy);
    }
    return copy;
  };

  for (const row of rows) {
    const updates: { coverUrl?: string; briefImageUrl?: string } = {};
    const images = [
      { field: "coverUrl" as const, sourceUrl: row.coverUrl },
      { field: "briefImageUrl" as const, sourceUrl: row.briefImageUrl },
    ];

    for (const image of images) {
      if (!isLegacyCdnUrl(image.sourceUrl)) continue;
      try {
        updates[image.field] = await copyOnce(image.sourceUrl);
        migratedImages += 1;
      } catch (error) {
        failedImages += 1;
        console.error(
          `✗ ${row.slug} ${image.field}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    if (Object.keys(updates).length > 0) {
      await db
        .update(Masterclass)
        .set(updates)
        .where(eq(Masterclass.id, row.id));
      migratedRows += 1;
      console.log(`✓ ${row.slug}`);
    }
  }

  console.log(
    `\nDone: ${migratedImages} image reference(s) migrated in ${migratedRows} masterclass(es); ` +
      `${copiedUniqueImages} unique source image(s) copied; ${failedImages} failure(s).`,
  );
  if (failedImages > 0) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  console.error("✗ Image migration failed:", error);
  process.exitCode = 1;
}
process.exit();
