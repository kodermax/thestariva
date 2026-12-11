import { logger } from "@thestariva/config";
import { getDownloadUrl, getObjectText } from "@thestariva/storage";

import { rewriteHlsPlaylist } from "~/lib/hls-playlist";
import { verifyMediaToken } from "~/lib/media-token";

function cleanPath(path: string[] | undefined) {
  if (!path || path.length === 0) return null;
  if (
    path.some(
      (segment) =>
        segment.length === 0 ||
        segment === "." ||
        segment === ".." ||
        segment.includes("\\"),
    )
  ) {
    return null;
  }
  return path.join("/");
}

async function handleRequest(
  request: Request,
  { params }: { params: Promise<{ lessonId: string; path?: string[] }> },
) {
  const { lessonId, path } = await params;
  const token = new URL(request.url).searchParams.get("token");
  const payload = verifyMediaToken(token);
  if (!payload || payload.lessonId !== lessonId || !token) {
    return new Response("Forbidden", { status: 403 });
  }

  const objectPath = cleanPath(path);
  if (!objectPath) return new Response("Not found", { status: 404 });

  const keyPrefix =
    `masterclasses/${payload.masterclassId}/lessons/${payload.lessonId}` +
    `/hls/${payload.videoVersion}`;
  const objectKey = `${keyPrefix}/${objectPath}`;

  if (objectPath.endsWith(".m3u8")) {
    try {
      const playlist = await getObjectText(objectKey);
      return new Response(
        rewriteHlsPlaylist(playlist, lessonId, token, objectPath),
        {
          headers: {
            "content-type": "application/vnd.apple.mpegurl; charset=utf-8",
            "cache-control": "private, no-store",
          },
        },
      );
    } catch (error) {
      logger.error("media.hls_playlist_failed", error, {
        lessonId,
        objectKey,
      });
      return new Response("Not found", { status: 404 });
    }
  }

  if (!objectPath.endsWith(".ts") && !objectPath.endsWith(".m4s")) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const url = await getDownloadUrl(objectKey, { expiresIn: 60 * 60 });
    return Response.redirect(url, 307);
  } catch (error) {
    logger.error("media.hls_segment_failed", error, { lessonId, objectKey });
    return new Response("Not found", { status: 404 });
  }
}

export const GET = handleRequest;
export const HEAD = handleRequest;
