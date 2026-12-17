import { parseLrc, subtitles } from "./mod.ts";
function check(ok: boolean) {
  if (!ok) throw new Error("Unexpected result");
}
Deno.test("repeat tags, Chinese text, offset and metadata", () => {
  const cues = parseLrc(
    "[ar:artist]\r\n[00:05][00:01.2] 雨\n[00:02.005]雪\n[offset:-50]",
    100,
  );
  check(cues.map((x) => x.startMs).join() === "1250,2055,5050");
  check(cues.map((x) => x.text).join() === "雨,雪,雨");
});
Deno.test("clamping, coincident lines, hours and WebVTT escaping", () => {
  const cues = parseLrc("[00:01]a\n[00:00]b\n[60:02.01]A & B <x>", -2000);
  check(
    subtitles(cues, "vtt") ===
      "WEBVTT\n\n1\n00:00:00.000 --> 00:00:04.000\na\nb\n\n2\n01:00:00.010 --> 01:00:04.010\nA &amp; B &lt;x&gt;\n",
  );
});
Deno.test("srt duration and invalid inputs", () => {
  check(
    subtitles(parseLrc("[00:00]A\n[00:01]B"), "srt", 1500) ===
      "1\n00:00:00,000 --> 00:00:01,000\nA\n\n2\n00:00:01,000 --> 00:00:02,500\nB\n",
  );
  check(parseLrc("[00:61]bad\n[00:03]\nignore").length === 0);
});
