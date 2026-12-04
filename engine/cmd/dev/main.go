// Command dev stands in for Laravel during phase 1: it makes a key pair and starts sessions.
//
//	dev keygen                        -> prints JWT_PUBLIC_KEY / JWT_PRIVATE_KEY
//	dev session -user 1 -package 1    -> creates an exam_sessions row and prints sid + token
package main

import (
	"context"
	"crypto/ed25519"
	"crypto/rand"
	"encoding/base64"
	"flag"
	"fmt"
	"math/big"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "usage: dev keygen | dev session -user N -package N")
		os.Exit(2)
	}
	var err error
	switch os.Args[1] {
	case "keygen":
		pub, priv, _ := ed25519.GenerateKey(rand.Reader)
		fmt.Printf("JWT_PUBLIC_KEY=%s\nJWT_PRIVATE_KEY=%s\n",
			base64.StdEncoding.EncodeToString(pub), base64.StdEncoding.EncodeToString(priv))
	case "session":
		err = session(os.Args[2:])
	default:
		err = fmt.Errorf("unknown command %q", os.Args[1])
	}
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func session(args []string) error {
	fs := flag.NewFlagSet("session", flag.ExitOnError)
	user := fs.Int64("user", 1, "user id")
	pkg := fs.Int64("package", 1, "exam package id")
	fs.Parse(args)

	priv, err := base64.StdEncoding.DecodeString(os.Getenv("JWT_PRIVATE_KEY"))
	if err != nil || len(priv) != ed25519.PrivateKeySize {
		return fmt.Errorf("JWT_PRIVATE_KEY must be a base64 raw 64-byte Ed25519 private key")
	}
	ctx := context.Background()
	db, err := pgx.Connect(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close(ctx)

	seed, _ := rand.Int(rand.Reader, big.NewInt(1<<62))
	sid := ulid()
	var deadline time.Time
	err = db.QueryRow(ctx, `
		INSERT INTO exam_sessions (id, user_id, package_id, deadline_at, option_seed)
		SELECT $1, $2, p.id, now() + make_interval(secs => b.duration_sec), $4
		FROM exam_packages p JOIN blueprints b ON b.id = p.blueprint_id WHERE p.id = $3
		RETURNING deadline_at`, sid, *user, *pkg, seed.Int64()).Scan(&deadline)
	if err != nil {
		return fmt.Errorf("create session (one active session per user): %w", err)
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodEdDSA, jwt.MapClaims{
		"sub": fmt.Sprint(*user), "sid": sid, "exp": deadline.Add(10 * time.Minute).Unix(),
	}).SignedString(ed25519.PrivateKey(priv))
	if err != nil {
		return err
	}
	fmt.Printf("SID=%s\nTOKEN=%s\n", sid, token)
	return nil
}

// ulid returns a 26-char Crockford base32 ULID (48-bit ms timestamp + 80 random bits).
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
