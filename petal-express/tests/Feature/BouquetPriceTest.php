<?php

namespace Tests\Feature;

use App\Http\Resources\BouquetResource;
use App\Models\Category;
use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BouquetPriceTest extends TestCase
{
    use RefreshDatabase;

    public function test_price_is_saved_as_a_number(): void
    {
        $admin = User::factory()->admin()->create();
        $category = Category::query()->create(['name' => 'Birthday']);

        Storage::fake('public');
        Sanctum::actingAs($admin);

        $this->postJson('/api/bouquets', [
            'title' => 'Number price',
            'body' => 'Saved as a whole number.',
            'price' => '1500',
            'category_id' => $category->id,
            'image' => UploadedFile::fake()->image('bouquet.jpg'),
        ])->assertCreated();

        $this->assertSame(1500, (int) DB::table('showcase_flowers')->where('title', 'Number price')->value('price'));
        $this->assertSame('₱1,500', Post::query()->where('title', 'Number price')->first()->priceLabel());
    }

    public function test_big_price_stays_exact(): void
    {
        $admin = User::factory()->admin()->create();

        $post = Post::create([
            'title' => 'Huge bouquet',
            'body' => 'Bigger than a JavaScript number.',
            'price' => '9223372036854775807',
            'user_id' => $admin->id,
        ])->fresh();

        $data = BouquetResource::make($post)->resolve();

        $this->assertSame('9223372036854775807', $data['price']);
        $this->assertSame('₱9,223,372,036,854,775,807', $data['price_label']);
    }

    public function test_migration_converts_old_text_prices(): void
    {
        $migration = require database_path('migrations/2026_11_30_120000_make_price_a_number_on_showcase_flowers_table.php');
        $admin = User::factory()->admin()->create();

        // back to the old text column, then convert again
        $migration->down();
        $this->insertOld($admin, 'Text price', '₱1,299');
        $this->insertOld($admin, 'Zero price', '₱0');
        $migration->up();

        $this->assertSame(1299, $this->storedPrice('Text price'));
        $this->assertSame(0, $this->storedPrice('Zero price'));

        // the leftover price_amount column is wrong, so the text must win
        $migration->down();
        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->unsignedBigInteger('price_amount')->default(0);
        });
        $this->insertOld($admin, 'Leftover column', '₱666', ['price_amount' => 0]);
        $migration->up();

        $this->assertSame(666, $this->storedPrice('Leftover column'));
        $this->assertSame(1299, $this->storedPrice('Text price'));
        $this->assertFalse(Schema::hasColumn('showcase_flowers', 'price_amount'));
    }

    private function insertOld(User $admin, string $title, string $price, array $extra = []): void
    {
        DB::table('showcase_flowers')->insert([
            'title' => $title,
            'body' => 'Old row.',
            'price' => $price,
            'user_id' => $admin->id,
            'created_at' => now(),
            'updated_at' => now(),
        ] + $extra);
    }

    private function storedPrice(string $title): int
    {
        $price = DB::table('showcase_flowers')->where('title', $title)->value('price');

        // the column must hold a real integer, not digit text
        $this->assertIsInt($price);

        return $price;
    }
}
