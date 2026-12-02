"use client";

/*
 * DEMO UYARLAMASI — nextpress src/admin/editor/block-editor.tsx'ten.
 *
 * Kaldırılanlar (Filament'in işi): üst bardaki geri ok (next/link), "Taslağı
 * kaydet / Yayınla / Güncelle / Önizle" düğmeleri, başlık alanı, otomatik
 * kayıt, saveEditorAction / trashFromEditorAction (Server Action), sürüm
 * geçmişi, "Post" sekmesi ve MediaPicker. useRouter yerine callback'ler var.
 *
 * Eklenenler: `onChange` (her değişiklikte NextPress JSON'u bildirir),
 * `pickImage` (görsel seçici yerine mount'un upload akışı), `readOnly`,
 * `onReady` (dışarıdan setValue için editör örneği).
 *
 * Aynen kalanlar: blok ekleyici, "/" menüsü, blok araç çubuğu, sürükle-bırak,
 * klavye kısayolları, sağdaki "Blok" paneli ve kanvas.
 */

import type { EditorView } from "@tiptap/pm/view";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { cn } from "cn";
import {
  LoaderCircleIcon,
  PanelRightIcon,
  PlusIcon,
  Redo2Icon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { plural } from "@/admin/i18n";
import { useI18n } from "@/admin/i18n/client";
import { blockMessages, documentToEditor, editorToDocument } from "@/blocks";
import { createBlockExtensions } from "@/blocks/core/nodes";
import {
  BlockEditorContext,
  type BlockEditorEnv,
} from "@/blocks/editor-context";
import type { BlockDocument } from "@/core/blocks/document";
import { Button } from "@/ui/components/button";

import {
  BlockInserter,
  useBlockChoices,
  type BlockChoice,
} from "./block-inserter";
import { BLOCK_DRAG_TYPE, BlockToolbar } from "./block-toolbar";
import {
  currentBlock,
  insertBlock,
  moveBlock,
  moveCurrent,
  positionOf,
  replaceCurrent,
  slashAllowed,
} from "./commands";
import { BlockPanel } from "./editor-panels";

export interface BlockEditorProps {
  initial: BlockDocument;
  onChange?: (doc: BlockDocument) => void;
  pickImage: BlockEditorEnv["pickImage"];
  readOnly?: boolean;
  /** "Görsel yükleniyor…" gibi kısa durum ya da hata metni. */
  notice?: { kind: "info" | "error"; text: string } | null;
  onReady?: (editor: Editor | null) => void;
}

/**
 * The block editor (Gutenberg style): a slim top toolbar, the writing
 * column in the middle, the block inserter on the left and the "Block"
 * settings panel on the right, both closable (overlays on small screens).
 */
export function BlockEditor({
  initial,
  onChange,
  pickImage,
  readOnly = false,
  notice,
  onReady,
}: BlockEditorProps) {
  const { m, locale } = useI18n();
  const t = m.editor;
  const bm = blockMessages(locale);

  const [inserterOpen, setInserterOpen] = useState(false);
  const wide = useWideScreen();
  const [settingsChoice, setSettingsOpen] = useState<boolean | null>(null);
  const settingsOpen = !readOnly && (settingsChoice ?? wide);
  const [engaged, setEngaged] = useState(false);
  const [toolbarTop, setToolbarTop] = useState(0);
  const [slashTop, setSlashTop] = useState(0);
  const [slashActive, setSlashActive] = useState(0);
  const [slashDismissed, setSlashDismissed] = useState<string | null>(null);
  const [, rerender] = useReducer((n: number) => n + 1, 0);

  const canvasRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const slashRef = useRef<{
    open: boolean;
    choices: BlockChoice[];
    active: number;
  }>({
    open: false,
    choices: [],
    active: 0,
  });

  // The latest callback, for the editor's update handler.
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  const extensions = useMemo(() => createBlockExtensions(bm), [bm]);
  const editor = useEditor({
    extensions,
    content: documentToEditor(initial),
    editable: !readOnly,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "np-content editor-prose min-h-96 pb-24 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": t.contentLabel,
        "aria-describedby": "editor-help",
      },
      handleKeyDown: (_view, event) => onEditorKey(event),
      handleDrop: (view, event) => onDropBlock(view, event as DragEvent),
    },
    // The value goes to the host (Filament) on every change; saving is its job.
    onUpdate: ({ editor }) =>
      onChangeRef.current?.(editorToDocument(editor.getJSON())),
    onTransaction: rerender,
    onFocus: () => setEngaged(true),
  });

  useEffect(() => {
    onReady?.(editor);
    return () => onReady?.(null);
  }, [editor, onReady]);

  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  // --- "/" menu ----------------------------------------------------------
  const slashText = (() => {
    if (!editor?.isFocused) return null;
    const { $from, empty } = editor.state.selection;
    // DEMO: sütun/grup içindeki boş paragrafta da çalışır.
    if (!empty || !slashAllowed(editor)) return null;
    const text = $from.parent.textContent;
    const match = /^\/(\S{0,30})$/.exec(text);
    if (!match || $from.parentOffset !== text.length) return null;
    return text === slashDismissed ? null : match[1];
  })();
  const slashChoices = useBlockChoices(slashText ?? "");
  const slashOpen = slashText !== null && slashChoices.length > 0;
  const active = Math.min(slashActive, Math.max(0, slashChoices.length - 1));

  const pick = (choice: BlockChoice, viaSlash: boolean) => {
    if (!editor) return;
    if (viaSlash) replaceCurrent(editor, choice.create());
    else insertBlock(editor, choice.create());
    setSlashActive(0);
    setInserterOpen((open) => (wide ? open : false));
    // A site component is set up in the "Block" panel: show it.
    if (choice.category === "site") setSettingsOpen(true);
  };

  function onEditorKey(event: KeyboardEvent): boolean {
    const slash = slashRef.current;
    if (slash.open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        const step = event.key === "ArrowDown" ? 1 : -1;
        setSlashActive(
          (slash.active + step + slash.choices.length) % slash.choices.length,
        );
        return true;
      }
      if (event.key === "Enter") {
        pick(slash.choices[slash.active], true);
        return true;
      }
      if (event.key === "Escape") {
        setSlashDismissed(
          editor?.state.selection.$from.parent.textContent ?? null,
        );
        return true;
      }
    }
    // Move the current block (the toolbar's arrows, from the keyboard).
    if (
      editor &&
      event.altKey &&
      event.shiftKey &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      moveCurrent(editor, event.key === "ArrowUp" ? -1 : 1);
      return true;
    }
    if (event.altKey && event.key === "F10") {
      toolbarRef.current
        ?.querySelector<HTMLElement>("button, [role=button]")
        ?.focus();
      return true;
    }
    return false;
  }

  // --- drag and drop of whole blocks --------------------------------------
  function onDropBlock(view: EditorView, event: DragEvent): boolean {
    const data = event.dataTransfer?.getData(BLOCK_DRAG_TYPE);
    if (!data || !editor) return false;
    event.preventDefault();
    const from = Number(data);
    const coords = view.posAtCoords({
      left: event.clientX,
      top: event.clientY,
    });
    if (!coords) return true;
    const doc = view.state.doc;
    let to = doc.resolve(coords.pos).index(0);
    const dom = view.nodeDOM(positionOf(doc, Math.min(to, doc.childCount - 1)));
    if (dom instanceof HTMLElement) {
      const rect = dom.getBoundingClientRect();
      if (event.clientY > rect.top + rect.height / 2) to += 1;
    }
    if (to > from) to -= 1;
    moveBlock(editor, from, to);
    return true;
  }

  // --- positions (block toolbar, "/" menu) and the key handler's view ----
  const block = editor ? currentBlock(editor) : null;
  const editorState = editor?.state;
  useLayoutEffect(() => {
    slashRef.current = { open: slashOpen, choices: slashChoices, active };
    const canvas = canvasRef.current;
    if (!editor || !editorState || !canvas) return;
    const origin = canvas.getBoundingClientRect().top;
    const current = currentBlock(editor);
    const dom = current ? editor.view.nodeDOM(current.pos) : null;
    if (dom instanceof HTMLElement) {
      // Above the block; for the first block there is no room above, so the
      // toolbar goes below it instead.
      const rect = dom.getBoundingClientRect();
      const above = rect.top - origin - 48;
      setToolbarTop(Math.round(above >= -8 ? above : rect.bottom - origin + 8));
    }
    if (slashOpen) {
      const coords = editor.view.coordsAtPos(editorState.selection.from);
      setSlashTop(Math.round(coords.bottom - origin + 6));
    }
  }, [editor, editorState, slashOpen, slashChoices, active]);

  const env: BlockEditorEnv = useMemo(
    () => ({ m: bm, pickImage }),
    [bm, pickImage],
  );

  const panelClass =
    "fixed inset-y-0 z-30 flex w-full max-w-editor-panel flex-col overflow-y-auto bg-card shadow-lg md:static md:z-auto md:shadow-none";

  return (
    <BlockEditorContext.Provider value={env}>
      <div className="flex h-dvh flex-col bg-card" data-stk-block-editor="">
        {readOnly ? null : (
          <header
            role="toolbar"
            aria-label={t.toolbar}
            className="flex h-topbar shrink-0 items-center gap-1 border-b bg-card px-3"
          >
            <Button
              size="icon"
              variant={inserterOpen ? "secondary" : "ghost"}
              aria-label={t.addBlock}
              title={t.addBlock}
              aria-expanded={inserterOpen}
              aria-controls="editor-inserter"
              onClick={() => setInserterOpen((open) => !open)}
            >
              <PlusIcon />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t.undo}
              title={t.undo}
              disabled={!editor?.can().undo()}
              onClick={() => editor?.chain().focus().undo().run()}
            >
              <Undo2Icon />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t.redo}
              title={t.redo}
              disabled={!editor?.can().redo()}
              onClick={() => editor?.chain().focus().redo().run()}
            >
              <Redo2Icon />
            </Button>
            {notice ? (
              <span
                role={notice.kind === "error" ? "alert" : "status"}
                className={cn(
                  "ml-auto flex items-center gap-2 text-sm",
                  notice.kind === "error"
                    ? "text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {notice.kind === "info" ? (
                  <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
                ) : null}
                {notice.text}
              </span>
            ) : null}
            <Button
              size="icon"
              variant={settingsOpen ? "secondary" : "ghost"}
              className={notice ? undefined : "ml-auto"}
              aria-label={t.settings}
              title={t.settings}
              aria-expanded={settingsOpen}
              aria-controls="editor-settings"
              onClick={() => setSettingsOpen(!settingsOpen)}
            >
              <PanelRightIcon />
            </Button>
          </header>
        )}

        <div className="flex min-h-0 flex-1">
          {inserterOpen && !readOnly ? (
            <aside
              id="editor-inserter"
              aria-label={t.addBlock}
              className={cn(panelClass, "left-0 border-r")}
            >
              <div className="flex items-center justify-between border-b px-4 py-2 md:hidden">
                <span className="text-heading">{t.addBlock}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={t.closeInserter}
                  onClick={() => setInserterOpen(false)}
                >
                  <XIcon />
                </Button>
              </div>
              <BlockInserter onPick={(choice) => pick(choice, false)} />
            </aside>
          ) : null}

          {/* The writing area wears the site's look (blocks.css): its own
              ground, set apart from the white tool surfaces around it. */}
          <main
            id="main"
            data-site=""
            data-follow="class"
            className="np-canvas min-w-0 flex-1 overflow-y-auto"
          >
            <div className="np-column py-12">
              <p id="editor-help" className="sr-only">
                {t.blockToolbarHint}
              </p>
              <div ref={canvasRef} className="relative mt-6">
                {editor && block && engaged && !readOnly ? (
                  <BlockToolbar
                    ref={toolbarRef}
                    editor={editor}
                    block={block}
                    top={toolbarTop}
                    blockCount={editor.state.doc.childCount}
                  />
                ) : null}
                <EditorContent editor={editor} />
                {slashOpen && editor ? (
                  <SlashMenu
                    choices={slashChoices}
                    active={active}
                    top={slashTop}
                    label={t.slashLabel}
                    count={plural(slashChoices.length, t.slashResults, locale)}
                    onPick={(choice) => pick(choice, true)}
                  />
                ) : null}
              </div>
            </div>
          </main>

          {settingsOpen ? (
            <aside
              id="editor-settings"
              aria-label={t.settings}
              className={cn(panelClass, "right-0 border-l")}
            >
              {/* Only the "Block" tab: the "Post" tab belongs to Filament. */}
              <div
                role="tablist"
                aria-label={t.settings}
                className="flex border-b"
              >
                <button
                  type="button"
                  role="tab"
                  id="editor-tab-block"
                  aria-selected
                  aria-controls="editor-tabpanel-block"
                  className="h-control flex-1 border-b-2 border-primary text-sm font-medium text-foreground outline-none focus-visible:bg-accent"
                >
                  {t.tabs.block}
                </button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="md:hidden"
                  aria-label={t.settings}
                  onClick={() => setSettingsOpen(false)}
                >
                  <XIcon />
                </Button>
              </div>
              <div
                role="tabpanel"
                id="editor-tabpanel-block"
                aria-labelledby="editor-tab-block"
              >
                {editor ? <BlockPanel editor={editor} block={block} /> : null}
              </div>
            </aside>
          ) : null}
        </div>
      </div>
    </BlockEditorContext.Provider>
  );
}

