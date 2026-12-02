"use client";

import { Extension, mergeAttributes, Node } from "@tiptap/core";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { Placeholder } from "@tiptap/extensions";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { cn } from "cn";
import { ImageIcon, PuzzleIcon } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/ui/components/button";
import { Img } from "@/ui/patterns/img";

import { newBlockId } from "../convert";
import { useBlockEditor } from "../editor-context";
import { ExternalNode } from "../external";
import type { BlockMessages } from "../messages";

/**
 * Editor (Tiptap) side of the core blocks: the configured StarterKit
 * (no code blocks, no underline, headings 2–4), a block id on every block
 * node, and custom nodes with React views for quote, image, button and
 * unknown blocks.
 *
 * Pasted HTML never creates images, buttons or unknown blocks (images only
 * come from the media library); links are filtered again on save.
 */

/** Every node that is a stored block carries its id (not rendered). */
export const BLOCK_NODE_TYPES = [
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "horizontalRule",
  "nextpressQuote",
  "nextpressImage",
  "nextpressButton",
  "nextpressUnknown",
  "nextpressGroup",
  "nextpressColumns",
  "nextpressColumn",
  "stkExternal",
];

const BLOCK_NODES = new Set(BLOCK_NODE_TYPES);

const BlockId = Extension.create({
  name: "blockId",
  addGlobalAttributes() {
    return [
      {
        types: BLOCK_NODE_TYPES,
        attributes: {
          blockId: { default: null, rendered: false, keepOnSplit: false },
        },
      },
    ];
  },
  // DEMO EKİ: yeni bloklar ilk değişiklikte kalıcı bir id alır. Orijinalde id
  // kayıt sırasında üretiliyordu; burada değer her değişiklikte Filament'e
  // bildirildiği için id'lerin kayıtlar arasında sabit kalması gerekir.
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("stkBlockIds"),
        appendTransaction: (transactions, _old, state) => {
          if (!transactions.some((t) => t.docChanged)) return null;
          const seen = new Set<string>();
          let tr: Transaction | null = null;
          state.doc.descendants((node, pos) => {
            if (!BLOCK_NODES.has(node.type.name)) return true;
            const id = node.attrs.blockId as string | null;
            if (!id || seen.has(id)) {
              const fresh = newBlockId();
              tr = (tr ?? state.tr).setNodeAttribute(pos, "blockId", fresh);
              seen.add(fresh);
            } else seen.add(id);
            return true;
          });
          return tr;
        },
      }),
    ];
  },
});

const QuoteNode = Node.create({
  name: "nextpressQuote",
  group: "block",
  content: "inline*",
  defining: true,
  addAttributes() {
    return {
      // Shown under the quote (blocks.css), edited in the settings panel.
      citation: {
        default: "",
        parseHTML: () => "",
        renderHTML: (attrs) => ({ "data-citation": attrs.citation ?? "" }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "blockquote" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "blockquote",
      mergeAttributes(HTMLAttributes, { "data-block": "core/quote" }),
      0,
    ];
  },
});

/** Layout attributes become the data attributes blocks.css styles. */
const layoutAttr = (name: string, fallback: string | null) => ({
  default: fallback,
  parseHTML: () => fallback,
  renderHTML: (attrs: Record<string, unknown>) =>
    attrs[name] === null || attrs[name] === undefined
      ? {}
      : { [`data-${name}`]: String(attrs[name]) },
});

const GroupNode = Node.create({
  name: "nextpressGroup",
  group: "block",
  content: "block+",
  defining: true,
  isolating: true,
  addAttributes() {
    return {
      element: { default: null, rendered: false },
      if: { default: null, rendered: false },
      width: layoutAttr("width", "full"),
      direction: layoutAttr("direction", "stack"),
      align: layoutAttr("align", "start"),
      gap: layoutAttr("gap", "medium"),
      padding: layoutAttr("padding", "none"),
      surface: {
        default: false,
        parseHTML: () => false,
        renderHTML: (attrs) => (attrs.surface ? { "data-surface": "" } : {}),
      },
    };
  },
  parseHTML() {
    return [];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "core/group" }),
      0,
    ];
  },
});

