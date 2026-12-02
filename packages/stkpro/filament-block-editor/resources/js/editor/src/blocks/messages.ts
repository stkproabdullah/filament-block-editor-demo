/**
 * Texts of the core blocks (titles in the inserter, settings labels,
 * placeholders), in every admin language. Blocks cannot use the admin's
 * catalog (layer rule), and plugin blocks will bring their own catalogs the
 * same way. A test checks that both languages have the same keys.
 */

const en = {
  categories: {
    text: "Text",
    media: "Media",
    design: "Design",
    site: "Site components",
  },
  paragraph: {
    title: "Paragraph",
    description: "Plain text.",
    keywords: "text body",
    placeholder: "Type / to choose a block",
  },
  heading: {
    title: "Heading",
    description: "A section title.",
    keywords: "title subtitle h2 h3 h4",
    level: "Level",
    levelOption: "Heading {level}",
    placeholder: "Heading",
  },
  list: {
    title: "List",
    description: "Bulleted or numbered items.",
    keywords: "bullets numbers items ul ol",
    bulleted: "Bulleted list",
    numbered: "Numbered list",
    ordered: "Numbered",
  },
  quote: {
    title: "Quote",
    description: "A quotation with its source.",
    keywords: "citation blockquote",
    citation: "Source",
    citationPlaceholder: "Who said it (optional)",
    placeholder: "Quotation",
  },
  image: {
    title: "Image",
    description: "A picture from the media library.",
    keywords: "photo picture media",
    choose: "Choose image",
    replace: "Replace image",
    alt: "Alternative text",
    altHelp:
      "Describe the image for people who cannot see it. Leave empty if it is only decoration.",
    caption: "Caption",
    captionPlaceholder: "Write a caption (optional)",
    empty: "No image chosen yet.",
  },
  separator: {
    title: "Separator",
    description: "A line between sections.",
    keywords: "divider line hr",
  },
  button: {
    title: "Button",
    description: "A link that looks like a button.",
    keywords: "link call to action cta",
    text: "Button text",
    textPlaceholder: "Add text",
    href: "Link",
    hrefHelp:
      "A web address (https://…), an email (mailto:…) or a site path (/about).",
    hrefInvalid: "Enter a web address, an email or a site path.",
    newTab: "Open in a new tab",
    style: "Style",
    primary: "Filled",
    outline: "Outline",
  },
  group: {
    title: "Group",
    description: "Blocks together, as a column or a row.",
    keywords: "group container section row stack",
    element: "HTML element",
    width: "Width",
    widths: { content: "Text column", wide: "Wide", full: "Full width" },
    direction: "Arrangement",
    directions: { stack: "One below the other", row: "Side by side" },
    gap: "Space between",
    padding: "Inner space",
    sizes: { none: "None", small: "Small", medium: "Medium", large: "Large" },
    surface: "Shaded background",
  },
  columns: {
    title: "Columns",
    description: "Content side by side; stacked on phones.",
    keywords: "columns grid side layout",
    count: "Number of columns",
    countOption: "{count} columns",
    ratio: "Column widths",
    ratios: {
      "1-1": "Equal",
      "1-2": "Narrow, wide",
      "2-1": "Wide, narrow",
      "1-1-1": "Three equal",
      "1-1-1-1": "Four equal",
    },
  },
  column: {
    title: "Column",
    description: "One column of a columns block.",
    keywords: "column",
  },
  site: {
    title: "Site block",
    description: "Used in theme templates.",
    keywords: "template theme",
  },
  unknown: {
    title: "Unknown block",
    description:
      "“{type}” is not installed. The block is kept as it is and not shown on the site.",
  },
};

type Widen<T> = T extends string
  ? string
  : { readonly [K in keyof T]: Widen<T[K]> };
export type BlockMessages = Widen<typeof en>;

