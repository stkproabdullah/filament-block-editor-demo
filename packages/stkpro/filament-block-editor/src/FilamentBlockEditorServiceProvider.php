<?php

namespace Stkpro\FilamentBlockEditor;

use Filament\Support\Assets\AlpineComponent;
use Filament\Support\Assets\Css;
use Filament\Support\Assets\Js;
use Filament\Support\Facades\FilamentAsset;
use Illuminate\Support\ServiceProvider;

class FilamentBlockEditorServiceProvider extends ServiceProvider
{
    public const PACKAGE = 'stkpro/filament-block-editor';

    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__ . '/../config/block-editor.php', 'block-editor');

        $this->app->singleton(SiteBlockRegistry::class, fn () => new SiteBlockRegistry(
            config('block-editor.blocks', []),
        ));
    }

    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__ . '/../resources/views', 'stk-block-editor');
        $this->loadRoutesFrom(__DIR__ . '/../routes/web.php');

        $this->publishes([
            __DIR__ . '/../config/block-editor.php' => config_path('block-editor.php'),
        ], 'block-editor-config');

        // `php artisan filament:assets` bunları public/ altına kopyalar.
        FilamentAsset::register([
            // Editör çekirdeği: yalnızca iframe sayfasında yüklenir.
            Js::make('block-editor', __DIR__ . '/../resources/dist/block-editor.js')->loadedOnRequest(),
            Css::make('block-editor', __DIR__ . '/../resources/dist/block-editor.css')->loadedOnRequest(),
            // Filament formundaki alan ↔ iframe köprüsü (x-load ile).
            AlpineComponent::make('block-editor-field', __DIR__ . '/../resources/js/field.js'),
        ], package: self::PACKAGE);
    }
}
