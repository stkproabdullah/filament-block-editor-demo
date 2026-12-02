<?php

namespace Database\Seeders;

use App\Models\Page;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Tekrar çalıştırılabilir (updateOrCreate): `composer setup` ikinci kez
 * çalışsa da kopya kayıt oluşmaz.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@demo.test'],
            ['name' => 'Demo Admin', 'password' => Hash::make('password')],
        );

        $products = [
            ['Kahve Değirmeni', 'kahve-degirmeni', 1299.90, 'Ayarlanabilir öğütme, döküm gövde, el yapımı ahşap kulp.'],
            ['Seramik Kupa', 'seramik-kupa', 249.00, 'Sırlı seramik, 350 ml; bulaşık makinesinde yıkanabilir.'],
            ['Keten Önlük', 'keten-onluk', 459.50, 'Yıkanmış keten, ayarlanabilir boyun askısı, iki cep.'],
            ['Döküm Tava', 'dokum-tava', 1849.00, '28 cm, önceden yağlanmış; ocakta ve fırında kullanılabilir.'],
            ['Çay Demliği', 'cay-demligi', 689.90, 'Çelik gövde, ısıya dayanıklı sap, 1,2 L demlik.'],
        ];

        foreach ($products as [$name, $slug, $price, $description]) {
            Product::updateOrCreate(['slug' => $slug], [
                'name' => $name,
                'price' => $price,
                'image_url' => url("/demo/products/{$slug}.svg"),
                'description' => $description,
            ]);
        }

        $tava = Product::where('slug', 'dokum-tava')->value('id');

        Page::firstOrCreate(['title' => 'Örnek sayfa: Mutfak seçkisi'], [
            'content' => [
                'version' => 1,
                'blocks' => [
                    ['id' => 'bseed1', 'type' => 'core/heading', 'attrs' => ['level' => 2], 'inline' => [
                        ['type' => 'text', 'text' => 'Kışa hazır mutfak'],
                    ]],
                    ['id' => 'bseed2', 'type' => 'core/paragraph', 'inline' => [
                        ['type' => 'text', 'text' => 'Bu sayfa seeder ile oluşturuldu. Aşağıdaki satış kartı yalnızca '],
                        ['type' => 'text', 'text' => 'productId', 'marks' => [['type' => 'code']]],
                        ['type' => 'text', 'text' => ' saklar; ürün adı ve fiyatı her açılışta sunucudan gelir.'],
                    ]],
                    ['id' => 'bseed3', 'type' => 'stk/product-card', 'attrs' => [
                        'productId' => (string) $tava,
                        'variant' => 'wide',
                    ]],
                ],
            ],
        ]);
    }
}
