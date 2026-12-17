<?php
declare(strict_types=1);
namespace LyricVideoMaker;

final class Lyrics
{
    /** @return list<array{startMs:int,text:string}> */
    public static function parse(string $source, int $shiftMs = 0): array
    {
        $lines = preg_split('/\r\n?|\n/', preg_replace('/^\xEF\xBB\xBF/', '', $source));
        foreach ($lines as $line) {
            if (preg_match('/^\[offset:([+-]?\d{1,9})\]$/i', trim($line), $offset)) {
                $shiftMs += (int)$offset[1];
                break;
            }
        }
        $cues = [];
        foreach ($lines as $line) {
            $text = trim($line);
            $times = [];
            while (preg_match('/^\[(\d{1,6}):([0-5]\d)(?:[.:](\d{1,3}))?\]/', $text, $m)) {
                $ms = $m[1] * 60000 + $m[2] * 1000 + (int)str_pad($m[3] ?? '', 3, '0');
                $times[] = max(0, $ms + $shiftMs);
                $text = ltrim(substr($text, strlen($m[0])));
            }
            if ($text === '') continue;
            foreach ($times as $time) {
                $cues[] = ['startMs' => $time, 'text' => $text];
            }
        }
        usort($cues, fn($a, $b) => $a['startMs'] <=> $b['startMs']);
        return $cues;
    }

    private static function stamp(int $ms, string $sep): string
    {
        return sprintf('%02d:%02d:%02d%s%03d', intdiv($ms, 3600000),
            intdiv($ms, 60000) % 60, intdiv($ms, 1000) % 60, $sep, $ms % 1000);
    }

    public static function subtitles(string $source, string $format = 'srt', int $shiftMs = 0): string
    {
        $sep = match ($format) {
            'srt' => ',',
            'vtt' => '.',
            default => throw new \InvalidArgumentException('Use srt or vtt')
        };
        $groups = [];
        foreach (self::parse($source, $shiftMs) as $cue) {
            $groups[$cue['startMs']][] = htmlspecialchars($cue['text'], ENT_NOQUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }
        $times = array_keys($groups);
        $result = $format === 'vtt' ? "WEBVTT\n\n" : '';
        foreach ($times as $i => $start) {
            $end = min($start + 4000, $times[$i + 1] ?? PHP_INT_MAX);
            $result .= ($i ? "\n" : '') . ($i + 1) . "\n";
            $result .= self::stamp($start, $sep) . ' --> ' . self::stamp($end, $sep) . "\n";
            $result .= implode("\n", $groups[$start]) . "\n";
        }
        return $result;
    }
}
