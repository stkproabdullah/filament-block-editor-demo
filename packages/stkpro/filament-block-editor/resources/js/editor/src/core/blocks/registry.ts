import type { z } from "zod";

import {
  DOCUMENT_LIMITS,
  documentSchema,
  type Block,
  type BlockDocument,
  type InlineNode,
  type Mark,
  type MarkType,
} from "./document";
import { safeHref } from "./links";

/**
 * Block type specifications: the server-side half of the block contract
 * (src/blocks holds the React half: editor view, settings panel, public
 * rendering). A spec says what a stored block of this type may contain;
 * `validateDocument` enforces it before content is saved.
 *
 * Unknown types (a plugin that was removed, a newer NextPress) are kept
 * exactly as they are: content is never lost, and the editor and the site
 * show a harmless placeholder instead.
 */

export interface BlockSpec {
  /** "namespace/name": "core/heading", "seo/faq". */
  type: string;
  /** The block's own format version (for future migrations). */
  version: number;
  /** "core" or the plugin id (owns the namespace). */
  source: string;
  /**
   * - "inline": text with marks (paragraph, heading, list item, quote);
   * - "none": attributes only (image, separator, button);
   * - { children, inline? }: child blocks of these types (list → list
   *   items), optionally with inline text too (a list item and its
   *   nested list); "any" allows every block of the document's context
   *   (a group, a column).
   */
  content: "inline" | "none" | { children: string[] | "any"; inline?: boolean };
  /**
   * Where the block may appear: "content" (posts and pages) and/or
   * "template" (theme templates and parts). Default: ["content"].
   * Template-only blocks (the site title, the post list, the post content)
   * are refused in posts.
   */
  contexts?: readonly BlockContext[];
  /** Attributes; parsed (and cleaned) with this schema on save. */
  attrs: z.ZodType<Record<string, unknown>>;
  /** Marks allowed in inline content (default: all). */
  marks?: readonly MarkType[];
}

export type BlockContext = "content" | "template";

/** Namespaces the core owns: its content blocks and the site (template) blocks. */
const CORE_NAMESPACES = new Set(["core", "site"]);

const TYPE_ID = /^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/;

export class BlockSpecRegistry {
  private readonly specs = new Map<string, BlockSpec>();

  register(spec: BlockSpec): void {
    if (!TYPE_ID.test(spec.type)) {
      throw new Error(`Invalid block type "${spec.type}".`);
    }
    const namespace = spec.type.split("/")[0];
    if (
      spec.source === "core"
        ? !CORE_NAMESPACES.has(namespace)
        : namespace !== spec.source
    ) {
      throw new Error(
        `Block type "${spec.type}" must use the "${spec.source}/" namespace.`,
      );
    }
    if (this.specs.has(spec.type)) {
      throw new Error(`Block type "${spec.type}" is already registered.`);
    }
    this.specs.set(spec.type, spec);
  }

  get(type: string): BlockSpec | undefined {
    return this.specs.get(type);
  }

  has(type: string): boolean {
    return this.specs.has(type);
  }

  list(): BlockSpec[] {
    return [...this.specs.values()];
  }
}

export const blockSpecs = new BlockSpecRegistry();

export interface ValidationIssue {
  /** Block id (or "document"). */
  block: string;
  code: "validation.content_invalid";
  detail: string;
}

/** Inline content with only allowed marks and safe links. */
export function cleanInline(
  inline: InlineNode[] | undefined,
  marks: readonly MarkType[] | undefined,
): InlineNode[] {
  const allowed = new Set(
    marks ?? ["bold", "italic", "strike", "code", "link"],
  );
  const out: InlineNode[] = [];
  for (const node of inline ?? []) {
    if (node.type === "break") {
      out.push(node);
      continue;
    }
    if (!node.text) continue;
    const kept: Mark[] = (node.marks ?? []).flatMap((mark): Mark[] => {
      if (!allowed.has(mark.type)) return [];
      if (mark.type !== "link") return [{ type: mark.type }];
      const href = safeHref(mark.attrs?.href);
      return href ? [{ type: "link", attrs: { href } }] : [];
    });
    out.push(
      kept.length
        ? { type: "text", text: node.text, marks: kept }
        : { type: "text", text: node.text },
    );
  }
  return out;
}

