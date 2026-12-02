import { Columns2Icon, SquareDashedIcon } from "lucide-react";
import { z } from "zod";

import { registerBlock } from "../registry";
import { ColumnsSettings, GroupSettings } from "./settings";

/**
 * Layout blocks: a group (blocks together, stacked or in a row) and
 * columns. Content blocks like the others, so writers can use them in
 * posts and pages, and themes in templates (docs/design/themes.md section
 * 3). Their look is in blocks.css, keyed on data attributes.
 */

export const GROUP_ELEMENTS = [
  "div",
  "section",
  "header",
  "footer",
  "main",
  "aside",
  "nav",
] as const;
export const SPACES = ["none", "small", "medium", "large"] as const;
export const COLUMN_RATIOS = ["1-1", "1-2", "2-1", "1-1-1", "1-1-1-1"] as const;

const groupAttrs = z
  .object({
    element: z.enum(GROUP_ELEMENTS).optional(),
    width: z.enum(["content", "wide", "full"]).optional(),
    direction: z.enum(["stack", "row"]).optional(),
    align: z.enum(["start", "center", "between", "end"]).optional(),
    gap: z.enum(SPACES).optional(),
    padding: z.enum(SPACES).optional(),
    surface: z.boolean().optional(),
    /** Templates: draw only when this theme option is on. */
    if: z
      .string()
      .regex(/^[a-zA-Z][a-zA-Z0-9]{0,30}$/)
      .optional(),
  })
  .strict();

export type GroupAttrs = z.infer<typeof groupAttrs>;

const dataOf = (attrs: GroupAttrs) => ({
  "data-width": attrs.width ?? "full",
  "data-direction": attrs.direction ?? "stack",
  "data-align": attrs.align ?? "start",
  "data-gap": attrs.gap ?? "medium",
  "data-padding": attrs.padding ?? "none",
  ...(attrs.surface ? { "data-surface": "" } : {}),
});

registerBlock<GroupAttrs>({
  source: "core",
  spec: {
    type: "core/group",
    version: 1,
    content: { children: "any" },
    attrs: groupAttrs,
    contexts: ["content", "template"],
  },
  meta: {
    title: (m) => m.group.title,
    description: (m) => m.group.description,
    keywords: (m) => m.group.keywords,
    icon: SquareDashedIcon,
    category: "design",
  },
  editor: {
    nodes: ["nextpressGroup"],
    create: () => ({
      type: "nextpressGroup",
      attrs: { width: "full", direction: "stack", gap: "medium" },
      content: [{ type: "paragraph" }],
    }),
    toEditor: (block, { children }) => {
      const kids = children(block.children);
      return {
        type: "nextpressGroup",
        attrs: { ...block.attrs },
        content: kids.length ? kids : [{ type: "paragraph" }],
      };
    },
    fromEditor: (node, { children }) => {
      // DEMO DÜZELTMESİ: düğümde blockId ve null varsayılanlar da var; .strict()
      // şema bunları görünce tüm ayarları düşürüyordu (nextpress'te de aynı hata).
      const own = Object.fromEntries(
        Object.entries(node.attrs ?? {}).filter(
          ([key, value]) => key !== "blockId" && value !== null && value !== undefined,
        ),
      );
      const attrs = groupAttrs.safeParse(own);
      const clean = Object.fromEntries(
        Object.entries(attrs.success ? attrs.data : {}).filter(
          ([, v]) => v !== undefined && v !== null,
        ),
      );
      return {
        type: "core/group",
        ...(Object.keys(clean).length ? { attrs: clean } : {}),
        children: children(node.content),
      };
    },
  },
  Settings: GroupSettings,
  render: ({ attrs, children, context }) => {
    if (attrs.if && context && !context.options[attrs.if]) return null;
    const Tag = attrs.element ?? "div";
    // A template's <main> is the target of the "skip to content" link.
    const id = context && Tag === "main" ? "main" : undefined;
    return (
      <Tag id={id} data-block="core/group" {...dataOf(attrs)}>
        {children}
      </Tag>
    );
  },
});

const columnsAttrs = z
  .object({
    ratio: z.enum(COLUMN_RATIOS).optional(),
    gap: z.enum(SPACES).optional(),
  })
  .strict();

export type ColumnsAttrs = z.infer<typeof columnsAttrs>;

registerBlock<ColumnsAttrs>({
  source: "core",
  spec: {
    type: "core/columns",
    version: 1,
    content: { children: ["core/column"] },
    attrs: columnsAttrs,
    contexts: ["content", "template"],
  },
  meta: {
    title: (m) => m.columns.title,
    description: (m) => m.columns.description,
    keywords: (m) => m.columns.keywords,
    icon: Columns2Icon,
    category: "design",
  },
  editor: {
    nodes: ["nextpressColumns"],
    create: () => ({
      type: "nextpressColumns",
      attrs: { ratio: "1-1" },
      content: [
        { type: "nextpressColumn", content: [{ type: "paragraph" }] },
        { type: "nextpressColumn", content: [{ type: "paragraph" }] },
      ],
    }),
    toEditor: (block, { children }) => ({
      type: "nextpressColumns",
      attrs: { ...block.attrs },
      content: children(block.children),
    }),
    fromEditor: (node, { children }) => {
      // DEMO DÜZELTMESİ: düğümde blockId ve null varsayılanlar da var; .strict()
      // şema bunları görünce tüm ayarları düşürüyordu (nextpress'te de aynı hata).
      const own = Object.fromEntries(
        Object.entries(node.attrs ?? {}).filter(
          ([key, value]) => key !== "blockId" && value !== null && value !== undefined,
        ),
      );
      const attrs = columnsAttrs.safeParse(own);
      const clean = Object.fromEntries(
        Object.entries(attrs.success ? attrs.data : {}).filter(
          ([, v]) => v !== undefined && v !== null,
        ),
      );
      return {
        type: "core/columns",
        ...(Object.keys(clean).length ? { attrs: clean } : {}),
        children: children(node.content),
      };
    },
  },
  Settings: ColumnsSettings,
  render: ({ attrs, children }) => (
    <div
      data-block="core/columns"
      data-ratio={attrs.ratio ?? "1-1"}
      data-gap={attrs.gap ?? "large"}
    >
      {children}
    </div>
  ),
});

registerBlock({
  source: "core",
  spec: {
    type: "core/column",
    version: 1,
    content: { children: "any" },
    attrs: z.object({}).strict(),
    contexts: ["content", "template"],
  },
  meta: {
    title: (m) => m.column.title,
    description: (m) => m.column.description,
    keywords: (m) => m.column.keywords,
    icon: Columns2Icon,
    category: "design",
    hidden: true,
  },
  editor: {
    nodes: ["nextpressColumn"],
    create: () => ({
      type: "nextpressColumn",
      content: [{ type: "paragraph" }],
    }),
    toEditor: (block, { children }) => {
      const kids = children(block.children);
      return {
        type: "nextpressColumn",
        content: kids.length ? kids : [{ type: "paragraph" }],
      };
    },
    fromEditor: (node, { children }) => ({
      type: "core/column",
      children: children(node.content),
    }),
  },
  render: ({ children }) => <div data-block="core/column">{children}</div>,
});
