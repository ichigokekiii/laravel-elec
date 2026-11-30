<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_information_can_be_updated(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->patchJson('/api/profile', [
            'name' => 'Test User',
            'email' => 'test@example.com',
        ])->assertOk()
            ->assertJsonPath('message', 'Saved.')
            ->assertJsonPath('data.name', 'Test User')
            ->assertJsonPath('data.email_verified', false);

        $user->refresh();

        $this->assertSame('Test User', $user->name);
        $this->assertSame('test@example.com', $user->email);
        $this->assertNull($user->email_verified_at);
    }

    public function test_email_verification_status_is_unchanged_when_the_email_address_is_unchanged(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->patchJson('/api/profile', [
            'name' => 'Test User',
            'email' => $user->email,
        ])->assertOk();

        $this->assertNotNull($user->refresh()->email_verified_at);
    }

    public function test_duplicate_email_is_rejected(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);
        Sanctum::actingAs(User::factory()->create());

        $this->patchJson('/api/profile', [
            'name' => 'Test User',
            'email' => 'taken@example.com',
        ])->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_profile_needs_a_token(): void
    {
        $this->patchJson('/api/profile', ['name' => 'x', 'email' => 'x@example.com'])->assertUnauthorized();
    }
}