const tr: BlockMessages = {
  categories: {
    text: "Metin",
    media: "Ortam",
    design: "Tasarım",
    site: "Site bileşenleri",
  },
  paragraph: {
    title: "Paragraf",
    description: "Düz metin.",
    keywords: "metin yazı paragraf",
    placeholder: "Blok seçmek için / yazın",
  },
  heading: {
    title: "Başlık",
    description: "Bir bölüm başlığı.",
    keywords: "başlık alt başlık h2 h3 h4",
    level: "Düzey",
    levelOption: "Başlık {level}",
    placeholder: "Başlık",
  },
  list: {
    title: "Liste",
    description: "Madde işaretli ya da numaralı öğeler.",
    keywords: "liste madde numara öğe",
    bulleted: "Madde işaretli liste",
    numbered: "Numaralı liste",
    ordered: "Numaralı",
  },
  quote: {
    title: "Alıntı",
    description: "Kaynağıyla birlikte bir alıntı.",
    keywords: "alıntı söz kaynak",
    citation: "Kaynak",
    citationPlaceholder: "Kim söyledi (isteğe bağlı)",
    placeholder: "Alıntı",
  },
  image: {
    title: "Görsel",
    description: "Ortam kütüphanesinden bir görsel.",
    keywords: "görsel resim fotoğraf ortam",
    choose: "Görsel seç",
    replace: "Görseli değiştir",
    alt: "Alternatif metin",
    altHelp:
      "Görseli göremeyenler için kısaca anlatın. Yalnızca süs amaçlıysa boş bırakın.",
    caption: "Açıklama",
    captionPlaceholder: "Açıklama yazın (isteğe bağlı)",
    empty: "Henüz görsel seçilmedi.",
  },
  separator: {
    title: "Ayırıcı",
    description: "Bölümler arasında bir çizgi.",
    keywords: "ayırıcı çizgi bölücü",
  },
  button: {
    title: "Buton",
    description: "Buton görünümünde bir bağlantı.",
    keywords: "buton bağlantı düğme eylem",
    text: "Buton metni",
    textPlaceholder: "Metin ekleyin",
    href: "Bağlantı",
    hrefHelp:
      "Bir web adresi (https://…), e-posta (mailto:…) ya da site yolu (/hakkimizda).",
    hrefInvalid: "Bir web adresi, e-posta ya da site yolu girin.",
    newTab: "Yeni sekmede aç",
    style: "Görünüm",
    primary: "Dolu",
    outline: "Çerçeveli",
  },
  group: {
    title: "Grup",
    description: "Blokları alt alta ya da yan yana bir arada tutar.",
    keywords: "grup kapsayıcı bölüm satır yığın",
    element: "HTML öğesi",
    width: "Genişlik",
    widths: { content: "Yazı sütunu", wide: "Geniş", full: "Tam genişlik" },
    direction: "Dizilim",
    directions: { stack: "Alt alta", row: "Yan yana" },
    gap: "Aradaki boşluk",
    padding: "İç boşluk",
    sizes: { none: "Yok", small: "Küçük", medium: "Orta", large: "Büyük" },
    surface: "Gölgeli zemin",
  },
  columns: {
    title: "Sütunlar",
    description: "Yan yana içerik; telefonda alt alta.",
    keywords: "sütun sütunlar ızgara yan yana düzen",
    count: "Sütun sayısı",
    countOption: "{count} sütun",
    ratio: "Sütun genişlikleri",
    ratios: {
      "1-1": "Eşit",
      "1-2": "Dar, geniş",
      "2-1": "Geniş, dar",
      "1-1-1": "Üç eşit",
      "1-1-1-1": "Dört eşit",
    },
  },
  column: {
    title: "Sütun",
    description: "Sütunlar bloğunun bir sütunu.",
    keywords: "sütun",
  },
  site: {
    title: "Site bloğu",
    description: "Tema şablonlarında kullanılır.",
    keywords: "şablon tema",
  },
  unknown: {
    title: "Bilinmeyen blok",
    description:
      "“{type}” yüklü değil. Blok olduğu gibi korunuyor ve sitede gösterilmiyor.",
  },
};

export const BLOCK_LOCALES = ["en", "tr"] as const;
export type BlockLocale = (typeof BLOCK_LOCALES)[number];

export const blockCatalogs: Record<BlockLocale, BlockMessages> = { en, tr };

export function blockMessages(locale: string): BlockMessages {
  return blockCatalogs[locale as BlockLocale] ?? en;
}
