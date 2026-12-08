import { describe, expect, it } from "bun:test";

import { normalizeVtt, srtToVtt } from "./subtitles";

describe("subtitles", () => {
  it("converts SRT to canonical WebVTT and escapes cue markup", () => {
    const vtt = srtToVtt(`1
00:00:01,000 --> 00:00:03,500
Привет, <b>мир</b>!

2
00:00:04,000 --> 00:00:05,000
A&B
`);
    expect(vtt).toBe(`WEBVTT

00:00:01.000 --> 00:00:03.500
Привет, &lt;b&gt;мир&lt;/b&gt;!

00:00:04.000 --> 00:00:05.000
A&amp;B
`);
  });

  it("normalizes VTT, removes metadata blocks and escapes cue markup", () => {
    const vtt = normalizeVtt(`WEBVTT - imported

NOTE generated elsewhere
this note is not a cue

STYLE
::cue { color: red }

00:00:01.000 --> 00:00:03.000 align:center
<script>alert(1)</script>

cue-id-2
00:01.000 --> 00:02.000
Second line
`);
    expect(vtt).toBe(`WEBVTT

00:00:01.000 --> 00:00:03.000
&lt;script&gt;alert(1)&lt;/script&gt;

00:01.000 --> 00:02.000
Second line
`);
  });

  it("keeps cue identifiers that merely start with NOTE", () => {
    const vtt = normalizeVtt(`WEBVTT

NOTE-1
00:00:01.000 --> 00:00:02.000
First replica

NOTEBOOK
00:00:03.000 --> 00:00:04.000
Second replica
`);
    expect(vtt).toContain("First replica");
    expect(vtt).toContain("Second replica");
  });

  it("rejects malformed timings and empty files", () => {
    expect(() => srtToVtt("1\n00:00:03,000 --> 00:00:01,000\nbad\n")).toThrow(
      "Invalid subtitle cue timing",
    );
    expect(() => srtToVtt("")).toThrow("no cues");
    expect(() => normalizeVtt("not vtt")).toThrow("must start with WEBVTT");
    expect(() => normalizeVtt("WEBVTT\n\nSTYLE\n::cue {}\n")).toThrow(
      "no cues",
    );
    expect(() =>
      normalizeVtt("WEBVTT\n\n00:61:00.000 --> 00:62:00.000\nbad\n"),
    ).toThrow("Invalid subtitle cue timing");
  });
});
