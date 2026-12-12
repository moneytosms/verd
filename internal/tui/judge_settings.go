package tui

import "slices"

// Register the compact window as a pair of ordinary preferences, not an
// account action. The only values the compact UI can edit are an enum and a
// boolean. Keep the existing terminal submission workflow as its own row.
func init() {
	i := slices.IndexFunc(settingDefs, func(d settingDef) bool { return d.key == "submit_mode" })
	if i < 0 {
		i = len(settingDefs)
	}
	rows := []settingDef{
		{"Submit", "submit_window", "Judge window", "Compact always requires manual review. If unavailable it opens your regular browser. Browser uses your Submit mode below.", "enum", true},
		{"Submit", "remember_submit_login", "Remember judge login", "Only for compact windows. Use the separate per-judge login shared with Verd Desktop. Off starts private and does not erase an existing login.", "bool", true},
	}
	settingDefs = slices.Insert(settingDefs, i, rows...)
}
