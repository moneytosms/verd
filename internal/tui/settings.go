package tui

import (
	"fmt"
	"os/exec"
	"slices"
	"strconv"
	"strings"

	tea "charm.land/bubbletea/v2"
	"charm.land/lipgloss/v2"
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/theme"
)

// settingDef describes one editable config key.
type settingDef struct {
	group, key, label, desc string
	kind                    string // enum, bool or text
	live                    bool   // takes effect immediately; otherwise on the next start
}

var settingDefs = []settingDef{
	{"Appearance", "theme", "Theme", "Colors for the whole interface. Changes apply as you move through the list.", "enum", true},
	{"Appearance", "background", "Background", "auto follows your terminal; force dark or light if the colors look wrong.", "enum", true},
	{"Appearance", "border", "Borders", "Box frame style: rounded, square, heavy, double, ascii, or none.", "enum", true},
	{"Layout", "header", "Show header", "Toggle the tab bar and rule beneath it. Tab keys (1-5, tab) still work.", "bool", true},
	{"Layout", "footer", "Show footer", "Toggle the footer with key hints and status badges.", "bool", true},
	{"Layout", "tabs", "Tab order", "Visible tabs in order (comma-separated): problems,contests,stats,picker,settings. Settings cannot be hidden.", "text", true},
	{"General", "restart_tour", "Restart tour", "Explore navigation, testing, contests and progress. Your current work stays in place.", "tour", true},
	{"General", "handle", "Handle", "Your Codeforces handle: where solved marks, stats and Submissions come from.", "text", false},
	{"General", "workspace", "Workspace", "Where Solutions and tests live: <workspace>/<contest>/<index>/. A relative path is resolved against where verd starts; verd --here does that for one run.", "text", false},
	{"General", "resume", "Resume", "Start where you left off: tab, filter, sort, open contest and Problem.", "bool", true},
	{"General", "default_lang", "Default language", "Language for new Solutions. ask shows a picker the first time you open a Problem (per Problem). Switch per Problem with {problem.language}.", "enum", true},
	{"General", "language_profiles", "Language profiles", "Add or edit compilers, flags, templates and test limits. The next run uses the saved profile.", "profiles", true},
	{"Testing", "autotest", "Autotest", "Run the tests whenever you save the Solution.", "bool", true},
	{"Testing", "time_multiplier", "Time multiplier", "Scales every time limit for local runs. Use 2.0 on a slow machine.", "text", false},
	{"Testing", "float_eps", "Float tolerance", "Absolute and relative tolerance for the float Comparison Mode.", "text", false},
	{"Sources", "source_cf", "Codeforces", "Show Codeforces Problems in the list, the picker and search.", "bool", true},
	{"Sources", "source_cses", "CSES", "Show the CSES Problem Set (400 tasks, grouped by topic). Press {app.refresh} to load it after turning it on. Mark tasks solved with {problems.mark_solved}, or pull your solved list in with {problems.sync_cses} (after verd sync cses once).", "bool", true},
	{"Editor", "editor", "Editor", "Your editor command: nvim (default), vim, hx, nano, micro, emacs, code and so on. Any command works from config.toml. Only Neovim reuses its pane on the next e.", "enum", true},
	{"Editor", "split", "Editor split", "How the editor opens: auto (a tmux or herdr split, else embedded in verd), tmux, herdr, embedded (inside verd) or suspend.", "enum", false},
	{"Editor", "embed_ratio", "Embedded share", "Share of the window verd keeps when the editor is embedded (0.1 to 0.9).", "text", false},
	{"Editor", "embed_side", "Embedded side", "Which column the embedded editor takes: left or right. {editor.focus_left} / {editor.focus_right} move the keyboard to the left / right column.", "enum", true},
	{"Editor", "embed_zoom", "Start zoomed", "Start the editor zoomed (fullscreen) when it opens.", "bool", true},
	{"Editor", "embed_focus_key", "Focus key", "Hands the keyboard between verd and the embedded editor.", "text", false},
	{"Reading", "images", "Images", "Statement images drawn in the terminal. auto uses the Kitty protocol in kitty and Ghostty and colour blocks elsewhere (Alacritty, tmux, ...); blocks forces text graphics; off shows a link.", "enum", true},
	{"Reading", "reading_width", "Statement width", "Max width for statement text (0 = use the whole pane; 40-200 to cap it). Text is left-aligned inside the pane.", "text", true},
	{"Reading", "reading_margin", "Left margin", "Left margin in columns (0-8).", "text", true},
	{"Reading", "reading_spacing", "Paragraph spacing", "Blank lines between paragraphs: compact, normal or relaxed.", "enum", true},
	{"Reading", "reading_headings", "Section headings", "Style for Input/Output/Note headings: plain, bold, bar (marker and rule, the default) or underline (bold with a rule).", "enum", true},
	{"Reading", "reading_math", "Math rendering", "How TeX maths shows, styled as code so it stands out. unicode turns it into symbols (1 ≤ n ≤ 10⁹); latex shows the TeX source (\\le, 10^9). Search words: latex tex unicode formula equation symbols.", "enum", true},
	{"Reading", "reading_emphasis", "Emphasis", "Render italics and bold; off = plain text for emphasis.", "bool", true},
	{"Reading", "reading_split", "Split view width", "full uses the whole left pane for the statement; cap keeps it to 76 columns in the split view when Statement width is 0. Words: split width cap narrow column line length.", "enum", true},
	{"Reading", "reading_palette", "Reading palette", "Statement colours only: app (the theme's), paper, sepia, cool, night (dark), mono, contrast, or auto (night after Night starts at, day otherwise). Press P in a Problem to cycle. Words: paper sepia night dark light palette colour color theme reading.", "enum", true},
	{"Reading", "reading_night_from", "Night starts at", "Hour (0-23) when the auto palette switches to night; it goes back to day at 07:00. Words: night dark light hour time palette.", "text", true},
	{"Mouse", "mouse", "Mouse reporting", "Enable mouse support. Off allows terminal-native selection everywhere.", "bool", true},
	{"Mouse", "wheel_lines", "Wheel lines", "Lines scrolled per wheel notch (1-20).", "text", true},
	{"Mouse", "mouse_select", "Drag to select", "Enable drag-to-select-lines in the Problem view.", "bool", true},
	{"Keys", "keys", "Shortcuts", "Rebind every shortcut: enter opens the editor. Changes apply at once and are saved under [keys.*] in config.toml, e.g. [keys.problem] run_tests = \"ctrl+t\" (a list gives several keys). ctrl+c always quits.", "keys", true},
	{"Snippets", "snippets", "Template", "The starting text of a new Solution, one per language. ←/→ picks the language, enter edits its Template file. Available variables are listed below; saving the file applies to the next new Solution.", "snippets", true},
	{"Snippets", "snippet_edit", "Edit snippet", "Pick a snippet from the library and edit it in the editor. A built-in snippet gets an editable copy in the library folder that replaces it. tab in the picker changes language.", "snippetedit", true},
	{"Snippets", "snippet_add", "Add snippet", "Type a name in the picker and press enter: creates a new snippet for the language from a template and opens it. Names use letters, digits, _ and -.", "snippetadd", true},
	{"Snippets", "snippet_dir", "Snippet folder", "Open the snippet library folder in the editor: one file per snippet, per language. Delete a copy of a built-in to restore the original.", "snippetdir", true},
	{"Browser", "extension_port", "Extension port", "0 disables the browser companion. To enable it set 27184 (or any port from 1024 to 65535), restart verd, then select Pair browser.", "text", false},
	{"Browser", "pair_browser", "Pair browser", "Press enter twice to rotate and copy a private pairing key via OSC 52. Paste only into Verd's extension popup. This revokes the previous pairing.", "pair", true},
	{"General", "browser", "Browser", "Where submit pages and Problem links open: default (the system's) or an installed browser. Any command works from config.toml (\"chromium --new-window\").", "enum", false},
	{"Data", "clear_cache", "Clear cache", "Deletes everything fetched from Codeforces and CSES (Problems, contests, statements, Submissions, editorials) and refetches it. Use it when cached data looks stale or wrong. Solved marks, per-Problem state and the contest session stay. Solutions and tests in the workspace are not touched.", "action", true},
	{"Submit", "submit_mode", "Submit mode", "browser copies the Solution and opens the judge (safe). auto also has the paired browser companion fill the form and press Submit: run verd pair once. direct posts it from verd with your saved session: experimental, account risk. See docs/submit.md.", "enum", false},
}

