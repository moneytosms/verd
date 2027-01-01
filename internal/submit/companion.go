package submit

import (
	"context"
	"time"
)

// WithCompanion reports the browser companion's part of a submit alongside the
// Verdict stream: that it took the Solution, or that it has not after patience.
// raw is nil for a judge without a Verdict feed; the stream then ends once the
// Solution is taken. With nothing offered (taken is nil) raw is returned as is.
func WithCompanion(ctx context.Context, raw <-chan Update, taken <-chan struct{}, patience time.Duration) <-chan Update {
	if taken == nil {
		return raw
	}
	out := make(chan Update, 4)
	go func() {
		defer close(out)
		late := time.NewTimer(patience)
		defer late.Stop()
		expired := time.NewTimer(2 * time.Minute) // as long as the bridge keeps the Solution
		defer expired.Stop()
		for raw != nil || taken != nil {
			var u Update
			select {
			case <-ctx.Done():
				return
			case event, ok := <-raw:
				if !ok {
					return
				}
				u = event
				taken = nil // a Submission is in: how it got there no longer matters
			case <-taken:
				taken = nil
				u.Text = "Your browser has the Solution and is submitting it."
				if raw == nil {
					u.Text += " Mark the Problem solved once it is accepted."
				}
			case <-late.C:
				if taken == nil {
					continue
				}
				u.Text = "Your browser has not picked it up. Is Auto-submit on in the Verd popup, and are you signed in? You can also paste it yourself."
			case <-expired.C:
				taken = nil
				continue
			}
			if !sendUpdate(ctx, out, u) || u.Final {
				return
			}
		}
	}()
	return out
}
