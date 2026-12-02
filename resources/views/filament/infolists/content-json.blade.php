@php
    // MySQL json sütunu anahtarları yeniden sıralar; okunurluk için version önde.
    $state = $getState() ?? [];
    $json = json_encode(
        ['version' => $state['version'] ?? 1, 'blocks' => $state['blocks'] ?? []],
        JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES,
    );
@endphp

<x-dynamic-component :component="$getEntryWrapperView()" :entry="$entry">
    <pre
        data-testid="content-json"
        style="margin:0;max-height:70vh;overflow:auto;padding:1rem;border-radius:.75rem;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre;tab-size:2"
        class="stk-content-json"
    >{{ $json }}</pre>
    <style>
        .stk-content-json { background: var(--gray-50); color: var(--gray-950); border: 1px solid rgb(3 7 18 / .08); }
        .dark .stk-content-json { background: rgb(255 255 255 / .05); color: var(--gray-100, #f3f4f6); border-color: rgb(255 255 255 / .1); }
    </style>
</x-dynamic-component>
