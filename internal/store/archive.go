package store

import (
	"context"
	"database/sql"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/cf"
)

// ArchiveRow is one Problem of the whole local archive. Tags stay as stored
// JSON (Problem.Tags is nil), so callers can decode each distinct list once.
type ArchiveRow struct {
	Problem cf.Problem
	Tags    string
	Status  Status
}

type problemKey struct {
	contest int
	index   string
}

// Archive calls fn for every Problem in catalog order, with the same status and
// live route as Catalog. Statuses are read once instead of looked up per row.
func (s *Store) Archive(ctx context.Context, fn func(ArchiveRow) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	status := map[problemKey]Status{}
	live := map[int]bool{}
	each := func(query string, row func(*sql.Rows) error) error {
		rows, err := tx.QueryContext(ctx, query)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			if err := row(rows); err != nil {
				return err
			}
		}
		return rows.Err()
	}
	err = each(`SELECT contest_id, idx, COALESCE(MAX(verdict='OK'),0) FROM submissions GROUP BY contest_id, idx`, func(r *sql.Rows) error {
		var k problemKey
		var ok bool
		err := r.Scan(&k.contest, &k.index, &ok)
		status[k] = StatusAttempted
		if ok {
			status[k] = StatusSolved
		}
		return err
	})
	if err != nil {
		return err
	}
	err = each("SELECT contest_id, idx FROM marks", func(r *sql.Rows) error {
		var k problemKey
		err := r.Scan(&k.contest, &k.index)
		status[k] = StatusSolved
		return err
	})
	if err != nil {
		return err
	}
	err = each("SELECT id FROM contests WHERE phase='CODING'", func(r *sql.Rows) error {
		var id int
		err := r.Scan(&id)
		live[id] = true
		return err
	})
	if err != nil {
		return err
	}
	return each("SELECT "+problemColumns+" FROM problems ORDER BY "+catalogOrder, func(r *sql.Rows) error {
		var a ArchiveRow
		p := &a.Problem
		if err := r.Scan(&p.ContestID, &p.Index, &p.Name, &p.Rating, &a.Tags, &p.SolvedCount); err != nil {
			return err
		}
		a.Status = status[problemKey{p.ContestID, p.Index}]
		p.Live = p.Index != cf.SourceCSES && live[p.ContestID]
		return fn(a)
	})
}

// Tags decodes an ArchiveRow's tags.
func Tags(stored string) ([]string, error) { return parseTags(stored) }

// Standing is a Problem's status as Catalog reports it, cached or not.
func (s *Store) Standing(ctx context.Context, contest int, idx string) (string, error) {
	var out string
	err := s.db.QueryRowContext(ctx, "SELECT "+standing+" FROM (SELECT ? AS contest_id, ? AS idx) p", contest, idx).Scan(&out)
	return out, err
}

const (
	keySubmissionsSync = "submissions_synced_at"
	keyHistoryHandle   = "history_handle"
)

// HistorySyncedAt returns when Submissions were last synced on request, else when the
// rating history was; zero if never.
func (s *Store) HistorySyncedAt() (time.Time, error) {
	t, err := s.syncedAt(keySubmissionsSync)
	if err != nil || !t.IsZero() {
		return t, err
	}
	return s.RatingSyncedAt()
}

// UseHistory forgets cached Submissions and rating history if they were synced for
// another handle. Codeforces handles are case-insensitive.
func (s *Store) UseHistory(handle string) error {
	old, err := s.Meta(keyHistoryHandle)
	if err != nil || strings.EqualFold(old, handle) {
		return err
	}
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if old != "" {
		for _, q := range []string{"DELETE FROM submissions", "DELETE FROM rating_changes"} {
			if _, err := tx.Exec(q); err != nil {
				return err
			}
		}
		if _, err := tx.Exec("DELETE FROM meta WHERE key IN (?, ?)", keySubmissionsSync, keyRatingSync); err != nil {
			return err
		}
	}
	if err := s.setMeta(tx, keyHistoryHandle, handle); err != nil {
		return err
	}
	return tx.Commit()
}

func (s *Store) SetHistorySynced(at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := s.setMeta(tx, keySubmissionsSync, strconv.FormatInt(at.Unix(), 10)); err != nil {
		return err
	}
	return tx.Commit()
}
