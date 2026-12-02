"use client";

import type { Editor } from "@tiptap/core";
import { cn } from "cn";
import {
  BoldIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  GripVerticalIcon,
  ItalicIcon,
  LinkIcon,
  Trash2Icon,
} from "lucide-react";
import { forwardRef, useState } from "react";

import { format } from "@/admin/i18n";
import { useI18n } from "@/admin/i18n/client";
import { blockMessages, getBlockByNode } from "@/blocks";
import { safeHref } from "@/core/blocks/links";
import { Button } from "@/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/ui/components/dropdown-menu";
import { Input } from "@/ui/components/input";
import { Kbd } from "@/ui/components/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/ui/components/tooltip";

import {
  deleteCurrent,
  duplicateCurrent,
  moveCurrent,
  transformCurrent,
  type CurrentBlock,
  type TextTransform,
} from "./commands";

const TEXT_NODES = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "nextpressQuote",
]);

export const BLOCK_DRAG_TYPE = "application/x-nextpress-block";

/**
 * Tools for the selected block, shown above it. A role="toolbar" reachable
 * with Alt+F10 from the text; Escape goes back.
 */
export const BlockToolbar = forwardRef<
  HTMLDivElement,
  {
    editor: Editor;
    block: CurrentBlock;
    top: number;
    blockCount: number;
  }
>(function BlockToolbar({ editor, block, top, blockCount }, ref) {
  const { m, locale } = useI18n();
  const t = m.editor;
  const bm = blockMessages(locale);
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const definition = getBlockByNode(block.node.type.name);
  const Icon = definition?.meta.icon;
  const isText = TEXT_NODES.has(block.node.type.name);

  const transforms: { id: TextTransform; label: string }[] = [
    { id: "paragraph", label: bm.paragraph.title },
    { id: "heading-2", label: format(t.headingLevel, { level: 2 }) },
    { id: "heading-3", label: format(t.headingLevel, { level: 3 }) },
    { id: "heading-4", label: format(t.headingLevel, { level: 4 }) },
    { id: "bulletList", label: bm.list.bulleted },
    { id: "orderedList", label: bm.list.numbered },
    { id: "quote", label: bm.quote.title },
  ];

  const backToText = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setLinkOpen(false);
      editor.commands.focus();
    }
  };

  // "example.com/x" is taken as https://example.com/x.
  const normalized = (value: string) =>
    safeHref(
      /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(value) ? `https://${value}` : value,
    );
  const applyLink = () => {
    const safe = normalized(href);
    if (!safe) return;
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: safe })
      .run();
    setLinkOpen(false);
  };
  const linkInvalid = href.trim() !== "" && !normalized(href);

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={t.blockToolbar}
      onKeyDown={backToText}
      // Keep the text selection while using the toolbar with the mouse.
      onMouseDown={(event) => {
        const target = event.target as HTMLElement;
        // The drag handle needs the default (it starts the drag); inputs
        // need focus.
        if (target.tagName === "INPUT" || target.closest("[draggable=true]")) {
          return;
        }
        event.preventDefault();
      }}
      className="absolute left-0 z-20 flex flex-col gap-1"
      style={{ top }}
    >
      <div className="flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-md">
        {isText ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t.transform}
                  title={t.transform}
                />
              }
            >
              {Icon ? <Icon aria-hidden /> : null}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              {transforms.map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  onClick={() => transformCurrent(editor, item.id)}
                >
                  {item.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : Icon ? (
          <span
            className="flex size-control-icon-sm items-center justify-center"
            aria-hidden
          >
            <Icon className="size-4" />
          </span>
        ) : null}
        <span
          role="button"
          tabIndex={0}
          draggable
          aria-label={t.drag}
          title={t.drag}
          onDragStart={(event) => {
            event.dataTransfer.setData(BLOCK_DRAG_TYPE, String(block.index));
            event.dataTransfer.effectAllowed = "move";
          }}
          className="flex size-control-icon-sm cursor-grab items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GripVerticalIcon aria-hidden className="size-4" />
        </span>
        <ToolButton
          label={t.moveUp}
          shortcut="Alt+Shift+↑"
          disabled={block.index === 0}
          onClick={() => moveCurrent(editor, -1)}
        >
          <ChevronUpIcon />
        </ToolButton>
        <ToolButton
          label={t.moveDown}
          shortcut="Alt+Shift+↓"
          disabled={block.index >= blockCount - 1}
          onClick={() => moveCurrent(editor, 1)}
        >
          <ChevronDownIcon />
        </ToolButton>
        {isText ? (
          <>
            <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
            <ToolButton
              label={t.bold}
              shortcut="Ctrl+B"
              aria-pressed={editor.isActive("bold")}
              className={cn(editor.isActive("bold") && "bg-accent")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <BoldIcon />
            </ToolButton>
            <ToolButton
              label={t.italic}
              shortcut="Ctrl+I"
              aria-pressed={editor.isActive("italic")}
              className={cn(editor.isActive("italic") && "bg-accent")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <ItalicIcon />
            </ToolButton>
            <ToolButton
              label={t.link}
              shortcut="Ctrl+K"
              aria-expanded={linkOpen}
              aria-pressed={editor.isActive("link")}
              className={cn(editor.isActive("link") && "bg-accent")}
              onClick={() => {
                setHref(String(editor.getAttributes("link").href ?? ""));
                setLinkOpen((open) => !open);
              }}
            >
              <LinkIcon />
            </ToolButton>
          </>
        ) : null}
        <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
        <ToolButton
          label={t.duplicate}
          onClick={() => duplicateCurrent(editor)}
        >
          <CopyIcon />
        </ToolButton>
        <ToolButton label={t.deleteBlock} onClick={() => deleteCurrent(editor)}>
          <Trash2Icon />
        </ToolButton>
      </div>
      {linkOpen ? (
        <form
          className="flex items-start gap-1 rounded-lg border bg-popover p-1.5 shadow-md"
          onSubmit={(event) => {
            event.preventDefault();
            applyLink();
          }}
        >
          <div className="flex flex-col gap-1">
            <Input
              autoFocus
              size={28}
              aria-label={t.linkUrl}
              value={href}
              aria-invalid={linkInvalid || undefined}
              onChange={(event) => setHref(event.target.value)}
            />
            {linkInvalid ? (
              <span role="alert" className="text-xs text-destructive">
                {t.linkInvalid}
              </span>
            ) : null}
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={!href.trim() || linkInvalid}
          >
            {t.linkApply}
          </Button>
          {editor.isActive("link") ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .unsetLink()
                  .run();
                setLinkOpen(false);
              }}
            >
              {t.linkRemove}
            </Button>
          ) : null}
        </form>
      ) : null}
    </div>
  );
});

/**
 * An icon button of the block toolbar with a tooltip naming it (and its
 * keyboard shortcut), on hover and on keyboard focus.
 */
function ToolButton({
  label,
  shortcut,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "aria-label"> & {
  label: string;
  shortcut?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={label} {...props}>
            {children}
          </Button>
        }
      />
      <TooltipContent side="bottom">
        {label}
        {shortcut ? <Kbd>{shortcut}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}
