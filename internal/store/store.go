// Package store is verd's SQLite cache and state (plain database/sql, embedded migrations).
package store

import (
	"context"
	"database/sql"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/moneytosms/verd/internal/cf"
	"github.com/moneytosms/verd/internal/scrape"
	"github.com/moneytosms/verd/internal/session"
	_ "modernc.org/sqlite"
)

//go:embed migrations/*.sql
var migrations embed.FS

const (
	keyProblemsetSync = "problemset_synced_at"
	keyContestsSync   = "contests_synced_at"
	keyRatingSync     = "rating_synced_at"
)

type Store struct{ db *sql.DB }

// Open opens (creating) the DB at path and applies pending migrations.
func Open(path string) (*Store, error) {
	if path != ":memory:" {
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			return nil, err
		}
	}
	dsn := path
	if path != ":memory:" {
		dsn += "?_pragma=busy_timeout(5000)" // `verd test` may share the file with a running TUI
	}
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1) // single writer; also keeps :memory: on one connection
	s := &Store{db}
	if err := s.migrate(); err != nil {
		db.Close()
		return nil, err
	}
	return s, nil
}

func (s *Store) Close() error { return s.db.Close() }

func (s *Store) migrate() error {
	files, err := migrations.ReadDir("migrations")
	if err != nil {
		return err
	}
	// embed.FS.ReadDir already returns files sorted by name.
	var cur int
	if err := s.db.QueryRow("PRAGMA user_version").Scan(&cur); err != nil {
		return err
	}
	if cur >= len(files) {
		return nil
	}
	// The desktop starts several commands at once, also on a new computer. Take the
	// write lock before reading the version again, so only one of them migrates.
	ctx := context.Background()
	conn, err := s.db.Conn(ctx)
	if err != nil {
		return err
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, "BEGIN IMMEDIATE"); err != nil {
		return err
	}
	if err := apply(ctx, conn, files); err != nil {
		conn.ExecContext(ctx, "ROLLBACK")
		return err
	}
	_, err = conn.ExecContext(ctx, "COMMIT")
	return err
}

func apply(ctx context.Context, conn *sql.Conn, files []fs.DirEntry) error {
	var cur int
	if err := conn.QueryRowContext(ctx, "PRAGMA user_version").Scan(&cur); err != nil {
		return err
	}
	for i, f := range files {
		if i < cur {
			continue
		}
		b, _ := migrations.ReadFile("migrations/" + f.Name())
		if _, err := conn.ExecContext(ctx, string(b)); err != nil {
			return fmt.Errorf("migration %s: %w", f.Name(), err)
		}
		if _, err := conn.ExecContext(ctx, fmt.Sprintf("PRAGMA user_version = %d", i+1)); err != nil {
			return err
		}
	}
	return nil
}

// Meta returns the value for key, or "" if unset.
func (s *Store) Meta(key string) (string, error) {
	var v string
	err := s.db.QueryRow("SELECT value FROM meta WHERE key = ?", key).Scan(&v)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return v, err
}

func (s *Store) setMeta(tx *sql.Tx, key, value string) error {
	_, err := tx.Exec("INSERT INTO meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value)
	return err
}

// SaveProblemset replaces the public archive, not the separate live lists:
// problemset.problems omits active rounds. The next refresh after the round
// finishes replaces its provisional entries with official archive data.
func (s *Store) SaveProblemset(ps []cf.Problem, at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM problems WHERE idx NOT IN ('" + strings.Join(cf.Sources[1:], "','") + "')" +
		` AND contest_id NOT IN (SELECT id FROM contests WHERE phase != 'FINISHED'
          UNION SELECT contest_id FROM session WHERE mode = 'live')`); err != nil {
		return err
	}
	st, err := tx.Prepare("INSERT OR REPLACE INTO problems(contest_id, idx, name, rating, tags, solved_count) VALUES(?,?,?,?,?,?)")
	if err != nil {
		return err
	}
	defer st.Close()
	for _, p := range ps {
		tags, _ := json.Marshal(p.Tags)
		if _, err := st.Exec(p.ContestID, p.Index, p.Name, p.Rating, string(tags), p.SolvedCount); err != nil {
			return err
		}
	}
	if err := s.setMeta(tx, keyProblemsetSync, strconv.FormatInt(at.Unix(), 10)); err != nil {
		return err
	}
	return tx.Commit()
}

