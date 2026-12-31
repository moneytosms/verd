package main

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"sync"

	"github.com/moneytosms/verd/internal/img"
)

// Never give the WebView an arbitrary HTTP client. Replace each approved
// statement image with an opaque handle. Retain only a small recent window so
// returning to an active solution can still resolve its diagrams.
type diagramStore struct {
	mu      sync.Mutex
	sources map[string]string
	order   []string
	active  int
}

func (d *diagramStore) register(response payload) {
	result, _ := response["result"].(payload)
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.sources == nil {
		d.sources = make(map[string]string)
	}
	var visit func(any)
	visit = func(nodes any) {
		list, _ := nodes.([]any)
		for _, item := range list {
			n, _ := item.(payload)
			if n["kind"] == "img" {
				src, _ := n["url"].(string)
				delete(n, "url")
				if !img.DiagramURL(src) {
					continue
				}
				hash := sha256.Sum256([]byte(src))
				id := hex.EncodeToString(hash[:])
				if _, ok := d.sources[id]; !ok {
					if len(d.order) >= 128 {
						delete(d.sources, d.order[0])
						d.order = d.order[1:]
					}
					d.order = append(d.order, id)
					d.sources[id] = src
				}
				n["diagram"] = id
			}
			visit(n["children"])
		}
	}
	visit(result["rich"])
	// An editorial is several texts.
	parts, _ := result["parts"].([]any)
	for _, part := range parts {
		if p, ok := part.(payload); ok {
			visit(p["rich"])
		}
	}
}

func (d *diagramStore) load(ctx context.Context, args []string) payload {
	if len(args) != 1 || len(args[0]) != 64 {
		return failure("diagram", "Unknown diagram.")
	}
	d.mu.Lock()
	addr, ok := d.sources[args[0]]
	if !ok {
		d.mu.Unlock()
		return failure("diagram", "Reopen this problem to reload its diagrams.")
	}
	if d.active >= 2 {
		d.mu.Unlock()
		return failure("busy", "Other diagrams are loading.")
	}
	d.active++
	d.mu.Unlock()
	defer func() { d.mu.Lock(); d.active--; d.mu.Unlock() }()
	data, err := img.Diagram(ctx, addr)
	if err != nil {
		return failure("diagram", "Diagram unavailable. View the original problem or try again.")
	}
	return success(payload{"png": base64.StdEncoding.EncodeToString(data)})
}
