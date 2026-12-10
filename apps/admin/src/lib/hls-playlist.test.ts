import { describe, expect, it } from "bun:test";

import { rewriteHlsPlaylist } from "./hls-playlist";

describe("rewriteHlsPlaylist", () => {
  it("resolves variant and alternate-audio URIs relative to the master", () => {
    const rewritten = rewriteHlsPlaylist(
      [
        "#EXTM3U",
        '#EXT-X-MEDIA:TYPE=AUDIO,URI="audio/en/index.m3u8"',
        "#EXT-X-STREAM-INF:BANDWIDTH=1000",
        "video/v0.m3u8",
      ].join("\n"),
      "lesson-1",
      "token with spaces",
      "master.m3u8",
    );

    expect(rewritten).toContain(
      'URI="/api/media/lessons/lesson-1/hls/audio/en/index.m3u8?token=token%20with%20spaces"',
    );
    expect(rewritten).toContain(
      "/api/media/lessons/lesson-1/hls/video/v0.m3u8?token=token%20with%20spaces",
    );
  });

  it("keeps nested segment paths inside their rendition directory", () => {
    const rewritten = rewriteHlsPlaylist(
      ["#EXTM3U", "#EXTINF:6.0,", "seg00001.ts"].join("\n"),
      "lesson-1",
      "token",
      "audio/en/index.m3u8",
    );

    expect(rewritten).toContain(
      "/api/media/lessons/lesson-1/hls/audio/en/seg00001.ts?token=token",
    );
    expect(rewritten).not.toContain("/hls/seg00001.ts");
  });
});
