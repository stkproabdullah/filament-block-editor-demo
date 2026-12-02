/**
 * DEMO EKİ — Bundle giriş noktası ve global API.
 *
 *   const editor = window.StkBlockEditor.mount(el, {
 *     value,        // {"version":1,"blocks":[...]} ya da null
 *     onChange,     // (doc) => void — her değişiklikte
 *     uploadUrl,    // görsel yükleme (multipart "file") → { id, url, width, height }
 *     csrfToken,    // Laravel CSRF belirteci
 *     blocks,       // site bileşeni tanımları (PHP SiteBlock → JSON)
 *     readOnly,
 *   });
 *   editor.setValue(doc); editor.destroy();
 *
 *   window.StkBlockEditor.registerView("stk/product-card", ProductCardView);
 *
 * React bundle'ın içindedir; ayrı derlenen site bileşeni bundle'ları aynı
 * React örneğini `StkBlockEditor.React` / `StkBlockEditor.jsxRuntime`
 * üzerinden kullanır (iki React kopyası olmaz).
 */
import "./styles.css";

import type { Editor } from "@tiptap/core";
import * as React from "react";
import { useCallback, useState } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { createRoot } from "react-dom/client";

import { BlockEditor } from "@/admin/editor/block-editor";
import { documentToEditor } from "@/blocks";
import type { PickedImage } from "@/blocks/editor-context";
import {
  registerView,
  requestHeaders,
  setCsrfToken,
  setExternalBlocks,
  type ExternalBlockDefinition,
} from "@/blocks/external-store";
import {
  BLOCK_FORMAT_VERSION,
  documentSchema,
  emptyDocument,
  type BlockDocument,
} from "@/core/blocks/document";

export interface MountOptions {
  value?: unknown;
  onChange?: (doc: BlockDocument) => void;
  uploadUrl?: string;
  csrfToken?: string;
  blocks?: ExternalBlockDefinition[];
  readOnly?: boolean;
}

export interface MountedEditor {
  setValue: (value: unknown) => void;
  destroy: () => void;
}

/**
 * PHP'den dönen JSON'da boş nesneler `[]` olur ({} → array() → []);
 * belgeyi doğrulamadan önce bunlar nesneye çevrilir.
 */
function repair(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(repair);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) {
      out[key] =
        key === "attrs" && Array.isArray(inner) && inner.length === 0
          ? {}
          : repair(inner);
    }
    return out;
  }
  return value;
}

export function normalizeDocument(value: unknown): BlockDocument {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return emptyDocument();
    }
  }
  if (!value || typeof value !== "object") return emptyDocument();
  const parsed = documentSchema.safeParse(repair(value));
  if (!parsed.success) {
    console.warn("[StkBlockEditor] Geçersiz içerik, boş belge açıldı.", parsed.error);
    return emptyDocument();
  }
  return parsed.data;
}

function chooseFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/gif,image/webp";
    input.style.display = "none";
    input.setAttribute("data-stk-upload", "");
    document.body.appendChild(input);
    const done = (file: File | null) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener("change", () => done(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => done(null));
    input.click();
  });
}

function mount(el: HTMLElement, options: MountOptions = {}): MountedEditor {
  setExternalBlocks(options.blocks ?? []);
  setCsrfToken(options.csrfToken ?? "");

  const initial = normalizeDocument(options.value);
  let editor: Editor | null = null;
  let pending: BlockDocument | null = null;

  const apply = (doc: BlockDocument) => {
    if (!editor) {
      pending = doc;
      return;
    }
    editor.commands.setContent(documentToEditor(doc), { emitUpdate: false });
  };

  const onReady = (instance: Editor | null) => {
    editor = instance;
    if (instance && pending) {
      const doc = pending;
      pending = null;
      apply(doc);
    }
  };

  function Host() {
    const [notice, setNotice] = useState<{
      kind: "info" | "error";
      text: string;
    } | null>(null);

    // nextpress'teki MediaPicker yerine: dosya seç → uploadUrl'e POST.
    const pickImage = useCallback(
      (onPicked: (image: PickedImage) => void) => {
        if (!options.uploadUrl) {
          setNotice({ kind: "error", text: "uploadUrl tanımlı değil." });
          return;
        }
        void chooseFile().then(async (file) => {
          if (!file) return;
          setNotice({ kind: "info", text: "Görsel yükleniyor…" });
          const body = new FormData();
          body.append("file", file);
          try {
            const response = await fetch(options.uploadUrl!, {
              method: "POST",
              body,
              headers: requestHeaders(false),
              credentials: "same-origin",
            });
            if (!response.ok) throw new Error(String(response.status));
            const image = (await response.json()) as {
              id: string;
              url: string;
              alt?: string;
              width?: number | null;
              height?: number | null;
            };
            onPicked({
              id: image.id,
              src: image.url,
              alt: image.alt ?? "",
              width: image.width ?? null,
              height: image.height ?? null,
            });
            setNotice(null);
          } catch {
            setNotice({ kind: "error", text: "Görsel yüklenemedi." });
          }
        });
      },
      [],
    );

    return (
      <BlockEditor
        initial={initial}
        onChange={options.onChange}
        pickImage={pickImage}
        readOnly={options.readOnly}
        notice={notice}
        onReady={onReady}
      />
    );
  }

  const root = createRoot(el);
  root.render(<Host />);

  return {
    setValue: (value) => apply(normalizeDocument(value)),
    destroy: () => root.unmount(),
  };
}

const api = {
  version: BLOCK_FORMAT_VERSION,
  mount,
  registerView,
  normalizeDocument,
  React,
  jsxRuntime,
};

declare global {
  interface Window {
    StkBlockEditor: typeof api;
  }
}

window.StkBlockEditor = api;

export default api;
