package main

import (
	"fmt"
	"io"

	"github.com/moneytosms/verd/internal/config"
	"github.com/moneytosms/verd/internal/theme"
	"github.com/moneytosms/verd/internal/tui"
)

// completionsCmd handles `verd completions bash|zsh|fish` and the hidden `verd __complete <what>`.
func completionsCmd(out io.Writer, args []string) error {
	if len(args) == 0 {
		return fmt.Errorf("usage: verd completions bash|zsh|fish")
	}

	shell := args[0]
	if shell == "bash" {
		fmt.Fprint(out, bashCompletionScript)
		return nil
	}
	if shell == "zsh" {
		fmt.Fprint(out, zshCompletionScript)
		return nil
	}
	if shell == "fish" {
		fmt.Fprint(out, fishCompletionScript)
		return nil
	}
	return fmt.Errorf("unknown shell %q (bash, zsh, fish)", shell)
}

// completeCmd handles `verd __complete config-keys|key-actions|themes`.
func completeCmd(out io.Writer, what string) error {
	switch what {
	case "config-keys":
		for _, k := range config.SettableKeys() {
			fmt.Fprintln(out, k)
		}
	case "key-actions":
		for _, k := range tui.KeyActions(nil) {
			fmt.Fprintln(out, k.Context+"."+k.Action)
		}
	case "themes":
		for _, n := range theme.Names() {
			fmt.Fprintln(out, n)
		}
	default:
		return fmt.Errorf("unknown completion type %q (config-keys, key-actions, themes)", what)
	}
	return nil
}

// Bash completion script: calls __complete for dynamic options.
const bashCompletionScript = `# verd completion for bash
# Install: eval "$(verd completions bash)"
# Or append to ~/.bashrc: complete -o nosort -C 'verd __complete_bash' verd

_verd_complete() {
    local cur prev words cword
    cur="${COMP_WORDS[COMP_CWORD]}"
    prev="${COMP_WORDS[COMP_CWORD-1]}"
    words=("${COMP_WORDS[@]}")
    cword=$COMP_CWORD

    case "${words[1]}" in
        api|contest|redo|replay|round|stats)
            if [[ "$cword" -eq 2 ]]; then
                case "${words[1]}" in
                    contest) COMPREPLY=($(compgen -W "status list start end" -- "$cur")) ;;
                    round) COMPREPLY=($(compgen -W "status start pass end" -- "$cur")) ;;
                    stats) COMPREPLY=($(compgen -W "export" -- "$cur")) ;;
                    api) COMPREPLY=($(compgen -W "list problem edit read save test doctor stats contests contest round" -- "$cur")) ;;
                    redo) COMPREPLY=($(compgen -W "list add later done export" -- "$cur")) ;;
                    replay) COMPREPLY=($(compgen -W "list show run forget" -- "$cur")) ;;
                esac
            fi
            ;;
        lang)
            if [[ "$cword" -eq 2 ]]; then
                COMPREPLY=($(compgen -W "list show add edit rm" -- "$cur"))
            elif [[ "$cword" -eq 3 && "${words[2]}" == add ]]; then
                COMPREPLY=($(compgen -W "rust go java javascript" -- "$cur"))
            fi
            ;;
        config)
            if [[ "$cword" -eq 2 ]]; then
                echo -e "path\nkeys\nget\nset"
            elif [[ "$cword" -eq 3 && "${words[2]}" == "set" ]]; then
                verd __complete config-keys
            fi
            ;;
        keys)
            if [[ "$cword" -eq 2 ]]; then
                echo -e "--json\nlist\ncontexts\ncheck\nset\nreset"
            elif [[ "$cword" -eq 3 && "${words[2]}" == "set" ]]; then
                verd __complete key-actions
            fi
            ;;
        themes)
            if [[ "$cword" -eq 2 ]]; then
                echo -e "list\nshow"
            elif [[ "$cword" -eq 3 && "${words[2]}" == "show" ]]; then
                verd __complete themes
            fi
            ;;
        *)
            if [[ "$cword" -eq 1 ]]; then
                COMPREPLY=($(compgen -W "init setup learn redo replay contest round api stats lang open pair config test stress snippet editorial help submit update uninstall daily sync login logout keys themes doctor completions schema version" -- "$cur"))
            fi
            ;;
    esac
}

complete -o nosort -F _verd_complete verd
`

