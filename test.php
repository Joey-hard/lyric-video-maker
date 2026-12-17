<?php
require __DIR__ . '/Lyrics.php';
use LyricVideoMaker\Lyrics;

$source = "[ar:Artist]\n[offset:-20]\n[00:04][00:01.5]雨\r\n[00:01.500]A & B\n[00:60]bad";
$expected = "1\n00:00:01,500 --> 00:00:04,000\n雨\nA &amp; B\n\n2\n00:00:04,000 --> 00:00:08,000\n雨\n";
if (Lyrics::subtitles($source, 'srt', 20) !== $expected ||
    Lyrics::subtitles($source, 'vtt', 20) !== "WEBVTT\n\n" . str_replace(',', '.', $expected) ||
    Lyrics::parse("[00:01]Hi", -2000)[0]['startMs'] !== 0) {
    throw new RuntimeException('Caption test failed');
}
echo "PHP caption tests passed\n";
