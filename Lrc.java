package app.lyricvideomaker;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Read a line-synced LRC file into a playback timeline.
 *
 * <p>Start with an existing UTF-8 file or time the lines of a song with the
 * <a href="https://lyricvideomaker.app/lrc-generator">LyricVideoMaker LRC editor</a>.
 * Pass the file contents to {@link #parse(String, int)}.
 *
 * <pre>{@code
 * String verse = "[00:01.20][00:08.20]First line\n[00:04.30]Next line";
 * List<Lrc.Cue> cues = Lrc.parse(verse, -200);
 * // Three cues, starting at 1000, 4100 and 8000 ms.
 * }</pre>
 *
 * <p>This parser reads line timestamps, not word-level karaoke timing.
 * The same line may have multiple timestamps. Lines without a timestamp
 * and empty lines are skipped. The returned text is plain text, so escape
 * it before inserting it into markup.
 */
public final class Lrc {
    private static final Pattern TAG = Pattern.compile(
        "^\\[(\\d{1,6}):([0-5]\\d)(?:[.:](\\d{1,3}))?\\]");
    private static final Pattern OFFSET = Pattern.compile(
        "(?im)^\\s*\\[offset:([+-]?\\d{1,9})\\]\\s*$");

    private Lrc() {}

    /** A timed line, measured from the beginning of the recording. */
    public static final class Cue {
        /** Nonnegative start time after applying the file and playback offsets. */
        public final long startMs;
        /** Lyric text with leading time tags and outer spaces removed. */
        public final String text;

        private Cue(long startMs, String text) {
            this.startMs = startMs;
            this.text = text;
        }
    }

    /**
     * Parse timestamps in chronological order, preserving file order for ties.
     * The first global {@code [offset:...]} tag is added to the requested
     * shift. Times before the beginning of the recording are clamped to zero.
     *
     * @param source LRC contents with one to three optional fractional digits
     * @param shiftMs additional correction in milliseconds, positive to delay
     * @return an unmodifiable list, empty if no timed lyrics were found
     * @throws NullPointerException if source is null
     */
    public static List<Cue> parse(String source, int shiftMs) {
        List<Cue> cues = new ArrayList<>();
        Matcher offset = OFFSET.matcher(source);
        long shift = (long) shiftMs + (offset.find() ? Integer.parseInt(offset.group(1)) : 0);
        for (String line : source.replace("\ufeff", "").split("\\R")) {
            String text = line.trim();
            List<Long> times = new ArrayList<>();
            Matcher tag = TAG.matcher(text);
            while (tag.find()) {
                String fraction = tag.group(3) == null ? "" : tag.group(3);
                long time = Long.parseLong(tag.group(1)) * 60000
                        + Long.parseLong(tag.group(2)) * 1000
                        + Integer.parseInt((fraction + "000").substring(0, 3));
                times.add(Math.max(0, time + shift));
                text = text.substring(tag.end()).trim();
                tag.reset(text);
            }
            if (!text.isEmpty()) {
                for (long time : times) cues.add(new Cue(time, text));
            }
        }
        cues.sort(Comparator.comparingLong(cue -> cue.startMs));
        return Collections.unmodifiableList(cues);
    }
}
