package store

import (
	"context"
	"strings"

	"github.com/moneytosms/verd/internal/cf"
)

// CatalogQuery describes a page of the local archive. An exact key, when
// present, looks up metadata for one problem without loading other contests.
type CatalogQuery struct {
	Query, Source, Status    string
	Limit, Offset, MaxRating int
	Key                      *cf.Problem
}

type Entry struct {
	Problem cf.Problem
	Status  string
}

// Match Statuses, including manual marks. Correlated lookups use the existing
// (contest_id,idx) indexes; only the requested page needs a status by default.
const standing = `CASE
  WHEN EXISTS(SELECT 1 FROM marks m WHERE m.contest_id=p.contest_id AND m.idx=p.idx)
    OR EXISTS(SELECT 1 FROM submissions s WHERE s.contest_id=p.contest_id AND s.idx=p.idx AND verdict='OK') THEN 'solved'
  WHEN EXISTS(SELECT 1 FROM submissions s WHERE s.contest_id=p.contest_id AND s.idx=p.idx) THEN 'attempted'
  ELSE 'unsolved' END`

// Catalog returns a consistent total and slice even if another process refreshes
// between queries. Parameters are data (including SQL wildcard characters).
func (s *Store) Catalog(ctx context.Context, q CatalogQuery) ([]Entry, int, error) {
	var where strings.Builder
	var args []any
	where.WriteString(" FROM problems p WHERE 1")
	add := func(cond string, v ...any) { where.WriteString(" AND (" + cond + ")"); args = append(args, v...) }
	if q.Key != nil {
		add("contest_id=? AND idx=?", q.Key.ContestID, q.Key.Index)
	}
	switch q.Source {
	case cf.SourceCF:
		add("idx!='cses'")
	case cf.SourceCSES:
		add("idx='cses'")
	}
	if q.MaxRating > 0 {
		add("rating BETWEEN 1 AND ?", q.MaxRating)
	}
	if q.Status != "" {
		add("("+standing+")=?", q.Status)
	}
	if q.Query != "" {
		add(`instr(lower(name), lower(?)) OR instr(lower(tags), lower(?)) OR
       instr(lower(CASE WHEN idx='cses' THEN 'cses:'||contest_id ELSE contest_id||idx END),lower(?))`, q.Query, q.Query, q.Query)
	}
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, 0, err
	}
	defer tx.Rollback()
	var total int
	if err = tx.QueryRowContext(ctx, "SELECT count(*)"+where.String(), args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	sql := "SELECT " + problemColumns + ", " + standing + ", idx!='cses' AND EXISTS(SELECT 1 FROM contests c WHERE c.id=p.contest_id AND phase='CODING')" + where.String() + " ORDER BY " + catalogOrder + " LIMIT ? OFFSET ?"
	rows, err := tx.QueryContext(ctx, sql, append(args, q.Limit, q.Offset)...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	var entries []Entry
	for rows.Next() {
		var e Entry
		if err := scanProblem(rows, &e.Problem, &e.Status, &e.Problem.Live); err != nil {
			return nil, 0, err
		}
		entries = append(entries, e)
	}
	return entries, total, rows.Err()
}
