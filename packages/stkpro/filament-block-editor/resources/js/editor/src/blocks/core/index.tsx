import type { JSONContent } from "@tiptap/core";
import {
  ImageIcon,
  ListIcon,
  MinusIcon,
  MousePointerClickIcon,
  PilcrowIcon,
  QuoteIcon,
  TypeIcon,
} from "lucide-react";
import { z } from "zod";

import { MEDIA_SRC_PATTERN, safeHref } from "@/core/blocks/links";
import { Img } from "@/ui/patterns/img";

import { registerBlock } from "../registry";
import "./layout";
import {
  ButtonSettings,
  HeadingSettings,
  ImageSettings,
  ListSettings,
  QuoteSettings,
} from "./settings";

/**
 * The core blocks, registered through the same contract plugins will use.
 * Code blocks are deliberately missing: they become the first official
 * plugin.
 *
 * Render functions carry no look of their own: each block's root has
 * `data-block="<type>"` and src/blocks/blocks.css styles it, for the site
 * and the editor alike.
 */

const text = (s: JSONContent[] | undefined) => s ?? [];

registerBlock({
  source: "core",
  spec: {
    type: "core/paragraph",
    version: 1,
    content: "inline",
    attrs: z.object({}).strict(),
  },
  meta: {
    title: (m) => m.paragraph.title,
    description: (m) => m.paragraph.description,
    keywords: (m) => m.paragraph.keywords,
    icon: PilcrowIcon,
    category: "text",
  },
  editor: {
    nodes: ["paragraph"],
    create: () => ({ type: "paragraph" }),
    toEditor: (block, { inline }) => ({
      type: "paragraph",
      content: inline(block.inline),
    }),
    fromEditor: (node, { inline }) => {
      const nodes = inline(node.content);
      return nodes.length
        ? { type: "core/paragraph", inline: nodes }
        : { type: "core/paragraph" };
    },
  },
  render: ({ block, inline }) =>
    block.inline?.length ? <p data-block="core/paragraph">{inline}</p> : null,
});

registerBlock<{ level: 2 | 3 | 4 }>({
  source: "core",
  spec: {
    type: "core/heading",
    version: 1,
    content: "inline",
    attrs: z
      .object({ level: z.union([z.literal(2), z.literal(3), z.literal(4)]) })
      .strict(),
  },
  meta: {
    title: (m) => m.heading.title,
    description: (m) => m.heading.description,
    keywords: (m) => m.heading.keywords,
    icon: TypeIcon,
    category: "text",
  },
  editor: {
    nodes: ["heading"],
    create: () => ({ type: "heading", attrs: { level: 2 } }),
    toEditor: (block, { inline }) => ({
      type: "heading",
      attrs: { level: block.attrs?.level ?? 2 },
      content: inline(block.inline),
    }),
    fromEditor: (node, { inline }) => {
      const level = [2, 3, 4].includes(Number(node.attrs?.level))
        ? Number(node.attrs?.level)
        : 2;
      const nodes = inline(node.content);
      return {
        type: "core/heading",
        attrs: { level },
        ...(nodes.length ? { inline: nodes } : {}),
      };
    },
  },
  Settings: HeadingSettings,
  render: ({ attrs, inline, block }) => {
    if (!block.inline?.length) return null;
    const Tag = `h${attrs.level}` as const;
    return <Tag data-block="core/heading">{inline}</Tag>;
  },
});

registerBlock<{ ordered: boolean }>({
  source: "core",
  spec: {
    type: "core/list",
    version: 1,
    content: { children: ["core/list-item"] },
    attrs: z.object({ ordered: z.boolean() }).strict(),
  },
  meta: {
    title: (m) => m.list.title,
    description: (m) => m.list.description,
    keywords: (m) => m.list.keywords,
    icon: ListIcon,
    category: "text",
  },
  editor: {
    nodes: ["bulletList", "orderedList"],
    create: () => ({
      type: "bulletList",
      content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
    }),
    toEditor: (block, { children }) => ({
      type: block.attrs?.ordered ? "orderedList" : "bulletList",
      content: children(block.children),
    }),
    fromEditor: (node, { children }) => ({
      type: "core/list",
      attrs: { ordered: node.type === "orderedList" },
      children: children(node.content),
    }),
  },
  Settings: ListSettings,
  render: ({ attrs, children }) =>
    attrs.ordered ? (
      <ol data-block="core/list">{children}</ol>
    ) : (
      <ul data-block="core/list">{children}</ul>
    ),
});

