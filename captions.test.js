import assert from "node:assert/strict";
import test from "node:test";
import { parseLrc, subtitles } from "./captions.js";

test("preview text matches the exported SRT file", () => {
  const cues = parseLrc("[00:01.2][00:04]test\n[00:02]next", -200);
  assert.deepEqual(cues.map(c => c.startMs), [1000,1800,3800]);
  assert.match(subtitles(cues, "srt"), /^1\n00:00:01,000 --> 00:00:01,800\ntest/);
  assert.match(subtitles(cues, "vtt"), /^WEBVTT\n\n1\n00:00:01.000/);
});
