<?php

namespace Stkpro\FilamentBlockEditor;

use InvalidArgumentException;

/**
 * Uygulamanın site bileşenleri (config('block-editor.blocks') ya da
 * SiteBlockRegistry::register()). Önizleme ve arama istekleri alan
 * tanımından bağımsız geldiği için kayıt globaldir.
 */
class SiteBlockRegistry
{
    /** @var array<string, class-string<SiteBlock>> type => class */
    protected array $blocks = [];

    /** @param  array<class-string<SiteBlock>>  $classes */
    public function __construct(array $classes = [])
    {
        $this->register($classes);
    }

    /** @param  array<class-string<SiteBlock>>  $classes */
    public function register(array $classes): void
    {
        foreach ($classes as $class) {
            if (! is_subclass_of($class, SiteBlock::class)) {
                throw new InvalidArgumentException("[{$class}] bir SiteBlock değil.");
            }

            $this->blocks[$class::type()] = $class;
        }
    }

    public function find(string $type): ?SiteBlock
    {
        $class = $this->blocks[$type] ?? null;

        return $class ? app($class) : null;
    }

    /** @return array<class-string<SiteBlock>> */
    public function classes(): array
    {
        return array_values($this->blocks);
    }
}
