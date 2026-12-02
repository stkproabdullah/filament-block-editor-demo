<?php

return [

    // Uygulamanın site bileşenleri (editörde "Site bileşenleri" kategorisi).
    'blocks' => [
        App\Blocks\ProductCardBlock::class,
    ],

    // Bileşen görünümlerini registerView ile kaydeden ayrı bundle
    // (pnpm run build:site-blocks → public/js/site-blocks/).
    'view_scripts' => [
        '/js/site-blocks/site-blocks.js',
    ],

    'view_styles' => [
        '/js/site-blocks/site-blocks.css',
    ],

    'route_prefix' => 'block-editor',

    'middleware' => ['web'],

    'upload' => [
        'disk' => 'public',
        'directory' => 'block-editor',
        'max_kb' => 10240,
    ],

    'height' => '80vh',

];
