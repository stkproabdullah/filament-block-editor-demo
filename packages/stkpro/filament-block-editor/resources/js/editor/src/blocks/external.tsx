"use client";

/**
 * DEMO EKİ — External block'un editör tarafı: Tiptap atom düğümü, kanvastaki
 * görünüm (kayıtlı site görünümü + previewData) ve sağ "Blok" panelinde PHP
 * alan tanımlarından çizilen ayar formu. Formda editörün kendi kit
 * bileşenleri (Field, Input, NativeSelect) kullanılır, böylece mevcut panelin
 * stiline uyar.
 */

import { Node } from "@tiptap/core";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { cn } from "cn";
import {
  ImageIcon,
  LayoutGridIcon,
  LoaderCircleIcon,
  MegaphoneIcon,
  PackageIcon,
  PuzzleIcon,
  SearchIcon,
  ShoppingBagIcon,
  StarIcon,
  TagIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore } from "react";

import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/ui/components/field";
import { Input } from "@/ui/components/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/ui/components/native-select";

import {
  EXTERNAL_NODE,
  getExternalBlock,
  getView,
  requestHeaders,
  storeVersion,
  subscribe,
  type ExternalBlockDefinition,
  type ExternalField,
  type ExternalFieldOption,
} from "./external-store";

const ICONS: Record<string, LucideIcon> = {
  "shopping-bag": ShoppingBagIcon,
  package: PackageIcon,
  star: StarIcon,
  "layout-grid": LayoutGridIcon,
  image: ImageIcon,
  megaphone: MegaphoneIcon,
  tag: TagIcon,
};

export function externalIcon(name: string | null | undefined): LucideIcon {
  return (name && ICONS[name]) || PuzzleIcon;
}

/** Re-renders when blocks or views are registered. */
function useExternalStore() {
  return useSyncExternalStore(subscribe, storeVersion, storeVersion);
}

// --- preview data ----------------------------------------------------------

type Preview =
  | { status: "loading"; data: Record<string, unknown> | null }
  | { status: "ready"; data: Record<string, unknown> }
  | { status: "error"; data: null };

const previewCache = new Map<string, Record<string, unknown>>();

function usePreview(
  definition: ExternalBlockDefinition | undefined,
  attrs: Record<string, unknown>,
): Preview {
  const key = definition ? `${definition.type}:${JSON.stringify(attrs)}` : "";
  const cached = key ? previewCache.get(key) : undefined;
  const [state, setState] = useState<{ key: string; preview: Preview }>({
    key: "",
    preview: { status: "loading", data: null },
  });
  useEffect(() => {
    if (!definition || !key || previewCache.has(key)) return;
    let cancelled = false;
    fetch(definition.previewUrl, {
      method: "POST",
      headers: requestHeaders(),
      credentials: "same-origin",
      body: JSON.stringify({ attrs }),
    })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ data: Record<string, unknown> }>;
      })
      .then((body) => {
        previewCache.set(key, body.data ?? {});
        if (!cancelled)
          setState({ key, preview: { status: "ready", data: body.data } });
      })
      .catch(() => {
        if (!cancelled)
          setState({ key, preview: { status: "error", data: null } });
      });
    return () => {
      cancelled = true;
    };
    // attrs are captured through `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [definition, key]);
  if (cached) return { status: "ready", data: cached };
  if (state.key === key) return state.preview;
  // While the new data loads, the previous card stays (no flicker).
  return { status: "loading", data: state.preview.data };
}

// --- canvas view -----------------------------------------------------------

function ExternalNodeView({ node, selected }: NodeViewProps) {
  useExternalStore();
  const type = String(node.attrs.blockType ?? "");
  const attrs = (node.attrs.data ?? {}) as Record<string, unknown>;
  const definition = getExternalBlock(type);
  const View = getView(type);
  const preview = usePreview(definition, attrs);
  const Icon = externalIcon(definition?.icon);

  return (
    <NodeViewWrapper
      data-block="stk/external"
      data-external-type={type}
      data-drag-handle=""
      className={cn(
        "np-external relative rounded-lg",
        selected && "ring-2 ring-ring ring-offset-4 ring-offset-background",
      )}
    >
      {View && preview.data ? (
        <div
          className={cn(
            "transition-opacity",
            preview.status === "loading" && "opacity-60",
          )}
        >
          <View type={type} attrs={attrs} data={preview.data} editor />
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          {preview.status === "loading" ? (
            <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
          ) : (
            <Icon aria-hidden className="size-4" />
          )}
          <span className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground">
              {definition?.label ?? type}
            </span>
            <span>
              {preview.status === "error"
                ? "Önizleme alınamadı."
                : !View && preview.status === "ready"
                  ? `"${type}" için görünüm kayıtlı değil (registerView).`
                  : "Yükleniyor…"}
            </span>
          </span>
        </div>
      )}
    </NodeViewWrapper>
  );
}

