"use client";

import type { JSONContent } from "@tiptap/core";
import { cn } from "cn";
import { useMemo, useState, useSyncExternalStore } from "react";

import { useI18n } from "@/admin/i18n/client";
import {
  blockCatalogs,
  blockMessages,
  listBlocks,
  type BlockCategory,
} from "@/blocks";
import { externalIcon } from "@/blocks/external";
import {
  EXTERNAL_NODE,
  listExternalBlocks,
  storeVersion,
  subscribe,
} from "@/blocks/external-store";
import { foldForSearch } from "@/core/content/search";
import { Input } from "@/ui/components/input";

export interface BlockChoice {
  type: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  category: BlockCategory;
  create: () => JSONContent;
}

const CATEGORY_ORDER: BlockCategory[] = ["text", "media", "design", "site"];

/** Insertable blocks in the admin language, filtered by a search text. */
export function useBlockChoices(query: string): BlockChoice[] {
  const { locale } = useI18n();
  // DEMO EKİ: site bileşenleri (PHP'den gelen tanımlar) da listelenir.
  const externals = useSyncExternalStore(subscribe, storeVersion, storeVersion);
  return useMemo(() => {
    const m = blockMessages(locale);
    const needle = foldForSearch(query);
    return listBlocks()
      .flatMap((block) =>
        // Content blocks only: template blocks have no editor.
        !block.meta.hidden &&
        block.editor &&
        (block.spec.contexts ?? ["content"]).includes("content")
          ? [{ ...block, editor: block.editor }]
          : [],
      )
      .map((block) => ({
        type: block.spec.type,
        title: block.meta.title(m),
        description: block.meta.description(m),
        // Every language's words: "/başlık" also works in English.
        keywords: Object.values(blockCatalogs)
          .map(
            (catalog) =>
              `${block.meta.title(catalog)} ${block.meta.keywords(catalog)}`,
          )
          .join(" "),
        icon: block.meta.icon,
        category: block.meta.category,
        create: block.editor.create,
      }))
      .concat(
        listExternalBlocks().map((block) => ({
          type: block.type,
          title: block.label,
          description: block.description ?? "",
          keywords: `${block.label} ${block.type}`,
          icon: externalIcon(block.icon),
          category: "site" as const,
          create: () => ({
            type: EXTERNAL_NODE,
            attrs: { blockType: block.type, data: { ...block.defaults } },
          }),
        })),
      )
      .filter(
        (choice) =>
          !needle ||
          foldForSearch(
            `${choice.title} ${choice.keywords} ${choice.type}`,
          ).includes(needle),
      )
      .sort(
        (a, b) =>
          CATEGORY_ORDER.indexOf(a.category) -
          CATEGORY_ORDER.indexOf(b.category),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, query, externals]);
}

/** The "+" panel: search and pick a block, grouped by category. */
export function BlockInserter({
  onPick,
}: {
  onPick: (choice: BlockChoice) => void;
}) {
  const { m, locale } = useI18n();
  const [query, setQuery] = useState("");
  const choices = useBlockChoices(query);
  const bm = blockMessages(locale);

  return (
    <div className="flex flex-col gap-4 p-4">
      <Input
        type="search"
        autoFocus
        aria-label={m.editor.inserterSearch}
        placeholder={m.editor.inserterSearch}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {choices.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {m.editor.inserterEmpty}
        </p>
      ) : (
        CATEGORY_ORDER.map((category) => {
          const items = choices.filter((c) => c.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category} className="flex flex-col gap-3">
              <h2 className="text-label text-muted-foreground">
                {bm.categories[category]}
              </h2>
              <ul className="grid grid-cols-3 gap-2">
                {items.map((choice) => {
                  const Icon = choice.icon;
                  return (
                    <li key={choice.type}>
                      <button
                        type="button"
                        onClick={() => onPick(choice)}
                        title={choice.description}
                        className={cn(
                          "flex h-20 w-full flex-col items-center justify-center gap-2 rounded-lg border bg-card px-1 text-center text-xs font-medium transition-colors outline-none",
                          "hover:border-ring/40 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        <Icon
                          aria-hidden
                          className="size-5 text-muted-foreground"
                        />
                        <span className="line-clamp-2 leading-tight">
                          {choice.title}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
