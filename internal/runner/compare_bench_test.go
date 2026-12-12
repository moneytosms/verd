package runner

import (
	"strings"
	"testing"
)

// Compare the same sequence with different whitespace, so the benchmark
// exercises tokenization rather than a byte-identical fast path.
func BenchmarkCompare100K(b *testing.B) {
	expected := strings.Repeat("100 200 300 400\n", 25000)
	actual := strings.Repeat("100\t200 300 400 ", 25000)
	for _, test := range []struct {
		name, output string
		pass         bool
	}{
		{"Equivalent", actual, true},
		{"WrongFirst", "0" + actual[1:], false},
		{"ExtraLast", actual + "5", false},
	} {
		b.Run(test.name, func(b *testing.B) {
			for b.Loop() {
				ok, _ := Compare(Tokens, expected, test.output, 1e-6)
				if ok != test.pass {
					b.Fatal(test.name)
				}
			}
		})
	}
}
