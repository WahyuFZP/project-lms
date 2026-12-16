<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'target_formation_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /** @var list<string> */
    protected $appends = ['avatar'];

    /** Default 3D character per gender the user picked. Keep in step with gender-field.tsx. */
    public const DEFAULT_AVATARS = ['f' => 'f7', 'm' => 'm4'];

    /** The avatar key carries the gender as its first letter; null until the user picks one. */
    public function gender(): ?string
    {
        return $this->getRawOriginal('avatar')[0] ?? null;
    }

    /** Gives the default character, but keeps the current one when it already matches. */
    public function setGender(string $gender): static
    {
        return $gender === $this->gender() ? $this : $this->forceFill(['avatar' => self::DEFAULT_AVATARS[$gender]]);
    }

    /** Stock avatar key (f1..f8, m1..m8) to its public URL; anything else shows initials. */
    public static function avatarUrl(?string $key): ?string
    {
        return $key && preg_match('/^[fm][1-8]$/', $key) ? "/avatars/{$key}.png" : null;
    }

    /** @return Attribute<string|null, never> */
    protected function avatar(): Attribute
    {
        return Attribute::get(fn (?string $value) => self::avatarUrl($value));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
