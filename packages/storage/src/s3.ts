import { randomUUID } from "node:crypto";
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, logger } from "@thestariva/config";

/**
 * Object storage.
 *
 * Primary provider: Cloudflare R2 (S3-compatible, static access
 * keys). Fallback: any S3-compatible endpoint (MinIO locally, AWS S3) from the
 * `AWS_*` variables, so local development keeps working without cloud keys.
 *
 * Both speak the S3 API, so the whole package stays on `@aws-sdk/client-s3`.
 */

export type StorageProvider = "r2" | "s3";

export interface StorageConfig {
  provider: StorageProvider;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Custom endpoint (Cloudflare R2, MinIO). Unset: AWS S3. */
  endpoint?: string;
  /** Path-style addressing (`endpoint/bucket/key`), needed by MinIO. */
  forcePathStyle: boolean;
}

export interface PresignOptions {
  /** Content type the uploader must send. Defaults to `application/octet-stream`. */
  contentType?: string;
  /** URL lifetime in seconds. Defaults to 1 hour. */
  expiresIn?: number;
}

export interface DownloadUrlOptions {
  /** URL lifetime in seconds. Defaults to 1 hour. */
  expiresIn?: number;
  /** Ask the browser to download the object with this file name. */
  downloadFileName?: string;
}

export interface UploadOptions {
  contentType?: string;
  cacheControl?: string;
  contentDisposition?: string;
  metadata?: Record<string, string>;
}

export type UploadBody = Buffer | Uint8Array | Blob;

export interface UploadResult {
  key: string;
  bucket: string;
  provider: StorageProvider;
  etag?: string;
}

export interface ObjectMetadata {
  sizeBytes: number | null;
  contentType?: string;
}

const DEFAULT_EXPIRES_IN = 3600; // 1 hour

function readR2Config(): StorageConfig | null {
  const accountId = env.R2_ACCOUNT_ID;
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  if (!accountId || !accessKeyId || !secretAccessKey) return null;

  return {
    provider: "r2",
    bucket: env.R2_BUCKET ?? env.AWS_S3_BUCKET,
    // R2 ignores the region but requires a valid SigV4 one; "auto" is the
    // documented value.
    region: "auto",
    accessKeyId,
    secretAccessKey,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
  };
}

function readGenericS3Config(): StorageConfig | null {
  const accessKeyId = env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = env.AWS_SECRET_ACCESS_KEY;
  if (!accessKeyId || !secretAccessKey) return null;

  return {
    provider: "s3",
    bucket: env.AWS_S3_BUCKET,
    region: env.AWS_REGION,
    accessKeyId,
    secretAccessKey,
    endpoint: env.AWS_S3_ENDPOINT,
    // Path style is the safe default for MinIO when an endpoint is set.
    forcePathStyle: env.AWS_S3_FORCE_PATH_STYLE !== "false",
  };
}

/**
 * Resolve the active backend: Cloudflare R2 when its keys are present,
 * otherwise the generic S3 configuration. `null` when nothing is configured.
 */
export function resolveStorageConfig(): StorageConfig | null {
  return readR2Config() ?? readGenericS3Config();
}

export function isStorageConfigured(): boolean {
  return resolveStorageConfig() !== null;
}

export function getStorageConfig(): StorageConfig {
  const config = resolveStorageConfig();
  if (!config) {
    throw new Error(
      "Object storage is not configured. Set R2_ACCOUNT_ID, " +
        "R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY (Cloudflare R2), or " +
        "AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY for any S3-compatible " +
        "endpoint (MinIO locally).",
    );
  }
  return config;
}

let cachedClient: S3Client | undefined;

function getClient(): S3Client {
  if (cachedClient) return cachedClient;

  const config = getStorageConfig();
  cachedClient = new S3Client({
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // R2 and MinIO reject the optional AWS SDK v3
    // CRC32 trailer, so only send checksums when the operation requires them.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    ...(config.endpoint
      ? { endpoint: config.endpoint, forcePathStyle: config.forcePathStyle }
      : {}),
  });

  return cachedClient;
}

function encodeKey(key: string): string {
  return key
    .split("/")
    .filter((segment) => segment.length > 0)
    .map(encodeURIComponent)
    .join("/");
}

function joinPath(...parts: string[]): string {
  const joined = parts
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .filter((part) => part.length > 0)
    .join("/");
  return `/${joined}`;
}

