package store

import (
	"context"
	"github.com/moneytosms/verd/internal/cf"
)

// SolvedProblems keeps accepted submissions even if their catalog entry is
// no longer cached. The CSES sync and manual marks share the same table.
func (s *Store) SolvedProblems(ctx context.Context) ([]cf.Problem, error) {
	const sql = `WITH solved AS (
        SELECT contest_id, idx FROM submissions WHERE verdict='OK' AND idx!='cses'
        UNION SELECT contest_id, idx FROM marks WHERE idx='cses'
    )
    SELECT s.contest_id, s.idx, COALESCE(p.name,''), COALESCE(p.rating,0)
    FROM solved s LEFT JOIN problems p USING(contest_id,idx)
    WHERE s.contest_id>0 ORDER BY s.contest_id DESC, s.idx`
	rows, err := s.db.QueryContext(ctx, sql)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var solved []cf.Problem
	for rows.Next() {
		var p cf.Problem
		if err := rows.Scan(&p.ContestID, &p.Index, &p.Name, &p.Rating); err != nil {
			return nil, err
		}
		solved = append(solved, p)
	}
	return solved, rows.Err()
}
