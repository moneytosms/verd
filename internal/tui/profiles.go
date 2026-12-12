package tui

import (
	"fmt"
	"maps"
	"slices"
	"strings"

	tea "charm.land/bubbletea/v2"
	"github.com/moneytosms/verd/internal/config"
)

// Editor state is a draft. Only s commits a validated profile.
type profileEditor struct {
	langs            map[string]config.Lang
	names            []string
	row, field       int
	op, name, note   string
	values, original map[string]string
	typing           bool
	text             []rune
	cursor           int
}

func (m Model) openProfiles() Model {
	c, err := config.Load(m.deps.ProfilePath)
	if err != nil || m.deps.ProfilePath == "" {
		m.setNote = "cannot load language profiles"
		if err != nil {
			m.setNote = err.Error()
		}
		return m
	}
	m.profiles = &profileEditor{langs: c.Lang, names: slices.Sorted(maps.Keys(c.Lang))}
	return m
}

func (p *profileEditor) begin(op, name string, l config.Lang) {
	p.op, p.name, p.note, p.field = op, name, "", 0
	p.values = l.Fields()
	p.original = maps.Clone(p.values)
}
func (p *profileEditor) edit(value string) {
	p.typing, p.text, p.note = true, []rune(value), ""
	p.cursor = len(p.text)
}
func (p *profileEditor) insert(s string) {
	p.text = slices.Insert(p.text, p.cursor, []rune(s)...)
	p.cursor += len([]rune(s))
}
func (p *profileEditor) input(msg tea.KeyPressMsg) {
	switch msg.String() {
	case "esc":
		p.typing = false
		if p.op == "name" {
			p.op = ""
		}
	case "enter":
		v := strings.TrimSpace(string(p.text))
		if p.op == "name" {
			if _, ok := p.langs[v]; ok || v == "" {
				p.note = "Choose a new language name"
				return
			}
			p.begin("add", v, config.LangPreset(v))
		} else {
			p.values[config.LangFields[p.field]] = v
		}
		p.typing = false
	case "left":
		p.cursor = max(0, p.cursor-1)
	case "right":
		p.cursor = min(len(p.text), p.cursor+1)
	case "home", "ctrl+a":
		p.cursor = 0
	case "end", "ctrl+e":
		p.cursor = len(p.text)
	case "ctrl+u":
		p.text = nil
		p.cursor = 0
	case "backspace":
		if p.cursor > 0 {
			p.text = slices.Delete(p.text, p.cursor-1, p.cursor)
			p.cursor--
		}
	case "delete":
		if p.cursor < len(p.text) {
			p.text = slices.Delete(p.text, p.cursor, p.cursor+1)
		}
	default:
		if msg.Text != "" {
			p.insert(clean(msg.Text))
		}
	}
}

func (m Model) updateProfiles(msg tea.KeyPressMsg) (tea.Model, tea.Cmd) {
	p, key := m.profiles, msg.String()
	if key == "ctrl+c" {
		return m, tea.Quit
	}
	if p.typing {
		p.input(msg)
		return m, nil
	}
	p.note = ""
	switch p.op {
	case "":
		switch key {
		case "esc", "q":
			m.profiles = nil
		case "up", "k":
			p.row = max(0, p.row-1)
		case "down", "j":
			p.row = min(len(p.names)-1, p.row+1)
		case "a":
			p.op = "name"
			p.edit("")
		case "d":
			p.name, p.op = p.names[p.row], "rm"
		case "enter", "e":
			name := p.names[p.row]
			p.begin("edit", name, p.langs[name])
		}
	case "rm":
		if key == "y" {
			return m.saveProfile(), nil
		}
		p.op = ""
	default:
		switch key {
		case "up", "k":
			p.field = max(0, p.field-1)
		case "down", "j", "tab":
			p.field = (p.field + 1) % len(config.LangFields)
		case "enter", "e":
			p.edit(p.values[config.LangFields[p.field]])
		case "s", "ctrl+s":
			return m.saveProfile(), nil
		case "esc", "q":
			p.op = ""
		}
	}
	return m, nil
}

