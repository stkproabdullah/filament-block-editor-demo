import type { JSONContent } from "@tiptap/core";

import {
  BLOCK_FORMAT_VERSION,
  type Block,
  type BlockDocument,
} from "@/core/blocks/document";

import { EXTERNAL_NODE, getExternalBlock } from "./external-store";
import { inlineFromEditor, inlineToEditor } from "./inline";
import { getBlock, getBlockByNode } from "./registry";

/**
 * NextPress block JSON ↔ editor (Tiptap/ProseMirror) JSON. The stored
 * format never depends on the editor: a different editor would only need a
 * new pair of converters.
 *
 * Unknown block types become an "unknown" placeholder node that carries the
 * original block untouched and turns back into exactly that block.
 */

export const UNKNOWN_NODE = "nextpressUnknown";

/** Block ids: short, random, unique within a document (not secrets). */
export function newBlockId(): string {
  return `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function blockToEditor(block: Block): JSONContent {
  // DEMO EKİ: site bileşenleri (external block) yalnızca type + attrs taşır.
  if (getExternalBlock(block.type)) {
    return {
      type: EXTERNAL_NODE,
      attrs: {
        blockId: block.id,
        blockType: block.type,
        data: { ...(block.attrs ?? {}) },
      },
    };
  }
  const definition = getBlock(block.type);
  if (!definition?.editor) {
    return { type: UNKNOWN_NODE, attrs: { blockId: block.id, raw: block } };
  }
  const node = definition.editor.toEditor(block, {
    inline: inlineToEditor,
    children: (blocks) => (blocks ?? []).map(blockToEditor),
  });
  return { ...node, attrs: { ...node.attrs, blockId: block.id } };
}

export function documentToEditor(doc: BlockDocument): JSONContent {
  const content = doc.blocks.map(blockToEditor);
  // The editor always needs one block to type into.
  return {
    type: "doc",
    content: content.length ? content : [{ type: "paragraph" }],
  };
}

export function editorToDocument(
  json: JSONContent,
  makeId: () => string = newBlockId,
): BlockDocument {
  const seen = new Set<string>();
  // Copy and paste can duplicate ids: every block keeps a unique one.
  const idFor = (candidate: unknown) => {
    const id =
      typeof candidate === "string" &&
      candidate.length > 0 &&
      candidate.length <= 64 &&
      !seen.has(candidate)
        ? candidate
        : makeId();
    seen.add(id);
    return id;
  };

  const toBlock = (node: JSONContent): Block | null => {
    if (node.type === EXTERNAL_NODE) {
      const type = node.attrs?.blockType;
      if (typeof type !== "string" || !type) return null;
      const data = (node.attrs?.data ?? {}) as Record<string, unknown>;
      return {
        id: idFor(node.attrs?.blockId),
        type,
        ...(Object.keys(data).length ? { attrs: { ...data } } : {}),
      };
    }
    if (node.type === UNKNOWN_NODE) {
      const raw = node.attrs?.raw as Block | undefined;
      return raw ? { ...raw, id: idFor(raw.id) } : null;
    }
    const definition = node.type ? getBlockByNode(node.type) : undefined;
    if (!definition?.editor) return null;
    const body = definition.editor.fromEditor(node, {
      inline: inlineFromEditor,
      children: (nodes) =>
        (nodes ?? []).flatMap((child) => {
          const block = toBlock(child);
          return block ? [block] : [];
        }),
    });
    return { id: idFor(node.attrs?.blockId), ...body };
  };

  const blocks = (json.content ?? []).flatMap((node) => {
    const block = toBlock(node);
    return block ? [block] : [];
  });
  // Nothing but one empty paragraph means an empty document.
  const empty =
    blocks.length === 1 &&
    blocks[0].type === "core/paragraph" &&
    !blocks[0].inline?.length;
  return { version: BLOCK_FORMAT_VERSION, blocks: empty ? [] : blocks };
}
