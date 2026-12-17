import Foundation

/// One line of lyrics in a line-synced LRC file.
public struct TimedLyric: Equatable {
    public let startMs: Int
    public let text: String

    /// Expand multiple timestamps and apply the file offset plus a signed correction.
    public static func parse(_ source: String, shiftMs: Int32 = 0) -> [TimedLyric] {
        let lines = source.split(whereSeparator: { $0.isNewline }).map {
            $0.trimmingCharacters(in: .whitespaces.union(CharacterSet(charactersIn: "\u{FEFF}")))
        }
        let offset = lines.compactMap { line -> Int32? in
            guard line.lowercased().hasPrefix("[offset:"), line.hasSuffix("]") else { return nil }
            return Int32(line.dropFirst(8).dropLast())
        }.first ?? 0
        var cues: [TimedLyric] = []
        for line in lines {
            var body = line[...]
            var times: [Int] = []
            while body.first == "[", let end = body.firstIndex(of: "]") {
                let stamp = body[body.index(after: body.startIndex)..<end]
                guard let time = milliseconds(stamp) else { break }
                times.append(max(0, time + Int(offset) + Int(shiftMs)))
                body = body[body.index(after: end)...].drop(while: { $0.isWhitespace })
            }
            if body.isEmpty { continue }
            cues += times.map { TimedLyric(startMs: $0, text: String(body)) }
        }
        return cues.sorted { $0.startMs < $1.startMs }
    }

    private static func milliseconds(_ stamp: Substring) -> Int? {
        guard stamp.first(where: { !$0.isNumber }) == ":" else { return nil }
        let parts = stamp.split(omittingEmptySubsequences: false, whereSeparator: { $0 == ":" || $0 == "." })
        guard (2...3).contains(parts.count), (1...6).contains(parts[0].count),
              parts[1].count == 2, parts.allSatisfy({ $0.allSatisfy { $0.isNumber } }),
              let minutes = Int(parts[0]), let seconds = Int(parts[1]), seconds < 60 else { return nil }
        var ms = 0
        if parts.count == 3 {
            guard (1...3).contains(parts[2].count),
                  let fraction = Int((String(parts[2]) + "000").prefix(3)) else { return nil }
            ms = fraction
        }
        return minutes * 60000 + seconds * 1000 + ms
    }
}
