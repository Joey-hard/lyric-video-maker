/**
 * Convert line-synced LRC from [LyricVideoMaker](https://lyricvideomaker.app/lrc-generator)
 * or another editor to SRT or WebVTT without a network request.
 *
 * @example
 * ```ts
 * import { parseLrc, subtitles } from "@lyricvideomaker/lrc";
 * const cues = parseLrc("[00:01.50]First line\\n[00:03]Next line");
 * console.log(subtitles(cues, "vtt"));
 * ```
 * @module
 */

/** A lyric line. Times are relative to the start of the audio. */
export interface Cue {
  /** Time in integer milliseconds. */
  startMs: number;
  /** Plain lyric text, without timing tags. */
  text: string;
}

/** Read repeated timestamps, fractions and a global offset. Ignore metadata and empty lines. */
export function parseLrc(source: string, shiftMs = 0): Cue[] {
  if (!Number.isSafeInteger(shiftMs)) {
    throw new RangeError("Use whole milliseconds");
  }
  const offset = Number(
    source.match(/^\s*\[offset:([+-]?\d+)\]\s*$/im)?.[1] ?? 0,
  );
  const cues: Cue[] = [];
  for (const line of source.split(/\r\n?|\n/)) {
    let rest = line.trim();
    const starts: number[] = [];
    while (true) {
      const tag = rest.match(/^\[(\d{1,6}):([0-5]\d)(?:[.:](\d{1,3}))?\]/);
      if (!tag) break;
      starts.push(
        Number(tag[1]) * 60000 + Number(tag[2]) * 1000 +
          Number((tag[3] ?? "").padEnd(3, "0")),
      );
      rest = rest.slice(tag[0].length).trimStart();
    }
    if (!rest) continue;
    for (const ms of starts) {
      const time = ms + offset + shiftMs;
      if (!Number.isSafeInteger(time)) {
        throw new RangeError("Time out of range");
      }
      cues.push({ startMs: Math.max(0, time), text: rest });
    }
  }
  return cues.sort((a, b) => a.startMs - b.startMs);
}

function clock(ms: number, sep: string): string {
  const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
  return [pad(ms / 3600000), pad(ms / 60000 % 60), pad(ms / 1000 % 60)]
    .join(":") + sep + String(ms % 1000).padStart(3, "0");
}

/** Combine simultaneous lines. Each cue ends at the next one or after maxMs, whichever comes first. */
export function subtitles(
  cues: readonly Cue[],
  format: "srt" | "vtt",
  maxMs = 4000,
): string {
  if (!["srt", "vtt"].includes(format)) {
    throw new TypeError("Expected srt or vtt");
  }
  if (!Number.isSafeInteger(maxMs) || maxMs < 1) {
    throw new RangeError("Invalid duration");
  }
  const groups = new Map<number, string[]>();
  for (const { startMs, text } of cues) {
    if (
      !Number.isSafeInteger(startMs) || startMs < 0 ||
      !Number.isSafeInteger(startMs + maxMs)
    ) {
      throw new RangeError("Invalid cue time");
    }
    const lines = groups.get(startMs) ?? [];
    lines.push(
      text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(
        ">",
        "&gt;",
      ),
    );
    groups.set(startMs, lines);
  }
  const times = [...groups.keys()].sort((a, b) => a - b);
  const stamp = (n: number) => clock(n, format === "vtt" ? "." : ",");
  const blocks = times.map((ms, i) => {
    const end = Math.min(ms + maxMs, times[i + 1] ?? Infinity);
    return [i + 1, stamp(ms) + " --> " + stamp(end), ...groups.get(ms)!].join(
      "\n",
    );
  });
  return (format === "vtt" ? "WEBVTT\n\n" : "") + blocks.join("\n\n") +
    (blocks.length ? "\n" : "");
}
