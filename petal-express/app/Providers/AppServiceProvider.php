<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // email links open the react pages, not laravel
        ResetPassword::createUrlUsing(function ($user, string $token) {
            return config('app.frontend_url').'/reset-password/'.$token.'?email='.urlencode($user->getEmailForPasswordReset());
        });

        VerifyEmail::createUrlUsing(function ($user) {
            // sign the api url, then swap /api for the react app.
            // react calls the api path with the same query, so the signature still matches
            $apiUrl = URL::temporarySignedRoute(
                'verification.verify',
                now()->addMinutes(Config::get('auth.verification.expire', 60)),
                ['id' => $user->getKey(), 'hash' => sha1($user->getEmailForVerification())]
            );

            return config('app.frontend_url').substr($apiUrl, strlen(url('/api')));
        });
    }
}
