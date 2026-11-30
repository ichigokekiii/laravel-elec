<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    // categories for the filter dropdown, with how many bouquets each has
    public function index(): JsonResponse
    {
        $categories = Category::query()
            ->withCount('posts')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => $categories->map->only(['id', 'name', 'posts_count']),
        ]);
    }
}
