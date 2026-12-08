/** Version key used for subtitles attached to unmigrated legacy MP4 lessons. */
export const LEGACY_SUBTITLES_VIDEO_VERSION =
  "00000000-0000-0000-0000-000000000000";

const MAX_CUES = 10_000;
const TIMESTAMP = /^(?:(\d{1,3}):)?(\d{2}):(\d{2})[,.](\d{3})$/;
const SRT_TIMING =
  /^(\d{1,3}:\d{2}:\d{2},\d{3})\s+-->\s+(\d{1,3}:\d{2}:\d{2},\d{3})(?:\s+.*)?$/;
const VTT_TIMING =
  /^((?:\d{1,3}:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d{1,3}:)?\d{2}:\d{2}\.\d{3})(?:\s+.*)?$/;

function timestampMs(timestamp: string) {
  const match = timestamp.match(TIMESTAMP);
  if (!match) return null;
  const [, hourPart, minutePart, secondPart, millisPart] = match;
  const minutes = Number(minutePart);
  const seconds = Number(secondPart);
  if (minutes >= 60 || seconds >= 60) return null;
  return (
    Number(hourPart ?? 0) * 3_600_000 +
    minutes * 60_000 +
    seconds * 1000 +
    Number(millisPart)
  );
}

function escapeCueText(line: string) {
  return line
    .replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]+|#[0-9]+|#x[0-9a-fA-F]+);)/g, "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function normalizeNewlines(input: string) {
  return input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}

function parseCue(lines: string[], format: "srt" | "vtt") {
  const cueLines = [...lines];
  if (format === "srt" && /^\d+$/.test(cueLines[0]?.trim() ?? "")) {
    cueLines.shift();
  }
  if (format === "vtt" && !cueLines[0]?.includes("-->")) {
    // Cue identifiers are legal in WebVTT, but they are metadata rather than
    // subtitle text. The canonical sidecar format does not need them.
    cueLines.shift();
  }

  const timing = cueLines.shift()?.trim() ?? "";
  const match = timing.match(format === "srt" ? SRT_TIMING : VTT_TIMING);
  if (!match) throw new Error("Invalid subtitle timestamp");
  const start = (match[1] ?? "").replace(",", ".");
  const end = (match[2] ?? "").replace(",", ".");
  const startMs = timestampMs(start);
  const endMs = timestampMs(end);
  if (startMs === null || endMs === null || endMs <= startMs) {
    throw new Error("Invalid subtitle cue timing");
  }

  const text = cueLines
    .map((line) => escapeCueText(line.trim()))
    .filter(Boolean);
  if (text.length === 0) throw new Error("Subtitle cue has no text");
  return `${start} --> ${end}\n${text.join("\n")}`;
}

function parseBlocks(blocks: string[], format: "srt" | "vtt") {
  if (blocks.length > MAX_CUES)
    throw new Error("Subtitle file has too many cues");
  return blocks.map((block) => parseCue(block.split("\n"), format));
}

function buildVtt(cues: string[]) {
  if (cues.length === 0) throw new Error("Subtitle file has no cues");
  return `WEBVTT\n\n${cues.join("\n\n")}\n`;
}

export function srtToVtt(input: string): string {
  const blocks = normalizeNewlines(input)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length === 0) throw new Error("Subtitle file has no cues");
  return buildVtt(parseBlocks(blocks, "srt"));
}

export function normalizeVtt(input: string): string {
  const normalized = normalizeNewlines(input).trim();
  if (!/^WEBVTT(?:\s|$)/.test(normalized)) {
    throw new Error("VTT file must start with WEBVTT");
  }
  const body = normalized.split("\n").slice(1).join("\n").trim();
  if (!body) throw new Error("VTT file has no cues");

  const blocks = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .filter((block) => {
      const firstLine = block.split("\n")[0]?.trim() ?? "";
      return !(
        /^NOTE(?:[ \t]|$)/.test(firstLine) ||
        firstLine === "STYLE" ||
        firstLine === "REGION"
      );
    });
  if (blocks.length === 0) throw new Error("VTT file has no cues");
  return buildVtt(parseBlocks(blocks, "vtt"));
}

export function subtitleToVtt(input: string, format: "srt" | "vtt") {
  return format === "srt" ? srtToVtt(input) : normalizeVtt(input);
}