export const contextsOf = (spec: BlockSpec): readonly BlockContext[] =>
  spec.contexts ?? ["content"];

interface CleanOptions {
  context: BlockContext;
  /** Templates must not contain unknown blocks (posts keep them). */
  allowUnknown: boolean;
}

function cleanBlock(
  block: Block,
  registry: BlockSpecRegistry,
  issues: ValidationIssue[],
  seen: Set<string>,
  depth: number,
  options: CleanOptions,
): Block | null {
  if (seen.has(block.id)) {
    issues.push({
      block: block.id,
      code: "validation.content_invalid",
      detail: "duplicate id",
    });
    return null;
  }
  seen.add(block.id);
  const spec = registry.get(block.type);
  // Unknown types stay untouched in content (bounded by documentSchema).
  if (!spec) {
    if (options.allowUnknown) return block;
    issues.push({
      block: block.id,
      code: "validation.content_invalid",
      detail: `unknown block ${block.type}`,
    });
    return null;
  }
  if (!contextsOf(spec).includes(options.context)) {
    issues.push({
      block: block.id,
      code: "validation.content_invalid",
      detail: `${block.type} is not allowed in ${options.context}`,
    });
    return null;
  }

  const attrs = spec.attrs.safeParse(block.attrs ?? {});
  if (!attrs.success) {
    issues.push({
      block: block.id,
      code: "validation.content_invalid",
      detail: `${block.type}: ${attrs.error.issues[0]?.path.join(".")} ${attrs.error.issues[0]?.message}`,
    });
    return null;
  }
  const cleaned: Block = { id: block.id, type: block.type };
  if (Object.keys(attrs.data).length) cleaned.attrs = attrs.data;

  if (spec.content === "inline") {
    const inline = cleanInline(block.inline, spec.marks);
    if (inline.length) cleaned.inline = inline;
  } else if (typeof spec.content === "object") {
    if (spec.content.inline) {
      const inline = cleanInline(block.inline, spec.marks);
      if (inline.length) cleaned.inline = inline;
    }
    const any = spec.content.children === "any";
    const allowedChildren = new Set(any ? [] : spec.content.children);
    if (depth >= DOCUMENT_LIMITS.depth) {
      issues.push({
        block: block.id,
        code: "validation.content_invalid",
        detail: "too deep",
      });
      return null;
    }
    const children = (block.children ?? []).flatMap((child) => {
      if (!any && !allowedChildren.has(child.type)) {
        issues.push({
          block: child.id,
          code: "validation.content_invalid",
          detail: `${child.type} not allowed in ${block.type}`,
        });
        return [];
      }
      const kept = cleanBlock(
        child,
        registry,
        issues,
        seen,
        depth + 1,
        options,
      );
      return kept ? [kept] : [];
    });
    // A list keeps its (possibly empty) items; a list item only shows
    // nested lists when it has some.
    if (children.length || !spec.content.inline) cleaned.children = children;
  }
  return cleaned;
}

/**
 * Checks and cleans a document against the registered specs: known blocks
 * keep only valid attributes, allowed marks and safe links; unknown blocks
 * are kept as they are. Returns the clean document and what was wrong.
 */
export function validateDocument(
  value: unknown,
  registry: BlockSpecRegistry = blockSpecs,
  context: BlockContext = "content",
):
  | { ok: true; doc: BlockDocument; issues: ValidationIssue[] }
  | { ok: false; issues: ValidationIssue[] } {
  const parsed = documentSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      issues: [
        {
          block: "document",
          code: "validation.content_invalid",
          detail: parsed.error.issues[0]?.message ?? "shape",
        },
      ],
    };
  }
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();
  const blocks = parsed.data.blocks.flatMap((block) => {
    const kept = cleanBlock(block, registry, issues, seen, 0, {
      context,
      allowUnknown: context === "content",
    });
    return kept ? [kept] : [];
  });
  return { ok: true, doc: { version: parsed.data.version, blocks }, issues };
}
