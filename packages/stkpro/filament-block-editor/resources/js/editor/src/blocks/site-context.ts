import type { Block, BlockDocument } from "@/core/blocks/document";

/**
 * What a template is drawing, prepared by src/site from public data only.
 * Template blocks read it; they never query anything themselves (so a
 * template can never show what is not public). Plain data: it may cross
 * into client components.
 */

export type SiteView =
  "home" | "single" | "page" | "archive" | "search" | "404";

export interface Picture {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface RenderTerm {
  taxonomy: "category" | "tag";
  name: string;
  url: string;
}

export interface RenderItem {
  id: string;
  type: "post" | "page";
  title: string;
  excerpt: string;
  url: string;
  /** ISO date and its label in the site's language and time zone. */
  publishedAt: string | null;
  dateLabel: string;
  authorName: string | null;
  content: BlockDocument;
  featured: Picture | null;
  terms: RenderTerm[];
}

export interface RenderList {
  items: RenderItem[];
  page: number;
  pages: number;
  newerUrl: string | null;
  olderUrl: string | null;
}

export interface RenderMenuItem {
  label: string;
  url: string;
  current: boolean;
  newTab: boolean;
  children: RenderMenuItem[];
}

export interface SiteRenderContext {
  site: {
    name: string;
    description: string;
    language: string;
    logo: Picture | null;
  };
  view: SiteView;
  /** The page's item (single/page), or the post list's current item. */
  item?: RenderItem;
  list?: RenderList;
  /** Archive and search pages: what is being listed. */
  archive?: { kind: "category" | "tag" | "search"; title: string };
  query?: string;
  menus: Record<string, RenderMenuItem[]>;
  /** The theme's option values (customization), by option key. */
  options: Record<string, unknown>;
  /** Texts in the site language: the theme's own, then built-in defaults. */
  texts: Record<string, string>;
  /** Template parts by name (header, footer, ...), already validated. */
  parts: Record<string, Block[]>;
  /** Nesting of template parts (a part inside a part ...), max 3. */
  depth: number;
  preview?: boolean;
}

/** A text attribute: a literal string, or { t: key } from the theme's catalog. */
export type TextAttr = string | { t: string };

export function textOf(
  value: TextAttr | undefined,
  context: SiteRenderContext | undefined,
): string {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  return context?.texts[value.t] ?? value.t;
}
