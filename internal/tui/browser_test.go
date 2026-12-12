package tui

import (
	"testing"

	"github.com/moneytosms/verd/internal/cf"
)

func TestBrowserOpen(t *testing.T) {
	p := cf.Problem{ContestID: 1900, Index: "A", Name: "from cache"}
	m := New([]cf.Problem{p}, "", Deps{})
	reply := make(chan error, 1)
	next, cmd := m.Update(BrowserOpen{Problem: cf.Problem{ContestID: 1900, Index: "A", Live: true}, Reply: reply})
	m = next.(Model)
	if err := <-reply; err != nil || cmd == nil || m.open == nil || !m.open.Live || m.open.Name != "from cache" {
		t.Fatalf("wrong problem: %+v %v", m.open, err)
	}
	next, _ = m.Update(BrowserOpen{Problem: cf.Problem{ContestID: 1068, Index: "cses"}, Reply: reply})
	if <-reply == nil || next.(Model).open.Index != "A" {
		t.Fatal("opened disabled source")
	}
	m.cfgVals["source_cses"] = "true"
	next, cmd = m.Update(BrowserOpen{Problem: cf.Problem{ContestID: 1068, Index: "cses"}, Reply: reply})
	if <-reply != nil || cmd == nil || next.(Model).open.Code() != "CSES1068" {
		t.Fatal("uncached CSES problem not opened")
	}
}
