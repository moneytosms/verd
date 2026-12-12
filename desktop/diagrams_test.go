package main

import (
	"context"
	"testing"
)

func TestOnlyObservedJudgeDiagrams(t *testing.T) {
	var d diagramStore
	trusted := payload{"kind": "img", "url": "https://espresso.codeforces.com/a.png"}
	denied := payload{"kind": "img", "url": "https://external.example/a.png"}
	d.register(success(payload{"rich": []any{payload{"kind": "p", "children": []any{trusted, denied}}}}))
	id, ok := trusted["diagram"].(string)
	if !ok || len(id) != 64 || len(d.sources) != 1 || trusted["url"] != nil || denied["url"] != nil || denied["diagram"] != nil {
		t.Fatal(trusted, denied)
	}
	for _, args := range [][]string{nil, {"https://espresso.codeforces.com/a.png"}, {id, id}, {id[:60] + "xxxx"}} {
		if d.load(context.Background(), args)["ok"] != false {
			t.Fatal("accepted unknown diagram")
		}
	}
}
