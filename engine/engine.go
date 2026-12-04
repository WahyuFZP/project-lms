package main

import (
	"context"
	"crypto/ed25519"
	"encoding/json"
	"errors"
	"log/slog"
	"math/rand/v2"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Answers are accepted until deadline + grace; auto-submit only takes sessions past that point.
const grace = "5 seconds"

type Engine struct {
	db      *pgxpool.Pool
	pub     ed25519.PublicKey
	limiter *limiter
	cache   sync.Map // package_id -> []question (packages are immutable snapshots)
}

type option struct {
	ID   int64           `json:"id"`
	Body json.RawMessage `json:"body"`
}

type question struct {
	ID      int64           `json:"id"`
	Section string          `json:"section"`
	Body    json.RawMessage `json:"body"`
	Options []option        `json:"options"` // never carries weight
}

type topicStat struct {
	Score    int `json:"score"`
	Max      int `json:"max"`
	Answered int `json:"answered"`
}

type result struct {
	Scores   map[string]int       `json:"scores"`
	Total    int                  `json:"total"`
	Passed   bool                 `json:"passed"`
	PerTopic map[string]topicStat `json:"per_topic"`
}

func (e *Engine) Routes(allowedOrigin string) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusNoContent) })
	mux.Handle("GET /v1/sessions/{sid}", e.auth(e.getSession))
	mux.Handle("GET /v1/sessions/{sid}/questions", e.auth(e.getQuestions))
	mux.Handle("PUT /v1/sessions/{sid}/answers/{qid}", e.auth(e.putAnswer))
	mux.Handle("POST /v1/sessions/{sid}/submit", e.auth(e.submit))
	return cors(allowedOrigin, mux)
}

func cors(origin string, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		}
		if r.Method == http.MethodOptions {
			w.Header().Set("Access-Control-Allow-Methods", "GET, PUT, POST")
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Max-Age", "600")
			w.WriteHeader(http.StatusNoContent)
			return
		}
		h.ServeHTTP(w, r)
	})
}

// auth verifies the EdDSA token Laravel signed and pins it to the session in the path.
func (e *Engine) auth(next http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok {
			httpError(w, http.StatusUnauthorized, "missing bearer token")
			return
		}
		claims := jwt.MapClaims{}
		_, err := jwt.ParseWithClaims(raw, claims, func(*jwt.Token) (any, error) { return e.pub, nil },
			jwt.WithValidMethods([]string{"EdDSA"}), jwt.WithExpirationRequired())
		if err != nil {
			httpError(w, http.StatusUnauthorized, "invalid token")
			return
		}
		sid := r.PathValue("sid")
		if claimSID, _ := claims["sid"].(string); claimSID == "" || claimSID != sid {
			httpError(w, http.StatusForbidden, "token not valid for this session")
			return
		}
		if !e.limiter.allow(sid) {
			httpError(w, http.StatusTooManyRequests, "rate limited")
			return
		}
		next(w, r)
	})
}

type answerState struct {
	QuestionID int64  `json:"question_id"`
	OptionID   *int64 `json:"option_id"`
	Flagged    bool   `json:"flagged"`
	Seq        int64  `json:"seq"`
}

func (e *Engine) getSession(w http.ResponseWriter, r *http.Request) {
	sid := r.PathValue("sid")
	var out struct {
		Status     string        `json:"status"`
		DeadlineAt time.Time     `json:"deadline_at"`
		ServerNow  time.Time     `json:"server_now"`
		Answers    []answerState `json:"answers"`
	}
	err := e.db.QueryRow(r.Context(),
		`SELECT status, deadline_at, now() FROM exam_sessions WHERE id = $1`, sid).
		Scan(&out.Status, &out.DeadlineAt, &out.ServerNow)
	if errors.Is(err, pgx.ErrNoRows) {
		httpError(w, http.StatusNotFound, "session not found")
		return
	}
	if err != nil {
		serverError(w, err)
		return
	}
	rows, _ := e.db.Query(r.Context(),
		`SELECT question_id, option_id, flagged, seq FROM exam_answers WHERE session_id = $1 ORDER BY question_id`, sid)
	out.Answers, err = pgx.CollectRows(rows, func(row pgx.CollectableRow) (answerState, error) {
		var a answerState
		return a, row.Scan(&a.QuestionID, &a.OptionID, &a.Flagged, &a.Seq)
	})
	if err != nil {
		serverError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, out)
}