// settingEdit is a text edit in the Settings tab. cred is non-zero while pasting a browser session
// for direct submit: 1 the cookie header (shown masked), 2 the user-agent.
type settingEdit struct {
	text   string
	cred   int
	cookie string
}

// snippetVars are the variables a Template can use (see workspace.TemplateVars).
var snippetVars = [][2]string{
	{"{{.Problem.ID}}", "CF 1900A / CSES1068"},
	{"{{.Problem.Name}}", "problem name"},
	{"{{.Problem.URL}}", "problem page"},
	{"{{.Contest}} {{.Index}}", "contest id and problem index"},
	{"{{.Handle}}", "your handle"},
	{"{{.Date}}", "2026-10-10"},
	{"{{.Time}}", "20:50"},
	{"{{.DateTime}}", "2026-10-10 20:50"},
	{"{{cursor}}", "where the editor cursor starts"},
}

// snippetLang is the language the Snippets setting is showing.
func (m Model) snippetLang() string {
	if m.snipLang != "" {
		return m.snipLang
	}
	return m.deps.DefaultLang
}

// options are the allowed values of an enum setting.
func (m Model) options(key string) []string {
	switch key {
	case "theme":
		names := theme.Names()
		out := []string{"terminal"}
		for _, n := range names {
			if n != "terminal" {
				out = append(out, n)
			}
		}
		return out
	case "default_lang":
		return append(slices.Clone(m.deps.Langs), "ask")
	case "editor":
		out := []string{"nvim", "vim", "hx", "nano", "micro", "emacs", "kak", "code", "subl", "zed"}
		if cur := m.setting("editor"); cur != "" && !slices.Contains(out, cur) {
			out = append(out, cur) // a custom command from config.toml stays selectable
		}
		return out
	case "browser":
		out := []string{"default"}
		for _, b := range []string{"firefox", "zen-browser", "librewolf", "chromium", "google-chrome-stable", "brave", "vivaldi", "microsoft-edge-stable", "qutebrowser"} {
			if _, err := exec.LookPath(b); err == nil {
				out = append(out, b)
			}
		}
		if cur := m.setting("browser"); cur != "" && !slices.Contains(out, cur) {
			out = append(out, cur)
		}
		return out
	}
	return config.Options(key)
}

