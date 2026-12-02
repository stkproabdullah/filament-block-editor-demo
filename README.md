# Filament Blok Editör Demosu

nextpress'teki Tiptap tabanlı blok editörünün bir **Filament v4 form alanı** olarak çalıştığını gösteren demo. Laravel 12, Filament v4 ve MySQL 8.4 kullanır; ortamın tamamı Docker'da çalışır.

```
app/ ...                                  Laravel 12 + Filament v4 uygulaması (kökte)
packages/stkpro/filament-block-editor/    Composer paketi (path repository ile bağlı)
  ├─ resources/js/editor/src/             nextpress'ten kopyalanan editör kaynakları (+ demo uyarlamaları)
  ├─ resources/dist/                      derlenmiş bundle: block-editor.js + block-editor.css
  ├─ resources/js/field.js                Filament alanı ↔ iframe köprüsü (Alpine)
  ├─ resources/views/                     iframe sayfası + alan görünümü
  └─ src/                                 ServiceProvider, BlockEditor alanı, SiteBlock, BlockField, controller
resources/js/site-blocks/                 uygulamanın site bileşeni görünümleri (ayrı küçük bundle)
app/Blocks/ProductCardBlock.php           örnek site bileşeni
```

## Kurulum

Gerekenler: Docker Desktop (Compose v2). Host'ta PHP, Node veya MySQL gerekmez.

```bash
docker compose up -d
docker compose exec app composer setup
```

`composer setup` sırasıyla şunları yapar:
1. `.env` dosyasını `.env.example`'dan oluşturur.
2. `composer install` çalıştırır.
3. `APP_KEY` boşsa üretir.
4. `migrate --seed` çalıştırır.
5. `storage:link` çalıştırır.
6. `pnpm install && pnpm run build` ile editör çekirdeğini ve site-blocks bundle'ını derler.
7. `filament:assets` ile asset'leri `public/` altına kopyalar.

Komut tekrar çalıştırılabilir; seeder'lar `updateOrCreate` kullanır.

Açın: **http://localhost:8000/admin**. Giriş: **admin@demo.test / password**

İlk açılışta `app` konteyneri `vendor/` ve `.env` oluşana kadar bekler (`docker compose logs app`). `composer setup` biter bitmez `php artisan serve --host=0.0.0.0 --port=8000` başlar.

### Docker ortamı

| Servis | İçerik | Host |
|---|---|---|
| `app` | PHP 8.3 (pdo_mysql, intl, zip, gd, bcmath, exif, sodium, opcache), Composer, Node 22, pnpm 12.18 | `localhost:8000` |
| `mysql` | `mysql:8.4`, utf8mb4 / utf8mb4_unicode_ci, veriler `mysql-data` volume'unda | `localhost:33061` |

`.env` içindeki MySQL ayarları (uygulama konteynerin içinden bağlanır):

```dotenv
DB_CONNECTION=mysql
DB_HOST=mysql
DB_PORT=3306
DB_DATABASE=filament_block_editor_demo
DB_USERNAME=demo
DB_PASSWORD=demo
```

Kök şifresi `root`. Host'tan bağlanmak için `127.0.0.1:33061` (demo/demo) kullanın. İstenen port 33060'tı, ama o makinede Laragon MySQL'in X Protocol portu 33060'ı tutuyordu. Bu yüzden varsayılan 33061. Değiştirmek için: `MYSQL_HOST_PORT=33060 docker compose up -d`.

`vendor/` adlandırılmış bir volume'dadır (`vendor`). Windows bind mount'u üzerinden binlerce PHP dosyası okumak her isteği 5–15 sn sürdürüyordu; volume'la süre 0,3 sn'ye indi. Bu yüzden host'taki `vendor/` klasörü boş görünür; IDE otomatik tamamlaması için gerekirse `docker compose cp app:/var/www/vendor ./vendor` ile kopyalayın.

Bütün komutlar konteynerde çalışır:

