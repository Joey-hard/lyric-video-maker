package lrc

import (
	"fmt"
	"testing"
)

func TestSharedTimes(t *testing.T) {
	source := "[offset:+10]\n[ar:test]\r\n[00:03][00:01.5]雨\n[00:01.50]snow\n[00:60]bad"
	if got := SRT(source, -10); got != "1\n00:00:01,500 --> 00:00:03,000\n雨\nsnow\n\n2\n00:00:03,000 --> 00:00:07,000\n雨\n" {
		t.Fatal(got)
	}
}
func ExampleParse() {
	fmt.Println(Parse("[00:01.30]Hello", 200))
	// Output: [{1500 Hello}]
}
