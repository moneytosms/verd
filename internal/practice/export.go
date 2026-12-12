package practice

import (
	"encoding/json"
	"fmt"
	"os"
	"time"
	"unicode/utf8"
)

// Export writes a consistent snapshot, one case at a time. Never replace an
// existing path (including a symlink) and clean up incomplete output on error.
func (j *Journal) Export(root, dest string, now time.Time) error {
	tx, err := j.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	reviews, err := queue(tx, root)
	if err != nil {
		return err
	}
	rows, err := tx.Query("SELECT "+allColumns+" FROM replay WHERE root=? ORDER BY at DESC,path", root)
	if err != nil {
		return err
	}
	defer rows.Close()
	out, err := os.OpenFile(dest, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	complete := false
	defer func() {
		if !complete {
			out.Close()
			os.Remove(dest)
		}
	}()
	enc := json.NewEncoder(out)
	if _, err = fmt.Fprintf(out, "{\"schema_version\":1,\"exported_at\":%d,\"workspace\":", now.Unix()); err != nil {
		return err
	}
	if err = enc.Encode(root); err != nil {
		return err
	}
	if _, err = out.WriteString(",\"reviews\":"); err != nil {
		return err
	}
	if err = enc.Encode(reviews); err != nil {
		return err
	}
	if _, err = out.WriteString(",\"failures\":["); err != nil {
		return err
	}
	comma := ""
	for rows.Next() {
		f, err := scanFailure(rows)
		if err != nil {
			return err
		}
		if _, err = out.WriteString(comma); err != nil {
			return err
		}
		// Preserve non-text payloads as well as their UTF-8 previews.
		raw := map[string][]byte{}
		for field, value := range map[string]string{"input": f.Input, "expected": f.Expected, "actual": f.Actual, "stderr": f.Stderr} {
			if !utf8.ValidString(value) {
				raw[field] = []byte(value)
			}
		}
		if err = enc.Encode(struct {
			Failure
			Raw map[string][]byte `json:"raw_base64,omitempty"`
		}{f, raw}); err != nil {
			return err
		}
		comma = ","
	}
	if err = rows.Err(); err != nil {
		return err
	}
	if _, err = out.WriteString("]}\n"); err != nil {
		return err
	}
	if err = out.Close(); err != nil {
		return err
	}
	complete = true
	return nil
}
