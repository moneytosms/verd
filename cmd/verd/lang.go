package main

import (
	"fmt"
	"io"
	"strings"

	"github.com/moneytosms/verd/internal/config"
)

func langCmd(out io.Writer, path string, args []string) error {
	if len(args) == 0 || args[0] == "list" || args[0] == "show" {
		cfg, err := config.Load(path)
		if err != nil {
			return err
		}
		if len(args) == 2 && args[0] == "show" {
			l, err := langOf(cfg, args[1])
			if err != nil {
				return err
			}
			vals := l.Fields()
			for _, k := range config.LangFields {
				fmt.Fprintf(out, "%s = %s\n", k, vals[k])
			}
			return nil
		}
		if len(args) > 1 || len(args) == 1 && args[0] == "show" {
			return fmt.Errorf("usage: verd lang list | show NAME")
		}
		for _, line := range langSummary(cfg) {
			fmt.Fprintln(out, line)
		}
		return nil
	}
	if len(args) < 2 || len(args) == 2 && args[0] == "edit" {
		return fmt.Errorf("usage: verd lang add|edit|rm NAME [--field value ...]")
	}
	op, name := args[0], args[1]
	fields := map[string]string{}
	for i := 2; i < len(args); i += 2 {
		if i+1 >= len(args) || !strings.HasPrefix(args[i], "--") {
			return fmt.Errorf("usage: verd lang %s %s --field value ...", op, name)
		}
		k := strings.ReplaceAll(strings.TrimPrefix(args[i], "--"), "-", "_")
		if _, ok := fields[k]; ok {
			return fmt.Errorf("duplicate field %s", k)
		}
		fields[k] = args[i+1]
	}
	if err := config.ChangeLang(path, op, name, fields); err != nil {
		return err
	}
	if op == "rm" {
		if _, ok := config.Default().Lang[name]; ok {
			fmt.Fprintln(out, "restored defaults for", name)
		} else {
			fmt.Fprintln(out, "removed profile", name)
		}
	} else {
		fmt.Fprintln(out, "saved profile", name)
	}
	return nil
}