func (m Model) setting(key string) string {
	if v, ok := m.cfgVals[key]; ok {
		return v
	}
	return ""
}

// apply saves a setting and applies it live where it can be.
func (m Model) apply(d settingDef, value string) Model {
	m.setNote = ""
	if m.deps.SaveSetting != nil {
		if err := m.deps.SaveSetting(d.key, value); err != nil {
			m.setNote = err.Error()
			return m
		}
	}
	if m.cfgVals == nil {
		m.cfgVals = map[string]string{}
	}
	m.cfgVals[d.key] = value
	m = m.applyLive(d.key, value)
	// source_cses special case
	if value == "true" && d.key == "source_cses" {
		m.setNote = m.kx("saved: press {app.refresh} on a list to load the CSES tasks")
		return m
	}
	if d.key == "submit_mode" && value == "direct" && m.deps.SaveCreds != nil && (m.deps.HasCreds == nil || !m.deps.HasCreds()) {
		m.setEdit = &settingEdit{cred: 1} // direct needs a saved session: ask for it now
		m.setNote = "paste your browser session (see docs/submit.md); esc skips"
		return m
	}
	if d.key == "submit_mode" && value == "auto" {
		m.setNote = "saved: pair your browser, turn on Auto-submit in its Verd popup, then restart verd"
		return m
	}
	if !d.live {
		m.setNote = "saved: applies the next time verd starts"
	} else {
		m.setNote = "saved"
	}
	return m
}

