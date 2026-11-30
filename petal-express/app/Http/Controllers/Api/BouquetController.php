<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BouquetIndexRequest;
use App\Http\Requests\PostRequest;
use App\Http\Resources\BouquetResource;
use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Alignment;
use Intervention\Image\Format;
use Intervention\Image\Laravel\Facades\Image;

// showcase bouquets (stored as posts) for the react app
class BouquetController extends Controller
{
    // search, filter, sort and paginate. the request already checked every value
    public function index(BouquetIndexRequest $request): AnonymousResourceCollection
    {
        $bouquets = Post::query()
            ->with(['category', 'user'])
            ->when($request->filled('search'), function ($query) use ($request) {
                $search = $request->input('search');

                // one group, so "or body" can never skip the filters below
                $query->where(function ($query) use ($search) {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('body', 'like', "%{$search}%");
                });
            })
            ->when($request->filled('category'), function ($query) use ($request) {
                $query->where('category_id', $request->integer('category'));
            })
            ->when($request->filled('min_price'), function ($query) use ($request) {
                $query->where('price', '>=', $request->integer('min_price'));
            })
            ->when($request->filled('max_price'), function ($query) use ($request) {
                $query->where('price', '<=', $request->integer('max_price'));
            })
            ->when($request->filled('sort_by'), function ($query) use ($request) {
                // a blank sort_order arrives as null, so fall back with ?: not a default
                $sortOrder = $request->input('sort_order') ?: 'asc';

                // ties on the sort column follow the same direction by id
                $query->orderBy($request->input('sort_by'), $sortOrder)
                    ->orderBy('id', $sortOrder);
            }, function ($query) {
                // newest first when nothing is picked
                $query->orderByDesc('id');
            })
            ->paginate($request->integer('per_page') ?: 9)
            ->withQueryString();

        return BouquetResource::collection($bouquets);
    }

    public function show(Post $post): BouquetResource
    {
        return new BouquetResource($post->load(['category', 'user']));
    }

    public function store(PostRequest $request): JsonResponse
    {
        $data = $request->validated();

        $post = Post::create([
            'title' => $data['title'],
            'body' => $data['body'],
            'price' => $data['price'],
            'category_id' => $data['category_id'],
            'image' => $this->saveWatermarkedImage($request->file('image')),
            'user_id' => Auth::id(),
        ]);

        return response()->json([
            'message' => 'Bouquet added. Watermark applied.',
            'data' => new BouquetResource($post->load(['category', 'user'])),
        ], 201);
    }

    public function update(PostRequest $request, Post $post): JsonResponse
    {
        $data = $request->validated();

        $oldImage = null;
        $newImage = null;

        if ($request->hasFile('image')) {
            $newImage = $this->saveWatermarkedImage($request->file('image'));
            $oldImage = $post->image;
        }

        try {
            $post->update([
                'title' => $data['title'],
                'body' => $data['body'],
                'price' => $data['price'],
                'category_id' => $data['category_id'],
                ...($newImage ? ['image' => $newImage] : []),
            ]);
        } catch (\Throwable $e) {
            if ($newImage) {
                Storage::disk('public')->delete($newImage);
            }

            throw $e;
        }

        if ($oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        return response()->json([
            'message' => 'Bouquet updated.',
            'data' => new BouquetResource($post->load(['category', 'user'])),
        ]);
    }

    // sets deleted_at. the row stays in the table (image file stays too)
    public function destroy(Post $post): JsonResponse
    {
        $post->delete();

        return response()->json(['message' => 'Bouquet moved to Trash.']);
    }

    public function trash(): AnonymousResourceCollection
    {
        $posts = Post::onlyTrashed()
            ->with(['category', 'user'])
            ->latest('deleted_at')
            ->paginate(10);

        return BouquetResource::collection($posts);
    }

    public function restore(Post $post): JsonResponse
    {
        $post->restore();

        return response()->json([
            'message' => 'Bouquet restored.',
            'data' => new BouquetResource($post->load(['category', 'user'])),
        ]);
    }

    // only trash can be removed for good
    public function forceDelete(Post $post): JsonResponse
    {
        if (! $post->trashed()) {
            return response()->json(['message' => 'Move the bouquet to Trash before deleting it.'], 409);
        }

        $imagePath = $post->image;

        $post->forceDelete();

        if ($imagePath) {
            Storage::disk('public')->delete($imagePath);
        }

        return response()->json(['message' => 'Bouquet deleted.']);
    }

    // resize, watermark, save as webp under storage/app/public/products
    private function saveWatermarkedImage(UploadedFile $file): string
    {
        $image = Image::decode($file);
        $image->scaleDown(width: 1000);

        $watermarkPath = public_path('images/watermark.png');
        if (! is_file($watermarkPath)) {
            throw new \RuntimeException('Watermark not found: public/images/watermark.png');
        }

        $watermark = Image::decode($watermarkPath);
        // bigger watermark: up to 38% of photo width, capped at 320px
        $watermarkWidth = min(
            320,
            max(1, (int) ($image->width() * 0.38))
        );
        $watermark->scaleDown(width: $watermarkWidth);

        $image->insert(
            $watermark,
            12,
            12,
            Alignment::BOTTOM_RIGHT,
            0.55
        );

        $path = 'products/'.Str::uuid().'.webp';
        $encoded = $image->encodeUsingFormat(
            Format::WEBP,
            quality: 80
        );

        if (! Storage::disk('public')->put($path, (string) $encoded)) {
            throw new \RuntimeException('Failed to save image.');
        }

        return $path;
    }
}
