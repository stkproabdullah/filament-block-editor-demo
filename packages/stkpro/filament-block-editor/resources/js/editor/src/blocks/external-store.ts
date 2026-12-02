/**
 * DEMO EKİ — "External block" (site bileşeni) tanımları ve görünüm kaydı.
 *
 * Site bileşenleri editör çekirdeğinde değil, uygulamada tanımlanır:
 *  - alanları ve etiketleri PHP'deki SiteBlock sınıfından JSON olarak gelir
 *    (mount seçeneği `blocks`);
 *  - görünümleri (yalnızca prop alan React bileşenleri) ayrı bir bundle'dan
 *    çalışma anında `registerView(type, Component)` ile kaydedilir.
 * Saklanan JSON yalnızca { id, type, attrs } içerir: bileşenin gösterdiği
 * veri (ör. ürün adı, fiyatı) değil, yalnızca referansı (productId) tutulur.
 * Bu modül React'a bağlı değildir (convert.ts de kullanır).
 */

export type ExternalFieldType = "text" | "url" | "select" | "toggle" | "model";

export interface ExternalFieldOption {
  value: string;
  label: string;
}

export interface ExternalField {
  name: string;
  type: ExternalFieldType;
  label: string;
  help?: string | null;
  placeholder?: string | null;
  options?: ExternalFieldOption[];
}

export interface ExternalBlockDefinition {
  /** "namespace/name", ör. "stk/product-card". */
  type: string;
  label: string;
  description?: string | null;
  /** lucide ikon adı (kebab-case), ör. "shopping-bag". */
  icon?: string | null;
  fields: ExternalField[];
  /** Yeni eklenen bloğun başlangıç değerleri. */
  defaults: Record<string, unknown>;
  /** POST { attrs } → { data } : görünümün çizeceği veri. */
  previewUrl: string;
  /** GET ?field=&q= (ya da &value=) → { results: [{ value, label }] }. */
  searchUrl: string;
}

/** Bir site bileşeni görünümünün aldığı proplar. */
export interface ExternalViewProps {
  type: string;
  attrs: Record<string, unknown>;
  /** previewData() sonucu; yüklenirken null. */
  data: Record<string, unknown> | null;
  /** Editör içinde mi (true) yoksa sitede mi çiziliyor. */
  editor: boolean;
}

// The view type is kept loose here so the store stays free of React.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ExternalView = (props: ExternalViewProps) => any;

export const EXTERNAL_NODE = "stkExternal";

const definitions = new Map<string, ExternalBlockDefinition>();
const views = new Map<string, ExternalView>();
const listeners = new Set<() => void>();
let version = 0;

const notify = () => {
  version += 1;
  for (const listener of listeners) listener();
};

export function setExternalBlocks(list: ExternalBlockDefinition[]): void {
  definitions.clear();
  for (const definition of list) definitions.set(definition.type, definition);
  notify();
}

export function getExternalBlock(
  type: string | null | undefined,
): ExternalBlockDefinition | undefined {
  return type ? definitions.get(type) : undefined;
}

export function listExternalBlocks(): ExternalBlockDefinition[] {
  return [...definitions.values()];
}

/** Çalışma anında bir site bileşeni görünümü kaydeder (site-blocks.js). */
export function registerView(type: string, view: ExternalView): void {
  views.set(type, view);
  notify();
}

export function getView(type: string | null | undefined) {
  return type ? views.get(type) : undefined;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const storeVersion = () => version;

/** CSRF belirteci ve istekler (mount ayarlar). */
let csrfToken = "";
export function setCsrfToken(token: string): void {
  csrfToken = token;
}
export function requestHeaders(json = true): Record<string, string> {
  return {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...(csrfToken ? { "X-CSRF-TOKEN": csrfToken } : {}),
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}
