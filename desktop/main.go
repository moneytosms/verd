package main

import (
	"context"
	"embed"
	"encoding/json"
	"io/fs"
	"log"
	"os"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

//go:embed frontend/index.html frontend/*.css frontend/*.js
var assets embed.FS

func main() {
	exe, err := os.Executable()
	if err != nil {
		log.Fatal(err)
	}
	cli, err := locateCLI(exe, cliSHA256)
	app := newApp(cli, err)
	defer app.close()
	if len(os.Args) == 2 && os.Args[1] == "--check" {
		// Exercise the actual bundled process, including the JSON protocol, without a display.
		res := app.Request("list", []string{"--limit", "1"})
		if res["ok"] != true {
			_ = json.NewEncoder(os.Stderr).Encode(res)
			os.Exit(1)
		}
		_ = json.NewEncoder(os.Stdout).Encode(success(payload{"bundled": cliSHA256 != ""}))
		return
	}
	files, err := fs.Sub(assets, "frontend")
	if err != nil {
		log.Fatal(err)
	}
	err = wails.Run(&options.App{
		Title: "Verd", Width: 1260, Height: 804, MinWidth: 840, MinHeight: 570,
		BackgroundColour: options.NewRGB(23, 34, 44),
		AssetServer:      &assetserver.Options{Assets: files},
		Bind:             []any{app},
		OnStartup: func(ctx context.Context) {
			app.dialog.Lock()
			app.save = func(format string) (string, error) {
				return runtime.SaveFileDialog(ctx, runtime.SaveDialogOptions{
					Title: "Save a new Verd stats card", DefaultFilename: "verd-stats." + format, CanCreateDirectories: true,
					Filters: []runtime.FileFilter{{DisplayName: "Stats card (*." + format + ")", Pattern: "*." + format}},
				})
			}
			app.choose = func() (string, error) {
				return runtime.OpenDirectoryDialog(ctx, runtime.OpenDialogOptions{Title: "Choose the shared Verd workspace"})
			}
			app.dialog.Unlock()
			app.bridgeMu.Lock()
			app.notify = func() { runtime.EventsEmit(ctx, "verd:solve") }
			app.listen(false)
			app.bridgeMu.Unlock()
		},
		OnShutdown: func(context.Context) { app.stop() },
	})
	if err != nil {
		log.Print(err)
	}
}
