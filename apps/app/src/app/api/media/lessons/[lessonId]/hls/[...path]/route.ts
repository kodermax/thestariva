import { verifyMediaToken } from "@thestariva/api";
import { logger } from "@thestariva/config";
import { getDownloadUrl, getObjectText } from "@thestariva/storage";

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

function proxiedUri(lessonId: string, uri: string, token: string) {
  const encoded = uri
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
  return `/api/media/lessons/${lessonId}/hls/${encoded}?token=${encodeURIComponent(token)}`;
}

/**
 * Rewrites every media URI in an HLS playlist back to this proxy. Segment
 * requests then redirect to short-lived object-storage URLs, so video bytes
 * never have to pass through the Next.js server.
 */
function rewriteHlsPlaylist(playlist: string, lessonId: string, token: string) {
  return playlist
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(
          /URI="([^"]+)"/g,
          (_match, uri: string) => `URI="${proxiedUri(lessonId, uri, token)}"`,
        );
      }
      return proxiedUri(lessonId, trimmed, token);
    })
    .join("\n");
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
      return new Response(rewriteHlsPlaylist(playlist, lessonId, token), {
        headers: {
          "content-type": "application/vnd.apple.mpegurl; charset=utf-8",
          "cache-control": "private, no-store",
        },
      });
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