// AddProblems inserts Codeforces Problems, keeping the rating and solved count of ones already cached
// when the new value is unknown (zero).
func (s *Store) AddProblems(ps []cf.Problem) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for _, p := range ps {
		tags, _ := json.Marshal(p.Tags)
		if _, err := tx.Exec(`INSERT INTO problems(contest_id, idx, name, rating, tags, solved_count) VALUES(?,?,?,?,?,?)
			ON CONFLICT(contest_id, idx) DO UPDATE SET name = excluded.name,
			rating = CASE WHEN excluded.rating > 0 THEN excluded.rating ELSE rating END,
			tags = CASE WHEN excluded.tags NOT IN ('[]', 'null') THEN excluded.tags ELSE tags END`,
			p.ContestID, p.Index, p.Name, p.Rating, string(tags), p.SolvedCount); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// SaveSource replaces one non-Codeforces source's problems and stamps its sync time, atomically.
func (s *Store) SaveSource(source string, ps []cf.Problem, at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM problems WHERE idx = ?", source); err != nil {
		return err
	}
	for _, p := range ps {
		tags, _ := json.Marshal(p.Tags)
		if _, err := tx.Exec("INSERT INTO problems(contest_id, idx, name, rating, tags, solved_count) VALUES(?,?,?,?,?,?)", p.ContestID, source, p.Name, p.Rating, string(tags), p.SolvedCount); err != nil {
			return err
		}
	}
	if err := s.setMeta(tx, source+"_synced_at", strconv.FormatInt(at.Unix(), 10)); err != nil {
		return err
	}
	return tx.Commit()
}

// SourceSyncedAt returns when a non-Codeforces source was last synced; zero if never.
func (s *Store) SourceSyncedAt(source string) (time.Time, error) {
	return s.syncedAt(source + "_synced_at")
}

// ClearCache drops everything fetched from the network (Problems, contests, statements, Submissions,
// editorials, sync times) so the next refresh refetches it. Hand-made marks, per-Problem state and
// the contest session stay.
func (s *Store) ClearCache() error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	for _, t := range []string{"problems", "contests", "problem_details", "sample_tests", "submissions", "rating_changes", "contest_materials", "blog_entries", "meta"} {
		if _, err := tx.Exec("DELETE FROM " + t); err != nil {
			tx.Rollback()
			return err
		}
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	_, err = s.db.Exec("VACUUM")
	return err
}

// SetMark marks a Problem solved by hand (sources without a Submission feed); on=false clears it.
func (s *Store) SetMark(contest int, idx string, on bool) error {
	if !on {
		_, err := s.db.Exec("DELETE FROM marks WHERE contest_id = ? AND idx = ?", contest, idx)
		return err
	}
	_, err := s.db.Exec("INSERT OR IGNORE INTO marks(contest_id, idx) VALUES(?,?)", contest, idx)
	return err
}

// MarkSolved marks tasks of a non-Codeforces source solved (from a provider sync) and returns how
// many were not marked before. It never clears a mark.
func (s *Store) MarkSolved(source string, ids []int) (added int, err error) {
	tx, err := s.db.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()
	for _, id := range ids {
		res, err := tx.Exec("INSERT OR IGNORE INTO marks(contest_id, idx) VALUES(?,?)", id, source)
		if err != nil {
			return 0, err
		}
		n, _ := res.RowsAffected()
		added += int(n)
	}
	return added, tx.Commit()
}

// ProblemsetSyncedAt returns the last problemset sync time; zero if never.
func (s *Store) ProblemsetSyncedAt() (time.Time, error) { return s.syncedAt(keyProblemsetSync) }