const ColumnsNode = Node.create({
  name: "nextpressColumns",
  group: "block",
  content: "nextpressColumn{2,4}",
  defining: true,
  isolating: true,
  addAttributes() {
    return {
      ratio: layoutAttr("ratio", "1-1"),
      gap: layoutAttr("gap", "large"),
    };
  },
  parseHTML() {
    return [];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "core/columns" }),
      0,
    ];
  },
});

const ColumnNode = Node.create({
  name: "nextpressColumn",
  content: "block+",
  defining: true,
  isolating: true,
  parseHTML() {
    return [];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-block": "core/column" }),
      0,
    ];
  },
});

function ImageView(props: NodeViewProps) {
  const { node, updateAttributes, selected } = props;
  const { m, pickImage } = useBlockEditor();
  const { src, alt, caption } = node.attrs as {
    src: string;
    alt: string;
    caption: string;
  };
  const captionRef = useRef<HTMLInputElement>(null);
  const choose = () =>
    pickImage((image) => {
      updateAttributes({
        mediaId: image.id,
        src: image.src,
        alt: alt || image.alt,
        width: image.width,
        height: image.height,
      });
      // Keyboard users continue in the caption (the picker's trigger is gone).
      setTimeout(() => captionRef.current?.focus(), 50);
    });
  return (
    <NodeViewWrapper
      as="figure"
      data-block="core/image"
      data-drag-handle=""
      className={cn(
        "rounded-lg",
        selected && "ring-2 ring-ring ring-offset-4 ring-offset-background",
      )}
    >
      {src ? (
        <>
          <Img src={src} alt={alt} />
          <input
            ref={captionRef}
            className="np-image-caption w-full bg-transparent outline-none placeholder:text-muted-foreground/70"
            value={caption}
            placeholder={m.image.captionPlaceholder}
            aria-label={m.image.caption}
            maxLength={1000}
            onKeyDown={leaveOnEnter(props)}
            onChange={(event) =>
              updateAttributes({ caption: event.target.value })
            }
          />
          {selected ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit self-center"
              onClick={choose}
            >
              {m.image.replace}
            </Button>
          ) : null}
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
          <ImageIcon
            aria-hidden="true"
            className="size-6 text-muted-foreground"
          />
          <p className="text-sm text-muted-foreground">{m.image.empty}</p>
          <Button type="button" variant="outline" onClick={choose}>
            {m.image.choose}
          </Button>
        </div>
      )}
    </NodeViewWrapper>
  );
}

const ImageNode = Node.create({
  name: "nextpressImage",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      mediaId: { default: null },
      src: { default: "" },
      alt: { default: "" },
      caption: { default: "" },
      width: { default: null },
      height: { default: null },
    };
  },
  // Not created from pasted HTML: images come from the media library.
  parseHTML() {
    return [];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "figure",
      { "data-image": "" },
      ["img", { src: HTMLAttributes.src, alt: HTMLAttributes.alt }],
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});

/**
 * Enter (or Escape) in a block's own field returns to the text: the start of
 * the next block, or a new paragraph when the block is the last one.
 */
function backToText({ editor, getPos, node }: NodeViewProps) {
  const pos = getPos();
  if (typeof pos !== "number") return;
  const after = pos + node.nodeSize;
  const next = editor.state.doc.nodeAt(after);
  if (next?.isTextblock) {
    editor
      .chain()
      .focus()
      .setTextSelection(after + 1)
      .run();
  } else {
    editor
      .chain()
      .insertContentAt(after, { type: "paragraph" })
      .focus()
      .setTextSelection(after + 1)
      .run();
  }
}

const leaveOnEnter =
  (props: NodeViewProps) => (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      backToText(props);
    }
  };

