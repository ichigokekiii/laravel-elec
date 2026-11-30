<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RolePostAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_open_the_trash_list_and_user_cannot(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $this->getJson('/api/bouquets/trash')->assertOk();

        Sanctum::actingAs(User::factory()->create(['role' => 'user']));
        $this->getJson('/api/bouquets/trash')
            ->assertForbidden()
            ->assertJsonPath('message', 'You do not have access to this page.');
    }

    public function test_user_can_show_a_post(): void
    {
        $admin = User::factory()->admin()->create();

        $post = Post::create([
            'title' => 'Test bouquet note',
            'body' => 'Body text for the test post.',
            'price' => 999,
            'user_id' => $admin->id,
        ]);

        Sanctum::actingAs(User::factory()->create(['role' => 'user']));

        $this->getJson('/api/bouquets/'.$post->id)
            ->assertOk()
            ->assertJsonPath('data.title', 'Test bouquet note');
    }

    public function test_admin_can_store_a_post(): void
    {
        Storage::fake('public');
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create(['name' => 'Birthday']);
        Sanctum::actingAs($admin);

        $this->postJson('/api/bouquets', [
            'title' => 'New admin post',
            'body' => 'Created through the store action.',
            'price' => '1500',
            'category_id' => $category->id,
            'image' => UploadedFile::fake()->image('bouquet.jpg'),
        ])->assertCreated();

        $this->assertDatabaseHas('showcase_flowers', [
            'title' => 'New admin post',
            'price' => 1500,
            'user_id' => $admin->id,
        ]);
    }

    public function test_showcase_uses_posts_from_the_database(): void
    {
        $admin = User::factory()->admin()->create();

        Post::create([
            'title' => 'Sunrise Dozen',
            'body' => 'Warm roses for morning deliveries.',
            'price' => 1299,
            'user_id' => $admin->id,
        ]);

        $this->getJson('/api/bouquets')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Sunrise Dozen')
            ->assertJsonPath('data.0.price_label', '₱1,299');
    }
}