// ContestsSyncedAt returns the last contest list sync time; zero if never.
func (s *Store) ContestsSyncedAt() (time.Time, error) { return s.syncedAt(keyContestsSync) }

func (s *Store) syncedAt(key string) (time.Time, error) {
	v, err := s.Meta(key)
	if err != nil || v == "" {
		return time.Time{}, err
	}
	n, err := strconv.ParseInt(v, 10, 64)
	return time.Unix(n, 0), err
}

// SaveContests replaces the contest list and stamps the sync time, atomically.
func (s *Store) SaveContests(cs []cf.Contest, at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM contests"); err != nil {
		return err
	}
	for _, c := range cs {
		if _, err := tx.Exec("INSERT INTO contests(id, name, phase, start_time, duration) VALUES(?,?,?,?,?)", c.ID, c.Name, c.Phase, c.Start, c.Duration); err != nil {
			return err
		}
	}
	if err := s.setMeta(tx, keyContestsSync, strconv.FormatInt(at.Unix(), 10)); err != nil {
		return err
	}
	return tx.Commit()
}

// Contests returns cached contests, newest start first.
func (s *Store) Contests() ([]cf.Contest, error) {
	rows, err := s.db.Query("SELECT id, name, phase, start_time, duration FROM contests ORDER BY start_time DESC, id DESC")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []cf.Contest
	for rows.Next() {
		var c cf.Contest
		if err := rows.Scan(&c.ID, &c.Name, &c.Phase, &c.Start, &c.Duration); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

// Problems returns the cached problemset, newest contest first.
func (s *Store) Problems() ([]cf.Problem, error) {
	var n int
	if err := s.db.QueryRow("SELECT count(*) FROM problems").Scan(&n); err != nil {
		return nil, err
	}
	rows, err := s.db.Query("SELECT " + problemColumns + " FROM problems ORDER BY " + catalogOrder)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]cf.Problem, 0, n)
	for rows.Next() {
		p := cf.Problem{}
		if err := scanProblem(rows, &p); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

// catalogOrder keeps all Codeforces entries before other sources. See migration 011.
const catalogOrder = "idx = 'cses', CASE WHEN idx = 'cses' THEN contest_id ELSE -contest_id END, idx"
const problemColumns = "contest_id, idx, name, rating, tags, solved_count"

func scanProblem(row *sql.Rows, p *cf.Problem, extra ...any) error {
	var tags string
	dest := []any{&p.ContestID, &p.Index, &p.Name, &p.Rating, &tags, &p.SolvedCount}
	if err := row.Scan(append(dest, extra...)...); err != nil {
		return err
	}
	var err error
	p.Tags, err = parseTags(tags)
	return err
}

// parseTags decodes a tags column. The usual ["a","b"] without escapes is
// split directly: reflection per row dominated reading the whole archive.
func parseTags(s string) ([]string, error) {
	if len(s) >= 4 && strings.HasPrefix(s, `["`) && strings.HasSuffix(s, `"]`) && !strings.ContainsAny(s, "\\\n\r\t") {
		out := strings.Split(s[2:len(s)-2], `","`)
		if strings.Count(s, `"`) == 2*len(out) {
			return out, nil
		}
	}
	var out []string
	err := json.Unmarshal([]byte(s), &out)
	return out, err
}

// SaveDetail replaces a Problem's scraped detail and Sample Tests, atomically.
func (s *Store) SaveDetail(contest int, idx string, d *scrape.Detail, at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec(`INSERT OR REPLACE INTO problem_details(contest_id, idx, statement, time_limit_ms, memory_limit_mb, interactive, hint, fetched_at)
		VALUES(?,?,?,?,?,?,?,?)`, contest, idx, d.Statement, d.TimeLimitMS, d.MemoryLimitMB, d.Interactive, d.Hint, at.Unix()); err != nil {
		return err
	}
	if _, err := tx.Exec("DELETE FROM sample_tests WHERE contest_id = ? AND idx = ?", contest, idx); err != nil {
		return err
	}
	for i, sm := range d.Samples {
		if _, err := tx.Exec("INSERT INTO sample_tests(contest_id, idx, n, input, output) VALUES(?,?,?,?,?)", contest, idx, i+1, sm.Input, sm.Output); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// Detail returns the cached detail, or nil if the Problem was never fetched.
func (s *Store) Detail(contest int, idx string) (*scrape.Detail, error) {
	d := &scrape.Detail{}
	err := s.db.QueryRow("SELECT statement, time_limit_ms, memory_limit_mb, interactive, hint FROM problem_details WHERE contest_id = ? AND idx = ?", contest, idx).
		Scan(&d.Statement, &d.TimeLimitMS, &d.MemoryLimitMB, &d.Interactive, &d.Hint)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	rows, err := s.db.Query("SELECT input, output FROM sample_tests WHERE contest_id = ? AND idx = ? ORDER BY n", contest, idx)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var sm scrape.Sample
		if err := rows.Scan(&sm.Input, &sm.Output); err != nil {
			return nil, err
		}
		d.Samples = append(d.Samples, sm)
	}
	return d, rows.Err()
}

// Status is the user's standing on a Problem, derived from their Submissions.
type Status int

const (
	StatusNone Status = iota
	StatusAttempted
	StatusSolved
)

// SaveSubmissions upserts Submissions (a verdict can change from TESTING to final).
func (s *Store) SaveSubmissions(subs []cf.Submission) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	st, err := tx.Prepare(`INSERT OR REPLACE INTO submissions(id, contest_id, idx, language, verdict, passed_tests, time_ms, memory_bytes, created_at)
		VALUES(?,?,?,?,?,?,?,?,?)`)
	if err != nil {
		return err
	}
	defer st.Close()
	for _, x := range subs {
		if _, err := st.Exec(x.ID, x.Problem.ContestID, x.Problem.Index, x.Language, x.Verdict, x.PassedTests, x.TimeMS, x.MemoryBytes, x.Created); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// KnownFinal reports whether Submission id is stored with a final verdict.
func (s *Store) KnownFinal(id int64) (bool, error) {
	var n int
	err := s.db.QueryRow("SELECT COUNT(*) FROM submissions WHERE id = ? AND verdict NOT IN ('', 'TESTING')", id).Scan(&n)
	return n > 0, err
}

// Statuses maps "<contest><index>" (e.g. "1900A") to Solved or Attempted. Unsubmitted Problems are absent.
func (s *Store) Statuses() (map[string]Status, error) {
	rows, err := s.db.Query("SELECT contest_id, idx, MAX(verdict = 'OK') FROM submissions GROUP BY contest_id, idx")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := map[string]Status{}
	for rows.Next() {
		var c int
		var i string
		var ok bool
		if err := rows.Scan(&c, &i, &ok); err != nil {
			return nil, err
		}
		out[fmt.Sprintf("%d%s", c, i)] = map[bool]Status{true: StatusSolved, false: StatusAttempted}[ok]
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	marks, err := s.db.Query("SELECT contest_id, idx FROM marks")
	if err != nil {
		return nil, err
	}
	defer marks.Close()
	for marks.Next() {
		var c int
		var i string
		if err := marks.Scan(&c, &i); err != nil {
			return nil, err
		}
		out[fmt.Sprintf("%d%s", c, i)] = StatusSolved
	}
	return out, marks.Err()
}

// RatingSyncedAt returns the last rating history sync time; zero if never.
func (s *Store) RatingSyncedAt() (time.Time, error) { return s.syncedAt(keyRatingSync) }

// SaveRating replaces the rating history and stamps the sync time, atomically.
func (s *Store) SaveRating(rs []cf.RatingChange, at time.Time) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("DELETE FROM rating_changes"); err != nil {
		return err
	}
	for _, r := range rs {
		if _, err := tx.Exec("INSERT INTO rating_changes(contest_id, old_rating, new_rating, at) VALUES(?,?,?,?)", r.ContestID, r.OldRating, r.NewRating, r.At); err != nil {
			return err
		}
	}
	if err := s.setMeta(tx, keyRatingSync, strconv.FormatInt(at.Unix(), 10)); err != nil {
		return err
	}
	return tx.Commit()
}

// Rating returns the rating history, oldest first.
func (s *Store) Rating() ([]cf.RatingChange, error) {
	rows, err := s.db.Query("SELECT contest_id, old_rating, new_rating, at FROM rating_changes ORDER BY at")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []cf.RatingChange
	for rows.Next() {
		var r cf.RatingChange
		if err := rows.Scan(&r.ContestID, &r.OldRating, &r.NewRating, &r.At); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// LastSync is the oldest of the TTL-driven sync times (the staleness of the cache as a whole); zero if any never synced.
func (s *Store) LastSync() (time.Time, error) {
	var oldest time.Time
	for i, f := range []func() (time.Time, error){s.ProblemsetSyncedAt, s.ContestsSyncedAt, s.RatingSyncedAt} {
		t, err := f()
		if err != nil || t.IsZero() {
			return time.Time{}, err
		}
		if i == 0 || t.Before(oldest) {
			oldest = t
		}
	}
	return oldest, nil
}

// ProblemState is the user's per-Problem choices; empty fields mean "use the default".
type ProblemState struct{ Lang, Mode string }

// ProblemState returns the saved choices, zero if none.
func (s *Store) ProblemState(contest int, idx string) (ProblemState, error) {
	var st ProblemState
	err := s.db.QueryRow("SELECT lang, mode FROM problem_state WHERE contest_id = ? AND idx = ?", contest, idx).Scan(&st.Lang, &st.Mode)
	if errors.Is(err, sql.ErrNoRows) {
		return ProblemState{}, nil
	}
	return st, err
}

func (s *Store) SaveProblemState(contest int, idx string, st ProblemState, at time.Time) error {
	_, err := s.db.Exec(`INSERT INTO problem_state(contest_id, idx, lang, mode, last_opened) VALUES(?,?,?,?,?)
		ON CONFLICT(contest_id, idx) DO UPDATE SET lang = excluded.lang, mode = excluded.mode, last_opened = excluded.last_opened`,
		contest, idx, st.Lang, st.Mode, at.Unix())
	return err
}

// AllSubmissions returns every stored Submission, oldest first.
func (s *Store) AllSubmissions() ([]cf.Submission, error) {
	rows, err := s.db.Query("SELECT id, contest_id, idx, language, verdict, passed_tests, time_ms, memory_bytes, created_at FROM submissions ORDER BY id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []cf.Submission
	for rows.Next() {
		var x cf.Submission
		if err := rows.Scan(&x.ID, &x.Problem.ContestID, &x.Problem.Index, &x.Language, &x.Verdict, &x.PassedTests, &x.TimeMS, &x.MemoryBytes, &x.Created); err != nil {
			return nil, err
		}
		out = append(out, x)
	}
	return out, rows.Err()
}

// Session returns the running contest session, nil if none.
func (s *Store) Session() (*session.Session, error) {
	var x session.Session
	var problems string
	err := s.db.QueryRow("SELECT contest_id, name, mode, start_at, end_at, problems FROM session WHERE id = 1").Scan(&x.ContestID, &x.Name, &x.Mode, &x.Start, &x.End, &problems)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	if problems != "" {
		err = json.Unmarshal([]byte(problems), &x.Problems)
	}
	return &x, err
}

// SaveSession starts (or replaces) the contest session.
func (s *Store) SaveSession(x session.Session) error {
	problems := ""
	if len(x.Problems) > 0 {
		b, err := json.Marshal(x.Problems)
		if err != nil {
			return err
		}
		problems = string(b)
	}
	_, err := s.db.Exec(`INSERT OR REPLACE INTO session(id, contest_id, name, mode, start_at, end_at, problems) VALUES(1,?,?,?,?,?,?)`,
		x.ContestID, x.Name, x.Mode, x.Start, x.End, problems)
	return err
}

// SessionStats returns what verd recorded about the running session (empty if none).
func (s *Store) SessionStats() (session.Stats, error) {
	var raw string
	err := s.db.QueryRow("SELECT stats FROM session WHERE id = 1").Scan(&raw)
	st := session.Stats{}
	if errors.Is(err, sql.ErrNoRows) || raw == "" {
		return st, nil
	}
	if err != nil {
		return st, err
	}
	return st, json.Unmarshal([]byte(raw), &st)
}

// SaveSessionStats adds st to the running session's stats; without a session it does nothing.
// An editor can record runs while the TUI counts seconds, so it merges rather than replaces.
func (s *Store) SaveSessionStats(st session.Stats) error {
	return s.UpdateSessionStats(func(saved session.Stats) { saved.Merge(st) })
}

// UpdateSessionStats changes the running session's stats under the write lock.
func (s *Store) UpdateSessionStats(change func(session.Stats)) error {
	ctx := context.Background()
	conn, err := s.db.Conn(ctx)
	if err != nil {
		return err
	}
	defer conn.Close()
	if _, err := conn.ExecContext(ctx, "BEGIN IMMEDIATE"); err != nil {
		return err
	}
	err = func() error {
		var raw string
		err := conn.QueryRowContext(ctx, "SELECT stats FROM session WHERE id = 1").Scan(&raw)
		if errors.Is(err, sql.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}
		st := session.Stats{}
		if raw != "" {
			if err := json.Unmarshal([]byte(raw), &st); err != nil {
				return err
			}
		}
		change(st)
		b, err := json.Marshal(st)
		if err != nil {
			return err
		}
		_, err = conn.ExecContext(ctx, "UPDATE session SET stats = ? WHERE id = 1", string(b))
		return err
	}()
	if err != nil {
		conn.ExecContext(ctx, "ROLLBACK")
		return err
	}
	_, err = conn.ExecContext(ctx, "COMMIT")
	return err
}

// SaveMeta stores value under key.
func (s *Store) SaveMeta(key, value string) error {
	_, err := s.db.Exec("INSERT OR REPLACE INTO meta(key, value) VALUES(?,?)", key, value)
	return err
}

// EndSession forgets the contest session.
func (s *Store) EndSession() error {
	_, err := s.db.Exec("DELETE FROM session")
	return err
}

// Materials returns a contest's cached "Contest materials" list (JSON written by the caller) and
// when it was fetched; ok is false if it was never fetched.
func (s *Store) Materials(contest int) (data string, at time.Time, ok bool, err error) {
	var ts int64
	err = s.db.QueryRow("SELECT data, fetched_at FROM contest_materials WHERE contest_id = ?", contest).Scan(&data, &ts)
	if errors.Is(err, sql.ErrNoRows) {
		return "", time.Time{}, false, nil
	}
	return data, time.Unix(ts, 0), err == nil, err
}

func (s *Store) SaveMaterials(contest int, data string, at time.Time) error {
	_, err := s.db.Exec("INSERT OR REPLACE INTO contest_materials(contest_id, data, fetched_at) VALUES(?,?,?)", contest, data, at.Unix())
	return err
}

// Blog returns a cached blog post, nil if it was never fetched.
func (s *Store) Blog(id int) (*cf.BlogEntry, error) {
	b := cf.BlogEntry{ID: id}
	err := s.db.QueryRow("SELECT title, locale, content FROM blog_entries WHERE id = ?", id).Scan(&b.Title, &b.Locale, &b.Content)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return &b, err
}

func (s *Store) SaveBlog(b *cf.BlogEntry, at time.Time) error {
	_, err := s.db.Exec("INSERT OR REPLACE INTO blog_entries(id, title, locale, content, fetched_at) VALUES(?,?,?,?,?)", b.ID, b.Title, b.Locale, b.Content, at.Unix())
	return err
}
