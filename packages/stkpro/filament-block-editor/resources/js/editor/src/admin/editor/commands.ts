import type { Editor, JSONContent } from "@tiptap/core";
import { Fragment, type Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";

/**
 * Block-level editing on top of Tiptap: the editor's document is a list of
 * top-level blocks; these helpers find, move, copy, delete, insert and
 * transform them. Used by the block toolbar, the inserter, the "/" menu and
 * drag and drop.
 */

export interface CurrentBlock {
  index: number;
  /** Document position where the block starts. */
  pos: number;
  node: PMNode;
}

/** Position of the top-level block at `index`. */
export function positionOf(doc: PMNode, index: number): number {
  let pos = 0;
  for (let i = 0; i < index && i < doc.childCount; i++) {
    pos += doc.child(i).nodeSize;
  }
  return pos;
}

/** The top-level block the selection is in (or that is selected). */
export function currentBlock(editor: Editor): CurrentBlock | null {
  const { selection, doc } = editor.state;
  if (doc.childCount === 0) return null;
  // Text cursor or a selected atom block: the top-level index either way.
  const index = selection.$from.index(0);
  if (index >= doc.childCount) return null;
  return { index, pos: positionOf(doc, index), node: doc.child(index) };
}

/*
 * DEMO EKİ — kapsayıcı (sütun, grup) farkındalığı. nextpress'te ekleme ve
 * "/" menüsü her zaman en üst seviyede çalışıyordu; burada imleç bir sütunun
 * içindeyse blok o sütuna eklenir (ör. iki sütunda iki satış kartı).
 */
const CONTAINERS = new Set(["nextpressColumn", "nextpressGroup"]);

export interface InnerBlock extends CurrentBlock {
  /** 0: en üst seviye; >0: bir kapsayıcının içinde. */
  depth: number;
}

/**
 * Seçimin bulunduğu en içteki blok: imleç bir sütunun/grubun içindeyse o
 * kapsayıcının doğrudan çocuğu, değilse en üst seviyedeki blok.
 */
export function innerBlock(editor: Editor): InnerBlock | null {
  const { $from } = editor.state.selection;
  let container = -1;
  for (let d = $from.depth; d >= 1; d--) {
    if (CONTAINERS.has($from.node(d).type.name)) {
      container = d;
      break;
    }
  }
  if (container < 0) {
    const top = currentBlock(editor);
    return top ? { ...top, depth: 0 } : null;
  }
  const parent = $from.node(container);
  const index = $from.index(container);
  if (index >= parent.childCount) return null;
  let pos = $from.start(container);
  for (let i = 0; i < index; i++) pos += parent.child(i).nodeSize;
  return { index, pos, node: parent.child(index), depth: container };
}

/** Seçimi saran en yakın sütunlar/grup bloğu (ayar panelindeki "üst blok"). */
export function parentLayout(
  editor: Editor,
): { pos: number; node: PMNode } | null {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    const node = $from.node(d);
    if (node.type.name === "nextpressColumns" || node.type.name === "nextpressGroup") {
      return { pos: $from.before(d), node };
    }
  }
  return null;
}

/** "/" menüsü: boş paragraf en üst seviyede ya da bir kapsayıcının içinde. */
export function slashAllowed(editor: Editor): boolean {
  const { $from } = editor.state.selection;
  if ($from.parent.type.name !== "paragraph") return false;
  return $from.depth === 1 || CONTAINERS.has($from.node($from.depth - 1).type.name);
}

function selectBlockAt(editor: Editor, pos: number) {
  const { tr } = editor.state;
  const node = tr.doc.nodeAt(pos);
  if (!node) return;
  const selection = node.isAtom
    ? NodeSelection.create(tr.doc, pos)
    : TextSelection.near(
        tr.doc.resolve(Math.min(pos + 1, tr.doc.content.size)),
      );
  editor.view.dispatch(tr.setSelection(selection).scrollIntoView());
}

