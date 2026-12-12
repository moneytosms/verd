package tui

import (
	"errors"
	"fmt"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/cf"
)

// BrowserOpen arrives only from a paired extension. Reply is buffered so
// closing a browser tab or abandoning its request cannot block the UI.
type BrowserOpen struct {
	Problem cf.Problem
	Reply   chan<- error
}

func (m Model) browserOpen(req BrowserOpen) (tea.Model, tea.Cmd) {
	p := req.Problem
	var err error
	switch {
	case !m.sourceOn(p.Source()):
		err = fmt.Errorf("%s is off in Settings", cf.SourceName(p.Source()))
	case m.sess != nil || m.run != nil && m.run.running || m.strs != nil && m.strs.running || m.editorOpen || m.input != nil || m.setEdit != nil || m.confirm || m.modalBox() != nil:
		err = errors.New("finish the active session, editor, dialog or run first")
	}
	if req.Reply != nil {
		req.Reply <- err
	}
	if err != nil {
		m.Notice = err.Error()
		return m, nil
	}
	for _, cached := range m.Problems {
		if cached.ContestID == p.ContestID && cached.Index == p.Index {
			cached.Gym, cached.Live = p.Gym, p.Live || cached.Live
			p = cached
			break
		}
	}
	m.tab = 0
	m.resume = nil
	return m.openProblem(p)
}
