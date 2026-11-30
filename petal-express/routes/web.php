<?php

use Illuminate\Support\Facades\Route;

// every page lives in the react app now. laravel only answers /api
Route::get('/', function () {
    return response()->json(['message' => 'Petal Express API']);
});