```bash
docker compose exec app php artisan ...
docker compose exec app composer ...
docker compose exec app pnpm run build              # editör + site-blocks
docker compose exec app pnpm run build:site-blocks  # yalnızca site bileşenleri
docker compose exec app php artisan filament:assets # paket bundle'ı değiştiyse
```

---

## Backend ekibine 5 dakikalık demo akışı

### 1. Kurulum iki satır (1 dk)

```bash
composer require stkpro/filament-block-editor
```

```php
// app/Filament/Resources/Pages/Schemas/PageForm.php
TextInput::make('title'),
BlockEditor::make('content'),
```

Modelde tek gereken cast:

```php
protected function casts(): array
{
    return ['content' => 'array'];   // MySQL json sütunu
}
```

ServiceProvider Laravel'in otomatik keşfiyle yüklenir. Asset'ler `FilamentAsset` ile kaydedilir. Ekstra panel eklentisi, Vite ayarı veya JS yazmak gerekmez.

### 2. Editörü göster (1,5 dk)

**Sayfalar → Oluştur** ekranını açın.
- Paragraf yazın. `/` ile blok menüsünü açıp `/başlık` deyin.
- Soldaki **+** ile Görsel ekleyin. "Görsel seç" bir dosya yükler; dosya paketin Filament auth korumalı route'u üzerinden `public` diske kaydedilir.
- Buton ve **Sütunlar** ekleyin. Sağ paneldeki "Üst blok → Sütunlar" bölümünden **sütun sayısını** (2–4) ve genişlikleri seçin.
- İmleç bir sütunun içindeyken eklenen blok o sütuna girer: iki sütuna iki satış kartı koyabilirsiniz. Sütun sayısı azaltılırsa kaldırılan sütunların içeriği kaybolmaz, kalan son sütuna taşınır.
- **Site bileşenleri → Satış kartı** ekleyin. Sağdaki **Blok** panelinden ürünü arayıp seçin; kart anında çizilir. Ürünü değiştirin; kart hemen güncellenir.
- Sağ üstteki kullanıcı menüsünden karanlık moda geçin; editör de geçer.

Editör, paketin aynı origin'li `/block-editor/frame` sayfasında bir iframe içinde çalışır. Bu yüzden editörün Tailwind/token CSS'i Filament'in CSS'iyle çakışmaz. Alan ile iframe arasında `postMessage` köprüsü vardır; değer `$wire.$entangle` ile form state'ine bağlıdır. Kaydetmek Filament'in işidir; editör yalnızca `onChange` ile değeri bildirir.

### 3. Veri sözleşmesi (1 dk)

Kaydedin ve **Görüntüle** sayfasına geçin. `content` sütunu olduğu gibi gösterilir:

```json
{
  "version": 1,
  "blocks": [
    { "id": "b…", "type": "core/heading", "attrs": { "level": 2 },
      "inline": [{ "type": "text", "text": "Kışa hazır mutfak" }] },
    { "id": "b…", "type": "core/image",
      "attrs": { "src": "http://localhost:8000/storage/block-editor/2026/12/….png", "width": 480, "height": 300 } },
    { "id": "b…", "type": "stk/product-card",
      "attrs": { "productId": "4", "variant": "wide" } }
  ]
}
```

Satış kartı **yalnızca referans** (`productId`) saklar; ürün adı ve fiyatı JSON'da yoktur. Fiyat değişse de içerik bayatlamaz. Format nextpress'le birebir aynıdır (`{"version":1,"blocks":[...]}`). Bilinmeyen blok türleri olduğu gibi korunur.

### 4. Yeni site bileşeni eklemek (1,5 dk): `app/Blocks/ProductCardBlock.php`

```php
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

        return ['product' => $product ? [
            'id' => $product->id,
            'name' => $product->name,
            'price' => $product->formattedPrice(),
            'image' => $product->image_url,
            'description' => $product->description,
            'url' => url('/urun/' . $product->slug),
        ] : null];
    }
}
```

