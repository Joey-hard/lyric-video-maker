@main
struct CheckLyrics {
    static func main() {
        let cues = TimedLyric.parse("[offset:-50]\r\n[00:03][00:01.50] 雨\n[60:02.001]Snow\n[00:78]bad", shiftMs: 100)
        precondition(cues.map(\.startMs) == [1550, 3050, 3602051])
        precondition(cues.map(\.text) == ["雨", "雨", "Snow"])
        precondition(TimedLyric.parse("[00:01]Hello", shiftMs: -1200).first?.startMs == 0)
        print("Swift timing tests passed")
    }
}
