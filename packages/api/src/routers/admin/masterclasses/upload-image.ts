import { randomUUID } from "node:crypto";

import { env, logger } from "@thestariva/config";
import { eq, Masterclass } from "@thestariva/db";
import { del, put } from "@vercel/blob";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";

const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;
const CACHE_ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/avif": ".avif",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function isVercelBlobUrl(value: string): boolean {
  try {
    return new URL(value).hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

function blobCredentials() {
  const token = env.BLOB_PUBLIC_READ_WRITE_TOKEN ?? env.BLOB_READ_WRITE_TOKEN;
  const storeId = env.BLOB_PUBLIC_STORE_ID ?? env.BLOB_STORE_ID;
  return {
    ...(token ? { token } : {}),
    ...(storeId ? { storeId } : {}),
  };
}

async function deleteBlobBestEffort(
  url: string,
  context: Record<string, unknown>,
) {
  if (!isVercelBlobUrl(url)) return;
  try {
    await del(url, blobCredentials());
  } catch (error) {
    logger.error("admin.masterclasses.image_delete_failed", error, context);
  }
}

/**
 * Upload a cover or brief image for a masterclass to the public Vercel Blob
 * store, then point the matching masterclass column at the new immutable URL.
 * The replaced Blob object is deleted best-effort; legacy CDN URLs are not.
 *
 * Images are limited to 4 MiB so they fit inside the Vercel request body
 * limit of the built-in oRPC route. Larger files should be resized first.
 *
 * @example client.admin.masterclasses.uploadImage({ masterclassId, kind: "cover", file })
 */
export const uploadImage = adminProcedure
  .errors({
    NOT_FOUND: { message: "Мастер-класс не найден" },
  })
  .input(
    z.object({
      masterclassId: z.uuid(),
      kind: z.enum(["cover", "brief"]),
      file: z
        .file()
        .max(MAX_IMAGE_SIZE_BYTES)
        .mime(["image/jpeg", "image/png", "image/webp", "image/avif"]),
    }),
  )
  .handler(async ({ context, input, errors }) => {
    const [existing] = await context.db
      .select({
        id: Masterclass.id,
        slug: Masterclass.slug,
        coverUrl: Masterclass.coverUrl,
        briefImageUrl: Masterclass.briefImageUrl,
      })
      .from(Masterclass)
      .where(eq(Masterclass.id, input.masterclassId));

    if (!existing) throw errors.NOT_FOUND();

    const extension = IMAGE_EXTENSIONS[input.file.type] ?? ".img";
    const pathname = `masterclasses/${existing.slug}/${input.kind}-${randomUUID()}${extension}`;
    const blob = await put(pathname, input.file, {
      access: "public",
      cacheControlMaxAge: CACHE_ONE_YEAR_SECONDS,
      contentType: input.file.type,
      ...blobCredentials(),
    });

    const values =
      input.kind === "cover"
        ? { coverUrl: blob.url }
        : { briefImageUrl: blob.url };
    let updated: typeof Masterclass.$inferSelect | undefined;
    try {
      [updated] = await context.db
        .update(Masterclass)
        .set(values)
        .where(eq(Masterclass.id, existing.id))
        .returning();
    } catch (error) {
      await deleteBlobBestEffort(blob.url, {
        masterclassId: existing.id,
        kind: input.kind,
      });
      throw error;
    }

    if (!updated) {
      await deleteBlobBestEffort(blob.url, {
        masterclassId: existing.id,
        kind: input.kind,
      });
      throw errors.NOT_FOUND();
    }

    const replacedUrl =
      input.kind === "cover" ? existing.coverUrl : existing.briefImageUrl;
    if (replacedUrl && replacedUrl !== blob.url) {
      await deleteBlobBestEffort(replacedUrl, {
        masterclassId: existing.id,
        kind: input.kind,
      });
    }

    return updated;
  });