function SlashMenu({
  choices,
  active,
  top,
  label,
  count,
  onPick,
}: {
  choices: BlockChoice[];
  active: number;
  top: number;
  label: string;
  count: string;
  onPick: (choice: BlockChoice) => void;
}) {
  // Arrow keys move the highlight: keep it inside the scrolled list.
  const listRef = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, choices]);
  return (
    <div className="absolute left-0 z-30 w-72" style={{ top }}>
      <span className="sr-only" aria-live="polite">
        {count}
      </span>
      <ul
        ref={listRef}
        role="listbox"
        aria-label={label}
        className="flex max-h-80 flex-col overflow-y-auto rounded-lg border bg-popover p-menu shadow-md"
      >
        {choices.map((choice, index) => {
          const Icon = choice.icon;
          return (
            <li
              key={choice.type}
              role="option"
              aria-selected={index === active}
              // Mouse: pick without stealing focus from the text.
              onMouseDown={(event) => {
                event.preventDefault();
                onPick(choice);
              }}
              className={cn(
                "flex cursor-default items-center gap-3 rounded-md px-menu-item-x py-menu-item-y text-sm",
                index === active && "bg-accent",
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{choice.title}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {choice.description}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// DEMO: iframe genişliği Filament içeriğiyle sınırlı olduğu için paneller
// 64rem yerine 48rem'den itibaren yan yana açılır.
const WIDE = "(min-width: 48rem)";

/** Whether the screen fits the side panels. */
function useWideScreen(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}
