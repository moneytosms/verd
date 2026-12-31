package main

import (
	"context"
	"embed"
	"encoding/json"
	"io/fs"
	"log"
	"os"
	"os/exec"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

//go:embed frontend/index.html frontend/*.css frontend/*.js frontend/*.woff2 frontend/fonts-LICENSE.txt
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
		if judgeSHA256 != "" {
			judge, err := judgeBinary()
			if err != nil {
				log.Fatal(err)
			}
			if err = exec.Command(judge, "--check").Run(); err != nil {
				log.Fatal("judge preflight: ", err)
			}
		}
		res := app.Request("list", []string{"--limit", "1"})
		if res["ok"] != true {
			_ = json.NewEncoder(os.Stderr).Encode(res)
			os.Exit(1)
		}
		_ = json.NewEncoder(os.Stdout).Encode(success(payload{"bundled": cliSHA256 != "", "judge": judgeSHA256 != ""}))
		return
	}
	files, err := fs.Sub(assets, "frontend")
	if err != nil {
		log.Fatal(err)
	}
	app.warm()
	var dirty, asked, leaving atomic.Bool
	err = wails.Run(&options.App{
		Title: "Verd", Width: 1260, Height: 804, MinWidth: 840, MinHeight: 570,
		BackgroundColour: options.NewRGB(25, 28, 26),
		AssetServer:      &assetserver.Options{Assets: files},
		Bind:             []any{app},
		OnStartup: func(ctx context.Context) {
			runtime.EventsOn(ctx, "verd:dirty", func(data ...any) {
				if len(data) == 1 {
					if changed, ok := data[0].(bool); ok {
						dirty.Store(changed)
					}
				}
			})
			// On a small laptop the usual size would hang over the edge of the screen.
			if screens, err := runtime.ScreenGetAll(ctx); err == nil {
				for _, s := range screens {
					if s.IsCurrent && (s.Size.Width < 1280 || s.Size.Height < 880) {
						runtime.WindowMaximise(ctx)
					}
				}
			}
			runtime.EventsOn(ctx, "verd:leaving", func(...any) { leaving.Store(true) })
			runtime.EventsOn(ctx, "verd:heard", func(...any) { asked.Store(false) })
			app.dialog.Lock()
			app.save = func(format string) (string, error) {
				return runtime.SaveFileDialog(ctx, runtime.SaveDialogOptions{
					Title: "Save a new Verd stats card", DefaultFilename: "verd-stats." + format, CanCreateDirectories: true,
					Filters: []runtime.FileFilter{{DisplayName: "Stats card (*." + format + ")", Pattern: "*." + format}},
				})
			}
			app.pickServer = func() (string, error) {
				return runtime.OpenFileDialog(ctx, runtime.OpenDialogOptions{Title: "Choose a trusted language server executable"})
			}
			app.trustTool = func(prompt string) bool {
				answer, err := runtime.MessageDialog(ctx, runtime.MessageDialogOptions{
					Type: runtime.QuestionDialog, Title: "Language server", Message: prompt,
					Buttons: []string{"Cancel", "Continue"}, DefaultButton: "Cancel", CancelButton: "Cancel",
				})
				return err == nil && (answer == "Continue" || answer == "Yes")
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
		OnDomReady: func(context.Context) {
			// A fresh page has nothing unsaved, whatever the one before it said.
			dirty.Store(false)
			asked.Store(false)
			revivePage()
		},
		OnBeforeClose: func(ctx context.Context) bool {
			if leaving.Load() {
				return false
			}
			// The page saves and quits, or asks in its own words. The plain box is for when it
			// has not answered: asked again while the first request is still open.
			if asked.CompareAndSwap(false, true) {
				runtime.EventsEmit(ctx, "verd:closing")
				// Even with nothing unsaved the page notes the cursor, marks and undo first.
				// A page that does not answer must not keep the window open.
				time.AfterFunc(1500*time.Millisecond, func() {
					if asked.Load() && !dirty.Load() {
						leaving.Store(true)
						runtime.Quit(ctx)
					}
				})
				return true
			}
			if !dirty.Load() {
				return false
			}
			if !app.dialog.TryLock() {
				return true
			}
			defer app.dialog.Unlock()
			answer, err := runtime.MessageDialog(ctx, runtime.MessageDialogOptions{
				Type: runtime.QuestionDialog, Title: "Unsaved solution", Message: "Discard your unsaved changes and quit Verd?",
				Buttons: []string{"Keep editing", "Discard"}, DefaultButton: "Keep editing", CancelButton: "Keep editing",
			})
			// GTK uses Yes/No regardless of custom labels.
			return err != nil || (answer != "Discard" && answer != "Yes")
		},
		OnShutdown: func(context.Context) { app.stop() },
	})
	if err != nil {
		log.Print(err)
	}
}
