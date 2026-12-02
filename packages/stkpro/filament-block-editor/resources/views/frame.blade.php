@php
    use Filament\Support\Facades\FilamentAsset;
    use Stkpro\FilamentBlockEditor\FilamentBlockEditorServiceProvider as Provider;
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="robots" content="noindex">
    <title>Blok editörü</title>
    {{-- Filament'in yerel olarak yayınladığı Inter (filament:assets); yoksa sistem fontu --}}
    <link rel="stylesheet" href="{{ asset('fonts/filament/filament/inter/index.css') }}">
    <link rel="stylesheet" href="{{ FilamentAsset::getStyleHref('block-editor', Provider::PACKAGE) }}">
    @foreach ($viewStyles as $href)
        <link rel="stylesheet" href="{{ asset($href) }}">
    @endforeach
    <style>
        /* Alanın teması init mesajıyla gelene kadar boş zemin. */
        html:not([data-ready]) body { background: transparent; }
    </style>
</head>
<body>
    <div id="stk-block-editor-root"></div>

    {{-- 1) Editör çekirdeği (React dahil) → window.StkBlockEditor --}}
    <script src="{{ FilamentAsset::getScriptSrc('block-editor', Provider::PACKAGE) }}"></script>

    {{-- 2) Uygulamanın site bileşeni görünümleri → StkBlockEditor.registerView(...) --}}
    @foreach ($viewScripts as $src)
        <script src="{{ asset($src) }}"></script>
    @endforeach

    {{-- 3) Filament alanıyla postMessage köprüsü --}}
    <script>
        (() => {
            const id = @js($id);
            const uploadUrl = @js(route('stk-block-editor.upload'));
            const csrfToken = document.querySelector('meta[name="csrf-token"]').content;
            const root = document.getElementById('stk-block-editor-root');
            const origin = window.location.origin;
            let editor = null;

            const post = (message) =>
                window.parent.postMessage({ source: 'stk-block-editor', id, ...message }, origin);

            const applyTheme = (theme) => {
                document.documentElement.classList.toggle('dark', theme === 'dark');
                document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
            };

            window.addEventListener('message', (event) => {
                if (event.origin !== origin || event.source !== window.parent) return;
                const data = event.data;
                if (!data || data.source !== 'stk-block-editor-host') return;

                if (data.type === 'init') {
                    applyTheme(data.theme);
                    if (editor) return; // tekrarlanan "ready"ye gelen ikinci init
                    editor = window.StkBlockEditor.mount(root, {
                        value: data.value,
                        blocks: data.blocks ?? [],
                        readOnly: !!data.readOnly,
                        uploadUrl,
                        csrfToken,
                        onChange: (value) => post({ type: 'change', value }),
                    });
                    document.documentElement.setAttribute('data-ready', '');
                } else if (data.type === 'setValue') {
                    editor?.setValue(data.value);
                } else if (data.type === 'theme') {
                    applyTheme(data.theme);
                }
            });

            // Alanın Alpine bileşeni (x-load) iframe'den sonra hazır olabilir:
            // "init" gelene kadar "ready" tekrarlanır.
            let tries = 0;
            const announce = () => {
                if (editor || tries++ > 60) return;
                post({ type: 'ready' });
                setTimeout(announce, 250);
            };
            announce();
        })();
    </script>
</body>
</html>