/** Moves the block at `from` so it sits at index `to` (after removal). */
export function moveBlock(editor: Editor, from: number, to: number): void {
  const { doc } = editor.state;
  if (from === to || from < 0 || from >= doc.childCount) return;
  const target = Math.max(0, Math.min(to, doc.childCount - 1));
  const node = doc.child(from);
  const start = positionOf(doc, from);
  const tr = editor.state.tr.delete(start, start + node.nodeSize);
  const insertAt = positionOf(tr.doc, target);
  tr.insert(insertAt, node);
  editor.view.dispatch(tr);
  selectBlockAt(editor, insertAt);
  editor.commands.focus();
}

export function moveCurrent(editor: Editor, direction: -1 | 1): void {
  const block = currentBlock(editor);
  if (block) moveBlock(editor, block.index, block.index + direction);
}

/** Copies the current block below itself (the copy gets a new id on save). */
export function duplicateCurrent(editor: Editor): void {
  const block = currentBlock(editor);
  if (!block) return;
  const copy = block.node.type.create(
    { ...block.node.attrs, blockId: null },
    block.node.content,
    block.node.marks,
  );
  const at = block.pos + block.node.nodeSize;
  editor.view.dispatch(editor.state.tr.insert(at, copy));
  selectBlockAt(editor, at);
  editor.commands.focus();
}

export function deleteCurrent(editor: Editor): void {
  const block = currentBlock(editor);
  if (!block) return;
  const { tr } = editor.state;
  tr.delete(block.pos, block.pos + block.node.nodeSize);
  if (tr.doc.childCount === 0) {
    tr.insert(0, editor.schema.nodes.paragraph.create());
  }
  editor.view.dispatch(tr);
  selectBlockAt(
    editor,
    positionOf(
      editor.state.doc,
      Math.min(block.index, editor.state.doc.childCount - 1),
    ),
  );
  editor.commands.focus();
}

/**
 * Inserts a new block after the current one, or replaces the current block
 * when it is an empty paragraph (like Gutenberg).
 */
export function insertBlock(editor: Editor, content: JSONContent): void {
  const block = innerBlock(editor);
  const node = editor.schema.nodeFromJSON(content);
  const replace =
    block &&
    block.node.type.name === "paragraph" &&
    block.node.content.size === 0;
  const { tr } = editor.state;
  let at: number;
  if (!block) {
    at = tr.doc.content.size;
    tr.insert(at, node);
  } else if (replace) {
    at = block.pos;
    tr.replaceWith(block.pos, block.pos + block.node.nodeSize, node);
  } else {
    at = block.pos + block.node.nodeSize;
    tr.insert(at, node);
  }
  editor.view.dispatch(tr);
  selectBlockAt(editor, at);
  editor.commands.focus();
  focusBlockControl(editor, at);
}

/** Replaces the current block (e.g. the "/" paragraph) with a new one. */
export function replaceCurrent(editor: Editor, content: JSONContent): void {
  const block = innerBlock(editor);
  if (!block) return insertBlock(editor, content);
  const node = editor.schema.nodeFromJSON(content);
  editor.view.dispatch(
    editor.state.tr.replaceWith(
      block.pos,
      block.pos + block.node.nodeSize,
      node,
    ),
  );
  selectBlockAt(editor, block.pos);
  editor.commands.focus();
  focusBlockControl(editor, block.pos);
}

/**
 * A block without text (button, image) is edited through its own control:
 * after inserting one, keyboard focus goes there (the button's text field,
 * the image's "Choose image"), instead of staying in the text.
 */
function focusBlockControl(editor: Editor, pos: number): void {
  const node = editor.state.doc.nodeAt(pos);
  if (!node?.isAtom) return;
  // React node views mount a moment later: try for a few frames.
  let tries = 0;
  const attempt = () => {
    const dom = editor.view.nodeDOM(pos);
    const control =
      dom instanceof HTMLElement
        ? dom.querySelector<HTMLElement>("input, button")
        : null;
    if (control) control.focus();
    else if (++tries < 10) requestAnimationFrame(attempt);
  };
  requestAnimationFrame(attempt);
}

