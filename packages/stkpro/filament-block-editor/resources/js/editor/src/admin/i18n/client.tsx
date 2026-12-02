/**
 * DEMO SHIM — nextpress'teki src/admin/i18n/client.tsx yerine.
 * Orijinali sunucudan gelen dil/saat dilimi bağlamını okur; burada yalnızca
 * editörün kullandığı Türkçe metinler (src/admin/i18n/tr.ts > editor) sabit.
 */

const editor = {
  toolbar: "Düzenleyici araçları",
  addBlock: "Blok ekle",
  closeInserter: "Blok listesini kapat",
  undo: "Geri al",
  redo: "Yinele",
  settings: "Ayarlar",
  contentLabel: "İçerik",
  tabs: { block: "Blok" },
  noBlock: "Ayarlarını görmek için bir blok seçin.",
  noSettings: "Bu bloğun ayarı yok.",
  blockToolbar: "Blok araçları",
  blockToolbarHint:
    "Blok araçlarına geçmek için Alt+F10, metne dönmek için Escape tuşuna basın. Alt+Shift+Yukarı ya da Aşağı bloğu taşır.",
  transform: "Blok türünü değiştir",
  bold: "Kalın",
  italic: "İtalik",
  strike: "Üstü çizili",
  code: "Satır içi kod",
  link: "Bağlantı",
  linkUrl: "Bağlantı adresi",
  linkApply: "Uygula",
  linkRemove: "Bağlantıyı kaldır",
  linkInvalid: "Bir web adresi, e-posta ya da site yolu girin.",
  moveUp: "Yukarı taşı",
  moveDown: "Aşağı taşı",
  drag: "Taşımak için sürükleyin",
  duplicate: "Çoğalt",
  deleteBlock: "Bloğu sil",
  inserterSearch: "Bloklarda ara",
  inserterEmpty: "Eşleşen blok yok.",
  slashLabel: "Bloklar",
  slashResults: { one: "{count} blok", other: "{count} blok" },
  headingLevel: "Başlık {level}",
  uploading: "Görsel yükleniyor…",
  uploadFailed: "Görsel yüklenemedi.",
};

const messages = {
  editor,
  errors: { generic: "Bir şeyler ters gitti. Lütfen tekrar deneyin." },
};

export type AdminMessages = typeof messages;

export function useI18n() {
  return { m: messages, locale: "tr" as const };
}