/**
 * Public (unsigned) URL of an object. Works for buckets with anonymous read
 * access; private objects need `getDownloadUrl` instead.
 */
export function buildObjectUrl(config: StorageConfig, key: string): string {
  const encodedKey = encodeKey(key);

  if (config.endpoint) {
    const url = new URL(config.endpoint);
    if (config.forcePathStyle) {
      url.pathname = joinPath(url.pathname, config.bucket, encodedKey);
    } else {
      url.host = `${config.bucket}.${url.host}`;
      url.pathname = joinPath(url.pathname, encodedKey);
    }
    return url.toString();
  }

  return `https://${config.bucket}.s3.${config.region}.amazonaws.com/${encodedKey}`;
}

export function getPublicUrl(key: string): string {
  return buildObjectUrl(getStorageConfig(), key);
}

/** Presigned PUT URL the browser can upload to directly. */
export async function createPresignedUrl(
  key: string,
  options: PresignOptions = {},
): Promise<string> {
  const { contentType = "application/octet-stream", expiresIn } = options;
  const command = new PutObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
    ContentType: contentType,
  });

  return getSignedUrl(getClient(), command, {
    expiresIn: expiresIn ?? DEFAULT_EXPIRES_IN,
  });
}

export function generateS3Key(originalKey: string, temporary = false): string {
  const timestamp = Date.now();
  const randomId = randomUUID().replace(/-/g, "").slice(0, 12);
  const prefix = temporary ? "temp" : "uploads";
  const fileName = originalKey.replace(/^\/+/, "");

  return `${prefix}/${timestamp}-${randomId}-${fileName}`;
}

/**
 * Upload bytes from the server. Accepts the legacy `contentType` string as the
 * third argument, or an options object for cache headers and metadata.
 */
export async function uploadBufferToS3(
  key: string,
  body: UploadBody,
  contentTypeOrOptions?: string | UploadOptions,
): Promise<UploadResult> {
  const options: UploadOptions =
    typeof contentTypeOrOptions === "string"
      ? { contentType: contentTypeOrOptions }
      : (contentTypeOrOptions ?? {});
  const config = getStorageConfig();

  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    Body: body,
    ContentType: options.contentType ?? "application/octet-stream",
    CacheControl: options.cacheControl,
    ContentDisposition: options.contentDisposition,
    Metadata: options.metadata,
  });

  try {
    const res = await getClient().send(command);
    return {
      key,
      bucket: config.bucket,
      provider: config.provider,
      etag: res.ETag,
    };
  } catch (error) {
    logger.error("Object storage upload failed", error, {
      provider: config.provider,
      bucket: config.bucket,
      key,
    });
    throw new Error(
      `Failed to upload to ${config.provider} bucket '${config.bucket}' key '${key}': ${
        (error as Error)?.message ?? String(error)
      }`,
    );
  }
}

/** Returns object size/content type without downloading the payload. */
export async function getObjectMetadata(key: string): Promise<ObjectMetadata> {
  const command = new HeadObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
  });
  const res = await getClient().send(command);
  return {
    sizeBytes: res.ContentLength ?? null,
    contentType: res.ContentType,
  };
}

/** Reads a small object as bytes so callers can enforce strict text decoding. */
export async function getObjectBytes(key: string): Promise<Uint8Array> {
  const command = new GetObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
  });
  const res = await getClient().send(command);
  if (!res.Body) throw new Error(`Object '${key}' returned no body`);
  return res.Body.transformToByteArray();
}

/** Reads a small object as UTF-8 text — used for HLS playlists. */
export async function getObjectText(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
  });
  const res = await getClient().send(command);
  if (!res.Body) throw new Error(`Object '${key}' returned no body`);
  return res.Body.transformToString("utf-8");
}

/** True when the object exists in the configured bucket. */
export async function objectExists(key: string): Promise<boolean> {
  const command = new HeadObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
  });

  try {
    await getClient().send(command);
    return true;
  } catch (error) {
    const s3Error = error as {
      name?: unknown;
      code?: unknown;
      Code?: unknown;
      $metadata?: { httpStatusCode?: unknown };
    };
    if (
      s3Error.$metadata?.httpStatusCode === 404 ||
      [s3Error.name, s3Error.code, s3Error.Code].some((value) =>
        ["NoSuchKey", "NotFound", "404"].includes(String(value)),
      )
    ) {
      return false;
    }
    throw error;
  }
}