// applyLive applies the live effects of a config key change (for hot reload).
func (m Model) applyLive(key, value string) Model {
	switch key {
	case "theme":
		m.theme, _ = theme.Get(value)
	case "background":
		m.bgMode = value
		if value != "auto" {
			m.dark = value == "dark"
		}
	case "embed_side":
		m.deps.EmbedSide = value
		m.resizeEmbed()
	case "embed_zoom":
		m.deps.EmbedZoom = value == "true"
	case "autotest":
		m.deps.Autotest = value == "true"
	case "default_lang":
		m.deps.DefaultLang = value
	case "images":
		m = m.rerender()
		m.imgWant = true
	case "source_cf", "source_cses":
		if m.filter.Source != "" && !m.sourceOn(m.filter.Source) {
			m.filter.Source = ""
		}
		m.cursor, m.pickInit, m.pickExpr, m.pickPreset = 0, false, "", "" // the Picker redraws under the new sources
		m = m.refilter()
	case "reading_width", "reading_margin", "reading_spacing", "reading_headings", "reading_math", "reading_emphasis", "reading_split", "reading_palette", "reading_night_from":
		// Invalidate bodyW to force re-render with new reading preferences
		if m.detail != nil {
			m.bodyW = 0
		}
	}
	return m
}

// step moves an enum or bool setting by dir (+1/-1).
func (m Model) step(d settingDef, dir int) Model {
	switch d.kind {
	case "tour":
		return m.startTour()
	case "profiles":
		return m.openProfiles()
	case "keys":
		return m.openKeyEditor()
	case "snippets":
		langs := m.deps.Langs
		if len(langs) == 0 {
			return m
		}
		cur := m.snippetLang()
		i := slices.Index(langs, cur)
		m.snipLang = langs[((i+dir)%len(langs)+len(langs))%len(langs)]
		return m
	case "bool":
		return m.apply(d, strconv.FormatBool(m.setting(d.key) != "true"))
	case "enum":
		opts := m.options(d.key)
		if len(opts) == 0 {
			return m
		}
		i := 0
		for j, o := range opts {
			if o == m.setting(d.key) {
				i = j
			}
		}
		return m.apply(d, opts[(i+dir+len(opts))%len(opts)])
	}
	return m
}

func (m Model) updateSettings(msg tea.KeyPressMsg) (tea.Model, tea.Cmd) {
	if m.setEdit != nil && m.setEdit.cred > 0 {
		return m.updateCred(msg)
	}
	if m.setEdit != nil {
		return m.updateSettingEdit(msg, settingDefs[m.setSel])
	}
	if m.setFind { // typing into the filter
		return m.updateSettingFind(msg)
	}
	if m.setQ != "" && msg.String() == "esc" { // first esc clears the filter
		m.setQ = ""
		return m, nil
	}
	return m.updateSettingNav(msg, settingDefs[m.setSel])
}

// updateSettingEdit handles keys while a text setting is being edited.
func (m Model) updateSettingEdit(msg tea.KeyPressMsg, d settingDef) (tea.Model, tea.Cmd) {
	switch msg.String() {
	case "esc":
		m.setEdit = nil
	case "enter":
		text := strings.TrimSpace(m.setEdit.text)
		m.setEdit = nil
		return m.apply(d, text), nil
	case "backspace":
		if r := []rune(m.setEdit.text); len(r) > 0 {
			m.setEdit.text = string(r[:len(r)-1])
		}
	case "ctrl+u":
		m.setEdit.text = ""
	case "ctrl+c":
		return m, tea.Quit
	default:
		if msg.Text != "" {
			m.setEdit.text += clean(msg.Text)
		}
	}
	return m, nil
}

// updateSettingFind handles keys while typing into the settings filter.
func (m Model) updateSettingFind(msg tea.KeyPressMsg) (tea.Model, tea.Cmd) {
	switch msg.String() {
	case "esc":
		m.setFind, m.setQ = false, ""
	case "enter", "down":
		m.setFind = false
	case "backspace":
		if r := []rune(m.setQ); len(r) > 0 {
			m.setQ = string(r[:len(r)-1])
		}
	case "ctrl+u":
		m.setQ = ""
	case "ctrl+c":
		return m, tea.Quit
	default:
		if msg.Text != "" {
			m.setQ += clean(msg.Text)
		}
	}
	return m.keepSettingVisible(), nil
}