registerBlock({
  source: "core",
  spec: {
    type: "core/list-item",
    version: 1,
    content: { inline: true, children: ["core/list"] },
    attrs: z.object({}).strict(),
  },
  meta: {
    title: (m) => m.list.title,
    description: (m) => m.list.description,
    keywords: (m) => m.list.keywords,
    icon: ListIcon,
    category: "text",
    hidden: true,
  },
  editor: {
    nodes: ["listItem"],
    create: () => ({ type: "listItem", content: [{ type: "paragraph" }] }),
    toEditor: (block, { inline, children }) => ({
      type: "listItem",
      content: [
        { type: "paragraph", content: inline(block.inline) },
        ...children(block.children),
      ],
    }),
    fromEditor: (node, { inline, children }) => {
      const parts = text(node.content);
      // Several paragraphs in one item become one text with line breaks.
      const paragraphs = parts.filter((p) => p.type === "paragraph");
      const lines = paragraphs.flatMap((p, i) => [
        ...(i > 0 ? [{ type: "hardBreak" }] : []),
        ...text(p.content),
      ]);
      const nested = children(
        parts.filter(
          (p) => p.type === "bulletList" || p.type === "orderedList",
        ),
      );
      const nodes = inline(lines);
      return {
        type: "core/list-item",
        ...(nodes.length ? { inline: nodes } : {}),
        ...(nested.length ? { children: nested } : {}),
      };
    },
  },
  render: ({ inline, children }) => (
    <li data-block="core/list-item">
      {inline}
      {children}
    </li>
  ),
});

registerBlock<{ citation?: string }>({
  source: "core",
  spec: {
    type: "core/quote",
    version: 1,
    content: "inline",
    attrs: z
      .object({ citation: z.string().trim().max(300).optional() })
      .strict(),
  },
  meta: {
    title: (m) => m.quote.title,
    description: (m) => m.quote.description,
    keywords: (m) => m.quote.keywords,
    icon: QuoteIcon,
    category: "text",
  },
  editor: {
    nodes: ["nextpressQuote"],
    create: () => ({ type: "nextpressQuote", attrs: { citation: "" } }),
    toEditor: (block, { inline }) => ({
      type: "nextpressQuote",
      attrs: { citation: block.attrs?.citation ?? "" },
      content: inline(block.inline),
    }),
    fromEditor: (node, { inline }) => {
      const citation = String(node.attrs?.citation ?? "").trim();
      const nodes = inline(node.content);
      return {
        type: "core/quote",
        ...(citation ? { attrs: { citation } } : {}),
        ...(nodes.length ? { inline: nodes } : {}),
      };
    },
  },
  Settings: QuoteSettings,
  render: ({ attrs, inline, block }) =>
    block.inline?.length ? (
      <figure data-block="core/quote">
        <blockquote>{inline}</blockquote>
        {attrs.citation ? (
          <figcaption className="np-quote-citation">
            {attrs.citation}
          </figcaption>
        ) : null}
      </figure>
    ) : null,
});

type ImageAttrs = {
  mediaId?: string;
  src?: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
};