// Zsh completion script.
const zshCompletionScript = `#compdef verd

_verd() {
    local state
    _arguments \
        '1: :->cmd' \
        '2: :->subcmd' \
        '3: :->arg'

    case "$state" in
        cmd)
            local commands=(
                "init:write config and Templates"
                "setup:guided setup"
                "stats:show progress or export a card"
                "contest:take a contest, virtual or live"
                "round:timed round of problems"
                "api:query from an editor"
                "replay:rerun a saved failure"
                "redo:schedule another attempt"
                "learn:try a first problem offline"
                "lang:manage language profiles"
                "config:print or change config"
                "test:run tests"
                "stress:stress test"
                "snippet:print or copy a snippet"
                "editorial:read an editorial"
                "help:show help for a command"
                "submit:submit solution"
                "update:update verd"
                "uninstall:remove verd"
                "schema:config schema"
                "open:open a problem URL"
                "pair:connect the browser companion"
                "daily:daily pick"
                "sync:sync solved marks"
                "login:save browser session"
                "logout:delete browser session"
                "keys:list or rebind shortcuts"
                "themes:list or show themes"
                "doctor:diagnostics"
                "completions:shell completion"
                "version:print version"
            )
            _describe 'command' commands
            ;;
        subcmd)
            case "${words[2]}" in
                redo)
                    local subcmds=(list add later done export)
                    _describe "operation" subcmds
                    ;;
                replay)
                    local subcmds=(list show run forget)
                    _describe "operation" subcmds
                    ;;
                contest)
                    local subcmds=(status list start end)
                    _describe "operation" subcmds
                    ;;
                round)
                    local subcmds=(status start pass end)
                    _describe "operation" subcmds
                    ;;
                stats)
                    local subcmds=(export)
                    _describe "operation" subcmds
                    ;;
                api)
                    local subcmds=(list problem edit read save test doctor stats contests contest round)
                    _describe "operation" subcmds
                    ;;
                lang)
                    local subcmds=(list show add edit rm)
                    _describe 'language subcommand' subcmds
                    ;;
                config)
                    local subcmds=(
                        "path:config file path"
                        "keys:settable keys"
                        "get:read one key"
                        "set:change one key"
                    )
                    _describe 'config subcommand' subcmds
                    ;;
                keys)
                    local subcmds=(
                        "list:list shortcuts"
                        "contexts:list contexts"
                        "check:validate config"
                        "set:rebind shortcut"
                        "reset:reset to default"
                    )
                    _describe 'keys subcommand' subcmds
                    ;;
                themes)
                    local subcmds=(
                        "list:list themes"
                        "show:show theme config"
                    )
                    _describe 'themes subcommand' subcmds
                    ;;
                completions)
                    local subcmds=(
                        "bash:bash completion"
                        "zsh:zsh completion"
                        "fish:fish completion"
                    )
                    _describe 'shell' subcmds
                    ;;
            esac
            ;;
        arg)
            case "${words[2]}" in
                config)
                    if [[ "${words[3]}" == "set" ]]; then
                        compadd $(verd __complete config-keys)
                    fi
                    ;;
                keys)
                    if [[ "${words[3]}" == "set" ]]; then
                        compadd $(verd __complete key-actions)
                    fi
                    ;;
                themes)
                    if [[ "${words[3]}" == "show" ]]; then
                        compadd $(verd __complete themes)
                    fi
                    ;;
            esac
            ;;
    esac
}

_verd
`

