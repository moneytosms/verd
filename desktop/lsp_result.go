package main

import (
	"encoding/json"
	"net/url"
	"path/filepath"
	"strings"
	"unicode/utf8"
)

func shorten(s string, n int) string {
	if len(s) <= n {
		return s
	}
	for n > 0 && !utf8.RuneStart(s[n]) {
		n--
	}
	return s[:n]
}

func docText(v any) string {
	switch t := v.(type) {
	case string:
		return shorten(t, 4096)
	case payload:
		val, _ := t["value"].(string)
		return shorten(val, 4096)
	case []any:
		var parts []string
		for _, item := range t[:min(5, len(t))] {
			if value, ok := item.(payload); ok {
				item = value["value"]
			}
			if text, ok := item.(string); ok {
				parts = append(parts, shorten(text, 4096))
			}
		}
		return shorten(strings.Join(parts, "\n\n"), 4096)
	}
	return ""
}

// Explicitly discard commands, edits, links, rich markup and foreign paths.
// Only same-document targets can move the cursor.
func formatResult(method string, raw json.RawMessage, uri string) payload {
	var data any
	if json.Unmarshal(raw, &data) != nil {
		return payload{}
	}
	obj, _ := data.(payload)
	switch method {
	case "completion":
		items, ok := data.([]any)
		if !ok {
			items, _ = obj["items"].([]any)
		}
		options := []payload{}
		for _, it := range items[:min(len(items), 100)] {
			item, _ := it.(payload)
			label, _ := item["label"].(string)
			insert, _ := item["insertText"].(string)
			if insert == "" {
				edit, _ := item["textEdit"].(payload)
				insert, _ = edit["newText"].(string)
			}
			if insert == "" {
				insert = strings.TrimSpace(label)
			}
			if label == "" || len(label) > 256 || len(insert) > 256 || strings.ContainsAny(insert, "\r\n\x00") || item["insertTextFormat"] == float64(2) {
				continue
			}
			options = append(options, payload{"label": strings.TrimSpace(label), "apply": insert, "detail": shorten(docText(item["detail"]), 180), "info": shorten(docText(item["documentation"]), 1024)})
			if len(options) >= 48 {
				break
			}
		}
		return payload{"options": options}
	case "hover":
		return payload{"text": docText(obj["contents"])}
	case "signatureHelp":
		signatures, _ := obj["signatures"].([]any)
		if len(signatures) == 0 {
			return payload{}
		}
		active, _ := obj["activeSignature"].(float64)
		if active < 0 || active >= float64(len(signatures)) {
			active = 0
		}
		sig, _ := signatures[int(active)].(payload)
		parameter, ok := sig["activeParameter"].(float64)
		if !ok {
			parameter, _ = obj["activeParameter"].(float64)
		}
		text := docText(sig["label"])
		if docs := docText(sig["documentation"]); docs != "" {
			text += "\n" + docs
		}
		p, _ := sig["parameters"].([]any)
		if parameter >= 0 && parameter < float64(len(p)) {
			item, _ := p[int(parameter)].(payload)
			if name := docText(item["label"]); name != "" {
				text += "\nParameter: " + name
			}
			if doc := docText(item["documentation"]); doc != "" {
				text += "\n" + doc
			}
		}
		return payload{"text": shorten(text, 4096)}
	case "definition":
		if list, ok := data.([]any); ok && len(list) > 0 {
			obj, _ = list[0].(payload)
		}
		target, _ := obj["uri"].(string)
		area, _ := obj["range"].(payload)
		if target == "" {
			target, _ = obj["targetUri"].(string)
			area, _ = obj["targetSelectionRange"].(payload)
		}
		position, _ := area["start"].(payload)
		row, ok1 := position["line"].(float64)
		col, ok2 := position["character"].(float64)
		u, err := url.Parse(target)
		if err != nil || u.Scheme != "file" || u.Host != "" || !ok1 || !ok2 || row < 0 || row > 1e7 || col < 0 || col > 1e7 {
			return payload{}
		}
		return payload{"name": shorten(filepath.Base(u.Path), 160), "local": target == uri, "line": int(row), "column": int(col)}
	}
	return payload{}
}
