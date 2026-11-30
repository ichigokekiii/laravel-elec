<?php

use App\Http\Controllers\Api\BouquetController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CustomOrderController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\ConfirmablePasswordController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\ProfileController;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// public: anyone can browse the showcase
Route::get('/bouquets', [BouquetController::class, 'index']);
Route::get('/categories', [CategoryController::class, 'index']);

// admin only: needs a sanctum token AND role = admin
Route::middleware(['auth:sanctum', 'role:admin'])->group(function () {
    // trash before {post} so "trash" is not treated as an id
    Route::get('/bouquets/trash', [BouquetController::class, 'trash']);
    Route::post('/bouquets', [BouquetController::class, 'store']);
    // react sends photos as POST + _method=PUT, laravel reads that as PUT
    Route::match(['put', 'patch'], '/bouquets/{post}', [BouquetController::class, 'update'])->whereNumber('post');
    Route::delete('/bouquets/{post}', [BouquetController::class, 'destroy'])->whereNumber('post');
    Route::patch('/bouquets/{post}/restore', [BouquetController::class, 'restore'])
        ->withTrashed()
        ->whereNumber('post');
    Route::delete('/bouquets/{post}/force', [BouquetController::class, 'forceDelete'])
        ->withTrashed()
        ->whereNumber('post');
});

Route::get('/bouquets/{post}', [BouquetController::class, 'show'])->whereNumber('post');

// public forms and account screens
Route::post('/contact', [ContactController::class, 'store']);
Route::post('/register', [RegisteredUserController::class, 'store']);
Route::post('/login', [AuthenticatedSessionController::class, 'store']);
Route::post('/forgot-password', [PasswordResetLinkController::class, 'store']);
Route::post('/reset-password', [NewPasswordController::class, 'store']);

// anyone with a token
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return new UserResource($request->user());
    });
    Route::post('/logout', [AuthenticatedSessionController::class, 'destroy']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::put('/password', [PasswordController::class, 'update']);
    Route::post('/confirm-password', [ConfirmablePasswordController::class, 'store']);
    Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1');
    // the email link opens react, react calls this with the same signed query
    Route::get('/verify-email/{id}/{hash}', VerifyEmailController::class)
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');
});

// members only: the custom request form
Route::middleware(['auth:sanctum', 'role:user'])->group(function () {
    Route::post('/custom-orders', [CustomOrderController::class, 'store']);
});