func (e *Engine) getQuestions(w http.ResponseWriter, r *http.Request) {
	var pkg, seed int64
	err := e.db.QueryRow(r.Context(),
		`SELECT package_id, option_seed FROM exam_sessions WHERE id = $1`, r.PathValue("sid")).Scan(&pkg, &seed)
	if errors.Is(err, pgx.ErrNoRows) {
		httpError(w, http.StatusNotFound, "session not found")
		return
	}
	if err != nil {
		serverError(w, err)
		return
	}
	qs, err := e.packageQuestions(r.Context(), pkg)
	if err != nil {
		serverError(w, err)
		return
	}
	out := make([]question, len(qs))
	for i, q := range qs {
		opts := append([]option(nil), q.Options...)
		// Deterministic per (session seed, question): refresh or device switch shows the same order.
		rand.New(rand.NewPCG(uint64(seed), uint64(q.ID))).Shuffle(len(opts), func(a, b int) { opts[a], opts[b] = opts[b], opts[a] })
		q.Options = opts
		out[i] = q
	}
	writeJSON(w, http.StatusOK, map[string]any{"questions": out})
}

func (e *Engine) packageQuestions(ctx context.Context, pkg int64) ([]question, error) {
	if v, ok := e.cache.Load(pkg); ok {
		return v.([]question), nil
	}
	rows, err := e.db.Query(ctx, `
		SELECT pq.question_id, pq.section, q.body, o.id, o.body
		FROM package_questions pq
		JOIN questions q ON q.id = pq.question_id
		JOIN question_options o ON o.question_id = pq.question_id
		WHERE pq.package_id = $1
		ORDER BY pq.position, o.id`, pkg)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var qs []question
	for rows.Next() {
		var q question
		var o option
		if err := rows.Scan(&q.ID, &q.Section, &q.Body, &o.ID, &o.Body); err != nil {
			return nil, err
		}
		if n := len(qs); n == 0 || qs[n-1].ID != q.ID {
			qs = append(qs, q)
		}
		last := &qs[len(qs)-1]
		last.Options = append(last.Options, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	e.cache.Store(pkg, qs)
	return qs, nil
}

func (e *Engine) putAnswer(w http.ResponseWriter, r *http.Request) {
	sid := r.PathValue("sid")
	qid, err := strconv.ParseInt(r.PathValue("qid"), 10, 64)
	if err != nil {
		httpError(w, http.StatusBadRequest, "invalid question id")
		return
	}
	var body struct {
		OptionID *int64 `json:"option_id"`
		Flagged  bool   `json:"flagged"`
		Seq      int64  `json:"seq"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&body); err != nil || body.Seq <= 0 {
		httpError(w, http.StatusBadRequest, "body must be {option_id, flagged, seq>0}")
		return
	}
	// FOR SHARE on the session row serialises with submit's FOR UPDATE, so no answer lands after scoring.
	tag, err := e.db.Exec(r.Context(), `
		INSERT INTO exam_answers (session_id, question_id, option_id, flagged, seq, answered_at)
		SELECT s.id, pq.question_id, $3, $4, $5, now()
		FROM exam_sessions s
		JOIN package_questions pq ON pq.package_id = s.package_id AND pq.question_id = $2
		WHERE s.id = $1 AND s.status = 'active' AND now() <= s.deadline_at + interval '`+grace+`'
		  AND ($3::bigint IS NULL OR EXISTS (SELECT 1 FROM question_options o WHERE o.id = $3 AND o.question_id = $2))
		FOR SHARE OF s
		ON CONFLICT (session_id, question_id) DO UPDATE
		SET option_id = EXCLUDED.option_id, flagged = EXCLUDED.flagged, seq = EXCLUDED.seq, answered_at = EXCLUDED.answered_at
		WHERE exam_answers.seq < EXCLUDED.seq`,
		sid, qid, body.OptionID, body.Flagged, body.Seq)
	if err != nil {
		serverError(w, err)
		return
	}
	if tag.RowsAffected() == 1 {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	// Nothing written: find out whether the request was invalid or just an older seq (a harmless retry).
	var open, inPackage, optionOK bool
	err = e.db.QueryRow(r.Context(), `
		SELECT s.status = 'active' AND now() <= s.deadline_at + interval '`+grace+`',
		       EXISTS (SELECT 1 FROM package_questions pq WHERE pq.package_id = s.package_id AND pq.question_id = $2),
		       $3::bigint IS NULL OR EXISTS (SELECT 1 FROM question_options o WHERE o.id = $3 AND o.question_id = $2)
		FROM exam_sessions s WHERE s.id = $1`, sid, qid, body.OptionID).Scan(&open, &inPackage, &optionOK)
	switch {
	case errors.Is(err, pgx.ErrNoRows):
		httpError(w, http.StatusNotFound, "session not found")
	case err != nil:
		serverError(w, err)
	case !open:
		httpError(w, http.StatusConflict, "session closed")
	case !inPackage || !optionOK:
		httpError(w, http.StatusUnprocessableEntity, "question or option not in this session")
	default:
		w.WriteHeader(http.StatusNoContent)
	}
}

func (e *Engine) submit(w http.ResponseWriter, r *http.Request) {
	var res *result
	err := pgx.BeginFunc(r.Context(), e.db, func(tx pgx.Tx) error {
		var err error
		res, err = finalize(r.Context(), tx, r.PathValue("sid"))
		return err
	})
	if errors.Is(err, pgx.ErrNoRows) {
		httpError(w, http.StatusNotFound, "session not found")
		return
	}
	if err != nil {
		serverError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, res)
}

// finalize scores a session once; later calls return the stored result.
func finalize(ctx context.Context, tx pgx.Tx, sid string) (*result, error) {
	var status string
	var pkg int64
	var passing map[string]int
	err := tx.QueryRow(ctx, `
		SELECT s.status, s.package_id, b.passing_grade
		FROM exam_sessions s
		JOIN exam_packages p ON p.id = s.package_id
		JOIN blueprints b ON b.id = p.blueprint_id
		WHERE s.id = $1
		FOR UPDATE OF s`, sid).Scan(&status, &pkg, &passing)
	if err != nil {
		return nil, err
	}
	res := &result{Scores: map[string]int{}, PerTopic: map[string]topicStat{}}
	if status == "submitted" {
		err := tx.QueryRow(ctx, `SELECT scores, total, passed, per_topic FROM exam_results WHERE session_id = $1`, sid).
			Scan(&res.Scores, &res.Total, &res.Passed, &res.PerTopic)
		return res, err
	}

	// Same formula for every section: TWK/TIU keys weigh 5 and the rest 0, TKP options weigh 1-5.
	rows, err := tx.Query(ctx, `
		SELECT pq.section, q.topic_id, COALESCE(SUM(o.weight), 0), COUNT(*), COUNT(a.option_id)
		FROM package_questions pq
		JOIN questions q ON q.id = pq.question_id
		LEFT JOIN exam_answers a ON a.question_id = pq.question_id AND a.session_id = $1
		LEFT JOIN question_options o ON o.id = a.option_id
		WHERE pq.package_id = $2
		GROUP BY pq.section, q.topic_id`, sid, pkg)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var section string
		var topic int64
		var score, count, answered int
		if err := rows.Scan(&section, &topic, &score, &count, &answered); err != nil {
			rows.Close()
			return nil, err
		}
		res.Scores[section] += score
		res.Total += score
		key := strconv.FormatInt(topic, 10)
		t := res.PerTopic[key]
		res.PerTopic[key] = topicStat{Score: t.Score + score, Max: t.Max + count*5, Answered: t.Answered + answered}
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}
	res.Passed = len(passing) > 0
	for section, min := range passing {
		if res.Scores[section] < min {
			res.Passed = false
		}
	}

	if _, err := tx.Exec(ctx,
		`INSERT INTO exam_results (session_id, scores, total, passed, per_topic) VALUES ($1, $2, $3, $4, $5)`,
		sid, res.Scores, res.Total, res.Passed, res.PerTopic); err != nil {
		return nil, err
	}
	_, err = tx.Exec(ctx, `UPDATE exam_sessions SET status = 'submitted', submitted_at = now() WHERE id = $1`, sid)
	return res, err
}

// autoSubmit scores every session past deadline + grace. Safe on many replicas thanks to SKIP LOCKED.
func (e *Engine) autoSubmit(ctx context.Context) (int, error) {
	total := 0
	for {
		n := 0
		err := pgx.BeginFunc(ctx, e.db, func(tx pgx.Tx) error {
			rows, _ := tx.Query(ctx, `
				SELECT id FROM exam_sessions
				WHERE status = 'active' AND deadline_at < now() - interval '`+grace+`'
				ORDER BY deadline_at LIMIT 100
				FOR UPDATE SKIP LOCKED`)
			ids, err := pgx.CollectRows(rows, pgx.RowTo[string])
			if err != nil {
				return err
			}
			for _, id := range ids {
				if _, err := finalize(ctx, tx, id); err != nil {
					return err
				}
			}
			n = len(ids)
			return nil
		})
		if err != nil {
			return total, err
		}
		total += n
		if n < 100 {
			return total, nil
		}
	}
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func httpError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func serverError(w http.ResponseWriter, err error) {
	slog.Error("request failed", "err", err)
	httpError(w, http.StatusInternalServerError, "internal error")
}

// limiter is a per-session token bucket.
// shortcut: in-memory per replica and wiped every 10 min; move to Redis if per-session limits must hold across replicas.
type limiter struct {
	mu    sync.Mutex
	rate  float64
	burst float64
	reset time.Time
	m     map[string]*bucket
}

type bucket struct {
	tokens float64
	last   time.Time
}

func newLimiter(rate, burst float64) *limiter {
	return &limiter{rate: rate, burst: burst, reset: time.Now(), m: map[string]*bucket{}}
}

func (l *limiter) allow(key string) bool {
	now := time.Now()
	l.mu.Lock()
	defer l.mu.Unlock()
	if now.Sub(l.reset) > 10*time.Minute {
		l.m, l.reset = map[string]*bucket{}, now
	}
	b := l.m[key]
	if b == nil {
		b = &bucket{tokens: l.burst, last: now}
		l.m[key] = b
	}
	b.tokens = min(l.burst, b.tokens+now.Sub(b.last).Seconds()*l.rate)
	b.last = now
	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}
