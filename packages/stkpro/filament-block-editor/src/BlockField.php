<?php

namespace Stkpro\FilamentBlockEditor;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * Bir site bileşeninin ayar alanı. PHP'de tanımlanır, JSON olarak editöre
 * gider; editörün sağ "Blok" paneli kendi stilinde çizer.
 *
 *   BlockField::text('title')->label('Başlık')
 *   BlockField::url('href')
 *   BlockField::select('variant')->options(['compact' => 'Kompakt'])
 *   BlockField::toggle('showPrice')->default(true)
 *   BlockField::model('productId')->relatedModel(Product::class, 'name')
 */
class BlockField
{
    protected ?string $label = null;

    protected ?string $help = null;

    protected ?string $placeholder = null;

    protected mixed $default = null;

    /** @var array<string, string> */
    protected array $options = [];

    /** @var class-string<Model>|null */
    protected ?string $model = null;

    protected string $titleAttribute = 'name';

    /** @var array<string> */
    protected array $searchColumns = [];

    protected int $searchLimit = 20;

    final public function __construct(protected string $name, protected string $type) {}

    public static function text(string $name): static
    {
        return new static($name, 'text');
    }

    public static function url(string $name): static
    {
        return new static($name, 'url');
    }

    public static function select(string $name): static
    {
        return new static($name, 'select');
    }

    public static function toggle(string $name): static
    {
        return (new static($name, 'toggle'))->default(false);
    }

    public static function model(string $name): static
    {
        return new static($name, 'model');
    }

    public function label(string $label): static
    {
        $this->label = $label;

        return $this;
    }

    public function help(string $help): static
    {
        $this->help = $help;

        return $this;
    }

    public function placeholder(string $placeholder): static
    {
        $this->placeholder = $placeholder;

        return $this;
    }

    public function default(mixed $default): static
    {
        $this->default = $default;

        return $this;
    }

    /** @param  array<string, string>  $options */
    public function options(array $options): static
    {
        $this->options = $options;

        return $this;
    }

    /** @param  class-string<Model>  $model */
    public function relatedModel(string $model, string $titleAttribute = 'name'): static
    {
        $this->model = $model;
        $this->titleAttribute = $titleAttribute;

        return $this;
    }

    public function titleAttribute(string $attribute): static
    {
        $this->titleAttribute = $attribute;

        return $this;
    }

    /** @param  array<string>  $columns */
    public function searchColumns(array $columns): static
    {
        $this->searchColumns = $columns;

        return $this;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function getType(): string
    {
        return $this->type;
    }

    public function getDefault(): mixed
    {
        if ($this->default === null && $this->type === 'select' && $this->options) {
            return (string) array_key_first($this->options);
        }

        return $this->default;
    }

    public function cast(mixed $value): mixed
    {
        return match ($this->type) {
            'toggle' => (bool) $value,
            'select' => array_key_exists((string) $value, $this->options) ? (string) $value : $this->getDefault(),
            'model' => filled($value) ? (string) $value : null,
            default => is_scalar($value) ? (string) $value : null,
        };
    }

    /**
     * Model araması: ?q= metinle, ?value= kayıtlı id'nin etiketiyle.
     *
     * @return array<array{value: string, label: string}>
     */
    public function search(?string $query, ?string $value = null): array
    {
        if ($this->type !== 'model' || ! $this->model) {
            return [];
        }

        /** @var Builder $builder */
        $builder = $this->model::query();

        if (filled($value)) {
            $builder->whereKey($value);
        } elseif (filled($query)) {
            $columns = $this->searchColumns ?: [$this->titleAttribute];
            $builder->where(function (Builder $where) use ($columns, $query): void {
                foreach ($columns as $column) {
                    $where->orWhere($column, 'like', '%' . $query . '%');
                }
            });
        }

        return $builder
            ->orderBy($this->titleAttribute)
            ->limit($this->searchLimit)
            ->get()
            ->map(fn (Model $record) => [
                'value' => (string) $record->getKey(),
                'label' => (string) $record->getAttribute($this->titleAttribute),
            ])
            ->all();
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return array_filter([
            'name' => $this->name,
            'type' => $this->type,
            'label' => $this->label ?? str($this->name)->snake(' ')->ucfirst()->toString(),
            'help' => $this->help,
            'placeholder' => $this->placeholder,
            'options' => $this->type === 'select'
                ? collect($this->options)->map(fn ($label, $value) => ['value' => (string) $value, 'label' => $label])->values()->all()
                : null,
        ], fn ($value) => $value !== null);
    }
}