export type TextTransform =
  | "paragraph"
  | "heading-2"
  | "heading-3"
  | "heading-4"
  | "bulletList"
  | "orderedList"
  | "quote";

/** Turns the current text block into another text block type. */
export function transformCurrent(editor: Editor, to: TextTransform): void {
  const chain = editor.chain().focus();
  // Leave lists first, so "list → heading" does not nest.
  if (editor.isActive("bulletList") || editor.isActive("orderedList")) {
    if (to === "bulletList" && editor.isActive("bulletList")) return;
    if (to === "orderedList" && editor.isActive("orderedList")) return;
    chain.liftListItem("listItem");
  }
  switch (to) {
    case "paragraph":
      chain.setNode("paragraph").run();
      break;
    case "heading-2":
    case "heading-3":
    case "heading-4":
      chain.setNode("heading", { level: Number(to.slice(-1)) }).run();
      break;
    case "bulletList":
      chain.setNode("paragraph").toggleBulletList().run();
      break;
    case "orderedList":
      chain.setNode("paragraph").toggleOrderedList().run();
      break;
    case "quote":
      chain.setNode("nextpressQuote").run();
      break;
  }
}

/** Merges new attributes into the current top-level block. */
export function setCurrentAttrs(
  editor: Editor,
  patch: Record<string, unknown>,
): void {
  const block = currentBlock(editor);
  if (block) setAttrsAt(editor, block.pos, patch);
}

/**
 * Sütun sayısı oranla belirlenir ("1-1-1" = 3 sütun). Sayı değişirse sütunlar
 * eklenir ya da kaldırılır; kaldırılan sütunların dolu içeriği kaybolmaz,
 * kalan son sütunun sonuna taşınır.
 */
function resizeColumns(node: PMNode, count: number, editor: Editor): PMNode[] {
  const { schema } = editor;
  const columns: PMNode[] = [];
  node.forEach((child) => columns.push(child));
  while (columns.length < count) {
    columns.push(
      schema.nodes.nextpressColumn.create(null, schema.nodes.paragraph.create()),
    );
  }
  if (columns.length > count) {
    const removed = columns.splice(count);
    const keep = columns[count - 1];
    let content = keep.content;
    for (const column of removed) {
      column.forEach((child) => {
        const empty = child.type.name === "paragraph" && child.content.size === 0;
        if (!empty) content = content.append(Fragment.from(child));
      });
    }
    columns[count - 1] = keep.type.create(keep.attrs, content);
  }
  return columns;
}

/** Merges new attributes into the block that starts at `pos`. */
export function setAttrsAt(
  editor: Editor,
  pos: number,
  patch: Record<string, unknown>,
): void {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return;
  const block = { pos, node };
  if ("ordered" in patch) {
    // Lists keep their kind in the node type, not an attribute.
    const wantOrdered = !!patch.ordered;
    const isOrdered = block.node.type.name === "orderedList";
    if (wantOrdered !== isOrdered) {
      const type =
        editor.schema.nodes[wantOrdered ? "orderedList" : "bulletList"];
      editor.view.dispatch(
        editor.state.tr.setNodeMarkup(block.pos, type, block.node.attrs),
      );
    }
    return;
  }
  if (node.type.name === "nextpressColumns" && typeof patch.ratio === "string") {
    const count = patch.ratio.split("-").length;
    if (count !== node.childCount) {
      const replacement = node.type.create(
        { ...node.attrs, ...patch },
        resizeColumns(node, count, editor),
      );
      const tr = editor.state.tr.replaceWith(pos, pos + node.nodeSize, replacement);
      // İmleç sütunlarda kalsın (panelde "Üst blok" açık kalır): içeriğin
      // taşındığı son sütunun sonuna.
      const end = pos + replacement.nodeSize - 2;
      tr.setSelection(TextSelection.near(tr.doc.resolve(end), -1));
      editor.view.dispatch(tr.scrollIntoView());
      editor.commands.focus();
      return;
    }
  }
  editor.view.dispatch(
    editor.state.tr.setNodeMarkup(block.pos, undefined, {
      ...block.node.attrs,
      ...patch,
    }),
  );
}
