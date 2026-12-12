package stats

import (
	"bytes"
	"context"
	"encoding/xml"
	"fmt"
	"image/png"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/store"
)

func sample(t testing.TB) Dashboard {
	t.Helper()
	s, err := store.Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	blank, err := Snapshot(context.Background(), s, "")
	if err != nil || blank.Total != 0 || len(blank.Problems) != 0 || len(blank.Ratings) != 5 {
		t.Fatalf("fresh: %+v %v", blank, err)
	}
	p := cf.Problem{ContestID: 42, Index: "A", Name: "Unlisted & uncommon", Rating: 1350}
	unsolved := cf.Problem{ContestID: 32, Index: "C", Name: "Not mine", SolvedCount: 500000}
	if err := s.SaveProblemset([]cf.Problem{p, unsolved}, time.Now()); err != nil {
		t.Fatal(err)
	}
	submission := func(id int64, problem cf.Problem, verdict string) cf.Submission {
		sub := cf.Submission{ID: id, Verdict: verdict}
		sub.Problem.ContestID = problem.ContestID
		sub.Problem.Index = problem.Index
		return sub
	}
	if err := s.SaveSubmissions([]cf.Submission{
		submission(1, p, "OK"), submission(2, p, "OK"), submission(3, unsolved, "TESTING"), submission(4, unsolved, "WRONG_ANSWER"),
		submission(5, cf.Problem{ContestID: 52, Index: "A1"}, "OK"),
		submission(6, cf.Problem{ContestID: 0, Index: "First"}, "OK"),
	}); err != nil {
		t.Fatal(err)
	}
	if _, err := s.MarkSolved("cses", []int{42, 42, 43, 44, 45, 46, 47}); err != nil {
		t.Fatal(err)
	}
	if err := s.SetMark(42, "cses", true); err != nil {
		t.Fatal(err)
	}
	d, err := Snapshot(context.Background(), s, "abc.123")
	if err != nil {
		t.Fatal(err)
	}
	return d
}

func TestDashboardCounts(t *testing.T) {
	d := sample(t)
	if d.Total != 8 || d.Codeforces != 2 || d.CSES != 6 || len(d.Problems) != 6 || d.Problems[1].Source != "cses" || d.Ratings[1].Count != 1 || d.Ratings[4].Count != 1 {
		t.Fatalf("wrong dashboard: %+v", d)
	}
	if d.Problems[2].ID != "42A" || d.Problems[2].Name != "Unlisted & uncommon" {
		t.Fatalf("example: %+v", d.Problems)
	}
}

func TestCardPrivacyAndFormat(t *testing.T) {
	d := sample(t)
	for _, format := range []string{"svg", "png", "pdf"} {
		o := CardOptions{Format: format, Theme: "dark"}
		body, err := Render(d, o)
		if err != nil {
			t.Fatal(err)
		}
		redacted := d
		redacted.Handle, redacted.Problems = "", nil
		clean, _ := Render(redacted, o)
		if !bytes.Equal(body, clean) {
			t.Fatalf("%s leaked private data", format)
		}
		o.IncludeProfile, o.IncludeProblems = true, true
		body, err = Render(d, o)
		if err != nil || bytes.Equal(body, clean) {
			t.Fatalf("%s: no optional content, err %v", format, err)
		}
		switch format {
		case "svg":
			if err := xml.Unmarshal(body, new(any)); err != nil {
				t.Fatal(err)
			}
			if bytes.Count(body, []byte("<a href=")) != 7 || !bytes.Contains(body, []byte("https://codeforces.com/profile/abc.123")) {
				t.Fatal("expected profile and six links")
			}
		case "png":
			p, err := png.Decode(bytes.NewReader(body))
			if err != nil || p.Bounds().Dx() != 1200 || p.Bounds().Dy() != 700 {
				t.Fatal("PNG incorrect")
			}
		case "pdf":
			if !bytes.HasPrefix(body, []byte("%PDF-1.4")) || bytes.Count(body, []byte("/Subtype /Link")) != 7 {
				t.Fatal("PDF annotations")
			}
			var offset int
			n, err := fmt.Sscanf(strings.Split(string(body), "startxref\n")[1], "%d", &offset)
			if err != nil || n != 1 || !bytes.HasPrefix(body[offset:], []byte("xref")) {
				t.Fatal("broken PDF cross-reference")
			}
		}
		o.Theme = "current"
		light, _ := Render(d, o)
		if bytes.Equal(body, light) {
			t.Fatal("theme ignored")
		}
		o.CurrentDark = true
		current, _ := Render(d, o)
		if !bytes.Equal(body, current) {
			t.Fatal("current dark mismatch")
		}
	}
}

func TestCardEscapingAndNoOverwrite(t *testing.T) {
	o := CardOptions{Format: "svg", Theme: "light", IncludeProfile: true, IncludeProblems: true}
	d := Dashboard{Ratings: []Bucket{{Label: "<script>&"}}, Handle: `"><script>&`, Problems: []Example{{URL: "https://other.invalid/"}, {URL: "javascript:alert(1)"}}}
	b, err := Render(d, o)
	if err != nil || bytes.Contains(b, []byte("<script>")) || !bytes.Contains(b, []byte("&lt;script&gt;")) || bytes.Contains(b, []byte("href=")) {
		t.Fatalf("unsafe SVG %s", b)
	}
	path := filepath.Join(t.TempDir(), "result.svg")
	if err := Save(path, d, o); err != nil {
		t.Fatal(err)
	}
	if err := Save(path, Dashboard{}, o); err == nil {
		t.Fatal("overwrote existing file")
	}
	got, err := os.ReadFile(path)
	if err != nil || !bytes.Equal(got, b) {
		t.Fatal("existing file changed")
	}
	if st, err := os.Stat(path); err != nil || st.Mode().Perm()&077 != 0 {
		t.Fatalf("file permissions: %v %v", st, err)
	}
	if err := os.Symlink(path, path+".svg"); err != nil {
		t.Fatal(err)
	}
	if Save(path+".svg", d, o) == nil || Save(path+".png", d, o) == nil {
		t.Fatal("symlink or mismatched extension accepted")
	}
	o.Format = "zip"
	if _, err := Render(d, o); err == nil {
		t.Fatal("bad format accepted")
	}
	o.Theme = "rainbow"
	if _, err := Render(d, o); err == nil {
		t.Fatal("bad theme accepted")
	}
}

func BenchmarkCard(b *testing.B) {
	d := sample(b)
	for _, f := range []string{"svg", "pdf", "png"} {
		b.Run(f, func(b *testing.B) {
			for b.Loop() {
				if _, err := Render(d, CardOptions{Format: f, Theme: "dark", IncludeProblems: true, IncludeProfile: true}); err != nil {
					b.Fatal(err)
				}
			}
		})
	}
}
