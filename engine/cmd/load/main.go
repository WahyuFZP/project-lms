// Command load is the phase-4 load and durability test for the exam engine (PRD 1.7, fase 4).
// It plays N participants against a throwaway database: start spread over -ramp, fetch the
// session and questions, answer every question with -think pauses, then submit. Failed saves
// are retried like the exam page does (network error, 5xx, 429), so killing the engine mid-run
// tests durability. At the end every ACKed answer is checked against exam_answers.
//
//	load -vus 1000 -ramp 2m -think 4s -package 1
//
// Needs DATABASE_URL (the throwaway DB), ENGINE_URL, and JWT_PRIVATE_KEY matching the engine's key.
package main

import (
	"bytes"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"flag"
	"fmt"
	"math/big"
	mrand "math/rand/v2"
	"net/http"
	"os"
	"slices"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type sample struct {
	op  string
	dur time.Duration
	ok  bool // final outcome after retries
}

type ack struct {
	sid string
	qid int64
	seq int64
}

var (
	mu      sync.Mutex
	samples []sample
	acks    []ack
	tries   = map[string]int{} // every HTTP attempt, by op
	failed  = map[string]int{} // attempts that needed a retry
	client  = &http.Client{Timeout: 10 * time.Second}
)

func main() {
	vus := flag.Int("vus", 1000, "participants")
	ramp := flag.Duration("ramp", 2*time.Minute, "start spike window")
	think := flag.Duration("think", 4*time.Second, "mean pause between answers")
	pkg := flag.Int64("package", 1, "exam package id")
	flag.Parse()

	priv, err := base64.StdEncoding.DecodeString(os.Getenv("JWT_PRIVATE_KEY"))
	if err != nil || len(priv) != ed25519.PrivateKeySize {
		fail("JWT_PRIVATE_KEY must be a base64 64-byte Ed25519 private key")
	}
	engine := os.Getenv("ENGINE_URL")
	ctx := context.Background()
	db, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		fail(err.Error())
	}
	defer db.Close()

	// Participants for this run only; the database is a copy that gets dropped afterwards.
	rows, err := db.Query(ctx, `
		INSERT INTO users (name, email, password, role, email_verified_at, created_at, updated_at)
		SELECT 'Load '||g, 'load-'||g||'-'||$2::text||'@load.test', 'x', 'participant', now(), now(), now()
		FROM generate_series(1, $1) g RETURNING id`, *vus, fmt.Sprint(time.Now().UnixNano()))
	if err != nil {
		fail(err.Error())
	}
	var users []int64
	for rows.Next() {
		var id int64
		rows.Scan(&id)
		users = append(users, id)
	}
	rows.Close()

	start := time.Now()
	var wg sync.WaitGroup
	for i, user := range users {
		wg.Add(1)
		go func() {
			defer wg.Done()
			time.Sleep(time.Duration(float64(*ramp) * float64(i) / float64(len(users))))
			participant(ctx, db, engine, ed25519.PrivateKey(priv), user, *pkg, *think)
		}()
	}
	wg.Wait()
	elapsed := time.Since(start)

	report(elapsed)
	verify(ctx, db)
}

func participant(ctx context.Context, db *pgxpool.Pool, engine string, priv ed25519.PrivateKey, user, pkg int64, think time.Duration) {
	// Laravel's start step: create the session row and sign the engine token.
	t0 := time.Now()
	sid := ulid()
	var deadline time.Time
	err := db.QueryRow(ctx, `
		INSERT INTO exam_sessions (id, user_id, package_id, deadline_at, option_seed)
		SELECT $1, $2, p.id, now() + make_interval(secs => b.duration_sec), $4
		FROM exam_packages p JOIN blueprints b ON b.id = p.blueprint_id WHERE p.id = $3
		RETURNING deadline_at`, sid, user, pkg, mrand.Int64()).Scan(&deadline)
	record("start", time.Since(t0), err == nil)
	if err != nil {
		fmt.Fprintln(os.Stderr, "start:", err)
		return
	}
	token, _ := jwt.NewWithClaims(jwt.SigningMethodEdDSA, jwt.MapClaims{
		"sub": fmt.Sprint(user), "sid": sid, "exp": deadline.Add(10 * time.Minute).Unix(),
	}).SignedString(priv)

	base := engine + "/v1/sessions/" + sid
	if _, ok := call("session", "GET", base, token, nil); !ok {
		return
	}
	body, ok := call("questions", "GET", base+"/questions", token, nil)
	if !ok {
		return
	}
	var qs struct {
		Questions []struct {
			ID      int64 `json:"id"`
			Options []struct {
				ID int64 `json:"id"`
			} `json:"options"`
		} `json:"questions"`
	}
	if json.Unmarshal(body, &qs) != nil {
		record("questions", 0, false)
		return
	}
	for i, q := range qs.Questions {
		time.Sleep(time.Duration(float64(think) * (0.5 + mrand.Float64())))
		seq := int64(i + 1)
		payload, _ := json.Marshal(map[string]any{"option_id": q.Options[mrand.IntN(len(q.Options))].ID, "flagged": false, "seq": seq})
		if _, ok := call("save", "PUT", fmt.Sprintf("%s/answers/%d", base, q.ID), token, payload); ok {
			mu.Lock()
			acks = append(acks, ack{sid, q.ID, seq})
			mu.Unlock()
		}
	}
	call("submit", "POST", base+"/submit", token, nil)
}

