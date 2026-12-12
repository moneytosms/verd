# Where Verd spends time

Related: [#63](https://github.com/moneytosms/verd/issues/63), [#62](https://github.com/moneytosms/verd/issues/62), [#74](https://github.com/moneytosms/verd/issues/74).

**Decision:** Keep the Go TUI and optimize the work before it writes to the terminal. A contest-list keypress used to group and sort every cached problem repeatedly, then scan the catalog again for each visible row. Fixing that removed most of the delay in the measured case without changing renderer or language.

## Reproducing the measurements

From the repo root with Go 1.27.3 and g++ installed:

```sh
go test -p 1 -run '^$' -bench 'Benchmark(Catalog|CachedTestRun|ScaleDiagram)$' \
  -benchmem -count=3 -benchtime=300ms -cpu 1 ./internal/tui ./internal/runner ./internal/img
```

The baseline is commit `270a184` plus just the three new benchmark files. To repeat that comparison, copy `internal/tui/catalog_bench_test.go`, `internal/runner/cache_bench_test.go`, and `internal/img/scale_bench_test.go` into the same paths of a clean checkout of that commit. Run both snapshots on the same machine. For small differences, increase the run count and duration and compare distributions rather than a single result.

Linux/amd64, AMD EPYC 9V74, Go 1.27.3, median of three runs. These measurements isolate this optimization patch from other changes landing in the same release. They are not whole-app latency or an estimate of time saved on every user's computer.

| Workload | Before (ms/op) | After (ms/op) | Allocations/op before → after |
| --- | ---: | ---: | ---: |
| Build TUI model from a ready catalog | 7.92 | 3.28 | 34,856 → 393 |
| Open a cached short problem and render | 1.09 | 0.93 | 3,438 → 3,434 |
| Filter all problems by `path #dp` | 31.64 | 8.37 | 293,292 → 58,472 |
| Move one contest and redraw | 11.69 | 0.28 | 60,748 → 952 |
| Move and redraw with `path` filter | 17.80 | 0.37 | 112,449 → 1,434 |
| Run one sample with compiled C++ binary cached | 1.60 | 1.52 | 154 → 155 |
| Scale a 1024×768 RGBA diagram to 80×60 | 13.33 | 3.62 | 786,434 → 2 |

The synthetic catalog has 2,000 contests and 12,000 problems. The problem query deliberately matches every item. Scroll results measure steady-state cursor movement and row rendering at 120×40 **after** a warmup draw, not the first index build or a real terminal painting pixels. Startup covers the in-memory model, not process launch, SQLite reads, or network sync. Problem open runs Enter, the injected cached load, markup rendering, and a view draw. The runner compiles once outside the timed loop and checks for a cache hit and AC on every measured run. Cached opens and test runs are controls: small differences on this shared host are not evidence of improvements there.

## Why these changes

* Build a source-aware contest index on first use per snapshot. Keep visible contest indexes until the catalog, filter, or relevant solve status changes. Evaluate time-sensitive filters again at kickoff. This costs extra memory for the grouped slices and moves work to the first contest lookup, but eliminates repeated scans on normal redraws.
* Score each problem once and sort lightweight positions, preserving ties. Only look up solved status if the filter uses it. The query still uses Verd's existing fuzzy matching semantics.
* Read standard images through Go's RGBA64Image interface, avoiding an allocation per input pixel. Keep the generic image path and test both against each other, including transparency and non-zero bounds.

## GPU and language options

**Use the terminal's renderer.** For small labels, use kitty or Ghostty directly with `verd config set images auto`. Verd selects Kitty graphics with Unicode placeholders there. In WezTerm, Alacritty, tmux, screen or zellij, auto chooses text blocks; GPU-backed text alone does not add pixels to a glyph. Use `D` to inspect a loaded diagram, zoom with `+` and pan with the arrows. Keep the desktop frontend optional. Neither a new native window nor a Rust rewrite would fix unnecessary Go-side work in the TUI.

### What the renderer costs

Same decoded 1024×768 opaque white image with one black diagonal, fixed 80×30 output cells. Median of three runs on Linux/amd64, AMD EPYC 9V74, Go 1.27.3, one logical CPU. These are separate from the catalog benchmarks above.

| Go work per operation | 740f7039 | New | String bytes built, old → new |
| --- | ---: | ---: | ---: |
| Generate text blocks from scratch | 3.98 ms | 5.51 ms | 93,720 → 11,604 |
| Kitty PNG, first placement and placeholders | 21.39 ms | 9.23 ms | 42,110 → 42,966 |
| Kitty 2× crop and placeholders, image already uploaded | unavailable | 0.068 ms | 19,862 new |

Kitty preparation took 57% less time and preserved 1024×768 instead of shrinking to 1000×750. The zoom path repositions pixels without encoding them again. Text mode now samples 160×60 instead of 80×60, still limited to two colours per cell. This costs 1.53 ms more on a fresh render, but emits fewer repeated colour sequences on this sparse fixture. Unchanged inline text images reuse their rendered rows. Noisy images compress differently.

```sh
go test -run '^$' -bench '^BenchmarkDiagramProtocol$' -benchmem -count=3 -benchtime=300ms -cpu 1 ./internal/img
```

For the baseline, copy `internal/img/protocol_bench_test.go` to a checkout of `740f7039`, omitting the `region` declaration and `kitty-zoom` case. Bytes count command and row strings before screen diffing, not actual terminal traffic. The host had no exposed GPU device, desktop display, kitty or Ghostty. These are **CPU measurements**, not GPU acceleration, frame rates or visual compatibility tests.

**Defer GPU scaling.** A custom compute path would still need portable fallbacks and pixel transfer. Reconsider only if profiling shows resampling dominates after caching. To test real host drawing, use the same machine, font, 80×30 pane and cached diagram. Compare auto and forced blocks in each terminal, check scrolling, resize, zoom and return, then record input-to-paint latency separately for first draw and warm navigation. Keep local, multiplexer and SSH runs separate.
