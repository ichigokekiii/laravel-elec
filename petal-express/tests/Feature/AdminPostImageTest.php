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

class AdminPostImageTest extends TestCase
{
    use RefreshDatabase;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->category = Category::query()->create(['name' => 'Birthday']);
    }

    public function test_replacing_the_photo_deletes_the_previous_file(): void
    {
        $post = $this->storeBouquet('first.jpg');
        $previous = $post->image;
        Storage::disk('public')->assertExists($previous);

        // react sends a new photo as multipart POST with _method=PUT
        $this->postJson('/api/bouquets/'.$post->id, $this->fields([
            '_method' => 'PUT',
            'image' => UploadedFile::fake()->image('second.jpg'),
        ]))->assertOk();

        $post->refresh();
        $this->assertNotSame($previous, $post->image);
        Storage::disk('public')->assertMissing($previous);
        Storage::disk('public')->assertExists($post->image);
    }

    public function test_edit_without_a_new_photo_keeps_the_file(): void
    {
        $post = $this->storeBouquet('keep.jpg');
        $previous = $post->image;

        $this->postJson('/api/bouquets/'.$post->id, $this->fields([
            '_method' => 'PUT',
            'title' => 'Renamed bouquet',
        ]))->assertOk();

        $post->refresh();
        $this->assertSame('Renamed bouquet', $post->title);
        $this->assertSame($previous, $post->image);
        Storage::disk('public')->assertExists($previous);
    }

    public function test_create_and_edit_say_3_mb_when_the_photo_is_over_the_limit(): void
    {
        $post = $this->storeBouquet('ok.jpg');

        $create = $this->postJson('/api/bouquets', $this->fields([
            'image' => $this->oversizedPhoto(),
        ]));
        $create->assertUnprocessable();
        $this->assertSame(['The photo must be 3 MB or smaller.'], $create->json('errors.image'));

        $edit = $this->postJson('/api/bouquets/'.$post->id, $this->fields([
            '_method' => 'PUT',
            'image' => $this->oversizedPhoto(),
        ]));
        $edit->assertUnprocessable();
        $this->assertSame(['The photo must be 3 MB or smaller.'], $edit->json('errors.image'));
    }

    public function test_create_and_edit_say_3_mb_when_php_rejects_the_upload(): void
    {
        $post = $this->storeBouquet('ok.jpg');

        $create = $this->postJson('/api/bouquets', $this->fields([
            'image' => $this->phpRejectedUpload(),
        ]));
        $create->assertUnprocessable();
        $this->assertSame(['The photo must be 3 MB or smaller.'], $create->json('errors.image'));

        $edit = $this->postJson('/api/bouquets/'.$post->id, $this->fields([
            '_method' => 'PUT',
            'image' => $this->phpRejectedUpload(),
        ]));
        $edit->assertUnprocessable();
        $this->assertSame(['The photo must be 3 MB or smaller.'], $edit->json('errors.image'));
    }

    /**
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    private function fields(array $extra = []): array
    {
        return array_merge([
            'title' => 'Sample bouquet',
            'body' => 'A short description for the test.',
            'price' => '1500',
            'category_id' => $this->category->id,
        ], $extra);
    }

    private function storeBouquet(string $fileName): Post
    {
        $this->postJson('/api/bouquets', $this->fields([
            'image' => UploadedFile::fake()->image($fileName),
        ]))->assertCreated();

        return Post::query()->latest('id')->firstOrFail();
    }

    private function oversizedPhoto(): UploadedFile
    {
        return UploadedFile::fake()->image('big.jpg')->size(4000);
    }

    private function phpRejectedUpload(): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'big');
        file_put_contents($path, 'too-large');

        return new UploadedFile($path, 'bouquet.jpg', 'image/jpeg', UPLOAD_ERR_INI_SIZE, true);
    }
}