// call retries like the exam page: network errors, 5xx and 429 are retried for up to two minutes.
func call(op, method, url, token string, payload []byte) ([]byte, bool) {
	giveUp := time.Now().Add(2 * time.Minute)
	for {
		req, _ := http.NewRequest(method, url, bytes.NewReader(payload))
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("Content-Type", "application/json")
		t0 := time.Now()
		res, err := client.Do(req)
		dur := time.Since(t0)
		var body []byte
		status := 0
		if err == nil {
			body = readAll(res)
			status = res.StatusCode
		}
		retry := err != nil || status >= 500 || status == 429
		mu.Lock()
		tries[op]++
		if retry {
			failed[op]++
		}
		mu.Unlock()
		if !retry || time.Now().After(giveUp) {
			ok := status >= 200 && status < 300
			record(op, dur, ok)
			if !ok {
				fmt.Fprintf(os.Stderr, "%s %s -> %d %v %s\n", method, url, status, err, body)
			}
			return body, ok
		}
		time.Sleep(time.Second + time.Duration(mrand.IntN(1000))*time.Millisecond)
	}
}

func readAll(res *http.Response) []byte {
	defer res.Body.Close()
	var b bytes.Buffer
	b.ReadFrom(res.Body)
	return b.Bytes()
}

func record(op string, d time.Duration, ok bool) {
	mu.Lock()
	samples = append(samples, sample{op, d, ok})
	mu.Unlock()
}

func report(elapsed time.Duration) {
	byOp := map[string][]time.Duration{}
	bad := map[string]int{}
	for _, s := range samples {
		byOp[s.op] = append(byOp[s.op], s.dur)
		if !s.ok {
			bad[s.op]++
		}
	}
	fmt.Printf("duration %s, saves/s %.1f\n", elapsed.Round(time.Second), float64(len(byOp["save"]))/elapsed.Seconds())
	fmt.Println("op         n       p50     p95     p99     max    final-errors  retried-attempts")
	for _, op := range []string{"start", "session", "questions", "save", "submit"} {
		d := byOp[op]
		if len(d) == 0 {
			continue
		}
		slices.Sort(d)
		pct := func(p float64) time.Duration { return d[min(len(d)-1, int(p*float64(len(d))))].Round(time.Millisecond) }
		fmt.Printf("%-9s %6d %7s %7s %7s %7s  %5d (%.3f%%)  %d/%d\n", op, len(d), pct(.5), pct(.95), pct(.99), d[len(d)-1].Round(time.Millisecond),
			bad[op], 100*float64(bad[op])/float64(len(d)), failed[op], tries[op])
	}
}

// verify: every answer the engine ACKed (204) must be in exam_answers with at least that seq.
func verify(ctx context.Context, db *pgxpool.Pool) {
	sids := make([]string, len(acks))
	qids := make([]int64, len(acks))
	seqs := make([]int64, len(acks))
	for i, a := range acks {
		sids[i], qids[i], seqs[i] = a.sid, a.qid, a.seq
	}
	var lost int
	err := db.QueryRow(ctx, `
		SELECT COUNT(*) FROM unnest($1::text[], $2::bigint[], $3::bigint[]) AS a(sid, qid, seq)
		WHERE NOT EXISTS (SELECT 1 FROM exam_answers x WHERE x.session_id = a.sid AND x.question_id = a.qid AND x.seq >= a.seq)`,
		sids, qids, seqs).Scan(&lost)
	if err != nil {
		fail(err.Error())
	}
	var scored int
	db.QueryRow(ctx, `SELECT COUNT(*) FROM exam_results r JOIN exam_sessions s ON s.id = r.session_id WHERE s.id = ANY($1)`, uniq(sids)).Scan(&scored)
	fmt.Printf("acked answers %d, lost %d; sessions scored %d\n", len(acks), lost, scored)
}

func uniq(s []string) []string {
	s = slices.Clone(s)
	slices.Sort(s)
	return slices.Compact(s)
}

func fail(msg string) {
	fmt.Fprintln(os.Stderr, msg)
	os.Exit(1)
}

// ulid returns a 26-char Crockford base32 ULID, like cmd/dev.
func ulid() string {
	const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
	var b [16]byte
	ms := uint64(time.Now().UnixMilli())
	for i := 5; i >= 0; i-- {
		b[i], ms = byte(ms), ms>>8
	}
	rand.Read(b[6:])
	n := new(big.Int).SetBytes(b[:])
	out := make([]byte, 26)
	for i := 25; i >= 0; i-- {
		out[i] = alphabet[new(big.Int).And(n, big.NewInt(31)).Int64()]
		n.Rsh(n, 5)
	}
	return string(out)
}
