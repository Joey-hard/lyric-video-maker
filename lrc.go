// Package lrc reads line-synced lyrics and formats SRT captions.
// Start with a standard .lrc file or create one in the
// [LyricVideoMaker LRC editor].
//
// [LyricVideoMaker LRC editor]: https://lyricvideomaker.app/lrc-generator
package lrc

import (
	"fmt"
	"html"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

// Cue holds the start time in milliseconds and one line of lyrics.
type Cue struct {
	StartMS int64
	Text    string
}

var tag = regexp.MustCompile(`^\[([0-9]{1,6}):([0-5][0-9])(?:[.:]([0-9]{1,3}))?\]`)
var offset = regexp.MustCompile(`(?i)^\[offset:([+-]?[0-9]{1,9})\]$`)

func integer(s string) int64 { n, _ := strconv.ParseInt(s, 10, 64); return n }

// Parse expands repeated timestamps and adds the file offset and shiftMS.
// Negative results are clamped to zero. Metadata and untimed lines are skipped.
func Parse(source string, shiftMS int32) []Cue {
	var result []Cue
	shift := int64(shiftMS)
	lines := strings.Split(strings.ReplaceAll(source, "\r", "\n"), "\n")
	for _, line := range lines {
		if parts := offset.FindStringSubmatch(strings.TrimSpace(line)); parts != nil {
			shift += integer(parts[1])
			break
		}
	}
	for _, line := range lines {
		text := strings.TrimSpace(strings.TrimPrefix(line, "\ufeff"))
		var starts []int64
		for {
			parts := tag.FindStringSubmatch(text)
			if parts == nil {
				break
			}
			time := integer(parts[1])*60000 + integer(parts[2])*1000 + integer((parts[3] + "000")[:3]) + shift
			starts = append(starts, max(int64(0), time))
			text = strings.TrimSpace(text[len(parts[0]):])
		}
		if text != "" {
			for _, start := range starts {
				result = append(result, Cue{start, text})
			}
		}
	}
	sort.SliceStable(result, func(i, j int) bool { return result[i].StartMS < result[j].StartMS })
	return result
}
func clock(ms int64) string {
	return fmt.Sprintf("%02d:%02d:%02d,%03d", ms/3600000, ms/60000%60, ms/1000%60, ms%1000)
}

// SRT converts a file to subtitles, grouping simultaneous lines and
// limiting display time to four seconds or the next timestamp.
func SRT(source string, shiftMS int32) string {
	cues := Parse(source, shiftMS)
	var out strings.Builder
	count := 0
	for i := 0; i < len(cues); {
		j := i + 1
		start := cues[i].StartMS
		for j < len(cues) && cues[j].StartMS == start {
			j++
		}
		end := start + 4000
		if j < len(cues) {
			end = min(end, cues[j].StartMS)
		}
		if count > 0 {
			out.WriteByte('\n')
		}
		count++
		fmt.Fprintf(&out, "%d\n%s --> %s\n", count, clock(start), clock(end))
		for _, cue := range cues[i:j] {
			fmt.Fprintln(&out, html.EscapeString(cue.Text))
		}
		i = j
	}
	return out.String()
}
