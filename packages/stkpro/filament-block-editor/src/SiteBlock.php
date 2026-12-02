<?php

namespace Stkpro\FilamentBlockEditor;

/**
 * Bir site bileşeninin PHP tarafı.
 *
 *  - $type / $label / $icon / $description : editördeki kimliği;
 *  - fields()        : sağdaki "Blok" panelinde çizilecek alanlar;
 *  - previewData()   : görünümün (React, yalnızca prop alır) çizeceği veri.
 *
 * İçerik JSON'unda yalnızca { "type": ..., "attrs": {...} } saklanır;
 * previewData() her çizimde attrs'tan (ör. productId) yeniden üretilir.
 */
abstract class SiteBlock
{
    /** "namespace/name", ör. "stk/product-card". */
    protected static string $type;

    protected static string $label;

    /** lucide ikon adı: shopping-bag, package, star, layout-grid, image, megaphone, tag. */
    protected static ?string $icon = null;

    protected static ?string $description = null;

    /** @return array<BlockField> */
    abstract public function fields(): array;

    /**
     * @param  array<string, mixed>  $attrs
     * @return array<string, mixed>
     */
    public function previewData(array $attrs): array
    {
        return [];
    }

    public static function type(): string
    {
        return static::$type;
    }

    public function field(string $name): ?BlockField
    {
        foreach ($this->fields() as $field) {
            if ($field->getName() === $name) {
                return $field;
            }
        }

        return null;
    }

    /**
     * Yalnızca tanımlı alanlar, varsayılanlarla.
     *
     * @param  array<string, mixed>  $attrs
     * @return array<string, mixed>
     */
    public function normalizeAttrs(array $attrs): array
    {
        $clean = [];

        foreach ($this->fields() as $field) {
            $clean[$field->getName()] = array_key_exists($field->getName(), $attrs)
                ? $field->cast($attrs[$field->getName()])
                : $field->getDefault();
        }

        return $clean;
    }

    /**
     * Editöre giden JSON tanımı.
     *
     * @return array<string, mixed>
     */
    public function toDefinition(): array
    {
        $defaults = [];

        foreach ($this->fields() as $field) {
            $defaults[$field->getName()] = $field->getDefault();
        }

        return [
            'type' => static::$type,
            'label' => static::$label,
            'description' => static::$description,
            'icon' => static::$icon,
            'fields' => array_map(fn (BlockField $field) => $field->toArray(), $this->fields()),
            'defaults' => (object) $defaults,
            'previewUrl' => route('stk-block-editor.preview', ['type' => static::$type]),
            'searchUrl' => route('stk-block-editor.search', ['type' => static::$type]),
        ];
    }
}
