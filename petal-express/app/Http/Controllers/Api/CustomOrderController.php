<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// the member "submit a custom request" form
class CustomOrderController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
        ]);

        // static form for the lab. nothing is saved to the showcase
        return response()->json(['message' => 'Thanks! We received your custom request and will follow up soon.']);
    }
}
