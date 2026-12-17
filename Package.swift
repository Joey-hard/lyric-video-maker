// swift-tools-version:5.7
import PackageDescription

let package = Package(
    name: "LyricCaptions",
    products: [.library(name: "LyricCaptions", targets: ["LyricCaptions"])],
    targets: [
        .target(name: "LyricCaptions", path: ".",
                exclude: ["TimedLyricsTests.swift", "Lyrics.php", "test.php", "composer.json",
                          "lrc.go", "lrc_test.go", "go.mod", "index.html", "captions.js",
                          "jsr.json", "mod.ts", "mod_test.ts", "pom.xml", "Lrc.java",
                          "README.md", "LICENSE"],
                sources: ["TimedLyrics.swift"])
    ]
)
