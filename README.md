# Lyric Captions

Turn line-synced LRC lyrics into subtitle cues. Preview the timing in your browser, shift every line by a fixed number of milliseconds and download an SRT or WebVTT file. No audio upload, API key or runtime dependencies.

**[Open the converter](https://joey-hard.github.io/lyric-video-maker/)** · [Create a timed LRC file from a song](https://lyricvideomaker.app/lrc-generator) · [LyricVideoMaker](https://lyricvideomaker.app/)

## Try a verse

Paste these lines into the converter. Enter `-200` if the lyrics appear 200 ms late.

```text
[00:01.20][00:10.20]Footsteps on the platform
[00:04.80]The last train pulls away
```

The first line appears twice. The first cue ends when the next begins. The second ends after four seconds, leaving a short break before the repeated line.

```text
1
00:00:01,000 --> 00:00:04,600
Footsteps on the platform

2
00:00:04,600 --> 00:00:08,600
The last train pulls away

3
00:00:10,000 --> 00:00:14,000
Footsteps on the platform
```

## Using the libraries

All parsers accept one to three fractional digits, expand repeated time tags, apply a global `[offset:+100]` in milliseconds and clamp negative starts to zero. An additional positive shift delays the lyrics. Metadata, blank lyrics and untimed lines are ignored. This is a line-level format. Word-level karaoke tags are not interpreted.

| Language | Package or documentation | Use it for |
| --- | --- | --- |
| TypeScript | [JSR](https://jsr.io/@lyricvideomaker/lrc) | Browser and server-side subtitle export |
| PHP | [Packagist](https://packagist.org/packages/lyricvideomaker/lrc) | Generate SRT or WebVTT for a player |
| Go | [Go reference](https://pkg.go.dev/github.com/Joey-hard/lyric-video-maker) | Read timestamps and export SRT |
| Swift | [Swift Package Index](https://swiftpackageindex.com/Joey-hard/lyric-video-maker) | Parse lyrics for Apple platforms |
| Lua | [LuaRocks](https://luarocks.org/modules/joey-hard/lyric-captions) | Find the line playing now |
| Java | [Build and install](#java-8) | Parse a timeline on the JVM |
| Rust | [API reference](https://docs.rs/lyric-captions/latest/lyric_captions/) | Look up the current line without copying text |
| Ruby | [RubyGems](https://rubygems.org/gems/lyric-captions) | Generate WebVTT in a Ruby script |

### TypeScript and JavaScript

Install with `npx jsr add @lyricvideomaker/lrc` or import the browser module from `./captions.js`.

```ts
import { parseLrc, subtitles } from "@lyricvideomaker/lrc";
const lines = parseLrc("[00:01.20]First line\n[00:04.80]Next line", -200);
console.log(subtitles(lines, "vtt")); // or "srt"
```

Use the third argument to `subtitles` to change the default 4000 ms limit. Lines sharing a timestamp are grouped into one caption.

### PHP 8+

Run `composer require lyricvideomaker/lrc`.

```php
require 'vendor/autoload.php';
echo \LyricVideoMaker\Lyrics::subtitles("[00:02]Hello", "srt", -100);
```

### Go 1.21+

```go
import "github.com/Joey-hard/lyric-video-maker"

// Inside your function:
captions := lrc.SRT("[00:02]Hello", -100)
```

### Swift

Add `https://github.com/Joey-hard/lyric-video-maker.git` in Swift Package Manager and select the LyricCaptions library.

```swift
import LyricCaptions
let lines = TimedLyric.parse("[00:02]Hello", shiftMs: -100)
print(lines.first?.startMs as Any)
```

### Lua 5.1+

Copy `lyric_captions.lua` next to your program, or install with `luarocks install lyric-captions`.

```lua
local lrc = require("lyric_captions")
local lines = lrc.parse("[00:02]Hello", -100)
local cue = lrc.at(lines, 2000)
if cue then print(cue.text) end
```

`at` finds the last line that has started using a binary search. It returns nil before the first timestamp.

### Java 8+

Run `mvn package` to build the library and its API reference. Use the plain JAR in `target/` for your classpath. Extract the separate `-javadoc.jar` and open `index.html` for offline documentation.

For Gradle, add `maven { url "https://jitpack.io" }` to your repositories and use `implementation "com.github.Joey-hard:lyric-video-maker:v1.0.1"` in your dependencies.

```java
import app.lyricvideomaker.Lrc;

// Inside your method:
long start = Lrc.parse("[00:02]Hello", -100).get(0).startMs;
```

### Rust and Ruby

These companion packages ship separately. For Rust, run `cargo add lyric-captions` and use `lyric_captions::Timeline::parse(text, 0).at(1500)` to read the line at 1.5 seconds. For Ruby, run `gem install lyric-captions`, then `require "lyric_captions"` and call `LyricCaptions.webvtt(text)`.

## Local development

Serve the checkout with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000. The browser module is generated from the TypeScript source. After editing it, rebuild with Node.js 24:

```sh
node -e "const fs=require('node:fs');fs.writeFileSync('captions.js',require('node:module').stripTypeScriptTypes(fs.readFileSync('mod.ts','utf8'),{mode:'transform'}))"
```

Run the checks for the language you use:

```sh
npm test
lua check_lyrics.lua
deno test mod_test.ts
php test.php
go test ./...
swift build
swiftc TimedLyrics.swift TimedLyricsTests.swift -o /tmp/lyric-check && /tmp/lyric-check
mvn package
```

MIT licensed. The converter only processes text. It does not render video or transcribe audio.
