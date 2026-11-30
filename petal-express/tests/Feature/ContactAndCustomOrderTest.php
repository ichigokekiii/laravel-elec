<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ContactAndCustomOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_contact_needs_name_email_and_message(): void
    {
        $this->postJson('/api/contact', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'message']);
    }

    public function test_contact_thanks_the_sender_and_saves_nothing(): void
    {
        $this->postJson('/api/contact', [
            'name' => 'Ana',
            'email' => 'ana@example.com',
            'message' => 'Do you deliver on Sundays?',
        ])->assertOk()->assertExactJson(['message' => 'Thanks! We got your message and will reply soon.']);

        $this->assertSame(0, Post::count());
    }

    public function test_member_can_send_a_custom_order_and_nothing_is_inserted(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'user']));

        $this->postJson('/api/custom-orders', [
            'title' => 'Should not save',
            'body' => 'Static form only.',
        ])->assertOk()
            ->assertExactJson(['message' => 'Thanks! We received your custom request and will follow up soon.']);

        $this->assertDatabaseMissing('showcase_flowers', ['title' => 'Should not save']);
    }

    public function test_custom_order_needs_title_and_body(): void
    {
        Sanctum::actingAs(User::factory()->create(['role' => 'user']));

        $this->postJson('/api/custom-orders', ['title' => str_repeat('a', 256)])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'body']);
    }

    public function test_admin_cannot_send_a_custom_order(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/custom-orders', ['title' => 'x', 'body' => 'y'])
            ->assertForbidden()
            ->assertJsonPath('message', 'You do not have access to this page.');
    }

    public function test_guest_cannot_send_a_custom_order(): void
    {
        $this->postJson('/api/custom-orders', ['title' => 'x', 'body' => 'y'])->assertUnauthorized();
    }
}
