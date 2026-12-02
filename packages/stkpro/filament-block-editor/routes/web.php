<?php

use Illuminate\Support\Facades\Route;
use Stkpro\FilamentBlockEditor\Http\Controllers\BlockEditorController;
use Stkpro\FilamentBlockEditor\Http\Middleware\EnsureFilamentAuthenticated;

Route::middleware([...config('block-editor.middleware', ['web']), EnsureFilamentAuthenticated::class])
    ->prefix(config('block-editor.route_prefix', 'block-editor'))
    ->name('stk-block-editor.')
    ->group(function (): void {
        Route::get('frame', [BlockEditorController::class, 'frame'])->name('frame');
        Route::post('upload', [BlockEditorController::class, 'upload'])->name('upload');
        // Bileşen türü "namespace/name" biçiminde (eğik çizgi içerir).
        Route::post('preview/{type}', [BlockEditorController::class, 'preview'])
            ->where('type', '[a-z][a-z0-9-]*/[a-z][a-z0-9-]*')->name('preview');
        Route::get('search/{type}', [BlockEditorController::class, 'search'])
            ->where('type', '[a-z][a-z0-9-]*/[a-z][a-z0-9-]*')->name('search');
    });
