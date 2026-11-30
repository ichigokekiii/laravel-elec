<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthenticatedSessionController extends Controller
{
    /**
     * Log in and hand back a sanctum token.
     */
    public function store(LoginRequest $request): JsonResponse
    {
        $user = $request->authenticate();

        // "remember me" keeps the token until logout, otherwise it lasts one day
        $expiresAt = $request->boolean('remember') ? null : now()->addDay();

        return response()->json([
            'token' => $user->createToken('react', ['*'], $expiresAt)->plainTextToken,
            'user' => new UserResource($user),
        ]);
    }

    /**
     * Log out this device only.
     */
    public function destroy(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out.']);
    }
}
