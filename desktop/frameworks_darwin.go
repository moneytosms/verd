//go:build darwin && cgo

package main

// Keep native file-dialog linkage in the package so go test inherits it.

/*
#cgo LDFLAGS: -framework UniformTypeIdentifiers
*/
import "C"