// updateSettingNav handles list movement and the keys that act on the selected setting.
func (m Model) updateSettingNav(msg tea.KeyPressMsg, d settingDef) (tea.Model, tea.Cmd) {
	vis := m.settingIdxs()
	pos := slices.Index(vis, m.setSel)
	switch msg.String() {
	case "j", "down", "k", "up", "g", "home", "G", "end":
		m.setNote = "" // a note belongs to the setting it was written for
	}
	switch msg.String() {
	case "/":
		m.setFind = true
	case "q", "ctrl+c":
		return m, tea.Quit
	case "j", "down", "k", "up", "g", "home", "G", "end":
		m.setSel = moveSetting(msg.String(), vis, pos, m.setSel)
	case "right", "l", " ", "space":
		m = m.step(d, 1)
	case "left", "h":
		m = m.step(d, -1)
	case "enter":
		return m.settingEnter(d)
	case "L":
		if d.key == "submit_mode" && m.deps.SaveCreds != nil {
			m.setEdit, m.setNote = &settingEdit{cred: 1}, "paste your browser session (see docs/submit.md); esc cancels"
		}
	case "e":
		if m.deps.EditConfig != nil {
			cmd, err := m.deps.EditConfig()
			return m.afterOpen(cmd, err, "config")
		}
	}
	return m, nil
}

// moveSetting returns the new selection for a movement key; vis is the visible list, pos the selection's index in it.
func moveSetting(key string, vis []int, pos, sel int) int {
	switch key {
	case "j", "down":
		if pos+1 < len(vis) {
			return vis[pos+1]
		}
	case "k", "up":
		if pos > 0 {
			return vis[pos-1]
		}
	case "g", "home":
		if len(vis) > 0 {
			return vis[0]
		}
	case "G", "end":
		if len(vis) > 0 {
			return vis[len(vis)-1]
		}
	}
	return sel
}

// settingEnter acts on the selected setting: run, edit, open or step.
func (m Model) settingEnter(d settingDef) (tea.Model, tea.Cmd) {
	switch {
	case d.kind == "pair":
		if m.deps.PairBrowser == nil {
			m.setNote = "Set extension port and restart verd"
			return m, nil
		}
		const confirm = "Enter again to rotate and copy key"
		if m.setNote != confirm {
			m.setNote = confirm
			return m, nil
		}
		key, err := m.deps.PairBrowser()
		if err != nil {
			m.setNote = "Could not save browser pairing"
			return m, nil
		}
		m.setNote = "saved: paste key into popup (OSC 52)"
		return m, tea.SetClipboard(key)
	case d.kind == "action":
		return m.clearCache()
	case d.kind == "snippets" && m.deps.EditTemplate != nil:
		cmd, err := m.deps.EditTemplate(m.snippetLang())
		return m.afterOpen(cmd, err, "template")
	case d.kind == "snippetedit":
		return m.openSnippets(m.snippetLang(), "edit"), nil
	case d.kind == "snippetadd":
		return m.openSnippets(m.snippetLang(), "add"), nil
	case d.kind == "snippetdir" && m.deps.OpenSnippets != nil:
		cmd, err := m.deps.OpenSnippets()
		return m.afterOpen(cmd, err, "snippets")
	case d.kind == "text":
		m.setEdit = &settingEdit{text: m.setting(d.key)}
		return m, nil
	}
	return m.step(d, 1), nil
}

const clearConfirm = "press enter again to clear the cache"

// clearCache asks once, then empties the cache and refetches it.
func (m Model) clearCache() (tea.Model, tea.Cmd) {
	if m.deps.ClearCache == nil {
		return m, nil
	}
	if m.setNote != clearConfirm {
		m.setNote = clearConfirm
		return m, nil
	}
	if err := m.deps.ClearCache(); err != nil {
		m.setNote = "clear failed: " + err.Error()
		return m, nil
	}
	m.setNote = "saved: cache cleared, refetching"
	if len(m.deps.Refresh) == 0 || m.syncing {
		return m, nil
	}
	m.syncing = true
	return m, m.refresh(0)
}

