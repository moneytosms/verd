package practice

import (
	"database/sql"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"time"

	"github.com/moneytosms/verd/internal/runner"
	_ "modernc.org/sqlite"
)

// Journal keeps source-independent practice notes and a single counterexample
// per solution. Separating it from the public problem cache means it can live
// in a private directory, and a replay never modifies tests/ or a verdict.
type Journal struct{ db *sql.DB }

type Review struct {
	Path    string `json:"path"`
	ID      string `json:"id"`
	Note    string `json:"note"`
	Due     int64  `json:"due"`
	Reviews int    `json:"reviews"`
}

type Summary struct {
	Path      string `json:"path"`
	ID        string `json:"id"`
	Revision  string `json:"revision"`
	Name      string `json:"name"`
	Verdict   string `json:"verdict"`
	Seed      int    `json:"seed"`
	LastSeed  int    `json:"last_seed"`
	Timestamp int64  `json:"timestamp"`
}

type Failure struct {
	Summary
	Input     string      `json:"input"`
	Expected  string      `json:"expected"`
	Actual    string      `json:"actual"`
	Stderr    string      `json:"stderr"`
	Truncated bool        `json:"truncated"`
	Mode      runner.Mode `json:"mode"`
	Epsilon   float64     `json:"epsilon"`
	TimeMS    int         `json:"limit_ms"`
	MemoryMB  int         `json:"limit_mb"`
	Checker   bool        `json:"checker"`
}

func Open(dir string) (*Journal, error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	u := url.URL{Scheme: "file", Path: filepath.Join(dir, "practice.db"), RawQuery: "_pragma=busy_timeout(2000)"}
	db, err := sql.Open("sqlite", u.String())
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	_, err = db.Exec(`CREATE TABLE IF NOT EXISTS redo (
		root TEXT, path TEXT PRIMARY KEY, id TEXT, note TEXT, due INTEGER, reviews INTEGER);
	CREATE INDEX IF NOT EXISTS queue ON redo(root,due,path);
	CREATE TABLE IF NOT EXISTS replay (
		root TEXT, path TEXT PRIMARY KEY, id TEXT, revision TEXT, name TEXT, verdict TEXT,
		seed INTEGER, last_seed INTEGER, at INTEGER, input BLOB, expected BLOB, actual BLOB,
		stderr BLOB, truncated INTEGER, mode TEXT, epsilon REAL, ms INTEGER, mb INTEGER, checker INTEGER);
	CREATE INDEX IF NOT EXISTS recent ON replay(root,at DESC,path)`)
	if err != nil {
		db.Close()
		return nil, err
	}
	return &Journal{db}, nil
}

func (j *Journal) Close() error { return j.db.Close() }

func (j *Journal) Add(root, path, id, note string, now time.Time) error {
	if len(note) > 4096 {
		return errors.New("keep your review note under 4096 bytes")
	}
	_, err := j.db.Exec(`INSERT INTO redo VALUES(?,?,?,?,?,0) ON CONFLICT(path) DO UPDATE
	SET note=CASE WHEN excluded.note='' THEN redo.note ELSE excluded.note END, due=excluded.due`, root, path, id, note, now.Unix())
	return err
}

func changed(r sql.Result, err error) error {
	if err != nil {
		return err
	}
	if n, e := r.RowsAffected(); e != nil {
		return e
	} else if n == 0 {
		return errors.New("no saved entry for this file")
	}
	return nil
}

// Later schedules the next review one, three, seven, then fourteen days out.
func (j *Journal) Later(path string, now time.Time) error {
	return changed(j.db.Exec(`UPDATE redo SET due=?+86400*(CASE reviews WHEN 0 THEN 1 WHEN 1 THEN 3 WHEN 2 THEN 7 ELSE 14 END),
	reviews=reviews+1 WHERE path=?`, now.Unix(), path))
}

func (j *Journal) Done(path string) error {
	return changed(j.db.Exec("DELETE FROM redo WHERE path=?", path))
}
func (j *Journal) Forget(path string) error {
	return changed(j.db.Exec("DELETE FROM replay WHERE path=?", path))
}

func (j *Journal) Queue(root string) ([]Review, error) {
	return queue(j.db, root)
}

type queryer interface {
	Query(string, ...any) (*sql.Rows, error)
}

func queue(db queryer, root string) ([]Review, error) {
	rows, err := db.Query("SELECT path,id,note,due,reviews FROM redo WHERE root=? ORDER BY due,path", root)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Review{}
	for rows.Next() {
		var r Review
		if err := rows.Scan(&r.Path, &r.ID, &r.Note, &r.Due, &r.Reviews); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

const MaxCase = 4 << 20
const maxLog = 64 << 10

func (j *Journal) Save(root string, f Failure) error {
	if len(f.Input) > MaxCase || len(f.Expected) > MaxCase {
		return fmt.Errorf("case larger than %d bytes; not saved", MaxCase)
	}
	if len(f.Actual) > maxLog || len(f.Stderr) > maxLog {
		f.Truncated = true
		f.Actual = f.Actual[:min(len(f.Actual), maxLog)]
		f.Stderr = f.Stderr[:min(len(f.Stderr), maxLog)]
	}
	_, err := j.db.Exec(`INSERT OR REPLACE INTO replay VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		root, f.Path, f.ID, f.Revision, f.Name, f.Verdict, f.Seed, f.LastSeed, f.Timestamp, []byte(f.Input), []byte(f.Expected),
		[]byte(f.Actual), []byte(f.Stderr), f.Truncated, f.Mode, f.Epsilon, f.TimeMS, f.MemoryMB, f.Checker)
	return err
}

const summaryColumns = "path,id,revision,name,verdict,seed,last_seed,at"

func (f *Summary) fields() []any {
	return []any{&f.Path, &f.ID, &f.Revision, &f.Name, &f.Verdict, &f.Seed, &f.LastSeed, &f.Timestamp}
}

const allColumns = summaryColumns + ",input,expected,actual,stderr,truncated,mode,epsilon,ms,mb,checker"

func (j *Journal) Load(path string) (Failure, error) {
	return scanFailure(j.db.QueryRow("SELECT "+allColumns+" FROM replay WHERE path=?", path))
}
func scanFailure(row interface{ Scan(...any) error }) (Failure, error) {
	var f Failure
	err := row.Scan(append(f.fields(), &f.Input, &f.Expected, &f.Actual, &f.Stderr, &f.Truncated, &f.Mode, &f.Epsilon, &f.TimeMS, &f.MemoryMB, &f.Checker)...)
	if errors.Is(err, sql.ErrNoRows) {
		err = errors.New("no saved failure for this file")
	}
	return f, err
}

func (j *Journal) Recent(root string) ([]Summary, error) {
	rows, err := j.db.Query("SELECT "+summaryColumns+" FROM replay WHERE root=? ORDER BY at DESC,path", root)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Summary{}
	for rows.Next() {
		var s Summary
		if err := rows.Scan(s.fields()...); err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}