- `fields()`: PHP'de tanımlanır (`text`, `url`, `select`, `toggle`, `model`), JSON olarak editöre gider ve editörün mevcut **Blok** paneli bunları kendi stilinde çizer.
- `previewData()`: görünüme gidecek veridir; editör, ürün seçilince paketin `/block-editor/preview/{type}` endpoint'inden alır.
- Kayıt: `config/block-editor.php` → `'blocks' => [ProductCardBlock::class]`.
- Görünüm: `resources/js/site-blocks/product-card.jsx` dosyasındaki `ProductCardView` yalnızca prop alır, veri çekmez. **Ayrı** küçük bir bundle'da derlenir (`public/js/site-blocks/site-blocks.js`, ~1,4 KB) ve kendini çalışma anında kaydeder:

```js
window.StkBlockEditor.registerView("stk/product-card", ProductCardView);
```

Yeni bir bileşen için editör çekirdeği (`block-editor.js`) **yeniden derlenmez**; yalnızca `pnpm run build:site-blocks` gerekir.

---

## Editör API'si (iframe içinde)

```js
const editor = window.StkBlockEditor.mount(el, {
  value,        // {"version":1,"blocks":[...]} | null
  onChange,     // (doc) => void
  uploadUrl,    // multipart "file" → { id, url, width, height }
  csrfToken,
  blocks,       // SiteBlock::toDefinition() listesi
  readOnly,
});
editor.setValue(doc);
editor.destroy();
```

## nextpress'ten ne alındı, ne değişti

Kopyalananlar: `src/blocks` (core bloklar, nodes, settings, convert, inline, registry, messages, blocks.css), `src/core/blocks` (document, links, registry), `src/core/content/search.ts`, `src/admin/editor` (block-editor, block-inserter, block-toolbar, commands, editor-panels), gereken `src/ui` bileşenleri ve `src/ui/styles/tokens.css`. Sürümler aynen korundu: Tiptap 3.33.1, React 19.3.1, Tailwind 4.3.5, Vite 8.3.8, zod 4.6.7, `@base-ui/react` 1.9.0, `lucide-react` 1.72.0.

Kopyada yapılan değişiklikler (dosyalarda `DEMO` yorumlarıyla işaretli):
- `block-editor.tsx` uyarlandı:
  - `next/link`, `useRouter`, `saveEditorAction` / `trashFromEditorAction` (Server Action), otomatik kayıt, başlık alanı, "Taslağı kaydet / Yayınla / Önizle" üst barı, sürüm geçmişi ve "Post" sekmesi kaldırıldı.
  - `onChange` / `pickImage` / `readOnly` prop'ları eklendi.
