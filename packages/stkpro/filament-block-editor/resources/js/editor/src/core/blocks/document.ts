import { z } from "zod";

/**
 * NextPress block document: the stored form of post and page content.
 * Versioned and independent of the editor (Tiptap converts to and from it,
 * see milestone 8) and of the database engine.
 *
 *   { "version": 1, "blocks": [
 *       { "id": "b1", "type": "core/heading", "attrs": { "level": 2 },
 *         "inline": [{ "type": "text", "text": "Hello" }] },
 *       { "id": "b2", "type": "core/list", "attrs": { "ordered": false },
 *         "children": [{ "id": "b3", "type": "core/list-item",
 *                        "inline": [{ "type": "text", "text": "One" }] }] } ] }
 *
 * This file checks the general shape. Each block type's own rules (allowed
 * attributes, inline content, children) come from the block registry.
 */

export const BLOCK_FORMAT_VERSION = 1;

export const MARK_TYPES = ["bold", "italic", "strike", "code", "link"] as const;
export type MarkType = (typeof MARK_TYPES)[number];

export interface Mark {
  type: MarkType;
  attrs?: { href?: string };
}

export type InlineNode =
  { type: "text"; text: string; marks?: Mark[] } | { type: "break" };

export interface Block {
  id: string;
  type: string;
  attrs?: Record<string, unknown>;
  inline?: InlineNode[];
  children?: Block[];
}

export interface BlockDocument {
  version: typeof BLOCK_FORMAT_VERSION;
  blocks: Block[];
}

/** Limits that keep a stored document bounded. */
export const DOCUMENT_LIMITS = {
  blocks: 5_000,
  depth: 8,
  textLength: 20_000,
  idLength: 64,
};

const markSchema = z.object({
  type: z.enum(MARK_TYPES),
  attrs: z.object({ href: z.string().max(2048).optional() }).optional(),
});

export const inlineSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string().max(DOCUMENT_LIMITS.textLength),
    marks: z.array(markSchema).max(10).optional(),
  }),
  z.object({ type: z.literal("break") }),
]);

export const blockSchema: z.ZodType<Block> = z.lazy(() =>
  z.object({
    id: z.string().min(1).max(DOCUMENT_LIMITS.idLength),
    // "namespace/name": core blocks use "core/", plugins their own id.
    type: z.string().regex(/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/),
    attrs: z.record(z.string(), z.unknown()).optional(),
    inline: z.array(inlineSchema).max(2_000).optional(),
    children: z.array(blockSchema).max(1_000).optional(),
  }),
);

export const documentSchema = z.object({
  version: z.literal(BLOCK_FORMAT_VERSION),
  blocks: z.array(blockSchema).max(DOCUMENT_LIMITS.blocks),
});

export function emptyDocument(): BlockDocument {
  return { version: BLOCK_FORMAT_VERSION, blocks: [] };
}

/** Walks every block, depth first. */
export function* walkBlocks(blocks: Block[], depth = 0): Generator<Block> {
  for (const block of blocks) {
    yield block;
    if (block.children && depth < DOCUMENT_LIMITS.depth) {
      yield* walkBlocks(block.children, depth + 1);
    }
  }
}

/** The plain text of a document (search, excerpts, word counts). */
export function documentText(doc: BlockDocument): string {
  const parts: string[] = [];
  for (const block of walkBlocks(doc.blocks)) {
    const inline = (block.inline ?? [])
      .map((node) => (node.type === "text" ? node.text : " "))
      .join("");
    if (inline) parts.push(inline);
    for (const key of ["text", "caption", "alt", "citation"]) {
      const value = block.attrs?.[key];
      if (typeof value === "string" && value) parts.push(value);
    }
  }
  return parts.join("\n");
}

/** Deepest nesting level of a document (0 = flat). */
export function documentDepth(blocks: Block[], depth = 0): number {
  return blocks.reduce(
    (max, block) =>
      Math.max(
        max,
        block.children ? documentDepth(block.children, depth + 1) : depth,
      ),
    depth,
  );
}
