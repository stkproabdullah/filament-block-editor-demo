<?php

namespace App\Blocks;

use App\Models\Product;
use Stkpro\FilamentBlockEditor\BlockField;
use Stkpro\FilamentBlockEditor\SiteBlock;

/**
 * Satış kartı: editörde "Site bileşenleri" altında görünür.
 * İçerik JSON'unda yalnızca {"productId": "3", "variant": "wide"} saklanır;
 * ürün verisi her çizimde previewData()'dan gelir.
 */
class ProductCardBlock extends SiteBlock
{
    protected static string $type = 'stk/product-card';

    protected static string $label = 'Satış kartı';

    protected static ?string $icon = 'shopping-bag';

    protected static ?string $description = 'Seçilen ürünü görseli ve fiyatıyla gösterir.';

    public function fields(): array
    {
        return [
            BlockField::model('productId')
                ->label('Ürün')
                ->relatedModel(Product::class, titleAttribute: 'name')
                ->searchColumns(['name', 'slug'])
                ->placeholder('Ürün ara…'),

            BlockField::select('variant')
                ->label('Görünüm')
                ->options(['compact' => 'Kompakt', 'wide' => 'Geniş']),
        ];
    }

    public function previewData(array $attrs): array
    {
        $product = Product::find($attrs['productId'] ?? null);

        return [
            'product' => $product ? [
                'id' => $product->id,
                'name' => $product->name,
                'price' => $product->formattedPrice(),
                'image' => $product->image_url,
                'description' => $product->description,
                'url' => url('/urun/' . $product->slug),
            ] : null,
        ];
    }
}
