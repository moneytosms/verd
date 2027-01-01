package main

import (
	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/workspace"
)

type apiSnippet struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Code        string `json:"code"`
}

type apiSnippetsResult struct {
	Lang     string       `json:"lang"`
	Snippets []apiSnippet `json:"snippets"`
}

// apiSnippets lists the library for one language, built-in and the user's own.
func apiSnippets(cfg config.Config, args []string) (apiSnippetsResult, error) {
	if len(args) != 1 {
		return apiSnippetsResult{}, usageError("expected a language")
	}
	l, err := langOf(cfg, args[0])
	if err != nil {
		return apiSnippetsResult{}, usageError(err.Error())
	}
	r := apiSnippetsResult{args[0], []apiSnippet{}}
	for _, s := range workspace.ListSnippets(cfg.SnippetsPath(), args[0], l) {
		r.Snippets = append(r.Snippets, apiSnippet{s.Name, s.Desc, s.Code})
	}
	return r, nil
}
