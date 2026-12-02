import type { JSONContent } from "@tiptap/core";
import type { LucideIcon } from "lucide-react";

import type { Block, InlineNode } from "@/core/blocks/document";
import type { BlockSpec } from "@/core/blocks/registry";

import type { BlockMessages } from "./messages";
import type { SiteRenderContext } from "./site-context";

/**
 * THE BLOCK CONTRACT (docs/ARCHITECTURE.md, decision 27).
 *
 * One definition per block type ties together everything about it:
 *  - `spec`: what may be stored (attributes schema, inline text, children),
 *    enforced on the server before saving (src/core/blocks/registry.ts);
 *  - `meta`: how it appears in the inserter (title, icon, category);
 *  - `editor`: how it maps to the editor (Tiptap nodes) and its settings
 *    panel;
 *  - `render`: how it is drawn on the public site, from JSON only (never
 *    stored HTML).
 * Core blocks are registered with `registerBlock` exactly like plugin
 * blocks will be.
 */

export type BlockCategory = "text" | "media" | "design" | "site";

/** A text from the block catalog (or a plugin's own catalog). */
export type BlockText = (m: BlockMessages) => string;

export interface BlockRenderProps<A> {
  block: Block;
  /** Attributes after validation against the spec. */
  attrs: A;
  /** The block's inline text, already rendered (escaped, safe links). */
  inline: React.ReactNode;
  /** Child blocks, already rendered. */
  children: React.ReactNode;
  /**
   * What the site is drawing (templates: the current item, the list, the
   * menus, the theme's texts). Absent for plain content in the editor.
   */
  context?: SiteRenderContext;
  /** Draws other blocks with another context (the post list's items). */
  renderBlocks: (
    blocks: Block[],
    context?: SiteRenderContext,
  ) => React.ReactNode;
}

export interface BlockSettingsProps<A> {
  attrs: A;
  setAttrs: (patch: Partial<A>) => void;
  m: BlockMessages;
}

/** Converters between a stored block and its editor (Tiptap) node. */
export interface EditorMapping {
  /** Tiptap node names this block uses (bulletList and orderedList → list). */
  nodes: string[];
  toEditor: (
    block: Block,
    helpers: {
      inline: (nodes: InlineNode[] | undefined) => JSONContent[];
      children: (blocks: Block[] | undefined) => JSONContent[];
    },
  ) => JSONContent;
  fromEditor: (
    node: JSONContent,
    helpers: {
      inline: (nodes: JSONContent[] | undefined) => InlineNode[];
      children: (nodes: JSONContent[] | undefined) => Block[];
    },
  ) => Omit<Block, "id">;
  /** The node a new block of this type starts as (inserter, slash menu). */
  create: () => JSONContent;
}

export interface BlockDefinition<
  A extends Record<string, unknown> = Record<string, unknown>,
> {
  spec: Omit<BlockSpec, "source">;
  /** "core" or the plugin id. */
  source: string;
  meta: {
    title: BlockText;
    description: BlockText;
    keywords: BlockText;
    icon: LucideIcon;
    category: BlockCategory;
    /** Hidden from the inserter (e.g. list items: part of a list). */
    hidden?: boolean;
  };
  /** Absent for template-only blocks (they never appear in the editor). */
  editor?: EditorMapping;
  /** Settings panel ("Block" tab), a client component. */
  Settings?: React.ComponentType<BlockSettingsProps<A>>;
  /** Public rendering: a server-safe component (no hooks, no browser APIs). */
  render: (props: BlockRenderProps<A>) => React.ReactNode;
}
