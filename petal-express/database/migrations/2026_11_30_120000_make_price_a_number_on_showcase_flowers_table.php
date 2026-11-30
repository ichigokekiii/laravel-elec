<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // text like ₱1,299 cannot be sorted or range filtered, so keep a whole number
        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->unsignedBigInteger('price_number')->default(0);
        });

        // query builder, so soft deleted rows are converted too
        DB::table('showcase_flowers')->select('id', 'price')->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                DB::table('showcase_flowers')
                    ->where('id', $row->id)
                    ->update(['price_number' => $this->digitsToNumber((string) $row->price)]);
            }
        });

        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->dropColumn('price');
        });

        // leftover column from an old attempt. its values are wrong, so it is never read
        if (Schema::hasColumn('showcase_flowers', 'price_amount')) {
            Schema::table('showcase_flowers', function (Blueprint $table) {
                $table->dropColumn('price_amount');
            });
        }

        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->renameColumn('price_number', 'price');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->string('price_text')->default('₱0');
        });

        DB::table('showcase_flowers')->select('id', 'price')->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                DB::table('showcase_flowers')
                    ->where('id', $row->id)
                    ->update(['price_text' => '₱'.number_format((int) $row->price)]);
            }
        });

        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->dropColumn('price');
        });

        Schema::table('showcase_flowers', function (Blueprint $table) {
            $table->renameColumn('price_text', 'price');
        });
    }

    // keep only the digits. anything above the biggest integer is clamped
    private function digitsToNumber(string $price): int
    {
        $digits = ltrim(preg_replace('/\D/', '', $price), '0');
        $max = (string) PHP_INT_MAX;

        if ($digits === '') {
            return 0;
        }

        if (strlen($digits) > strlen($max) || (strlen($digits) === strlen($max) && strcmp($digits, $max) > 0)) {
            return PHP_INT_MAX;
        }

        return (int) $digits;
    }
};
