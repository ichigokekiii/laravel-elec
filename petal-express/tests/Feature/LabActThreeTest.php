<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LabActThreeTest extends TestCase
{
    use RefreshDatabase;

    public function test_missing_category_does_not_save(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/bouquets', [
            'title' => 'No category bouquet',
            'body' => 'Missing the category.',
            'price' => '900',
            'image' => UploadedFile::fake()->image('bouquet.jpg'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['category_id' => 'Please pick a category.']);

        $this->assertDatabaseMissing('showcase_flowers', [
            'title' => 'No category bouquet',
        ]);
    }

    public function test_soft_delete_hides_the_bouquet_and_lists_it_in_trash(): void
    {
        $admin = User::factory()->admin()->create();
        $post = $this->bouquet($admin, 'Hide Me');
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/bouquets/'.$post->id)->assertOk();

        $this->assertSoftDeleted('showcase_flowers', ['id' => $post->id]);
        $this->assertNotContains('Hide Me', $this->showcaseTitles());

        $this->getJson('/api/bouquets/trash')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Hide Me');
    }

    public function test_restore_puts_the_bouquet_back_on_the_showcase(): void
    {
        $admin = User::factory()->admin()->create();
        $post = $this->bouquet($admin, 'Bring Me Back');
        $post->delete();
        Sanctum::actingAs($admin);

        $this->patchJson('/api/bouquets/'.$post->id.'/restore')->assertOk();

        $this->assertNotSoftDeleted('showcase_flowers', ['id' => $post->id]);
        $this->assertContains('Bring Me Back', $this->showcaseTitles());
    }

    public function test_force_delete_removes_the_row(): void
    {
        $admin = User::factory()->admin()->create();
        $post = $this->bouquet($admin, 'Gone Forever');
        $post->delete();
        Sanctum::actingAs($admin);

        $this->deleteJson('/api/bouquets/'.$post->id.'/force')->assertOk();

        $this->assertDatabaseMissing('showcase_flowers', [
            'id' => $post->id,
        ]);
    }

    public function test_user_cannot_delete_a_bouquet(): void
    {
        $admin = User::factory()->admin()->create();
        $post = $this->bouquet($admin, 'Stay Put');
        Sanctum::actingAs(User::factory()->create());

        $this->deleteJson('/api/bouquets/'.$post->id)->assertForbidden();

        $this->assertNotSoftDeleted('showcase_flowers', ['id' => $post->id]);
    }

    public function test_showcase_paginates_nine_per_page(): void
    {
        $admin = User::factory()->admin()->create();

        foreach (range(1, 10) as $number) {
            $this->bouquet($admin, sprintf('Paged bouquet %02d', $number));
        }

        $first = $this->showcaseTitles();
        $this->assertCount(9, $first);
        $this->assertContains('Paged bouquet 10', $first);
        $this->assertContains('Paged bouquet 02', $first);
        $this->assertNotContains('Paged bouquet 01', $first);

        $this->assertSame(['Paged bouquet 01'], $this->showcaseTitles(['page' => 2]));
    }

    public function test_category_filter_shows_only_that_category(): void
    {
        $admin = User::factory()->admin()->create();
        $birthday = Category::query()->create(['name' => 'Birthday']);
        $sympathy = Category::query()->create(['name' => 'Sympathy']);

        $this->bouquet($admin, 'Birthday Only', $birthday);
        $this->bouquet($admin, 'Sympathy Only', $sympathy);

        $this->assertSame(['Birthday Only'], $this->showcaseTitles(['category' => $birthday->id]));
    }

    public function test_seeder_creates_one_hundred_bouquets(): void
    {
        $this->seed();

        $this->assertSame(100, Post::count());
        $this->assertSame(5, Category::count());
    }

    /**
     * @param  array<string, mixed>  $query
     * @return list<string>
     */
    private function showcaseTitles(array $query = []): array
    {
        return $this->getJson('/api/bouquets?'.http_build_query($query))
            ->assertOk()
            ->json('data.*.title');
    }

    private function bouquet(User $admin, string $title, ?Category $category = null): Post
    {
        $category ??= Category::query()->firstOrCreate(['name' => 'Birthday']);

        return Post::create([
            'title' => $title,
            'body' => 'A test bouquet.',
            'price' => 1000,
            'user_id' => $admin->id,
            'category_id' => $category->id,
        ]);
    }
}
