<?php

use App\Http\Controllers\Api\BouquetController;
use App\Http\Controllers\Api\CategoryController;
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
