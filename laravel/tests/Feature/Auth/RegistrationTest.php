<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Fortify\Features;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->skipUnlessFortifyHas(Features::registration());
    }

    public function test_registration_screen_can_be_rendered()
    {
        $response = $this->get(route('register'));

        $response->assertOk();
    }

    public function test_new_users_can_register()
    {
        $response = $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'gender' => 'f',
            'password' => 'password',
            'password_confirmation' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertDatabaseHas('entitlements', ['user_id' => auth()->id(), 'attempts_left' => 1]);
        $this->assertSame('/avatars/f7.png', auth()->user()->avatar);
    }

    public function test_gender_is_required_and_must_be_known()
    {
        foreach ([null, 'x'] as $gender) {
            $this->post(route('register.store'), [
                'name' => 'Test User', 'email' => 'test@example.com', 'gender' => $gender,
                'password' => 'password', 'password_confirmation' => 'password',
            ])->assertSessionHasErrors('gender');
        }
        $this->assertGuest();
    }
}
