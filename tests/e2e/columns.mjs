// Sütun testi: sütun sayısı seçimi + sütunların içine site bileşeni (kart).
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const BASE = "http://localhost:8000";
const OUT = process.argv[2] ?? "./shots";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const problems = [];
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") problems.push(`[${m.type()}] ${m.text()}`);
});
page.on("pageerror", (e) => problems.push(`[pageerror] ${e.message}`));
const step = (s) => console.log(`• ${s}`);

await page.goto(`${BASE}/admin/login`);
await page.locator("input[type=email]").fill("admin@demo.test");
await page.locator("input[type=password]").fill("password");
await page.locator("form button[type=submit]").click();
await page.waitForURL(/\/admin$/);

await page.goto(`${BASE}/admin/pages/create`);
await page.locator("input[id$='title']").first().fill(`Sütun testi ${Date.now()}`);
const f = page.frameLocator("iframe[data-stk-block-editor-frame]");
await f.locator(".ProseMirror").click();

const inserter = async (name) => {
  const plus = f.getByRole("button", { name: "Blok ekle" }).first();
  if ((await plus.getAttribute("aria-expanded")) !== "true") await plus.click();
  await f.locator("#editor-inserter").getByRole("button", { name }).click();
};
const columns = f.locator(".ProseMirror > [data-block='core/columns']");
const column = (i) => columns.locator(":scope > [data-block='core/column']").nth(i);
const layout = f.getByTestId("parent-layout-settings");

// 1) Sütunlar → sayıyı 3 yap
await inserter("Sütunlar");
await layout.getByLabel("Sütun sayısı").selectOption("3");
await assert.doesNotReject(column(2).waitFor({ timeout: 3000 }));
assert.equal(await columns.locator(":scope > [data-block='core/column']").count(), 3);
step("sütun sayısı 3 yapıldı");

// 2) 1. ve 2. sütuna birer satış kartı
const pickProduct = async (query, name) => {
  const settings = f.getByTestId("external-settings");
  const search = settings.getByRole("combobox", { name: "Ürün" });
  await search.click();
  await search.fill(query);
  await settings.getByRole("option", { name }).click();
};
await column(0).locator("p").first().click();
await inserter("Satış kartı");
await pickProduct("tava", "Döküm Tava");
await column(0).locator(".stk-product-card__title", { hasText: "Döküm Tava" }).waitFor();

await column(1).locator("p").first().click();
await inserter("Satış kartı");
await pickProduct("kupa", "Seramik Kupa");
await column(1).locator(".stk-product-card__title", { hasText: "Seramik Kupa" }).waitFor();
step("iki sütunda iki kart");

// 3) 3. sütuna metin: sütunun BOŞ alt kısmına tıklanır (eski sorun)
const box = await column(2).boundingBox();
// Sütunun boş alt yarısı (yandaki kartlar yüzünden uzamış alan).
await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.6);
await page.keyboard.type("Üçüncü sütun ğüşıöç");
await column(2).filter({ hasText: "Üçüncü sütun ğüşıöç" }).waitFor({ timeout: 3000 });
step("kısa sütunun boş alanına tıklayıp yazmak çalışıyor");
assert.equal(await f.locator(".ProseMirror > [data-block='core/columns']").count(), 1, "kartlar sütun dışına taştı");
// Sütunların altında hep boş bir paragraf var (StarterKit'in TrailingNode'u):
// oraya tıklayıp en üst seviyede devam edilir. (Sol kısmı blok araç çubuğu
// örtebildiği için sağ tarafına tıklanır.)
const trailing = f.locator(".ProseMirror > p:last-child");
const tb = await trailing.boundingBox();
await trailing.click({ position: { x: tb.width - 10, y: tb.height / 2 } });
await page.keyboard.type("Sütunların altı");
await f.locator(".ProseMirror > p", { hasText: "Sütunların altı" }).waitFor({ timeout: 3000 });
step("sütunların altındaki paragrafa yazılabiliyor");
await page.screenshot({ path: `${OUT}/10-columns-3-cards.png` });

// 4) Kaydet → JSON
await page.locator("form").getByRole("button", { name: /^Oluştur$/ }).click();
await page.waitForURL(/\/admin\/pages\/\d+(\/edit)?$/, { timeout: 20000 });
const id = page.url().match(/pages\/(\d+)/)[1];
await page.goto(`${BASE}/admin/pages/${id}`);
let saved = JSON.parse(await page.getByTestId("content-json").textContent());
let cols = saved.blocks.find((b) => b.type === "core/columns");
assert.equal(cols.attrs.ratio, "1-1-1");
assert.equal(cols.children.length, 3);
assert.equal(cols.children[0].children[0].type, "stk/product-card");
assert.equal(cols.children[1].children[0].type, "stk/product-card");
assert.notEqual(cols.children[0].children[0].attrs.productId, cols.children[1].children[0].attrs.productId);
assert.ok(JSON.stringify(cols.children[2]).includes("Üçüncü sütun ğüşıöç"));
step("JSON: core/columns (1-1-1) içinde iki stk/product-card + metin");

// 5) Yeniden aç → sayıyı 2'ye düşür: 3. sütunun içeriği 2. sütuna taşınır
await page.goto(`${BASE}/admin/pages/${id}/edit`);
await column(1).locator(".stk-product-card__title", { hasText: "Seramik Kupa" }).waitFor({ timeout: 15000 });
await column(0).locator(".stk-product-card__title", { hasText: "Döküm Tava" }).waitFor();
await column(2).locator("p", { hasText: "Üçüncü sütun" }).click();
await layout.getByLabel("Sütun sayısı").selectOption("2");
await page.waitForTimeout(300);
assert.equal(await columns.locator(":scope > [data-block='core/column']").count(), 2);
await column(1).filter({ hasText: "Üçüncü sütun ğüşıöç" }).waitFor({ timeout: 3000 });
await column(1).locator(".stk-product-card").waitFor();
await layout.getByLabel("Sütun genişlikleri").selectOption("2-1");
step("sayı 2'ye düştü, içerik kaybolmadı; genişlik 2-1");
await page.screenshot({ path: `${OUT}/11-columns-2.png` });

await page.locator("form").getByRole("button", { name: /kaydet/i }).first().click();
await page.waitForTimeout(1500);
await page.goto(`${BASE}/admin/pages/${id}`);
saved = JSON.parse(await page.getByTestId("content-json").textContent());
cols = saved.blocks.find((b) => b.type === "core/columns");
assert.equal(cols.attrs.ratio, "2-1");
assert.equal(cols.children.length, 2);
assert.deepEqual(cols.children[1].children.map((b) => b.type), ["stk/product-card", "core/paragraph"]);
step("JSON: 2 sütun (2-1), 2. sütunda kart + taşınan metin");

console.log(problems.length ? `\nKONSOL SORUNLARI:\n${problems.join("\n")}` : "\nKonsolda hata/uyarı yok.");
await browser.close();
if (problems.length) process.exitCode = 1;