func (m Model) saveProfile() Model {
	p := m.profiles
	updates := map[string]string{}
	if p.op != "rm" {
		for k, v := range p.values {
			if p.op == "add" || p.original[k] != v {
				updates[k] = v
			}
		}
		if len(updates) == 0 {
			p.op = ""
			p.note = "No changes"
			return m
		}
	}
	if err := config.ChangeLang(m.deps.ProfilePath, p.op, p.name, updates); err != nil {
		if p.op == "rm" {
			p.op = ""
		}
		p.note = err.Error()
		return m
	}
	m = m.openProfiles()
	if m.profiles != nil {
		m = m.bindProfiles(m.profiles.langs)
		m.profiles.row = max(0, slices.Index(m.profiles.names, p.name))
		m.profiles.note = "Saved. The next run uses these settings."
	}
	return m
}

func (m Model) bindProfiles(langs map[string]config.Lang) Model {
	if m.deps.BindProfiles != nil {
		m.deps.BindProfiles(&m.deps, langs)
	}
	if !slices.Contains(m.deps.Langs, m.snipLang) {
		m.snipLang = ""
	}
	return m
}

func (m Model) profilesBox() []string {
	p, st := m.profiles, m.styles()
	w, h := m.modalSize(100, 23)
	title, hint := "Language profiles", "j/k move  enter edit  a add  d remove/reset  esc close"
	var rows []string
	at := p.row
	note := p.note
	switch p.op {
	case "name":
		title = "New language"
		rows = []string{"Name: " + p.inputLine(w-12), "Presets: go, rust, java, javascript. Or enter a custom name."}
		hint = "enter continue  esc cancel"
	case "rm":
		title = "Remove " + clean(p.name) + "?"
		if _, ok := config.Default().Lang[p.name]; ok {
			title = "Reset " + clean(p.name) + " to built-in defaults?"
		}
		rows = []string{"Solution and template files stay on disk."}
		hint = "y confirm  any other key cancel"
	case "":
		for _, n := range p.names {
			l := p.langs[n]
			cmd := l.Compile
			if len(cmd) == 0 {
				cmd = l.Run
			}
			rows = append(rows, fmt.Sprintf("%-16s  %-10s %s", clean(n), "."+clean(l.Ext), clean(strings.Join(cmd, " "))))
		}
	default:
		title = "Language: " + clean(p.name)
		hint = "j/k move  enter edit  s save  esc cancel"
		at = p.field
		for i, k := range config.LangFields {
			v := clean(p.values[k])
			if i == at && p.typing {
				hint = "←/→ move  ctrl+u clear  enter accept  esc cancel"
				v = p.inputLine(w - 27)
			}
			rows = append(rows, fmt.Sprintf("%-19s %s", k, v))
		}
		if note == "" {
			switch config.LangFields[at] {
			case "debug_compile":
				note = "Optional WA/RE rebuild. Full command with {src} and {bin}. Blank uses automatic detection."
			case "compile", "run":
				note = "Command or JSON array. Use {src}, {bin}, {dir}, {include}. Leave compile blank for interpreters."
			case "ext":
				note = "File extension without the dot."
			case "template":
				note = "Path to an existing template file. Blank uses the normal template."
			case "cf_compiler_id":
				note = "Codeforces compiler ID for direct submit. Set it only if known."
			default:
				note = "Zero inherits the default."
			}
		}
	}
	info := wrap(clean(note), w-6)
	info = info[:min(len(info), max(1, h-4))]
	room := max(1, h-2-len(info))
	start := max(0, min(at-room/2, len(rows)-room))
	var body []string
	for i := start; i < min(start+room, len(rows)); i++ {
		line := fit(rows[i], w-5)
		if i == at && p.op != "name" && p.op != "rm" {
			line = paintRow(line, w-5, st.Selected)
		}
		body = append(body, " "+line)
	}
	for _, line := range info {
		body = append(body, st.Warn.Render(line))
	}
	return box(title, body, hint, w, min(h, len(body)+2), true, st, m.borderStyle())
}

func (p *profileEditor) inputLine(width int) string {
	start := max(0, p.cursor-max(1, width-2))
	return clean(string(p.text[start:p.cursor])) + "▏" + clean(string(p.text[p.cursor:]))
}