// onConfigChanged reloads the config file when it changes.
func (m Model) onConfigChanged() (tea.Model, tea.Cmd) {
	if m.deps.LoadConfig == nil {
		return m, nil
	}
	settings, keys, err := m.deps.LoadConfig()
	if err != nil {
		m.Notice = "config reload failed: " + err.Error()
		return m, nil
	}
	if m.deps.BindProfiles != nil {
		cfg, err := config.Load(m.deps.ProfilePath)
		if err != nil {
			m.Notice = "profile reload failed: " + err.Error()
			return m, nil
		}
		m = m.bindProfiles(cfg.Lang)
	}
	// Apply the new settings
	for key, value := range settings {
		if m.cfgVals[key] != value {
			m.cfgVals[key] = value
			m = m.applyLive(key, value)
		}
	}
	// Reload keys if they changed
	if !mapsEqual(m.deps.Keys, keys) {
		m.deps.Keys = keys
		km, err := newKeymap(keys)
		if err != nil {
			m.Notice = "keys: " + err.Error()
			return m, nil
		}
		m.km = km
	}
	m.Notice = "config reloaded"
	return m, nil
}

func mapsEqual(a, b map[string][]string) bool {
	if len(a) != len(b) {
		return false
	}
	for k, v := range a {
		if u, ok := b[k]; !ok || len(u) != len(v) {
			return false
		} else {
			for i, x := range v {
				if x != u[i] {
					return false
				}
			}
		}
	}
	return true
}

// settingIdxs are the settings that fuzzy-match the filter (all when it is empty), in list order.
// There is always at least one: with no match the filter shows the first setting.
func (m Model) settingIdxs() []int {
	var out []int
	for i, d := range settingDefs {
		hay := d.group + " " + d.label + " " + d.key + " " + d.desc
		ok := true
		for _, w := range strings.Fields(m.setQ) {
			if _, hit := fuzzyScore(w, hay); !hit {
				ok = false
			}
		}
		if ok {
			out = append(out, i)
		}
	}
	return out
}

// Prefer a literal label match while typing over a fuzzy hit in a long
// description. Otherwise preserve the current row while it's still visible.
func (m Model) keepSettingVisible() Model {
	vis := m.settingIdxs()
	if query := strings.ToLower(strings.TrimSpace(m.setQ)); query != "" {
		for _, i := range vis {
			if strings.Contains(strings.ToLower(settingDefs[i].label), query) {
				m.setSel = i
				return m
			}
		}
	}
	if len(vis) > 0 && !slices.Contains(vis, m.setSel) {
		m.setSel = vis[0]
	}
	return m
}

// settingLine is one row of the settings list; idx is -1 for a group heading.
type settingLine struct {
	text string
	idx  int
}

func (m Model) settingLines(w int) []settingLine {
	st := m.styles()
	var out []settingLine
	group := ""
	visible := m.settingIdxs()
	for i, d := range settingDefs {
		if !slices.Contains(visible, i) {
			continue
		}
		if d.group != group {
			group = d.group
			if len(out) > 0 {
				out = append(out, settingLine{"", -1})
			}
			out = append(out, settingLine{st.Accent2.Render(strings.ToUpper(group)), -1})
		}
		shown := m.settingValue(d, i, m.setting(d.key), st)
		if e := m.setEdit; e != nil && e.cred > 0 && i == m.setSel {
			shown = credValue(e, st)
		}
		label := fit(d.label, 18)
		note := ""
		if !d.live {
			note = st.Dim.Render(" ↻")
		}
		out = append(out, settingLine{"  " + label + shown + note, i})
	}
	return out
}

