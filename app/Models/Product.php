<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = ['name', 'slug', 'price', 'image_url', 'description'];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
        ];
    }

    /** "1.299,90 ₺" */
    public function formattedPrice(): string
    {
        return number_format((float) $this->price, 2, ',', '.') . ' ₺';
    }
}
