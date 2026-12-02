import { createCn } from "cn/config";

/**
 * Class name merging (clsx + tailwind-merge) that knows NextPress's named
 * spacing tokens, so `cn("p-dialog", "p-0")` resolves to "p-0" instead of
 * keeping both. Without this, overriding a token-sized class from outside a
 * component silently fails.
 *
 * tsconfig.json maps the bare "cn" import to this file, so every shadcn
 * component (which imports { cn } from "cn") uses it automatically.
 * cn.test.ts checks that this list matches the --spacing-* tokens in
 * tokens.css.
 */
export const SPACING_TOKENS = [
  "control",
  "control-xs",
  "control-sm",
  "control-lg",
  "control-xl",
  "control-icon",
  "control-icon-xs",
  "control-icon-sm",
  "control-icon-lg",
  "control-x",
  "control-x-xs",
  "control-x-sm",
  "control-x-lg",
  "controls",
  "menu",
  "menu-item-x",
  "menu-item-y",
  "dialog",
  "palette",
  "topbar",
  "sidebar-collapsed",
  "page-x",
  "page-y",
  "section",
  "grid",
  "card",
] as const;

/** Named type roles (--text-* in tokens.css). Without them tailwind-merge
 * would read `text-title` as a color and drop `text-muted-foreground`. */
export const TEXT_TOKENS = ["title", "heading", "stat", "label"] as const;

/** Named page widths (--container-* in tokens.css). */
export const CONTAINER_TOKENS = [
  "page-wide",
  "page-narrow",
  "editor-panel",
] as const;

export const cn = createCn({
  extend: {
    theme: {
      spacing: [...SPACING_TOKENS],
      text: [...TEXT_TOKENS],
      container: [...CONTAINER_TOKENS],
    },
  },
});
