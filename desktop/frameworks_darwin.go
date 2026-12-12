//go:build darwin && cgo

package main

// WebKit's native file panels reference UTType on recent macOS SDKs. Keep
// this link dependency in the package so go test and direct builds inherit it.
//
// #cgo LDFLAGS: -framework UniformTypeIdentifiers
import "C"