// settingValue renders the value column of a setting row; val is its current value.
func (m Model) settingValue(d settingDef, i int, val string, st theme.Styles) string {
	switch d.kind {
	case "profiles":
		return st.Dim.Render("enter to manage")
	case "keys":
		return st.Dim.Render(fmt.Sprintf("enter to edit (%d changed)", len(m.km.user)))
	case "snippets":
		return st.Dim.Render("‹ ") + st.Accent.Render(m.snippetLang()) + st.Dim.Render(" ›  enter to edit")
	case "action", "pair", "tour":
		return st.Dim.Render("enter to run")
	case "snippetedit", "snippetadd":
		return st.Dim.Render("enter to pick a snippet")
	case "snippetdir":
		return st.Dim.Render("enter to open")
	case "enum":
		return st.Dim.Render("‹ ") + st.Accent.Render(val) + st.Dim.Render(" ›")
	case "bool":
		if val == "true" {
			return st.Good.Render("● on")
		}
		return st.Dim.Render("○ off")
	}
	if m.setEdit != nil && i == m.setSel {
		return m.setEdit.text + st.Accent.Render("▏")
	}
	if val == "" {
		return st.Dim.Render("(not set)")
	}
	return val
}

// credValue renders the value column while a cookie or user-agent is being pasted.
func credValue(e *settingEdit, st theme.Styles) string {
	if e.cred == 1 {
		return st.Accent.Render("cookie ") + strings.Repeat("•", min(len([]rune(e.text)), 24)) + st.Accent.Render("▏")
	}
	return st.Accent.Render("user-agent ") + e.text + st.Accent.Render("▏")
}

func (m Model) viewSettings(b *strings.Builder) string {
	st := m.styles()
	h := m.paneHeight()
	w := m.contentWidth()
	lw := min(max(46, w*3/5), w-30)
	rw := w - lw - 1
	lines := m.settingLines(lw - 4)
	body := m.settingRows(lines, lw-4, h-2, st)
	title := "Settings"
	if m.setQ != "" || m.setFind {
		title += "  / " + m.setQ
		if m.setFind {
			title += "▏"
		}
		if len(lines) == 0 {
			body = append(body, st.Dim.Render(" no setting matches"))
		}
	}
	left := box(title, body, "", lw, h, true, st, m.borderStyle())
	right := box("About", m.settingInfo(settingDefs[m.setSel], rw, st), "", rw, h, false, st, m.borderStyle())
	for _, l := range joinCols(left, lw, right, " ") {
		b.WriteString(l + "\n")
	}
	return "{settings.down}/{settings.up} move  {settings.prev_value}/{settings.next_value} change  {settings.edit} edit  {settings.login} paste login (submit mode)  {settings.edit_config} open config.toml  {common.help} help  {settings.quit} quit"
}

// settingRows renders the inner-tall window of lines that holds the selection.
func (m Model) settingRows(lines []settingLine, w, inner int, st theme.Styles) []string {
	// keep the selected row in view
	selAt := 0
	for i, l := range lines {
		if l.idx == m.setSel {
			selAt = i
		}
	}
	start := max(0, min(selAt-inner/2, len(lines)-inner))
	var body []string
	for i := start; i < min(len(lines), start+inner); i++ {
		l := lines[i]
		if l.idx == m.setSel {
			body = append(body, paintRow(" "+l.text, w, st.Selected))
		} else {
			body = append(body, " "+l.text)
		}
	}
	return body
}

// settingInfo fills the About panel for the selected setting.
func (m Model) settingInfo(d settingDef, rw int, st theme.Styles) []string {
	var info []string
	info = append(info, st.Accent.Render(d.label), "")
	info = append(info, wrap(m.kx(d.desc), rw-4)...)
	info = append(info, "")
	if d.live {
		info = append(info, st.Good.Render("applies immediately"))
	} else {
		info = append(info, st.Warn.Render("applies the next time verd starts"))
	}
	info = append(info, settingKindHelp(d.kind, st)...)
	if d.key == "theme" {
		info = append(info, "", st.Accent2.Render("THEMES"))
		info = append(info, m.themeGallery(rw-4)...)
	}
	if m.setNote != "" {
		style := st.Good
		if !strings.HasPrefix(m.setNote, "saved") {
			style = st.Bad
		}
		info = append(info, "", style.Render(clean(m.setNote)))
	}
	if len(m.deps.LangSummary) > 0 && d.group != "Appearance" {
		info = append(info, "", st.Accent2.Render("LANGUAGES"), st.Dim.Render("edit in Language profiles"))
		for _, l := range m.deps.LangSummary {
			info = append(info, "  "+clean(l))
		}
	}
	return info
}

