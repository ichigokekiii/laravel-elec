<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailVerificationNotificationController extends Controller
{
    /**
     * Send a new email verification notification.
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return response()->json([
                'status' => 'already-verified',
                'message' => 'Your email address is already verified.',
            ]);
        }

        $request->user()->sendEmailVerificationNotification();

        // status is the same flag the blade pages checked
        return response()->json([
            'status' => 'verification-link-sent',
            'message' => 'A new verification link has been sent to your email address.',
        ]);
    }
}
