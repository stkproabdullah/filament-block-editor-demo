@php
    use Filament\Support\Facades\FilamentAsset;
    use Stkpro\FilamentBlockEditor\FilamentBlockEditorServiceProvider as Provider;

    $statePath = $getStatePath();
@endphp

<x-dynamic-component :component="$getFieldWrapperView()" :field="$field">
    <div
        wire:ignore
        x-load
        x-load-src="{{ FilamentAsset::getAlpineComponentSrc('block-editor-field', Provider::PACKAGE) }}"
        x-data="stkBlockEditorField({
            state: $wire.$entangle(@js($statePath)),
            blocks: @js($getBlockDefinitions()),
            readOnly: @js($isDisabled()),
        })"
        class="stk-block-editor-field"
        style="height: {{ $getHeight() }};"
        {{ $getExtraAttributeBag() }}
    >
        <iframe
            x-ref="frame"
            src="{{ $getFrameUrl() }}"
            title="{{ $getLabel() }} — blok editörü"
            data-stk-block-editor-frame
        ></iframe>
    </div>

    @once
        <style>
            .stk-block-editor-field iframe {
                display: block;
                width: 100%;
                height: 100%;
                border: 1px solid rgb(3 7 18 / 0.1);
                border-radius: 0.75rem;
                background: transparent;
                color-scheme: normal;
            }
            .dark .stk-block-editor-field iframe {
                border-color: rgb(255 255 255 / 0.1);
            }
        </style>
    @endonce
</x-dynamic-component>
