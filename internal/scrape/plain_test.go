package scrape

import "testing"

func TestPlainStatement(t *testing.T) {
	text, err := PlainStatement(`<div class="problem-statement"><div class="header">Ignored</div><p>10<sup>9</sup> &lt; x</p><div class="section-title">Input</div><p>a<br>b</p><script>hidden</script><div class="sample-tests">ignored</div></div>`)
	if err != nil || text != "10⁹ < x\nInput\na\nb" {
		t.Fatalf("text=%q err=%v", text, err)
	}
}
