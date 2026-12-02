<?php

namespace Stkpro\FilamentBlockEditor\Forms\Components;

use Closure;
use Filament\Forms\Components\Field;
use Stkpro\FilamentBlockEditor\SiteBlock;
use Stkpro\FilamentBlockEditor\SiteBlockRegistry;

/**
 * NextPress blok editörü Filament alanı.
 *
 *   BlockEditor::make('content')
 *
 * Editör, paketin aynı origin'li iframe sayfasında (/block-editor/frame)
 * çalışır; böylece editörün CSS'i Filament'le çakışmaz. Alan ile iframe
 * arasındaki köprü postMessage'dır (resources/js/field.js); değer
 * $wire.$entangle ile form state'ine bağlıdır ve {"version":1,"blocks":[...]}
 * biçimindedir (modelde 'content' => 'array' cast'i yeterli).
 */
class BlockEditor extends Field
{
    protected string $view = 'stk-block-editor::forms.block-editor';

    /** @var array<class-string<SiteBlock>>|Closure|null */
    protected array | Closure | null $blocks = null;

    protected string | Closure | null $height = null;

    protected function setUp(): void
    {
        parent::setUp();

        $this->columnSpanFull();

        // Boş state: editör boş bir belgeyle açılır.
        $this->afterStateHydrated(function (BlockEditor $component, $state): void {
            if (is_string($state)) {
                $component->state(json_decode($state, true));
            }
        });
    }

    /**
     * Bu alanda sunulacak site bileşenleri (varsayılan: config'teki hepsi).
     *
     * @param  array<class-string<SiteBlock>>|Closure  $blocks
     */
    public function blocks(array | Closure $blocks): static
    {
        $this->blocks = $blocks;

        return $this;
    }

    public function height(string | Closure $height): static
    {
        $this->height = $height;

        return $this;
    }

    public function getHeight(): string
    {
        return $this->evaluate($this->height) ?? config('block-editor.height', '80vh');
    }

    /** @return array<array<string, mixed>> */
    public function getBlockDefinitions(): array
    {
        $registry = app(SiteBlockRegistry::class);
        $classes = $this->evaluate($this->blocks);

        if ($classes !== null) {
            $registry->register($classes);
        } else {
            $classes = $registry->classes();
        }

        return array_map(fn (string $class) => app($class)->toDefinition(), $classes);
    }

    public function getFrameUrl(): string
    {
        return route('stk-block-editor.frame', ['id' => $this->getId()]);
    }
}
