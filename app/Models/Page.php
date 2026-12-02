<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    protected $fillable = ['title', 'content'];

    protected function casts(): array
    {
        return [
            // {"version":1,"blocks":[...]} — MySQL json sütunu
            'content' => 'array',
        ];
    }
}
