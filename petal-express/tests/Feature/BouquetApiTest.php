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

class BouquetApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Category $birthday;

    private Category $sympathy;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        $this->admin = User::factory()->admin()->create();
        $this->birthday = Category::query()->create(['name' => 'Birthday']);
        $this->sympathy = Category::query()->create(['name' => 'Sympathy']);
    }

    public function test_list_returns_bouquets_with_pagination_meta(): void
    {
        $this->bouquet('Sunrise Dozen', 1299);

        $this->getJson('/api/bouquets')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [[
                    'id', 'title', 'body', 'price', 'price_label', 'category_id', 'category',
                    'image', 'image_url', 'gallery_image_url', 'added_by', 'created_at',
                    'deleted_at', 'deleted_human',
                ]],
                'links' => ['first', 'last', 'prev', 'next'],
                'meta' => ['current_page', 'last_page', 'per_page', 'total', 'links'],
            ])
            ->assertJsonPath('data.0.title', 'Sunrise Dozen')
            ->assertJsonPath('data.0.price', '1299')
            ->assertJsonPath('data.0.price_label', '₱1,299')
            ->assertJsonPath('data.0.category', 'Birthday')
            ->assertJsonPath('meta.per_page', 9)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_per_page_accepts_six_nine_and_ten(): void
    {
        foreach ([6, 9, 10] as $perPage) {
            $this->getJson('/api/bouquets?per_page='.$perPage)
                ->assertOk()
                ->assertJsonPath('meta.per_page', $perPage);
        }
    }

    public function test_show_returns_one_bouquet(): void
    {
        $post = $this->bouquet('Sunrise Dozen', 1299);

        $this->getJson('/api/bouquets/'.$post->id)
            ->assertOk()
            ->assertJsonPath('data.id', $post->id)
            ->assertJsonPath('data.title', 'Sunrise Dozen');
    }

    public function test_missing_bouquet_gives_a_json_404(): void
    {
        $this->getJson('/api/bouquets/999')
            ->assertNotFound()
            ->assertExactJson(['message' => 'Record not found.']);
    }

    public function test_no_token_gives_a_json_401_even_without_an_accept_header(): void
    {
        // plain post(), so no Accept: application/json
        $this->post('/api/bouquets', $this->fields())
            ->assertUnauthorized()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_member_gets_403_on_admin_routes(): void
    {
        $post = $this->bouquet('Stay Put', 1000);
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/bouquets', $this->fields())
            ->assertForbidden()
            ->assertJsonPath('message', 'You do not have access to this page.');

        $this->deleteJson('/api/bouquets/'.$post->id)->assertForbidden();
        $this->getJson('/api/bouquets/trash')->assertForbidden();

        $this->assertNotSoftDeleted('showcase_flowers', ['id' => $post->id]);
    }

    public function test_admin_can_store_a_bouquet(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/bouquets', $this->fields([
            'image' => UploadedFile::fake()->image('rose.jpg'),
        ]))
            ->assertCreated()
            ->assertJsonPath('message', 'Bouquet added. Watermark applied.')
            ->assertJsonPath('data.title', 'Sample bouquet')
            ->assertJsonPath('data.price', '1500')
            ->assertJsonPath('data.added_by', $this->admin->name);

        $this->assertDatabaseHas('showcase_flowers', [
            'title' => 'Sample bouquet',
            'user_id' => $this->admin->id,
        ]);
    }

    public function test_admin_can_update_with_put_and_patch(): void
    {
        $post = $this->bouquet('Old name', 1000);
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/bouquets/'.$post->id, $this->fields(['title' => 'Put name']))
            ->assertOk()
            ->assertJsonPath('message', 'Bouquet updated.')
            ->assertJsonPath('data.title', 'Put name');

        $this->patchJson('/api/bouquets/'.$post->id, $this->fields(['title' => 'Patch name']))
            ->assertOk()
            ->assertJsonPath('data.title', 'Patch name');

        $this->assertSame('Patch name', $post->fresh()->title);
    }

    public function test_update_checks_the_same_rules_as_create(): void
    {
        $post = $this->bouquet('Old name', 1000);
        Sanctum::actingAs($this->admin);

        $this->putJson('/api/bouquets/'.$post->id, $this->fields(['title' => '', 'price' => '12.50']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'title' => 'Please give the bouquet a name.',
                'price' => 'Use up to 16 digits, with no decimals.',
            ]);
    }

    public function test_delete_soft_deletes_the_bouquet(): void
    {
        $post = $this->bouquet('Hide Me', 1000);
        Sanctum::actingAs($this->admin);

        $this->deleteJson('/api/bouquets/'.$post->id)
            ->assertOk()
            ->assertExactJson(['message' => 'Bouquet moved to Trash.']);

        $this->assertSoftDeleted('showcase_flowers', ['id' => $post->id]);
        $this->getJson('/api/bouquets')->assertJsonPath('meta.total', 0);
        $this->getJson('/api/bouquets/'.$post->id)->assertNotFound();
    }

    public function test_trash_is_not_read_as_an_id(): void
    {
        $post = $this->bouquet('In the bin', 1000);
        $post->delete();

        // a guest gets 401, which proves the admin trash route matched, not show
        $this->getJson('/api/bouquets/trash')->assertUnauthorized();

        Sanctum::actingAs($this->admin);

        $this->getJson('/api/bouquets/trash')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'In the bin')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_restore_brings_the_bouquet_back(): void
    {
        $post = $this->bouquet('Bring Me Back', 1000);
        $post->delete();
        Sanctum::actingAs($this->admin);

        $this->patchJson('/api/bouquets/'.$post->id.'/restore')
            ->assertOk()
            ->assertJsonPath('message', 'Bouquet restored.')
            ->assertJsonPath('data.deleted_at', null);

        $this->assertNotSoftDeleted('showcase_flowers', ['id' => $post->id]);
    }

    public function test_force_delete_on_a_live_row_gives_409(): void
    {
        $post = $this->bouquet('Still live', 1000);
        Sanctum::actingAs($this->admin);

        $this->deleteJson('/api/bouquets/'.$post->id.'/force')
            ->assertStatus(409)
            ->assertExactJson(['message' => 'Move the bouquet to Trash before deleting it.']);

        $this->assertDatabaseHas('showcase_flowers', ['id' => $post->id, 'deleted_at' => null]);
    }

    public function test_search_finds_part_of_a_title(): void
    {
        $this->bouquet('Sunrise Dozen', 1000);
        $this->bouquet('Moonlight Lilies', 1000);

        $this->assertSame(['Sunrise Dozen'], $this->titles('/api/bouquets?search=unri'));
    }

    public function test_search_also_looks_in_the_body(): void
    {
        $this->bouquet('Plain name', 1000, body: 'Hand tied with peonies.');
        $this->bouquet('Other name', 1000);

        $this->assertSame(['Plain name'], $this->titles('/api/bouquets?search=peonies'));
    }

    public function test_search_with_a_category_never_returns_another_category(): void
    {
        $this->bouquet('Sunrise Birthday', 1000, $this->birthday);
        $this->bouquet('Sunrise Sympathy', 1000, $this->sympathy);
        // matches the search only through the body, and is in the wrong category
        $this->bouquet('Quiet Lilies', 1000, $this->sympathy, 'Soft sunrise colors.');

        $url = '/api/bouquets?search=sunrise&category='.$this->birthday->id;

        $this->assertSame(['Sunrise Birthday'], $this->titles($url));
    }

    public function test_category_filter_alone(): void
    {
        $this->bouquet('Birthday Only', 1000, $this->birthday);
        $this->bouquet('Sympathy Only', 1000, $this->sympathy);

        $this->assertSame(['Birthday Only'], $this->titles('/api/bouquets?category='.$this->birthday->id));
    }

    public function test_price_range_filters(): void
    {
        $this->bouquet('Cheap', 900);
        $this->bouquet('Middle', 1500);
        $this->bouquet('Pricey', 12000);

        $this->assertSame(['Pricey', 'Middle'], $this->titles('/api/bouquets?min_price=1500'));
        $this->assertSame(['Middle', 'Cheap'], $this->titles('/api/bouquets?max_price=1500'));
        $this->assertSame(['Middle'], $this->titles('/api/bouquets?min_price=1000&max_price=2000'));
    }

    public function test_min_price_above_max_price_gives_422(): void
    {
        $this->getJson('/api/bouquets?min_price=2000&max_price=1000')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('max_price');
    }

    public function test_bad_query_values_give_422(): void
    {
        $bad = [
            'category' => '999',
            'sort_by' => 'password',
            'sort_order' => 'sideways',
            'per_page' => '7',
            'page' => '0',
            'min_price' => '12.50',
            'search' => str_repeat('a', 101),
        ];

        foreach ($bad as $key => $value) {
            $this->getJson('/api/bouquets?'.http_build_query([$key => $value]))
                ->assertUnprocessable()
                ->assertJsonValidationErrors($key);
        }

        $this->getJson('/api/bouquets?category=abc')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('category');
    }

    public function test_sort_by_title_both_ways(): void
    {
        $this->bouquet('Bravo', 1000);
        $this->bouquet('Alpha', 1000);
        $this->bouquet('Charlie', 1000);

        $this->assertSame(['Alpha', 'Bravo', 'Charlie'], $this->titles('/api/bouquets?sort_by=title'));
        $this->assertSame(['Charlie', 'Bravo', 'Alpha'], $this->titles('/api/bouquets?sort_by=title&sort_order=desc'));
    }

    public function test_sort_by_price_is_numeric_not_text(): void
    {
        $this->bouquet('Twelve thousand', 12000);
        $this->bouquet('Nine hundred', 900);
        $this->bouquet('Fifteen hundred', 1500);

        $this->assertSame(
            ['Nine hundred', 'Fifteen hundred', 'Twelve thousand'],
            $this->titles('/api/bouquets?sort_by=price&sort_order=asc')
        );
        $this->assertSame(
            ['Twelve thousand', 'Fifteen hundred', 'Nine hundred'],
            $this->titles('/api/bouquets?sort_by=price&sort_order=desc')
        );
    }

    public function test_sort_by_created_at_ties_follow_the_sort_order(): void
    {
        // same created_at for all three, so only the id tie breaker decides
        $this->freezeTime();
        $this->bouquet('First', 1000);
        $this->bouquet('Second', 1000);
        $this->bouquet('Third', 1000);

        $this->assertSame(['First', 'Second', 'Third'], $this->titles('/api/bouquets?sort_by=created_at&sort_order=asc'));
        $this->assertSame(['Third', 'Second', 'First'], $this->titles('/api/bouquets?sort_by=created_at&sort_order=desc'));
    }

    public function test_no_sort_means_newest_first(): void
    {
        $this->bouquet('First', 1000);
        $this->bouquet('Second', 1000);

        $this->assertSame(['Second', 'First'], $this->titles('/api/bouquets'));
    }

    public function test_blank_query_fields_fall_back_to_the_defaults(): void
    {
        $this->bouquet('Bravo', 1000);
        $this->bouquet('Alpha', 1000);
        $this->bouquet('Charlie', 1000);

        // a query bar may send every field, even the empty ones
        $this->assertSame(['Alpha', 'Bravo', 'Charlie'], $this->titles('/api/bouquets?sort_by=title&sort_order='));
        $this->assertSame(['Charlie', 'Alpha', 'Bravo'], $this->titles('/api/bouquets?sort_by=&sort_order='));

        $this->getJson('/api/bouquets?per_page=')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 9);
    }

    public function test_search_category_price_and_sort_work_together(): void
    {
        $this->bouquet('Rose Small', 900, $this->birthday);
        $this->bouquet('Rose Large', 5000, $this->birthday);
        $this->bouquet('Rose Medium', 2000, $this->birthday);
        $this->bouquet('Rose Elsewhere', 2000, $this->sympathy);
        $this->bouquet('Tulip Medium', 2000, $this->birthday);
        $this->bouquet('Rose Huge', 90000, $this->birthday);

        $url = '/api/bouquets?'.http_build_query([
            'search' => 'rose',
            'category' => $this->birthday->id,
            'min_price' => 1000,
            'max_price' => 10000,
            'sort_by' => 'price',
            'sort_order' => 'desc',
        ]);

        $this->assertSame(['Rose Large', 'Rose Medium'], $this->titles($url));
    }

    public function test_no_match_gives_200_with_empty_data(): void
    {
        $this->bouquet('Sunrise Dozen', 1000);

        $this->getJson('/api/bouquets?search=zzzz')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0);
    }

    public function test_page_past_the_end_gives_200_with_empty_data(): void
    {
        $this->bouquet('Sunrise Dozen', 1000);

        $this->getJson('/api/bouquets?page=50')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.current_page', 50);
    }

    public function test_categories_list_with_counts_by_name(): void
    {
        $this->bouquet('One', 1000, $this->sympathy);
        $this->bouquet('Two', 1000, $this->sympathy);
        $this->bouquet('Gone', 1000, $this->birthday)->delete();

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertExactJson(['data' => [
                ['id' => $this->birthday->id, 'name' => 'Birthday', 'posts_count' => 0],
                ['id' => $this->sympathy->id, 'name' => 'Sympathy', 'posts_count' => 2],
            ]]);
    }

    /**
     * @return list<string>
     */
    private function titles(string $url): array
    {
        return $this->getJson($url)->assertOk()->json('data.*.title');
    }

    private function bouquet(string $title, int $price, ?Category $category = null, string $body = 'A test bouquet.'): Post
    {
        return Post::create([
            'title' => $title,
            'body' => $body,
            'price' => $price,
            'user_id' => $this->admin->id,
            'category_id' => ($category ?? $this->birthday)->id,
        ]);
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
            'category_id' => $this->birthday->id,
        ], $extra);
    }
}
