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

class LabActFourInterventionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        Sanctum::actingAs(User::factory()->admin()->create());
    }

    public function test_admin_upload_saves_a_watermarked_webp(): void
    {
        $category = Category::query()->create(['name' => 'Birthday']);

        $this->postJson('/api/bouquets', [
            'title' => 'Lab Four Rose',
            'body' => 'Fresh stems for the showcase.',
            'price' => '1450',
            'category_id' => $category->id,
            'image' => UploadedFile::fake()->image('rose.jpg', 1200, 800),
        ])->assertCreated();

        $post = Post::query()->where('title', 'Lab Four Rose')->first();
        $this->assertNotNull($post);
        $this->assertStringStartsWith('products/', $post->image);
        $this->assertStringEndsWith('.webp', $post->image);
        Storage::disk('public')->assertExists($post->image);

        // really a webp, scaled down to 1000px wide
        $size = getimagesizefromstring(Storage::disk('public')->get($post->image));
        $this->assertSame('image/webp', $size['mime']);
        $this->assertSame(1000, $size[0]);
    }

    public function test_soft_delete_keeps_the_uploaded_image_file(): void
    {
        $post = $this->bouquetWithUpload('Keep File');

        $this->deleteJson('/api/bouquets/'.$post->id)->assertOk();

        $this->assertSoftDeleted('showcase_flowers', ['id' => $post->id]);
        Storage::disk('public')->assertExists($post->image);
    }

    public function test_force_delete_removes_the_uploaded_image_file(): void
    {
        $post = $this->bouquetWithUpload('Remove File');
        $path = $post->image;
        $post->delete();

        $this->deleteJson('/api/bouquets/'.$post->id.'/force')
            ->assertOk()
            ->assertExactJson(['message' => 'Bouquet deleted.']);

        $this->assertDatabaseMissing('showcase_flowers', ['id' => $post->id]);
        Storage::disk('public')->assertMissing($path);
    }

    private function bouquetWithUpload(string $title): Post
    {
        $category = Category::query()->firstOrCreate(['name' => 'Birthday']);

        $this->postJson('/api/bouquets', [
            'title' => $title,
            'body' => 'Uploaded for lab four.',
            'price' => '1200',
            'category_id' => $category->id,
            'image' => UploadedFile::fake()->image('upload.jpg', 900, 600),
        ])->assertCreated();

        return Post::query()->where('title', $title)->firstOrFail();
    }
}
