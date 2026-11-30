<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PasswordConfirmationTest extends TestCase
{
    use RefreshDatabase;

    public function test_password_can_be_confirmed(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/confirm-password', ['password' => 'password'])->assertOk();
    }

    public function test_password_is_not_confirmed_with_invalid_password(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/confirm-password', ['password' => 'wrong-password'])
            ->assertStatus(422)
            ->assertJsonPath('errors.password.0', __('auth.password'));
    }

    public function test_confirm_password_needs_a_token(): void
    {
        $this->postJson('/api/confirm-password', ['password' => 'password'])->assertUnauthorized();
    }
}
