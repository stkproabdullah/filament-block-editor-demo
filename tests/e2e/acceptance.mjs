// Kabul testi: host'tan http://localhost:8000'e karşı.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const BASE = "http://localhost:8000";
const OUT = process.argv[2] ?? "./shots";
mkdirSync(OUT, { recursive: true });

// --- test görseli (PNG, 480x300 degrade) ---------------------------------
function png(w, h) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const i = y * (w * 3 + 1) + 1 + x * 3;
      raw[i] = 40 + Math.round((x / w) * 160);
      raw[i + 1] = 90 + Math.round((y / h) * 100);
      raw[i + 2] = 170;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}
const imagePath = `${OUT}/test-gorsel.png`;
writeFileSync(imagePath, png(480, 300));

const TR = "ğüşıöç ĞÜŞİÖÇ";
const TITLE = `Kabul testi ${TR} ${Date.now()}`;

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const problems = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning")
    problems.push(`[${m.type()}] ${m.text()} @ ${m.location().url}`);
});
page.on("pageerror", (e) => problems.push(`[pageerror] ${e.message}`));

const step = (s) => console.log(`• ${s}`);

// --- giriş ------------------------------------------------------------------
await page.goto(`${BASE}/admin/login`);
await page.locator("input[type=email]").fill("admin@demo.test");
await page.locator("input[type=password]").fill("password");
await page.locator("form button[type=submit]").click();
await page.waitForURL(/\/admin$/);
step("giriş yapıldı");

// --- yeni sayfa -------------------------------------------------------------
await page.goto(`${BASE}/admin/pages/create`);
await page.locator("input[id$='title']").first().fill(TITLE);
const f = page.frameLocator("iframe[data-stk-block-editor-frame]");
const pm = f.locator(".ProseMirror");
await pm.waitFor();


// paragraf
await pm.click();
await page.keyboard.type(`Merhaba dünya: ${TR}`);
await page.keyboard.press("Enter");
step("paragraf");

// başlık ("/" menüsü)
await page.keyboard.type("/başlık");
await f.getByRole("listbox", { name: "Bloklar" }).waitFor();
await page.keyboard.press("Enter");
await page.keyboard.type(`Başlık: ${TR}`);
await page.keyboard.press("Enter");
step("başlık");

// görsel (yükleme)
await page.keyboard.type("/görsel");
await f.getByRole("listbox", { name: "Bloklar" }).waitFor();
await page.keyboard.press("Enter");
const chooser = page.waitForEvent("filechooser");
await f.getByRole("button", { name: "Görsel seç" }).click();
await (await chooser).setFiles(imagePath);
await f.locator("figure[data-block='core/image'] img").waitFor({ timeout: 20000 });
await f.getByLabel("Açıklama").first().fill(`Görsel açıklaması ${TR}`);
step("görsel yüklendi");

// buton (blok ekleyici)
const openInserter = async () => {
  const plus = f.getByRole("button", { name: "Blok ekle" }).first();
  if ((await plus.getAttribute("aria-expanded")) !== "true") await plus.click();
};
await openInserter();
await f.locator("#editor-inserter").getByRole("button", { name: "Buton" }).click();
await f.getByLabel("Buton metni").first().fill("Hemen incele");
await f.locator("#block-button-href").fill("https://example.com/kampanya");
step("buton");

// satış kartı
await openInserter();
await f.locator("#editor-inserter").getByRole("button", { name: "Satış kartı" }).click();
const settings = f.getByTestId("external-settings");
await settings.waitFor();
const search = settings.getByRole("combobox", { name: "Ürün" });
await search.click();
await search.fill("tava");
await settings.getByRole("option", { name: "Döküm Tava" }).click();
const card = f.locator("[data-block='stk/external'] .stk-product-card__title");
await assert.doesNotReject(card.filter({ hasText: "Döküm Tava" }).waitFor({ timeout: 10000 }));
step("satış kartı: Döküm Tava");
await page.screenshot({ path: `${OUT}/01-editor-light.png` });

// ürünü değiştir → kart anında güncellenir
const t0 = Date.now();
await search.click();
await search.fill("kupa");
await settings.getByRole("option", { name: "Seramik Kupa" }).click();
await card.filter({ hasText: "Seramik Kupa" }).waitFor({ timeout: 5000 });
const swapMs = Date.now() - t0;
await settings.getByLabel("Görünüm").selectOption("wide");
await f.locator(".stk-product-card[data-variant='wide']").waitFor({ timeout: 5000 });
step(`ürün değişti → kart güncellendi (${swapMs} ms, seçim dahil)`);
await page.screenshot({ path: `${OUT}/02-editor-product-swapped.png` });

// sütunlar
await openInserter();
await f.locator("#editor-inserter").getByRole("button", { name: "Sütunlar" }).click();
await f.locator("[data-block='core/column']").first().click();
await page.keyboard.type(`Sol sütun ${TR}`);
await f.locator("[data-block='core/column'] > p").nth(1).click();
await page.keyboard.type("Sağ sütun");
await f.locator("[data-block='core/column']").nth(1).filter({ hasText: "Sağ sütun" }).waitFor({ timeout: 3000 });
step("sütunlar");

