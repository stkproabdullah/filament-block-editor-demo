<?php

return [

    /*
    | Site bileşenleri (SiteBlock alt sınıfları). Editörün "Site bileşenleri"
    | kategorisinde görünür; BlockEditor::make()->blocks([...]) ile alan
    | bazında daraltılabilir.
    */
    'blocks' => [
        // App\Blocks\ProductCardBlock::class,
    ],

    /*
    | Site bileşeni görünümlerini kaydeden ayrı bundle'lar
    | (window.StkBlockEditor.registerView). Editör çekirdeğinden sonra,
    | iframe sayfasında yüklenir.
    */
    'view_scripts' => [
        // '/js/site-blocks/site-blocks.js',
    ],

    'view_styles' => [
        // '/js/site-blocks/site-blocks.css',
    ],

    /*
    | Paket route'ları (iframe sayfası, yükleme, önizleme, arama).
    */
    'route_prefix' => 'block-editor',

    'middleware' => ['web'],

    /*
    | Görsel yükleme.
    */
    'upload' => [
        'disk' => 'public',
        'directory' => 'block-editor',
        'max_kb' => 10240,
    ],

    /*
    | Alanın varsayılan yüksekliği.
    */
    'height' => '80vh',

];
