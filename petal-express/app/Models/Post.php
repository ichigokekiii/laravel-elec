<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Post extends Model
{
    /** @use HasFactory<\Database\Factories\PostFactory> */
    use HasFactory, SoftDeletes;

    // table name (not the default "posts")
    protected $table = 'showcase_flowers';

    // fixed gallery for the showcase. item 7 reuses image 1, and so on
    public const GALLERY = [
        'images/bouquets/01.jpg',
        'images/bouquets/02.jpg',
        'images/bouquets/03.jpg',
        'images/bouquets/04.jpg',
        'images/bouquets/05.jpg',
        'images/bouquets/06.jpg',
    ];

    protected $fillable = [
        'title',
        'body',
        'price',
        'image',
        'user_id',
        'category_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    // price is a whole number so sql can sort and range filter it
    protected function casts(): array
    {
        return [
            'price' => 'integer',
        ];
    }

    // what shoppers see, for example ₱1,299
    public function priceLabel(): string
    {
        return '₱'.number_format((int) $this->price);
    }

    // uploaded webp in storage, or the packed gallery when image is empty
    public function displayImageUrl(): string
    {
        if ($this->image) {
            // relative path so images work on 127.0.0.1:8000 even when APP_URL is http://localhost
            if (Storage::disk('public')->exists($this->image)) {
                return '/storage/'.ltrim($this->image, '/');
            }
        }

        return $this->galleryImageUrl();
    }

    // pick one of the 6 packed images by id (cycles when id > 6)
    public function galleryImageUrl(): string
    {
        $count = count(self::GALLERY);
        $index = ((int) $this->id - 1) % $count;
        if ($index < 0) {
            $index = 0;
        }

        return asset(self::GALLERY[$index]);
    }
}
