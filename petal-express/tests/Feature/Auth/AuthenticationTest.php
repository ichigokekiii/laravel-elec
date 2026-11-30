<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_a_token_and_the_user(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonPath('user.role', 'user');
        $this->assertNotEmpty($response->json('token'));

        // no remember box means the token dies after a day
        $token = PersonalAccessToken::findToken($response->json('token'));
        $this->assertSame('react', $token->name);
        $this->assertNotNull($token->expires_at);
    }

    public function test_remember_me_token_never_expires(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
            'remember' => true,
        ]);

        $this->assertNull(PersonalAccessToken::findToken($response->json('token'))->expires_at);
    }

    public function test_wrong_password_gets_422_on_email_and_no_token(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(422)
            ->assertJsonPath('errors.email.0', trans('auth.failed'))
            ->assertJsonMissingPath('token');

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_sixth_try_is_throttled(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong-password'])
                ->assertJsonPath('errors.email.0', trans('auth.failed'));
        }

        $response = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password']);

        $response->assertStatus(422);
        $this->assertStringContainsString('Too many login attempts', $response->json('errors.email.0'));
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_logout_deletes_only_the_current_token(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('react')->plainTextToken;
        $other = $user->createToken('react')->plainTextToken;

        $this->withToken($current)->postJson('/api/logout')->assertOk();

        $this->assertNull(PersonalAccessToken::findToken($current));
        $this->assertNotNull(PersonalAccessToken::findToken($other));

        // the guard caches the user between test requests
        $this->app['auth']->forgetGuards();

        $this->withToken($current)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_user_endpoint_needs_a_token(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_user_endpoint_returns_the_user(): void
    {
        $user = User::factory()->admin()->create();
        $token = $user->createToken('react')->plainTextToken;

        $this->withToken($token)->getJson('/api/user')
            ->assertOk()
            ->assertExactJson(['data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => 'admin',
                'email_verified' => true,
            ]]);
    }
}
