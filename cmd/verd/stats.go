package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"path/filepath"
	"slices"
	"time"

	"github.com/moneytosms/verd/internal/stats"
	"github.com/moneytosms/verd/internal/tui"
)

type savedCard struct {
	Path   string `json:"path"`
	Format string `json:"format"`
	Total  int    `json:"total"`
}

func statsCommand(out io.Writer, path string, args []string) error {
	if len(args) == 0 {
		return printStats(out, path)
	}
	result, err := exportStats(path, args)
	if slices.Contains(args, "--json") {
		r := apiResponse{Version: 1, OK: err == nil, Result: result}
		if err != nil {
			r.Result = nil
			r.Error = &apiError{Code: "export", Message: err.Error()}
		}
		if e := json.NewEncoder(out).Encode(r); e != nil {
			return e
		}
		if err != nil {
			return &exitError{2, ""}
		}
		return nil
	}
	if err != nil {
		return &exitError{2, err.Error()}
	}
	fmt.Fprintf(out, "Saved %d solved Problems to %q\n", result.Total, result.Path)
	return nil
}

// printStats draws the same charts as the TUI's Stats tab.
func printStats(out io.Writer, path string) error {
	cfg, err := loadConfig(path)
	if err != nil {
		return err
	}
	s, err := openStore()
	if err != nil {
		return err
	}
	defer s.Close()
	d, err := loadData(s, cfg.Handle)
	if err != nil {
		return err
	}
	for _, line := range tui.Progress(d, time.Now, 80) {
		fmt.Fprintln(out, line)
	}
	return nil
}

func exportStats(path string, args []string) (savedCard, error) {
	var o stats.CardOptions
	var dest string
	fs := flag.NewFlagSet("stats export", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	fs.StringVar(&dest, "output", "", "new file path")
	fs.StringVar(&o.Format, "format", "svg", "svg, png or pdf")
	fs.StringVar(&o.Theme, "theme", "current", "current, light or dark")
	fs.BoolVar(&o.IncludeProfile, "include-profile", false, "include the configured Codeforces handle")
	fs.BoolVar(&o.IncludeProblems, "include-problems", false, "include example problem links")
	fs.Bool("json", false, "print a JSON envelope")
	if len(args) == 0 || args[0] != "export" || fs.Parse(args[1:]) != nil || fs.NArg() != 0 || dest == "" {
		return savedCard{}, errors.New("usage: verd stats, or verd stats export --output PATH [--format svg|png|pdf] [--theme current|light|dark] [--include-profile] [--include-problems] [--json]")
	}
	cfg, err := loadConfig(path)
	if err != nil {
		return savedCard{}, err
	}
	dest, err = filepath.Abs(dest)
	if err != nil {
		return savedCard{}, err
	}
	s, err := openStore()
	if err != nil {
		return savedCard{}, err
	}
	defer s.Close()
	d, err := stats.Snapshot(context.Background(), s, cfg.Handle)
	if err != nil {
		return savedCard{}, err
	}
	o.CurrentDark = cfg.Background != "light"
	return savedCard{dest, o.Format, d.Total}, stats.Save(dest, d, o)
}