export const ExternalNode = Node.create({
  name: EXTERNAL_NODE,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      blockType: { default: null, rendered: false },
      data: { default: {}, rendered: false },
    };
  },
  // Never created from pasted HTML.
  parseHTML() {
    return [];
  },
  renderHTML({ node }) {
    return ["div", { "data-external-block": String(node.attrs.blockType) }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ExternalNodeView);
  },
});

// --- settings panel --------------------------------------------------------

function ModelSearch({
  id,
  field,
  definition,
  value,
  onChange,
}: {
  id: string;
  field: ExternalField;
  definition: ExternalBlockDefinition;
  value: string;
  onChange: (value: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExternalFieldOption[]>([]);
  const [current, setCurrent] = useState<ExternalFieldOption | null>(null);
  const [open, setOpen] = useState(false);

  // Label of the stored value (only the id is stored).
  useEffect(() => {
    if (!value) return;
    let cancelled = false;
    const url = `${definition.searchUrl}?field=${encodeURIComponent(field.name)}&value=${encodeURIComponent(value)}`;
    fetch(url, { headers: requestHeaders(false), credentials: "same-origin" })
      .then((r) => r.json())
      .then((body: { results: ExternalFieldOption[] }) => {
        if (!cancelled) setCurrent(body.results?.[0] ?? null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [definition.searchUrl, field.name, value]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const url = `${definition.searchUrl}?field=${encodeURIComponent(field.name)}&q=${encodeURIComponent(query)}`;
      fetch(url, { headers: requestHeaders(false), credentials: "same-origin" })
        .then((r) => r.json())
        .then((body: { results: ExternalFieldOption[] }) => {
          if (!cancelled) setResults(body.results ?? []);
        })
        .catch(() => undefined);
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [definition.searchUrl, field.name, query, open]);

  const listId = `${id}-results`;
  return (
    <div className="flex flex-col gap-2">
      {value && current ? (
        <div className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
          <span className="truncate font-medium" data-testid="model-current">
            {current.label}
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">
            #{value}
          </span>
        </div>
      ) : null}
      <div className="relative">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={id}
          type="search"
          className="pl-9"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          autoComplete="off"
          placeholder={field.placeholder ?? "Ara…"}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
        />
      </div>
      {open && results.length ? (
        <ul
          id={listId}
          role="listbox"
          className="flex max-h-60 flex-col overflow-y-auto rounded-lg border bg-popover p-menu shadow-md"
        >
          {results.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onMouseDown={(event) => {
                event.preventDefault();
                onChange(option.value);
                setCurrent(option);
                setQuery("");
                setOpen(false);
              }}
              className={cn(
                "cursor-default rounded-md px-menu-item-x py-menu-item-y text-sm hover:bg-accent",
                option.value === value && "bg-accent font-medium",
              )}
            >
              {option.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function FieldControl({
  field,
  definition,
  value,
  onChange,
}: {
  field: ExternalField;
  definition: ExternalBlockDefinition;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const id = `ext-${useId().replace(/:/g, "")}-${field.name}`;
  if (field.type === "toggle") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={!!value}
          onChange={(event) => onChange(event.target.checked)}
        />
        {field.label}
      </label>
    );
  }
  let control: React.ReactNode;
  if (field.type === "select") {
    control = (
      <NativeSelect
        id={id}
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
      >
        {(field.options ?? []).map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  } else if (field.type === "model") {
    control = (
      <ModelSearch
        id={id}
        field={field}
        definition={definition}
        value={value === null || value === undefined ? "" : String(value)}
        onChange={onChange}
      />
    );
  } else {
    control = (
      <Input
        id={id}
        type={field.type === "url" ? "url" : "text"}
        inputMode={field.type === "url" ? "url" : undefined}
        spellCheck={field.type === "url" ? false : undefined}
        placeholder={field.placeholder ?? undefined}
        value={String(value ?? "")}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }
  return (
    <Field>
      <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
      {control}
      {field.help ? <FieldDescription>{field.help}</FieldDescription> : null}
    </Field>
  );
}

/** Sağ paneldeki "Blok" sekmesi: PHP alan tanımlarından çizilen form. */
export function ExternalSettings({
  type,
  attrs,
  setAttrs,
}: {
  type: string;
  attrs: Record<string, unknown>;
  setAttrs: (patch: Record<string, unknown>) => void;
}) {
  useExternalStore();
  const definition = getExternalBlock(type);
  if (!definition) {
    return (
      <p className="text-sm text-muted-foreground">
        “{type}” bu alanda tanımlı değil.
      </p>
    );
  }
  return (
    <FieldGroup>
      {definition.fields.map((field) => (
        <FieldControl
          key={field.name}
          field={field}
          definition={definition}
          value={attrs[field.name]}
          onChange={(value) => setAttrs({ [field.name]: value })}
        />
      ))}
    </FieldGroup>
  );
}
