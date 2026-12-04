package main

import (
	"bytes"
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Integration tests against a real Postgres: TEST_DATABASE_URL (its public schema is wiped).
var (
	eng    *Engine
	srv    *httptest.Server
	priv   ed25519.PrivateKey
	nextID atomic.Int64
)

const fixture = `
INSERT INTO topics (id, type, name) VALUES (1, 'TWK', 'Pancasila'), (2, 'TKP', 'Pelayanan');
INSERT INTO blueprints (id, name, duration_sec, sections, passing_grade)
VALUES (1, 'mini', 600, '[]', '{"TWK": 10, "TKP": 4}');
INSERT INTO exam_packages (id, blueprint_id, name) VALUES (1, 1, 'mini');
INSERT INTO questions (id, topic_id, body, status) VALUES
  (1, 1, '{"text":"q1"}', 'published'), (2, 1, '{"text":"q2"}', 'published'), (3, 2, '{"text":"q3"}', 'published');
INSERT INTO question_options (id, question_id, label, body, weight) VALUES
  (11, 1, 'A', '{"text":"key"}', 5), (12, 1, 'B', '{}', 0), (13, 1, 'C', '{}', 0), (14, 1, 'D', '{}', 0),
  (21, 2, 'A', '{"text":"key"}', 5), (22, 2, 'B', '{}', 0),
  (31, 3, 'A', '{}', 1), (32, 3, 'B', '{}', 4), (33, 3, 'C', '{}', 5);
INSERT INTO package_questions (package_id, question_id, section, position) VALUES
  (1, 1, 'TWK', 1), (1, 2, 'TWK', 2), (1, 3, 'TKP', 3);`

func TestMain(m *testing.M) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		fmt.Println("TEST_DATABASE_URL not set; skipping integration tests")
		os.Exit(0)
	}
	ctx := context.Background()
	db, err := pgxpool.New(ctx, url)
	if err != nil {
		panic(err)
	}
	schema, err := os.ReadFile("../laravel/database/sql/exam.sql")
	if err != nil {
		panic(err)
	}
	for _, sql := range []string{"DROP SCHEMA public CASCADE; CREATE SCHEMA public;", string(schema), fixture} {
		if _, err := db.Exec(ctx, sql); err != nil {
			panic(err)
		}
	}
	var pub ed25519.PublicKey
	pub, priv, _ = ed25519.GenerateKey(rand.Reader)
	eng = &Engine{db: db, pub: pub, limiter: newLimiter(1000, 1000)}
	srv = httptest.NewServer(eng.Routes("https://app.test"))
	code := m.Run()
	srv.Close()
	db.Close()
	os.Exit(code)
}

// newSession plays Laravel's start step: a session whose deadline is now() + offset.
func newSession(t *testing.T, offset string) (sid, token string) {
	t.Helper()
	n := nextID.Add(1)
	sid = fmt.Sprintf("S%025d", n)
	if _, err := eng.db.Exec(context.Background(),
		`INSERT INTO exam_sessions (id, user_id, package_id, deadline_at, option_seed) VALUES ($1, $2, 1, now() + $3::interval, $2)`,
		sid, n, offset); err != nil {
		t.Fatal(err)
	}
	return sid, sign(t, sid, time.Now().Add(time.Hour))
}

func sign(t *testing.T, sid string, exp time.Time) string {
	t.Helper()
	tok, err := jwt.NewWithClaims(jwt.SigningMethodEdDSA, jwt.MapClaims{"sub": "1", "sid": sid, "exp": exp.Unix()}).SignedString(priv)
	if err != nil {
		t.Fatal(err)
	}
	return tok
}

