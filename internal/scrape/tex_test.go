package scrape

import "testing"

func TestConvertTeX(t *testing.T) {
	for in, want := range map[string]string{
		`$$$1 \le n \le 2 \cdot 10^5$$$`:                    "1 ≤ n ≤ 2 · 10⁵",
		`$$$$$$\Theta(n)\Longrightarrow A\supseteq B$$$$$$`: "\nΘ(n)⟹ A⊇ B\n",
		`$$$\text{a\}b} + \angle ABC$$$`:                    "a}b + ∠ ABC",
		`$$$a_i$$$`:                                         "aᵢ",
		`$$$10^{-6}$$$`:                                     "10⁻⁶",
		`$$$1 \le t \le 10^4$$$`:                            "1 ≤ t ≤ 10⁴",
		`$$$\sum_{i=1}^{n} a_i$$$`:                          "Σᵢ₌₁ⁿ aᵢ",
		`$$$\lfloor \frac{n}{2} \rfloor$$$`:                 "⌊ n/2 ⌋",
		`$$$\frac{a+b}{2}$$$`:                               "(a+b)/2",
		`$$$a \oplus b$$$`:                                  "a ⊕ b",
		`$$$x_{i,j}$$$`:                                     "x_(i,j)",
		`$$$a \bmod 10^9+7$$$`:                              "a mod 10⁹+7",
		`$$$\sqrt{n}$$$ and $$$\text{gcd}(a, b)$$$`:         "√n and gcd(a, b)",
		`$$$a \ne b$$$, $$$\left( x \right)$$$ <b>keep</b>`: "a ≠ b, ( x ) <b>keep</b>",
		`no math here_ \ `:                                  `no math here_ \ `,
		`$$$ 2^{n} $$$`:                                     " 2ⁿ ",
		`$$$\color{red}6$$$`:                                "6",
		`$$$\textcolor{red}{6}$$$`:                          "6",
		`$$$a{\color{red} 6}$$$`:                            "a6",
	} {
		if got := ConvertTeX(in); got != want {
			t.Errorf("%s\n got  %q\n want %q", in, got, want)
		}
	}
}

func TestConvertTeXWrapsSpans(t *testing.T) {
	got := convertTeX(`a $$$x_i$$$ b`, func(s string) string { return "<code>" + s + "</code>" })
	if want := "a <code>x_i</code> b"; got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestContestMathAndRawFallback(t *testing.T) {
	for in, want := range map[string]string{
		`x \leqslant 2 \Rightarrow x \notin S`:          "x ≤ 2 ⇒ x ∉ S",
		`a \equiv b \pmod{10^9+7}`:                      "a ≡ b (mod 10⁹+7)",
		`\tfrac{n+1}{2} + \dbinom{n}{k}`:                "(n+1)/2 + C(n, k)",
		`\texttt{YES} \iff \lvert x \rvert \geqslant 1`: "YES ⇔ | x | ≥ 1",
		`\frac{a}{\mystery{x+y}}`:                       `\frac{a}{\mystery{x+y}}`,
		`\begin{cases}x & y \\ z & w\end{cases}`:        `\begin{cases}x & y \\ z & w\end{cases}`,
		`\sqrt[3]{x}`:                                   `\sqrt[3]{x}`,
		`\frac{1}{n`:                                    `\frac{1}{n`,
	} {
		if got := ConvertTeX("$$$" + in + "$$$"); got != want {
			t.Errorf("%q: got %q, want %q", in, got, want)
		}
	}
}