// --- kaydet --------------------------------------------------------------------
await page.locator("form").getByRole("button", { name: /^Oluştur$/ }).click();
await page.waitForURL(/\/admin\/pages\/\d+(\/edit)?$/, { timeout: 20000 });
const id = page.url().match(/pages\/(\d+)/)[1];
step(`kaydedildi: #${id}`);

// --- View sayfası: JSON ------------------------------------------------------------
await page.goto(`${BASE}/admin/pages/${id}`);
const jsonText = await page.getByTestId("content-json").textContent();
const saved = JSON.parse(jsonText);
await page.screenshot({ path: `${OUT}/03-view-json-light.png`, fullPage: true });
assert.equal(saved.version, 1);
const types = saved.blocks.map((b) => b.type);
for (const t of ["core/paragraph", "core/heading", "core/image", "core/button", "core/columns", "stk/product-card"])
  assert.ok(types.includes(t), `JSON'da ${t} yok: ${types}`);
const text = JSON.stringify(saved);
assert.ok(text.includes(`Merhaba dünya: ${TR}`), "Türkçe paragraf bozuk");
assert.ok(text.includes(`Başlık: ${TR}`), "Türkçe başlık bozuk");
assert.ok(text.includes(`Sol sütun ${TR}`), "Türkçe sütun bozuk");
assert.ok(text.includes("Sağ sütun"), "ikinci sütun kayıp");
const img = saved.blocks.find((b) => b.type === "core/image");
assert.match(img.attrs.src, /\/storage\/block-editor\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);
assert.equal(img.attrs.width, 480);
const btn = saved.blocks.find((b) => b.type === "core/button");
assert.deepEqual(btn.attrs, { text: "Hemen incele", href: "https://example.com/kampanya", variant: "primary" });
const pc = saved.blocks.find((b) => b.type === "stk/product-card");
assert.deepEqual(Object.keys(pc).sort(), ["attrs", "id", "type"]);
assert.equal(pc.attrs.variant, "wide");
assert.ok(/^\d+$/.test(pc.attrs.productId), "productId referansı yok");
assert.ok(!text.includes("Seramik Kupa"), "ürün verisi JSON'a yazılmamalı (yalnızca referans)");
const imgResp = await page.request.get(img.attrs.src);
assert.equal(imgResp.status(), 200, "yüklenen görsel /storage'dan servis edilmiyor");
step("JSON sözleşmesi doğrulandı");

// --- yeniden aç: içerik aynen gelir ---------------------------------------------------
await page.goto(`${BASE}/admin/pages/${id}/edit`);
await pm.waitFor();
await f.locator(".stk-product-card__title", { hasText: "Seramik Kupa" }).waitFor({ timeout: 10000 });
await f.locator("figure[data-block='core/image'] img").waitFor();
assert.equal(await f.locator("h2[data-block='core/heading']").first().textContent(), `Başlık: ${TR}`);
// Editörün kendi ürettiği değer = kaydedilen değer: zararsız bir düzenleme
// (yaz + sil) editörün değeri Filament'e yeniden bildirmesini sağlar.
await f.locator("p[data-block='core/paragraph']").first().click();
await page.keyboard.press("End");
await page.keyboard.type("x");
await page.keyboard.press("Backspace");
await page.waitForTimeout(300);
const reemitted = await page.evaluate(() =>
  JSON.parse(JSON.stringify(document.querySelector(".stk-block-editor-field")._x_dataStack[0].state)),
);
assert.deepEqual(reemitted, saved, "yeniden açılan editörün değeri kaydedilenle aynı değil");
step("yeniden açıldı: editör değeri kaydedilenle birebir aynı");
await page.screenshot({ path: `${OUT}/04-reopened-light.png` });

// --- karanlık mod ---------------------------------------------------------------------
await page.evaluate(() => localStorage.setItem("filament:theme:mode", "dark"));
await page.reload();
await pm.waitFor();
await f.locator(".stk-product-card__title").waitFor();
assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark")));
const frameDark = await page.frames().find((fr) => fr.url().includes("/block-editor/frame"))
  .evaluate(() => document.documentElement.classList.contains("dark"));
assert.ok(frameDark, "iframe karanlık moda geçmedi");
await f.locator("[data-block='stk/external']").click();
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/05-editor-dark.png` });
await page.goto(`${BASE}/admin/pages/${id}`);
await page.screenshot({ path: `${OUT}/06-view-json-dark.png` });
// canlı geçiş: aydınlığa dön, iframe takip etmeli
await page.goto(`${BASE}/admin/pages/${id}/edit`);
await pm.waitFor();
await page.evaluate(() => { localStorage.setItem("filament:theme:mode", "light"); document.documentElement.classList.remove("dark"); });
await page.waitForTimeout(300);
const frameLight = await page.frames().find((fr) => fr.url().includes("/block-editor/frame"))
  .evaluate(() => document.documentElement.classList.contains("dark"));
assert.equal(frameLight, false, "iframe canlı tema değişimini izlemedi");
step("karanlık mod: panel ve iframe uyumlu, canlı geçiş çalışıyor");

console.log(problems.length ? `\nKONSOL SORUNLARI:\n${problems.join("\n")}` : "\nKonsolda hata/uyarı yok.");
await browser.close();
if (problems.length) process.exitCode = 1;