func call(t *testing.T, method, path, token, body string) (int, []byte) {
	t.Helper()
	req, _ := http.NewRequest(method, srv.URL+path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var buf bytes.Buffer
	buf.ReadFrom(res.Body)
	return res.StatusCode, buf.Bytes()
}

func answer(t *testing.T, sid, tok string, qid, opt, seq int, want int) {
	t.Helper()
	if code, body := call(t, "PUT", fmt.Sprintf("/v1/sessions/%s/answers/%d", sid, qid), tok,
		fmt.Sprintf(`{"option_id":%d,"flagged":false,"seq":%d}`, opt, seq)); code != want {
		t.Fatalf("answer q%d opt%d seq%d: got %d %s, want %d", qid, opt, seq, code, body, want)
	}
}

func TestQuestionsHideWeightsAndShuffleIsStable(t *testing.T) {
	sid, tok := newSession(t, "10 minutes")
	code, first := call(t, "GET", "/v1/sessions/"+sid+"/questions", tok, "")
	if code != 200 {
		t.Fatalf("got %d %s", code, first)
	}
	if bytes.Contains(first, []byte("weight")) || bytes.Contains(first, []byte("label")) {
		t.Fatalf("response leaks weight/label: %s", first)
	}
	_, second := call(t, "GET", "/v1/sessions/"+sid+"/questions", tok, "")
	if !bytes.Equal(first, second) {
		t.Fatal("option order changed between calls for the same session")
	}
	var out struct{ Questions []question }
	json.Unmarshal(first, &out)
	if len(out.Questions) != 3 || out.Questions[0].ID != 1 || out.Questions[2].Section != "TKP" || len(out.Questions[0].Options) != 4 {
		t.Fatalf("unexpected questions: %+v", out.Questions)
	}
}

func TestAnswerUpsertKeepsHighestSeq(t *testing.T) {
	sid, tok := newSession(t, "10 minutes")
	answer(t, sid, tok, 1, 11, 2, 204)
	answer(t, sid, tok, 1, 12, 1, 204) // late retry of an older write: accepted, ignored
	answer(t, sid, tok, 1, 21, 3, 422) // option of another question
	answer(t, sid, tok, 99, 11, 4, 422)
	if code, _ := call(t, "PUT", "/v1/sessions/"+sid+"/answers/1", tok, `{"option_id":null,"flagged":true,"seq":0}`); code != 400 {
		t.Fatalf("seq 0 accepted: %d", code)
	}

	_, body := call(t, "GET", "/v1/sessions/"+sid, tok, "")
	var s struct {
		Status  string
		Answers []answerState
	}
	json.Unmarshal(body, &s)
	if s.Status != "active" || len(s.Answers) != 1 || *s.Answers[0].OptionID != 11 || s.Answers[0].Seq != 2 {
		t.Fatalf("unexpected session state: %s", body)
	}

	// clearing an answer and flagging it
	if code, _ := call(t, "PUT", "/v1/sessions/"+sid+"/answers/1", tok, `{"option_id":null,"flagged":true,"seq":5}`); code != 204 {
		t.Fatalf("clear answer: %d", code)
	}
	_, body = call(t, "GET", "/v1/sessions/"+sid, tok, "")
	json.Unmarshal(body, &s)
	if s.Answers[0].OptionID != nil || !s.Answers[0].Flagged {
		t.Fatalf("answer not cleared/flagged: %s", body)
	}
}

func TestSubmitScoresOnceAndClosesSession(t *testing.T) {
	sid, tok := newSession(t, "10 minutes")
	answer(t, sid, tok, 1, 11, 1, 204) // TWK +5
	answer(t, sid, tok, 2, 22, 1, 204) // TWK +0
	answer(t, sid, tok, 3, 32, 1, 204) // TKP +4

	code, first := call(t, "POST", "/v1/sessions/"+sid+"/submit", tok, "")
	if code != 200 {
		t.Fatalf("submit: %d %s", code, first)
	}
	var r result
	json.Unmarshal(first, &r)
	if r.Scores["TWK"] != 5 || r.Scores["TKP"] != 4 || r.Total != 9 || r.Passed {
		t.Fatalf("wrong score: %s", first)
	}
	if r.PerTopic["1"] != (topicStat{Score: 5, Max: 10, Answered: 2}) || r.PerTopic["2"] != (topicStat{Score: 4, Max: 5, Answered: 1}) {
		t.Fatalf("wrong per_topic: %s", first)
	}
	_, second := call(t, "POST", "/v1/sessions/"+sid+"/submit", tok, "")
	if !bytes.Equal(first, second) {
		t.Fatalf("second submit differs: %s vs %s", first, second)
	}
	answer(t, sid, tok, 2, 21, 2, 409)
}

func TestSubmitPassesWhenEverySectionMeetsGrade(t *testing.T) {
	sid, tok := newSession(t, "10 minutes")
	answer(t, sid, tok, 1, 11, 1, 204)
	answer(t, sid, tok, 2, 21, 1, 204)
	answer(t, sid, tok, 3, 31, 1, 204) // TKP 1 < 4
	_, body := call(t, "POST", "/v1/sessions/"+sid+"/submit", tok, "")
	var r result
	json.Unmarshal(body, &r)
	if r.Passed {
		t.Fatalf("passed with TKP below grade: %s", body)
	}

	sid, tok = newSession(t, "10 minutes")
	answer(t, sid, tok, 1, 11, 1, 204)
	answer(t, sid, tok, 2, 21, 1, 204)
	answer(t, sid, tok, 3, 33, 1, 204)
	_, body = call(t, "POST", "/v1/sessions/"+sid+"/submit", tok, "")
	json.Unmarshal(body, &r)
	if !r.Passed || r.Total != 15 {
		t.Fatalf("expected pass with 15: %s", body)
	}
}

func TestDeadlineRejectsAnswersAndAutoSubmits(t *testing.T) {
	inGrace, tok1 := newSession(t, "-2 seconds")
	answer(t, inGrace, tok1, 1, 11, 1, 204) // within the 5 s grace

	late, tok2 := newSession(t, "-1 minute")
	answer(t, late, tok2, 1, 11, 1, 409)

	n, err := eng.autoSubmit(context.Background())
	if err != nil || n != 1 {
		t.Fatalf("autoSubmit = %d, %v; want 1 (only the session past grace)", n, err)
	}
	if n, _ := eng.autoSubmit(context.Background()); n != 0 {
		t.Fatalf("second autoSubmit took %d sessions", n)
	}
	_, body := call(t, "GET", "/v1/sessions/"+late, tok2, "")
	if !bytes.Contains(body, []byte(`"status":"submitted"`)) {
		t.Fatalf("late session not submitted: %s", body)
	}
	call(t, "POST", "/v1/sessions/"+inGrace+"/submit", tok1, "") // close it so it doesn't leak into other tests
}

func TestAuth(t *testing.T) {
	sid, _ := newSession(t, "10 minutes")
	_, otherTok := newSession(t, "10 minutes")
	cases := map[string]struct {
		token string
		want  int
	}{
		"no token":      {"", 401},
		"other session": {otherTok, 403},
		"expired":       {sign(t, sid, time.Now().Add(-time.Minute)), 401},
		"garbage":       {"abc.def.ghi", 401},
	}
	for name, c := range cases {
		if code, _ := call(t, "GET", "/v1/sessions/"+sid, c.token, ""); code != c.want {
			t.Errorf("%s: got %d want %d", name, code, c.want)
		}
	}
	_, wrongKey, _ := ed25519.GenerateKey(rand.Reader)
	forged, _ := jwt.NewWithClaims(jwt.SigningMethodEdDSA, jwt.MapClaims{"sid": sid, "exp": time.Now().Add(time.Hour).Unix()}).SignedString(wrongKey)
	if code, _ := call(t, "GET", "/v1/sessions/"+sid, forged, ""); code != 401 {
		t.Errorf("forged token: got %d", code)
	}
}

func TestPreflight(t *testing.T) {
	code, _ := call(t, "OPTIONS", "/v1/sessions/x/answers/1", "", "")
	if code != 204 {
		t.Fatalf("preflight: %d", code)
	}
}

func TestLimiter(t *testing.T) {
	l := newLimiter(5, 2)
	if !l.allow("a") || !l.allow("a") || l.allow("a") || !l.allow("b") {
		t.Fatal("token bucket did not cap burst per key")
	}
}
