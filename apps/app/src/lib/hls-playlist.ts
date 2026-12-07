function resolvePlaylistUri(playlistPath: string, uri: string) {
  const parts = playlistPath.split("/").slice(0, -1);
  for (const segment of uri.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      parts.pop();
    } else {
      parts.push(segment);
    }
  }
  return parts.join("/");
}

function proxiedUri(
  lessonId: string,
  playlistPath: string,
  uri: string,
  token: string,
) {
  const encoded = resolvePlaylistUri(playlistPath, uri)
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
  return `/api/media/lessons/${lessonId}/hls/${encoded}?token=${encodeURIComponent(token)}`;
}

/**
 * Rewrites every media URI in an HLS playlist back to the entitlement-checking
 * media proxy. URIs in HLS are relative to the playlist that contains them,
 * so `video/v0.m3u8` and `audio/en/index.m3u8` keep their subdirectory when
 * their segment playlists are rewritten.
 */
export function rewriteHlsPlaylist(
  playlist: string,
  lessonId: string,
  token: string,
  playlistPath: string,
) {
  return playlist
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith("#")) {
        return line.replace(
          /URI="([^"]+)"/g,
          (_match, uri: string) =>
            `URI="${proxiedUri(lessonId, playlistPath, uri, token)}"`,
        );
      }
      return proxiedUri(lessonId, playlistPath, trimmed, token);
    })
    .join("\n");
}
