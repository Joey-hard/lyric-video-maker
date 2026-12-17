package app.lyricvideomaker;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Read line-synced lyrics for a player or caption timeline. */
public final class Lrc {
    private static final Pattern TAG = Pattern.compile(
        "^\\[(\\d{1,6}):([0-5]\\d)(?:[.:](\\d{1,3}))?\\]");
    private static final Pattern OFFSET = Pattern.compile(
        "(?im)^\\s*\\[offset:([+-]?\\d{1,9})\\]\\s*$");

    private Lrc() {}

    public static final class Cue {
        public final long startMs;
        public final String text;

        private Cue(long startMs, String text) {
            this.startMs = startMs;
            this.text = text;
        }
    }

    /** Return cues in chronological order. Positive shifts delay playback. */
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
