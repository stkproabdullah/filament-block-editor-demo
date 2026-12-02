"use client";

import type { Editor } from "@tiptap/core";

import { useI18n } from "@/admin/i18n/client";
import { blockMessages, getBlockByNode } from "@/blocks";
import { externalIcon, ExternalSettings } from "@/blocks/external";
import { EXTERNAL_NODE, getExternalBlock } from "@/blocks/external-store";

import type { Node as PMNode } from "@tiptap/pm/model";

import {
  innerBlock,
  parentLayout,
  setAttrsAt,
  type CurrentBlock,
} from "./commands";

/*
 * DEMO: nextpress'teki editor-panels.tsx'ten yalnızca "Block" paneli alındı.
 * "Post" paneli (slug, kategori, öne çıkan görsel, özet) ve çöp kutusu
 * bölümü kaldırıldı: bu alanlar Filament formunun işi.
 */

function PanelHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="flex flex-col gap-0.5">
        <h2 className="text-heading">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

/** Bir bloğun kendi ayarları (başlık + Settings formu). */
function BlockSettingsSection({
  editor,
  pos,
  node,
  index,
}: {
  editor: Editor;
  pos: number;
  node: PMNode;
  index: number;
}) {
  const { m, locale } = useI18n();
  const bm = blockMessages(locale);
  // DEMO EKİ: site bileşeni — alanlar PHP'deki SiteBlock::fields()'dan gelir.
  if (node.type.name === EXTERNAL_NODE) {
    const type = String(node.attrs.blockType ?? "");
    const definition = getExternalBlock(type);
    const data = (node.attrs.data ?? {}) as Record<string, unknown>;
    return (
      <div className="flex flex-col gap-4" data-testid="external-settings">
        <PanelHeader
          icon={externalIcon(definition?.icon)}
          title={definition?.label ?? type}
          description={definition?.description || bm.categories.site}
        />
        <ExternalSettings
          key={`${pos}-${index}-${type}`}
          type={type}
          attrs={data}
          setAttrs={(patch) =>
            setAttrsAt(editor, pos, { data: { ...data, ...patch } })
          }
        />
      </div>
    );
  }
  const definition = getBlockByNode(node.type.name);
  if (!definition) {
    return <p className="text-sm text-muted-foreground">{bm.unknown.title}</p>;
  }
  const Settings = definition.Settings;
  const attrs =
    definition.spec.type === "core/list"
      ? { ordered: node.type.name === "orderedList" }
      : node.attrs;
  return (
    <div className="flex flex-col gap-4">
      <PanelHeader
        icon={definition.meta.icon}
        title={definition.meta.title(bm)}
        description={definition.meta.description(bm)}
      />
      {Settings ? (
        <Settings
          // Fresh controls when another block is selected.
          key={`${pos}-${index}-${node.type.name}`}
          attrs={attrs}
          setAttrs={(patch) => setAttrsAt(editor, pos, patch)}
          m={bm}
        />
      ) : (
        <p className="text-sm text-muted-foreground">{m.editor.noSettings}</p>
      )}
    </div>
  );
}

/**
 * "Block" tab: the selected block's own settings panel.
 * DEMO: imleç bir sütunun içindeyse önce oradaki blok (ör. satış kartı),
 * altında da saran "Sütunlar" bloğunun ayarları (sütun sayısı, genişlik).
 */
export function BlockPanel({
  editor,
  block,
}: {
  editor: Editor;
  block: CurrentBlock | null;
}) {
  const { m } = useI18n();
  const target = innerBlock(editor) ?? (block ? { ...block, depth: 0 } : null);
  if (!target) {
    return (
      <p className="p-4 text-sm text-muted-foreground">{m.editor.noBlock}</p>
    );
  }
  const layout = target.depth > 0 ? parentLayout(editor) : null;
  return (
    <div className="flex flex-col gap-4 p-4">
      <BlockSettingsSection
        editor={editor}
        pos={target.pos}
        node={target.node}
        index={target.index}
      />
      {layout ? (
        <div
          className="mt-2 flex flex-col gap-4 border-t pt-4"
          data-testid="parent-layout-settings"
        >
          <p className="text-label text-muted-foreground">Üst blok</p>
          <BlockSettingsSection
            editor={editor}
            pos={layout.pos}
            node={layout.node}
            index={-1}
          />
        </div>
      ) : null}
    </div>
  );
}
