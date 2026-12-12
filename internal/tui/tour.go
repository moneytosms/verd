package tui

import (
	"fmt"
	"strings"

	tea "charm.land/bubbletea/v2"
	xansi "github.com/charmbracelet/x/ansi"
)

// The tour previews tabs on a copy. It never navigates, opens a file or
// replays an action on the underlying model. Position zero means closed.
var tourSteps = [...]struct {
	tab                           int
	setting, title, focus, detail string
}{
	{0, "", "Find a problem", "{problems.search} Search · {problems.filters} Filters · {problems.open} Open", "Search by name or ID. For a first solve, filter for unsolved problems rated 800."},
	{0, "", "Edit a solution", "{problem.edit} Edit · {problem.language} Language", "Open a problem, choose a language and edit the solution in your configured editor. Save your changes."},
	{0, "", "Understand a failure", "{problem.run_tests} Test · {problem.next_failure} Failure · {problem.diff} Diff", "Run local tests. Select a failed case and compare expected and actual output. Passing samples is not a submission."},
	{0, "", "Practice offline", "verd learn --lang python", "Run this in your shell. Fix the starter, then run all three samples. No judge account is needed."},
	{0, "", "Review a tricky case", "{common.palette} · Add solution to redo queue", "From a problem, queue a solution for later. In your shell, verd redo lists reviews. Use verd replay to find saved failures."},
	{1, "", "Find a live round", "{contests.chip_running} Running · {contests.open} Problems", "If the list is empty, press r to retry or o to open the round in your browser. Check registration and start time."},
	{4, "Judge window", "Review before submitting", "Judge window · compact", "With the bundled CLI, compact opens a private form by default. Verify the account, problem and language, then paste and submit yourself."},
	{2, "", "Share progress", "{stats.export} Export · f Format · t Theme", "Export a local SVG, PNG or PDF. Your profile and problem links are optional. Check them before sharing."},
	{4, "Pair browser", "Connect your tools", "Pair browser · :VerdOpen · :VerdTest", "Pair a running client for Solve in Verd. With the Neovim plugin you can paste a copied :VerdOpen command instead. No pairing required."},
	{4, "Restart tour", "Make Verd yours", "{settings.search} Search settings · {common.help} Help", "Choose an editor, theme and shortcuts. Search Settings for Restart tour to revisit these steps."},
}

func (m Model) startTour() Model {
	if m.sess != nil {
		m.Notice = "Finish the contest session before starting the tour."
		return m
	}
	m.tour = 1
	return m
}

func (m Model) tourKey(key string) Model {
	switch key {
	case "esc", "q", "ctrl+c", "s":
		m.tour = 0
	case "left", "h", "backspace", "shift+tab":
		m.tour = max(1, m.tour-1)
	case "right", "l", "enter", "space", " ", "tab":
		m.tour++
		if m.tour > len(tourSteps) {
			m.tour = 0
		}
	}
	return m
}

// Labels and hit testing share the same terminal-cell coordinates, including
// on narrow terminals and with borders disabled.
func (m Model) tourControls(w int) [3]string {
	next := "Next"
	if m.tour == len(tourSteps) {
		next = "Done"
	}
	if w < 39 {
		return [3]string{"[Back]", "[" + next + "]", "[Skip]"}
	}
	return [3]string{"[← Back]", "[Enter " + next + "]", "[Esc Skip]"}
}

func (m Model) tourBox() []string {
	st := m.styles()
	step := tourSteps[m.tour-1]
	w := min(66, max(8, m.width-2))
	controls := m.tourControls(w)
	title := fmt.Sprintf("Tour %d/%d · %s", m.tour, len(tourSteps), step.title)
	body := []string{}
	for _, s := range wrap(m.kx(step.focus), w-4) {
		body = append(body, st.Accent2.Render(s))
	}
	if m.height >= 14 {
		body = append(body, "")
	}
	body = append(body, wrap(step.detail, w-4)...)
	if m.height >= 14 {
		body = append(body, "")
	}
	body = body[:min(len(body), max(0, m.height-3))]
	body = append(body, st.Key.Render(controls[0])+" "+st.Accent.Render(controls[1])+" "+st.Key.Render(controls[2]))
	return box(title, body, "", w, len(body)+2, true, st, m.borderStyle())
}

func (m Model) tourClick(x, y int) Model {
	frame := m.tourBox()
	w := xansi.StringWidth(frame[0])
	top, left := max(0, (m.height-len(frame))/2), max(0, (m.width-w)/2)
	if y != top+len(frame)-2 {
		return m
	}
	pos := left + 2
	if m.borderStyle() == "none" {
		pos--
	}
	for i, label := range m.tourControls(w) {
		end := pos + xansi.StringWidth(label)
		if x >= pos && x < end {
			return m.tourKey([3]string{"left", "enter", "esc"}[i])
		}
		pos = end + 1
	}
	return m
}

// Show the actual catalog, contests, stats or settings beneath the callout.
// Keep only the active tab and relevant shortcuts bright. Suppress the
// underlying footer: its actions are deliberately inert until dismissal.
func (m Model) tourScreen() string {
	frame := m.tourBox()
	step := tourSteps[m.tour-1]
	m.tab = step.tab
	m.open, m.inner = nil, m.width
	lines := make([]string, max(1, m.height))
	if m.width >= 58 && m.height >= 12 {
		var b strings.Builder
		st := m.styles()
		if step.setting != "" {
			// The original selected value may be hidden behind a centered
			// overlay. Pin the actual target row above the coach instead.
			m.setQ = step.setting
			m = m.keepSettingVisible()
			for _, r := range m.settingLines(m.width - 4) {
				if r.idx == m.setSel {
					lines[2] = paintRow("▌"+r.text, m.width, st.Selected)
					break
				}
			}
		} else {
			m.statsScroll = 0
			m.tabView(&b)
			for i, line := range strings.Split(b.String(), "\n") {
				if i+2 >= m.height-1 {
					break
				}
				text := scrimText(xansi.Truncate(line, m.width, ""))
				lines[i+2] = st.Dim.Render(text)
				if i == 0 || strings.HasPrefix(text, "▌") {
					lines[i+2] = st.Accent.Render(text)
				}
			}
		}
		lines[0] = m.header(m.width)
		lines[1] = m.rule(m.width)
		lines[m.height-1] = m.hintBar("← back  → next  esc skip  Preview only", m.width)
	}
	lines = overlay(lines, frame, m.width, m.height)
	for i, line := range lines[:max(1, m.height)] {
		lines[i] = xansi.Truncate(line, max(1, m.width), "")
	}
	return strings.Join(lines[:max(1, m.height)], "\n")
}

// Capture input before user remaps and embedded editors. Let refreshes,
// resize and session events continue to reach their normal handlers.
func (m Model) tourInput(msg tea.Msg) (Model, bool) {
	switch k := msg.(type) {
	case tea.KeyPressMsg:
		return m.tourKey(k.String()), true
	case tea.MouseClickMsg:
		if k.Button == tea.MouseLeft {
			m = m.tourClick(k.X, k.Y)
		}
		return m, true
	case tea.KeyReleaseMsg, tea.PasteMsg, tea.MouseReleaseMsg, tea.MouseMotionMsg, tea.MouseWheelMsg:
		return m, true
	}
	return m, false
}