registerBlock<ImageAttrs>({
  source: "core",
  spec: {
    type: "core/image",
    version: 1,
    content: "none",
    attrs: z
      .object({
        mediaId: z.uuid().optional(),
        src: z.string().regex(MEDIA_SRC_PATTERN).optional(),
        alt: z.string().trim().max(300).optional(),
        caption: z.string().trim().max(1000).optional(),
        width: z.number().int().positive().max(100_000).optional(),
        height: z.number().int().positive().max(100_000).optional(),
      })
      .strict(),
  },
  meta: {
    title: (m) => m.image.title,
    description: (m) => m.image.description,
    keywords: (m) => m.image.keywords,
    icon: ImageIcon,
    category: "media",
  },
  editor: {
    nodes: ["nextpressImage"],
    create: () => ({ type: "nextpressImage" }),
    toEditor: (block) => ({
      type: "nextpressImage",
      attrs: { ...block.attrs },
    }),
    fromEditor: (node) => {
      const a = node.attrs ?? {};
      const attrs: Record<string, unknown> = {};
      if (a.mediaId) attrs.mediaId = a.mediaId;
      if (a.src) attrs.src = a.src;
      if (a.alt) attrs.alt = String(a.alt);
      if (a.caption) attrs.caption = String(a.caption);
      if (Number(a.width) > 0) attrs.width = Number(a.width);
      if (Number(a.height) > 0) attrs.height = Number(a.height);
      return { type: "core/image", attrs };
    },
  },
  Settings: ImageSettings,
  render: ({ attrs }) =>
    attrs.src ? (
      <figure data-block="core/image">
        <Img
          src={attrs.src}
          alt={attrs.alt ?? ""}
          width={attrs.width}
          height={attrs.height}
        />
        {attrs.caption ? <figcaption>{attrs.caption}</figcaption> : null}
      </figure>
    ) : null,
});

registerBlock({
  source: "core",
  spec: {
    type: "core/separator",
    version: 1,
    content: "none",
    attrs: z.object({}).strict(),
  },
  meta: {
    title: (m) => m.separator.title,
    description: (m) => m.separator.description,
    keywords: (m) => m.separator.keywords,
    icon: MinusIcon,
    category: "design",
  },
  editor: {
    nodes: ["horizontalRule"],
    create: () => ({ type: "horizontalRule" }),
    toEditor: () => ({ type: "horizontalRule" }),
    fromEditor: () => ({ type: "core/separator" }),
  },
  render: () => <hr data-block="core/separator" />,
});

type ButtonAttrs = {
  text: string;
  href: string;
  newTab?: boolean;
  variant: "primary" | "outline";
};

registerBlock<ButtonAttrs>({
  source: "core",
  spec: {
    type: "core/button",
    version: 1,
    content: "none",
    attrs: z
      .object({
        text: z.string().trim().max(100),
        // "" while unfinished; otherwise a safe address only.
        href: z
          .string()
          .max(2048)
          .refine((value) => value === "" || safeHref(value) !== null),
        newTab: z.boolean().optional(),
        variant: z.enum(["primary", "outline"]),
      })
      .strict(),
  },
  meta: {
    title: (m) => m.button.title,
    description: (m) => m.button.description,
    keywords: (m) => m.button.keywords,
    icon: MousePointerClickIcon,
    category: "design",
  },
  editor: {
    nodes: ["nextpressButton"],
    create: () => ({
      type: "nextpressButton",
      attrs: { text: "", href: "", variant: "primary" },
    }),
    toEditor: (block) => ({
      type: "nextpressButton",
      attrs: { ...block.attrs },
    }),
    fromEditor: (node) => {
      const a = node.attrs ?? {};
      return {
        type: "core/button",
        attrs: {
          text: String(a.text ?? "").trim(),
          href: safeHref(a.href) ?? "",
          ...(a.newTab ? { newTab: true } : {}),
          variant: a.variant === "outline" ? "outline" : "primary",
        },
      };
    },
  },
  Settings: ButtonSettings,
  render: ({ attrs }) => {
    const href = safeHref(attrs.href);
    if (!href || !attrs.text) return null;
    return (
      <p data-block="core/button">
        <a
          href={href}
          className="np-button"
          data-variant={attrs.variant === "outline" ? "outline" : "primary"}
          {...(attrs.newTab
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          {attrs.text}
        </a>
      </p>
    );
  },
});