- `MediaPicker` (ve `media/actions.ts`) yerine `pickImage` geldi: dosya seçtirip `uploadUrl`'e POST eder.
- `admin/i18n` yerine yalnızca Türkçe editör metinlerini içeren küçük bir shim kullanılıyor.
- Yeni dosyalar:
  - `blocks/external-store.ts` ve `blocks/external.tsx`: genel **external block** düğümü (`stkExternal`, atom; JSON'da yalnızca `type` + `attrs`), görünüm kaydı, önizleme ve PHP alanlarından çizilen ayar formu.
  - `main.tsx`: global API.
- `convert.ts` external block'u tanıyor. Ekleyicide "Site bileşenleri" kategorisi var.
- `nodes.tsx` içinde blok id'leri artık ilk değişiklikte atanıyor; orijinalde id kayıt anında üretiliyordu. Değer her değişiklikte bildirildiği için id'lerin kayıtlar arasında sabit kalması gerekiyor.
- `shadcn` paketinin tamamı yerine yalnızca `shadcn/tailwind.css` kopyalandı. `next/font` yok; Inter, Filament'in yerel olarak yayınladığı kopyadan (`public/fonts/filament`) geliyor.
- Kenar paneller iframe'de 64rem yerine 48rem'den itibaren yan yana açılıyor.
- **Sütunlar:**
  - Ekleme ve `/` menüsü imlecin bulunduğu sütunun/grubun içine çalışıyor (`commands.ts` → `innerBlock`); nextpress'te her zaman en üst seviyeye ekliyordu.
  - Sütun sayısı seçilebiliyor (2–4; NextPress formatındaki oranlarla sınırlı). Sayı değişince sütunlar ekleniyor ya da kaldırılıyor.
  - Sağ panel sütun içindeki bloğu gösteriyor, altında "Üst blok" olarak sütun ayarlarını.
- **nextpress hataları (kopyada düzeltildi):**
  - `layout.tsx` sütun/grup ayarlarını `.strict()` şemayla doğrularken düğümdeki `blockId` ve `null` varsayılanlar yüzünden doğrulama hep başarısız oluyordu. Sonuç: oran, genişlik gibi ayarlar kayıtta sessizce düşüyordu.
  - Kısa sütunun boş alt kısmına tıklayıp yazılan metin kayboluyordu; editörde son blok artık sütunu dolduruyor.

## Kabul testi

`tests/e2e/acceptance.mjs` ve `tests/e2e/columns.mjs` host'tan çalışır, Playwright ve yüklü Chrome'u kullanır:

```bash
cd tests/e2e && npm install && npm test
```

Senaryo:
1. Yeni sayfa oluşturur; paragraf, başlık (`/` menüsü), görsel (yükleme), buton, sütunlar ve satış kartı ekler.
2. Satış kartında ürünü değiştirince kartın güncellendiğini doğrular.
3. Kaydeder ve View sayfasındaki JSON'u doğrular: blok türleri, Türkçe metin (ğüşıöç ĞÜŞİÖÇ), `/storage/...png` görseli, kartta yalnızca `productId`.
4. Sayfayı yeniden açar ve editörün ürettiği değerin kaydedilenle **birebir** aynı olduğunu sınar.
5. Karanlık modu (yeniden yüklemede ve canlı geçişte) ve konsolda hata/uyarı olmadığını kontrol eder.

`columns.mjs`:
1. Sütun sayısını 3 yapar; 1. ve 2. sütuna birer satış kartı, 3. sütuna metin koyar.
2. Kaydeder ve JSON'u doğrular (`core/columns` → `core/column` → `stk/product-card`).
3. Yeniden açar, sayıyı 2'ye düşürür (3. sütunun içeriği 2. sütuna taşınmalı), genişliği 2-1 yapar, kaydeder ve tekrar doğrular.

Son çalıştırmanın ekran görüntüleri `docs/screenshots/` altında.

## Kısaltılanlar ve sahte bırakılanlar

- **Görsel kütüphanesi yok.** nextpress'in MediaPicker'ı ve görsel varyantları (thumb/medium) yerine dosya doğrudan `public` diske yüklenip URL'i döner. Yeniden boyutlandırma, MIME koklama ve yetim dosya temizliği yok. `core/image`'ın `src` alanı nextpress'teki `/media/...` desenine uymuyor (sunucu doğrulaması kullanılmadığı için sorun çıkmıyor).
- **Sunucu tarafı doğrulama yok.** nextpress kayıttan önce `validateDocument` ile her bloğu spec'e göre temizliyor; demoda Filament JSON'u olduğu gibi kaydediyor. Güvenli link süzgeci yalnızca istemcide (`safeHref`) çalışıyor.
- **Site tarafında render yok.** İçerik yalnızca editörde ve JSON olarak gösteriliyor; nextpress'in `RenderDocument` karşılığı (Blade ya da SSR) yazılmadı. Kart CTA'sı ve `/urun/{slug}` bağlantısı sahte.
- **i18n yalnızca Türkçe.** Editör metinleri shim'e gömülü; panel diliyle eşleşmiyor.
- **Ürünler örnek veri.** Görseller `public/demo/products/*.svg` altındaki yer tutucular; fiyat biçimi elle (`1.299,90 ₺`).
- **Yetki tek katmanlı.** Paket route'ları yalnızca "varsayılan panelde oturum açık mı" diye bakıyor. Kayıt bazlı yetki (policy), rate limit ve yükleme kotası yok.
- **Ayrı site-blocks bundle'ı uygulamada derleniyor** ve React'ı editörün paylaştığı global üzerinden alıyor (`StkBlockEditor.React`). Sürüm uyumu sözleşmesi ve tip tanımları yazılmadı.
- **İkon listesi sınırlı.** `SiteBlock::$icon` için bundle'da birkaç lucide ikonu var (shopping-bag, package, star, layout-grid, image, megaphone, tag); diğerleri bulmaca ikonuna düşüyor.
- **Sütun sayısı en fazla 4.** NextPress formatındaki `core/columns` oranları (`1-1` … `1-1-1-1`) böyle tanımlı. Daha fazlası formatın genişletilmesini gerektirir.
- **Dar alan:** blok ekleyici (+) ve ayar paneli aynı anda açıkken kanvas daralır; 3–4 sütunda kartlar sıkışır. Ekleyiciyi kapatınca rahatlar.
- **Sütunlar ilk blok olduğunda** blok araç çubuğu altlarına yerleşir ve alttaki paragrafın sol kısmını örter (nextpress davranışı).
- **Çok dilli/çoklu panel desteklenmiyor;** frame route'u varsayılan panelin guard'ını kullanıyor.
- **Docker ortamı geliştirme amaçlı:** `php artisan serve` (6 worker), root kullanıcı, `APP_DEBUG=true`.

## Gerçek pakete geçerken yapılacaklar

1. **Paket dağıtımı:** `resources/dist` sürümle birlikte yayınlanmalı (ya da CI'da derlenmeli). Sürüm etiketleri, CHANGELOG, `stkpro/filament-block-editor` için özel Packagist/Satis.
2. **Editör kaynağını tek kaynaktan beslemek:** kopya yerine nextpress'ten ortak bir `@nextpress/block-editor` npm paketi çıkarmak. Next'e bağlı parçalar (i18n, MediaPicker, save) zaten prop/callback arayüzüne indirildi; bu arayüz nextpress'te de kullanılabilir.
3. **Sunucu doğrulaması:** `core/blocks/registry.ts` kurallarının PHP karşılığı (`BlockDocument::validate()`), Filament alanında `->rules()` ve dehydrate sırasında temizlik. External block attrs'ı `SiteBlock::normalizeAttrs()` ile kayıtta da süzülmeli.
4. **Render katmanı:** JSON'dan HTML üreten bir PHP renderer (Blade bileşenleri) ya da SSR. Site bileşenleri için `SiteBlock::render()` veya Blade görünümü, aynı `previewData()` sözleşmesiyle.
5. **Medya:** Filament/Spatie Media Library ya da Curator entegrasyonu, varyantlar, alt metin, silinen görsellerin takibi. `uploadUrl` yerine yapılandırılabilir bir "media provider" arayüzü.
6. **Güvenlik:**
   - Route'lar için policy'ler (alan bazında `canEdit`).
   - Yükleme için MIME koklama, boyut/piksel sınırı ve rate limit.
   - Iframe için `X-Frame-Options: SAMEORIGIN` ve CSP.
   - `postMessage` için alan id + nonce doğrulaması.
7. **Çoklu panel/tenant:** frame route'unun mevcut panelin auth'unu ve tenant'ını alması (panel id'yi URL'de taşımak).
8. **Erişilebilirlik ve UX:**
   - Iframe yüksekliğini içeriğe göre ayarlamak (ResizeObserver mesajı).
   - Filament doğrulama hatalarını editöre iletmek.
   - `readOnly`/disabled durumunun testleri.
   - Filament teması ile `--site-*` / token renklerini eşlemek (primary rengi).
9. **i18n:** editör metinlerini `app()->getLocale()` ile init mesajında göndermek (nextpress katalogları tr/en hazır).
10. **Testler:**
    - PHP: Pest ile alan render'ı, route'lar, `SiteBlock` sözleşmesi.
    - JS: Vitest ile `convert.ts` external round-trip (nextpress'teki `blocks.test.tsx` taşınabilir).
    - E2E: bu senaryo CI'da çalışmalı.
11. **Site bileşeni SDK'sı:** `@stkpro/site-blocks` (tipler + `defineView`), React sürüm sözleşmesi ve görünümleri editörde ve sitede aynı bileşenle çizmek.
