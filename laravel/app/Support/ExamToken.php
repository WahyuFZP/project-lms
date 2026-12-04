<?php

namespace App\Support;

use DateTimeInterface;
use RuntimeException;

// EdDSA JWT the Go engine verifies with the matching public key (PRD: sub, sid, exp = deadline + 10 min).
class ExamToken
{
    public static function sign(string $sessionId, int $userId, DateTimeInterface $deadline): string
    {
        $key = base64_decode((string) config('services.exam_engine.private_key'), true);
        if ($key === false || strlen($key) !== SODIUM_CRYPTO_SIGN_SECRETKEYBYTES) {
            throw new RuntimeException('JWT_PRIVATE_KEY must be a base64 raw 64-byte Ed25519 secret key');
        }

        $b64 = fn (string $s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $unsigned = $b64(json_encode(['alg' => 'EdDSA', 'typ' => 'JWT'])).'.'.$b64(json_encode([
            'sub' => (string) $userId,
            'sid' => $sessionId,
            'exp' => $deadline->getTimestamp() + 600,
        ]));

        return $unsigned.'.'.$b64(sodium_crypto_sign_detached($unsigned, $key));
    }
}
