<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

// one bouquet as JSON for the React app
class BouquetResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'body' => $this->body,
            // text, because big prices do not fit a JavaScript number
            'price' => (string) $this->price,
            'price_label' => $this->priceLabel(),
            'category_id' => $this->category_id,
            'category' => $this->category?->name,
            'image' => $this->image,
            'image_url' => $this->absoluteUrl($this->displayImageUrl()),
            'gallery_image_url' => $this->galleryImageUrl(),
            'added_by' => $this->user?->name,
            'created_at' => $this->created_at,
            'deleted_at' => $this->deleted_at,
            'deleted_human' => $this->deleted_at?->diffForHumans(),
        ];
    }

    // uploads come back as /storage/..., React runs on another port so it needs the full url
    private function absoluteUrl(string $path): string
    {
        return Str::startsWith($path, ['http://', 'https://']) ? $path : url($path);
    }
}
