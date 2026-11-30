<?php

use App\Http\Controllers\ContactController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

// these pages now live in the react app at the same path.
// the names stay because the login and profile blade pages still link to them
$frontend = config('app.frontend_url');

// before the redirects below, which answer every method
Route::post('/contact', [ContactController::class, 'store'])->name('contact.store');

Route::redirect('/', $frontend.'/')->name('home');
Route::redirect('/contact', $frontend.'/contact')->name('contact');
Route::redirect('/orders', $frontend.'/orders')->name('orders.index');
Route::redirect('/favorites', $frontend.'/favorites')->name('favorites.index');
Route::redirect('/account', $frontend.'/account')->name('account.edit');
Route::redirect('/admin/posts', $frontend.'/admin/posts')->name('admin.posts.index');
Route::redirect('/posts/submit', $frontend.'/posts/submit')->name('posts.submit');

// auth only (not verified). drop verified so demo login just works
// old dashboard URL — send members to orders, admins to showcase
Route::get('/dashboard', function () {
    if (auth()->user()->isAdmin()) {
        return redirect()->route('admin.posts.index');
    }

    return redirect()->route('orders.index');
})->middleware(['auth'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
});

require __DIR__.'/auth.php';