// settingKindHelp is the hint lines shown under the description, by setting kind.
func settingKindHelp(kind string, st theme.Styles) []string {
	switch kind {
	case "tour":
		return []string{st.Dim.Render("enter starts · esc skips")}
	case "profiles", "keys":
		return []string{st.Dim.Render("enter opens the editor")}
	case "snippets":
		out := []string{st.Dim.Render("←/→ language · enter edits its Template"), "", st.Accent2.Render("VARIABLES")}
		for _, v := range snippetVars {
			out = append(out, "  "+st.Accent.Render(v[0]), "    "+st.Dim.Render(v[1]))
		}
		return append(out, "", st.Dim.Render("Go text/template: {{if eq .Handle \"x\"}}…{{end}} works too"))
	case "action":
		return []string{st.Dim.Render("enter, then enter again to confirm")}
	case "snippetedit", "snippetadd", "snippetdir":
		return []string{st.Dim.Render("enter opens the editor · esc closes the picker")}
	case "enum", "bool":
		return []string{st.Dim.Render("←/→ or space change · saved on change")}
	}
	return []string{st.Dim.Render("enter edits · enter saves · esc cancels")}
}

// themeGallery lists every theme with its palette swatch, the current one marked.
func (m Model) themeGallery(w int) []string {
	st := m.styles()
	var out []string
	for _, n := range m.options("theme") {
		t, _ := theme.Get(n)
		p := t.Swatch(m.dark)
		var sw string
		for _, c := range []lipgloss.Style{
			lipgloss.NewStyle().Foreground(p.Accent), lipgloss.NewStyle().Foreground(p.Accent2),
			lipgloss.NewStyle().Foreground(p.Good), lipgloss.NewStyle().Foreground(p.Bad),
			lipgloss.NewStyle().Foreground(p.Warn), lipgloss.NewStyle().Foreground(p.Dim),
		} {
			sw += c.Render("██")
		}
		mark := "  "
		name := st.Dim.Render(fit(n, 14))
		if n == m.setting("theme") || (m.setting("theme") == "" && n == "terminal") {
			mark, name = st.Accent.Render("▸ "), st.Accent.Render(fit(n, 14))
		}
		out = append(out, mark+name+" "+sw)
	}
	return out
}

// wrap breaks text into lines of at most w columns at word boundaries.
func wrap(text string, w int) []string {
	var out []string
	cur := ""
	for _, word := range strings.Fields(text) {
		if cur != "" && len([]rune(cur))+1+len([]rune(word)) > w {
			out = append(out, cur)
			cur = ""
		}
		if cur != "" {
			cur += " "
		}
		cur += word
	}
	if cur != "" {
		out = append(out, cur)
	}
	return out
}

// updateCred collects the cookie header, then the user-agent, and saves them for direct submit.
func (m Model) updateCred(msg tea.KeyPressMsg) (tea.Model, tea.Cmd) {
	e := m.setEdit
	switch msg.String() {
	case "esc":
		m.setEdit, m.setNote = nil, "cancelled: direct submit needs a session (verd login, or L here)"
	case "enter":
		text := strings.TrimSpace(e.text)
		if text == "" {
			return m, nil
		}
		if e.cred == 1 {
			m.setEdit = &settingEdit{cred: 2, cookie: text}
			return m, nil
		}
		m.setEdit = nil
		where, err := m.deps.SaveCreds(e.cookie, text)
		if err != nil {
			m.setNote = "login: " + err.Error()
		} else {
			m.setNote = "saved session to " + where + "; direct applies the next time verd starts"
		}
	case "backspace":
		if r := []rune(e.text); len(r) > 0 {
			e.text = string(r[:len(r)-1])
		}
	case "ctrl+u":
		e.text = ""
	case "ctrl+c":
		return m, tea.Quit
	default:
		if msg.Text != "" {
			e.text += clean(msg.Text)
		}
	}
	return m, nil
}
