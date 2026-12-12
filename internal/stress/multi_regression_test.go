package stress

import (
	"context"
	"os"
	"testing"
)

func TestMultiRetainsCrossCaseFailure(t *testing.T) {
	const brute = "for _ in range(int(input())): print(int(input()))\n"
	for _, tc := range []struct{ kind, solution string }{
		{Mismatch, "acc=0\nfor _ in range(int(input())):\n    acc+=int(input())\n    print(acc)\n"},
		{SolutionRE, "n=int(input())\nassert n==1\nprint(int(input()))\n"},
	} {
		s := setup(t, tc.solution, brute)
		if err := os.WriteFile(s.Gen.Path, []byte("import sys\nprint(sys.argv[1],end='')\n"), 0o644); err != nil {
			t.Fatal(err)
		}
		s.Multi, s.MaxIter, s.Jobs = 2, 2, 1
		r, _ := final(Run(context.Background(), s))
		if r.Kind != tc.kind || r.SeedLabel() != "seeds 1-2" || r.Input != "2\n1\n2\n" || r.Iterations != 2 {
			t.Fatalf("lost the original failing batch: %+v", r)
		}
		if tc.kind == Mismatch && (r.Got != "1\n3\n" || r.Want != "1\n2\n") {
			t.Fatalf("missing replay outputs: %+v", r)
		}
	}
}
