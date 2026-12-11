import { describe, expect, it } from "bun:test";

import { rewriteHlsPlaylist } from "./hls-playlist";

const TOKEN = "abc.def";

describe("rewriteHlsPlaylist", () => {
  it("proxies segment URIs relative to the playlist directory", () => {
    const playlist = [
      "#EXTM3U",
      "#EXT-X-TARGETDURATION:6",
      "#EXTINF:6.0,",
      "seg0.ts",
      "#EXTINF:6.0,",
      "sub/seg1.ts",
    ].join("\n");

    const rewritten = rewriteHlsPlaylist(
      playlist,
      "lesson-1",
      TOKEN,
      "video/v0.m3u8",
    );
    const lines = rewritten.split("\n");

    expect(lines[3]).toBe(
      `/api/media/lessons/lesson-1/hls/video/seg0.ts?token=${encodeURIComponent(TOKEN)}`,
    );
    expect(lines[5]).toBe(
      `/api/media/lessons/lesson-1/hls/video/sub/seg1.ts?token=${encodeURIComponent(TOKEN)}`,
    );
  });

  it("rewrites URI attributes inside tags and resolves nested paths", () => {
    const playlist =
      '#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,URI="audio/en/index.m3u8",GROUP-ID="aud"\nvideo/v0.m3u8';

    const rewritten = rewriteHlsPlaylist(
      playlist,
      "lesson-1",
      TOKEN,
      "master.m3u8",
    );

    expect(rewritten).toContain(
      `URI="/api/media/lessons/lesson-1/hls/audio/en/index.m3u8?token=${encodeURIComponent(TOKEN)}"`,
    );
    expect(rewritten).toContain(
      `/api/media/lessons/lesson-1/hls/video/v0.m3u8?token=${encodeURIComponent(TOKEN)}`,
    );
  });

  it("keeps comment and empty lines untouched", () => {
    const playlist = "#EXTM3U\n\n#EXT-X-VERSION:3\n";
    const rewritten = rewriteHlsPlaylist(playlist, "l", TOKEN, "master.m3u8");
    expect(rewritten.startsWith("#EXTM3U\n\n#EXT-X-VERSION:3")).toBe(true);
  });
});
