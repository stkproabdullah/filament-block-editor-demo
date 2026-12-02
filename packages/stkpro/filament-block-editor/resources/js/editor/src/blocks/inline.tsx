import type { JSONContent } from "@tiptap/core";
import { Fragment } from "react";

import {
  MARK_TYPES,
  type InlineNode,
  type Mark,
  type MarkType,
} from "@/core/blocks/document";
import { safeHref } from "@/core/blocks/links";

/**
 * Inline text: conversion to and from the editor, and safe rendering.
 * Text is always rendered by React (escaped); links only with a safe href.
 */

const MARKS = new Set<string>(MARK_TYPES);

export function inlineToEditor(nodes: InlineNode[] | undefined): JSONContent[] {
  return (nodes ?? []).flatMap((node): JSONContent[] => {
    if (node.type === "break") return [{ type: "hardBreak" }];
    if (!node.text) return [];
    const marks = (node.marks ?? []).map((mark) =>
      mark.type === "link"
        ? { type: "link", attrs: { href: mark.attrs?.href ?? "" } }
        : { type: mark.type },
    );
    return [
      { type: "text", text: node.text, ...(marks.length ? { marks } : {}) },
    ];
  });
}

export function inlineFromEditor(
  nodes: JSONContent[] | undefined,
): InlineNode[] {
  const out: InlineNode[] = [];
  for (const node of nodes ?? []) {
    if (node.type === "hardBreak") {
      out.push({ type: "break" });
      continue;
    }
    if (node.type !== "text" || !node.text) continue;
    const marks: Mark[] = (node.marks ?? [])
      .filter((mark) => MARKS.has(mark.type))
      .map((mark) =>
        mark.type === "link"
          ? { type: "link", attrs: { href: String(mark.attrs?.href ?? "") } }
          : { type: mark.type as MarkType },
      );
    out.push(
      marks.length
        ? { type: "text", text: node.text, marks }
        : { type: "text", text: node.text },
    );
  }
  return out;
}

/** Plain text of inline nodes (for titles, alt text fallbacks). */
export function inlineText(nodes: InlineNode[] | undefined): string {
  return (nodes ?? [])
    .map((node) => (node.type === "text" ? node.text : "\n"))
    .join("");
}

function wrap(text: React.ReactNode, mark: Mark, key: number): React.ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong key={key}>{text}</strong>;
    case "italic":
      return <em key={key}>{text}</em>;
    case "strike":
      return <s key={key}>{text}</s>;
    case "code":
      return (
        <code key={key} className="rounded-sm bg-muted px-1 font-mono text-sm">
          {text}
        </code>
      );
    case "link": {
      const href = safeHref(mark.attrs?.href);
      if (!href) return text;
      const external = /^https?:/i.test(href);
      return (
        <a
          key={key}
          href={href}
          className="underline underline-offset-4"
          {...(external ? { rel: "noopener noreferrer" } : {})}
        >
          {text}
        </a>
      );
    }
  }
}

/** Renders inline nodes as React elements (escaped, safe links only). */
export function RenderInline({ nodes }: { nodes: InlineNode[] | undefined }) {
  return (
    <>
      {(nodes ?? []).map((node, index) => {
        if (node.type === "break") return <br key={index} />;
        // Links outermost, so a whole bold-and-linked run is one link.
        const ordered = [...(node.marks ?? [])].sort(
          (a, b) => Number(a.type === "link") - Number(b.type === "link"),
        );
        return (
          <Fragment key={index}>
            {ordered.reduce<React.ReactNode>(
              (inner, mark, i) => wrap(inner, mark, i),
              node.text,
            )}
          </Fragment>
        );
      })}
    </>
  );
}
