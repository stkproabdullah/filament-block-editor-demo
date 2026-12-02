/**
 * DEMO SHIM — nextpress'teki src/admin/i18n/index.ts yerine.
 * Editörün kullandığı iki yardımcı (format, plural) aynen korunur; admin
 * katalogları Next/sunucu tarafına bağlı olduğu için yalnızca Türkçe
 * editör metinleri client.tsx'te gömülüdür.
 */

export type PluralForms = { one: string; other: string };

export function format(
  template: string,
  values: Record<string, string | number> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Picks the form for a count and fills {count} (and other values). */
export function plural(
  count: number,
  forms: PluralForms,
  locale: string = "tr",
  values: Record<string, string | number> = {},
): string {
  const intl = locale === "tr" ? "tr-TR" : "en-US";
  const rule = new Intl.PluralRules(intl).select(count);
  return format(rule === "one" ? forms.one : forms.other, {
    ...values,
    count: new Intl.NumberFormat(intl).format(count),
  });
}