// Fish completion script.
const fishCompletionScript = `# verd completion for fish
# Install: verd completions fish | source

complete -c verd -n "__fish_seen_subcommand_from" -f
complete -c verd -n "__fish_use_subcommand_only" -f

# Main commands
complete -c verd -n "__fish_use_subcommand_only" -a "stats" -d "show progress or export a card"
complete -c verd -n "__fish_seen_subcommand_from stats" -a "export"
complete -c verd -n "__fish_seen_subcommand_from api" -a "list problem edit read save test doctor stats contests contest round"
complete -c verd -n "__fish_use_subcommand_only" -a "contest" -d "take a contest, virtual or live"
complete -c verd -n "__fish_seen_subcommand_from contest" -a "status list start end"
complete -c verd -n "__fish_use_subcommand_only" -a "round" -d "timed round of problems"
complete -c verd -n "__fish_seen_subcommand_from round" -a "status start pass end"
complete -c verd -n "__fish_use_subcommand_only" -a "api" -d "query from an editor"
complete -c verd -n "__fish_seen_subcommand_from replay" -a "list show run forget"
complete -c verd -n "__fish_use_subcommand_only" -a "replay" -d "rerun a saved failure"
complete -c verd -n "__fish_seen_subcommand_from redo" -a "list add later done export"
complete -c verd -n "__fish_use_subcommand_only" -a "redo" -d "schedule another attempt"
complete -c verd -n "__fish_use_subcommand_only" -a "learn" -d "try a first problem offline"
complete -c verd -n "__fish_use_subcommand_only" -a "init" -d "write config and Templates"
complete -c verd -n "__fish_use_subcommand_only" -a "setup" -d "guided setup"
complete -c verd -n "__fish_use_subcommand_only" -a "config" -d "print or change config"
complete -c verd -n "__fish_use_subcommand_only" -a "test" -d "run tests"
complete -c verd -n "__fish_use_subcommand_only" -a "stress" -d "stress test"
complete -c verd -n "__fish_use_subcommand_only" -a "snippet" -d "print or copy a snippet"
complete -c verd -n "__fish_use_subcommand_only" -a "editorial" -d "read an editorial"
complete -c verd -n "__fish_use_subcommand_only" -a "help" -d "show help for a command"
complete -c verd -n "__fish_use_subcommand_only" -a "submit" -d "submit solution"
complete -c verd -n "__fish_use_subcommand_only" -a "update" -d "update verd"
complete -c verd -n "__fish_use_subcommand_only" -a "uninstall" -d "remove verd"
complete -c verd -n "__fish_use_subcommand_only" -a "open" -d "open a problem URL"
complete -c verd -n "__fish_use_subcommand_only" -a "pair" -d "connect the browser companion"
complete -c verd -n "__fish_use_subcommand_only" -a "daily" -d "daily pick"
complete -c verd -n "__fish_use_subcommand_only" -a "sync" -d "sync solved marks"
complete -c verd -n "__fish_use_subcommand_only" -a "login" -d "save browser session"
complete -c verd -n "__fish_use_subcommand_only" -a "logout" -d "delete browser session"
complete -c verd -n "__fish_use_subcommand_only" -a "keys" -d "list or rebind shortcuts"
complete -c verd -n "__fish_use_subcommand_only" -a "themes" -d "list or show themes"
complete -c verd -n "__fish_use_subcommand_only" -a "doctor" -d "diagnostics"
complete -c verd -n "__fish_use_subcommand_only" -a "completions" -d "shell completion"
complete -c verd -n "__fish_use_subcommand_only" -a "version" -d "print version"

# language profiles
complete -c verd -n "__fish_use_subcommand_only" -a "lang" -d "manage language profiles"
complete -c verd -n "__fish_seen_subcommand_from lang" -f -a "list show add edit rm"

# config subcommands
complete -c verd -n "__fish_seen_subcommand_from config" -f
complete -c verd -n "__fish_seen_subcommand_from config" -a "path" -d "config file path"
complete -c verd -n "__fish_seen_subcommand_from config" -a "keys" -d "settable keys"
complete -c verd -n "__fish_seen_subcommand_from config" -a "get" -d "read one key"
complete -c verd -n "__fish_seen_subcommand_from config" -a "set" -d "change one key"
complete -c verd -n "__fish_seen_subcommand_from config; __fish_seen_subcommand_from set" -a "(verd __complete config-keys)" -d "key"

# keys subcommands
complete -c verd -n "__fish_seen_subcommand_from keys" -f
complete -c verd -n "__fish_seen_subcommand_from keys" -a "list" -d "list shortcuts"
complete -c verd -n "__fish_seen_subcommand_from keys" -a "contexts" -d "list contexts"
complete -c verd -n "__fish_seen_subcommand_from keys" -a "check" -d "validate config"
complete -c verd -n "__fish_seen_subcommand_from keys" -a "set" -d "rebind shortcut"
complete -c verd -n "__fish_seen_subcommand_from keys" -a "reset" -d "reset to default"
complete -c verd -n "__fish_seen_subcommand_from keys; __fish_seen_subcommand_from set" -a "(verd __complete key-actions)" -d "action"

# themes subcommands
complete -c verd -n "__fish_seen_subcommand_from themes" -f
complete -c verd -n "__fish_seen_subcommand_from themes" -a "list" -d "list themes"
complete -c verd -n "__fish_seen_subcommand_from themes" -a "show" -d "show theme config"
complete -c verd -n "__fish_seen_subcommand_from themes; __fish_seen_subcommand_from show" -a "(verd __complete themes)" -d "theme"

# completions subcommands
complete -c verd -n "__fish_seen_subcommand_from completions" -f
complete -c verd -n "__fish_seen_subcommand_from completions" -a "bash" -d "bash completion"
complete -c verd -n "__fish_seen_subcommand_from completions" -a "zsh" -d "zsh completion"
complete -c verd -n "__fish_seen_subcommand_from completions" -a "fish" -d "fish completion"
`