function ButtonView(props: NodeViewProps) {
  const { node, updateAttributes, selected } = props;
  const { m } = useBlockEditor();
  const { text, variant } = node.attrs as { text: string; variant: string };
  return (
    <NodeViewWrapper data-block="core/button">
      <span
        className={cn(
          "np-button",
          selected && "ring-2 ring-ring ring-offset-4 ring-offset-background",
        )}
        data-variant={variant === "outline" ? "outline" : "primary"}
      >
        {/* Grows with its text (field-sizing), like the link on the site. */}
        <input
          className="np-button-input placeholder:opacity-70"
          value={text}
          placeholder={m.button.textPlaceholder}
          aria-label={m.button.text}
          maxLength={100}
          onKeyDown={leaveOnEnter(props)}
          onChange={(event) => updateAttributes({ text: event.target.value })}
        />
      </span>
    </NodeViewWrapper>
  );
}

const ButtonNode = Node.create({
  name: "nextpressButton",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      text: { default: "" },
      href: { default: "" },
      newTab: { default: false },
      variant: { default: "primary" },
    };
  },
  parseHTML() {
    return [];
  },
  renderHTML({ HTMLAttributes }) {
    return ["p", { "data-button": "" }, HTMLAttributes.text ?? ""];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ButtonView);
  },
});

function UnknownView({ node, selected }: NodeViewProps) {
  const { m } = useBlockEditor();
  const type = String(
    (node.attrs.raw as { type?: string } | null)?.type ?? "?",
  );
  return (
    <NodeViewWrapper
      className={cn(
        "my-4 flex items-start gap-3 rounded-lg border border-dashed p-4 text-sm",
        selected && "ring-2 ring-ring",
      )}
    >
      <PuzzleIcon
        aria-hidden="true"
        className="mt-0.5 size-4 text-muted-foreground"
      />
      <span className="flex flex-col gap-1">
        <span className="font-medium">{m.unknown.title}</span>
        <span className="text-muted-foreground">
          {m.unknown.description.replace("{type}", type)}
        </span>
      </span>
    </NodeViewWrapper>
  );
}

const UnknownNode = Node.create({
  name: "nextpressUnknown",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return { raw: { default: null, rendered: false } };
  },
  parseHTML() {
    return [];
  },
  renderHTML() {
    return ["div", { "data-unknown-block": "" }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(UnknownView);
  },
});

/** The extensions of the block editor, with placeholders in `m`'s language. */
export function createBlockExtensions(m: BlockMessages) {
  return [
    StarterKit.configure({
      // The same `data-block` as the render functions: one stylesheet
      // (src/blocks/blocks.css) draws both.
      paragraph: { HTMLAttributes: { "data-block": "core/paragraph" } },
      bulletList: { HTMLAttributes: { "data-block": "core/list" } },
      orderedList: { HTMLAttributes: { "data-block": "core/list" } },
      listItem: { HTMLAttributes: { "data-block": "core/list-item" } },
      horizontalRule: { HTMLAttributes: { "data-block": "core/separator" } },
      codeBlock: false,
      blockquote: false,
      underline: false,
      heading: {
        levels: [2, 3, 4],
        HTMLAttributes: { "data-block": "core/heading" },
      },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        protocols: ["http", "https", "mailto", "tel"],
        HTMLAttributes: { rel: "noopener noreferrer", target: null },
      },
    }),
    Placeholder.configure({
      placeholder: ({ node }) =>
        node.type.name === "heading"
          ? m.heading.placeholder
          : node.type.name === "nextpressQuote"
            ? m.quote.placeholder
            : m.paragraph.placeholder,
      showOnlyCurrent: true,
    }),
    BlockId,
    QuoteNode,
    ImageNode,
    ButtonNode,
    UnknownNode,
    GroupNode,
    ColumnsNode,
    ColumnNode,
    ExternalNode,
  ];
}
