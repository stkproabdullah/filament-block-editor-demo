<?php

namespace Stkpro\FilamentBlockEditor\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\View\View;
use Stkpro\FilamentBlockEditor\SiteBlock;
use Stkpro\FilamentBlockEditor\SiteBlockRegistry;

class BlockEditorController extends Controller
{
    /** Editörün çalıştığı iframe sayfası. */
    public function frame(Request $request): View
    {
        return view('stk-block-editor::frame', [
            'id' => (string) $request->query('id', 'editor'),
            'viewScripts' => config('block-editor.view_scripts', []),
            'viewStyles' => config('block-editor.view_styles', []),
        ]);
    }

    /** Görsel yükleme: public diske kaydeder, URL döndürür. */
    public function upload(Request $request): JsonResponse
    {
        $max = (int) config('block-editor.upload.max_kb', 10240);

        $request->validate([
            'file' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,gif,webp', "max:{$max}"],
        ]);

        $file = $request->file('file');
        $disk = config('block-editor.upload.disk', 'public');
        $directory = trim(config('block-editor.upload.directory', 'block-editor'), '/') . '/' . now()->format('Y/m');
        $id = (string) Str::uuid();
        $path = $file->storeAs($directory, $id . '.' . strtolower($file->extension()), $disk);

        $size = @getimagesize($file->getRealPath()) ?: [null, null];

        return response()->json([
            'id' => $id,
            'url' => Storage::disk($disk)->url($path),
            'path' => $path,
            'alt' => '',
            'width' => $size[0],
            'height' => $size[1],
        ]);
    }

    /** Bir site bileşeninin görünüm verisi (attrs → previewData). */
    public function preview(Request $request, string $type): JsonResponse
    {
        $block = $this->block($type);
        $attrs = $block->normalizeAttrs((array) $request->input('attrs', []));

        return response()->json([
            'attrs' => (object) $attrs,
            'data' => (object) $block->previewData($attrs),
        ]);
    }

    /** "model" alanları için arama (q) ya da etiket çözme (value). */
    public function search(Request $request, string $type): JsonResponse
    {
        $field = $this->block($type)->field((string) $request->query('field'));

        abort_unless($field, 404);

        return response()->json([
            'results' => $field->search($request->query('q'), $request->query('value')),
        ]);
    }

    protected function block(string $type): SiteBlock
    {
        $block = app(SiteBlockRegistry::class)->find($type);

        abort_unless($block, 404, "Site bileşeni bulunamadı: {$type}");

        return $block;
    }
}