/** Presigned GET URL for a private object. */
export async function getDownloadUrl(
  key: string,
  options: DownloadUrlOptions = {},
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
    ...(options.downloadFileName
      ? {
          ResponseContentDisposition: `attachment; filename="${options.downloadFileName.replace(/"/g, "")}"`,
        }
      : {}),
  });

  return getSignedUrl(getClient(), command, {
    expiresIn: options.expiresIn ?? DEFAULT_EXPIRES_IN,
  });
}

export async function deleteObject(key: string): Promise<void> {
  const config = getStorageConfig();
  const command = new DeleteObjectCommand({
    Bucket: config.bucket,
    Key: key,
  });

  try {
    await getClient().send(command);
  } catch (error) {
    logger.error("Object storage delete failed", error, {
      provider: config.provider,
      bucket: config.bucket,
      key,
    });
    throw new Error(
      `Failed to delete '${key}' from ${config.provider} bucket '${config.bucket}': ${
        (error as Error)?.message ?? String(error)
      }`,
    );
  }
}

/**
 * Multipart upload helpers — for large objects (lesson videos up to several
 * GB) the browser uploads straight to R2 in parts, so nothing but presign
 * requests ever hits the app server.
 *
 * Flow: `createMultipartUpload` → `presignUploadPart` per part (5 MiB–5 GiB
 * each, only the last may be smaller) → `completeMultipartUpload` with the
 * etags the browser collected, or `abortMultipartUpload` to give up.
 */
export interface MultipartUpload {
  key: string;
  uploadId: string;
}

export interface CompletedPart {
  partNumber: number;
  etag: string;
}

export async function createMultipartUpload(
  key: string,
  contentType = "application/octet-stream",
): Promise<MultipartUpload> {
  const config = getStorageConfig();
  const command = new CreateMultipartUploadCommand({
    Bucket: config.bucket,
    Key: key,
    ContentType: contentType,
  });

  const res = await getClient().send(command);
  if (!res.UploadId) {
    throw new Error(`Multipart upload for '${key}' returned no UploadId`);
  }
  return { key, uploadId: res.UploadId };
}

/** Presigned URL for PUT-ing one part of a multipart upload. */
export async function presignUploadPart(
  key: string,
  uploadId: string,
  partNumber: number,
  expiresIn?: number,
): Promise<string> {
  const command = new UploadPartCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
    UploadId: uploadId,
    PartNumber: partNumber,
  });

  return getSignedUrl(getClient(), command, {
    expiresIn: expiresIn ?? DEFAULT_EXPIRES_IN,
  });
}

export async function completeMultipartUpload(
  key: string,
  uploadId: string,
  parts: CompletedPart[],
): Promise<void> {
  const command = new CompleteMultipartUploadCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
    UploadId: uploadId,
    MultipartUpload: {
      Parts: [...parts]
        .sort((a, b) => a.partNumber - b.partNumber)
        .map((part) => ({ PartNumber: part.partNumber, ETag: part.etag })),
    },
  });

  await getClient().send(command);
}

export async function abortMultipartUpload(
  key: string,
  uploadId: string,
): Promise<void> {
  const command = new AbortMultipartUploadCommand({
    Bucket: getStorageConfig().bucket,
    Key: key,
    UploadId: uploadId,
  });

  await getClient().send(command);
}

/** True only when S3 confirms that this multipart upload no longer exists. */
export function isNoSuchUploadError(error: unknown): boolean {
  const s3Error = error as {
    name?: unknown;
    code?: unknown;
    Code?: unknown;
  };
  return [s3Error.name, s3Error.code, s3Error.Code].includes("NoSuchUpload");
}

/**
 * Stream an object to a local file — used by the video transcode worker for
 * multi-GB sources that must never be buffered in memory.
 */
export async function downloadObjectToFile(
  key: string,
  filePath: string,
): Promise<void> {
  const config = getStorageConfig();
  const command = new GetObjectCommand({ Bucket: config.bucket, Key: key });
  const res = await getClient().send(command);

  if (!res.Body) {
    throw new Error(`Object '${key}' returned no body`);
  }

  const { createWriteStream } = await import("node:fs");
  const { pipeline } = await import("node:stream/promises");
  // In Node.js the SDK body is already a Readable.
  await pipeline(
    res.Body as NodeJS.ReadableStream as never,
    createWriteStream(filePath),
  );
}
