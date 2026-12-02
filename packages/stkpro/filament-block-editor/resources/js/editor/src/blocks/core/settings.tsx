"use client";

import { useState } from "react";

import { safeHref } from "@/core/blocks/links";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/ui/components/field";
import { Input } from "@/ui/components/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/ui/components/native-select";
import { Textarea } from "@/ui/components/textarea";

import type { BlockSettingsProps } from "../types";

/** Settings panels ("Block" tab) of the core blocks. */

export function HeadingSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{ level: 2 | 3 | 4 }>) {
  return (
    <Field>
      <FieldLabel htmlFor="block-heading-level">{m.heading.level}</FieldLabel>
      <NativeSelect
        id="block-heading-level"
        value={String(attrs.level)}
        onChange={(event) =>
          setAttrs({ level: Number(event.target.value) as 2 | 3 | 4 })
        }
      >
        {[2, 3, 4].map((level) => (
          <NativeSelectOption key={level} value={String(level)}>
            {m.heading.levelOption.replace("{level}", String(level))}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function ListSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{ ordered: boolean }>) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="size-4 accent-primary"
        checked={attrs.ordered}
        onChange={(event) => setAttrs({ ordered: event.target.checked })}
      />
      {m.list.ordered}
    </label>
  );
}

export function QuoteSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{ citation?: string }>) {
  return (
    <Field>
      <FieldLabel htmlFor="block-quote-citation">{m.quote.citation}</FieldLabel>
      <Input
        id="block-quote-citation"
        value={attrs.citation ?? ""}
        placeholder={m.quote.citationPlaceholder}
        maxLength={300}
        onChange={(event) => setAttrs({ citation: event.target.value })}
      />
    </Field>
  );
}

export function ImageSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{ alt?: string; caption?: string }>) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="block-image-alt">{m.image.alt}</FieldLabel>
        <Textarea
          id="block-image-alt"
          rows={2}
          maxLength={300}
          value={attrs.alt ?? ""}
          onChange={(event) => setAttrs({ alt: event.target.value })}
        />
        <FieldDescription>{m.image.altHelp}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="block-image-caption">{m.image.caption}</FieldLabel>
        <Textarea
          id="block-image-caption"
          rows={2}
          maxLength={1000}
          value={attrs.caption ?? ""}
          onChange={(event) => setAttrs({ caption: event.target.value })}
        />
      </Field>
    </FieldGroup>
  );
}

export function ButtonSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{
  text: string;
  href: string;
  newTab?: boolean;
  variant: "primary" | "outline";
}>) {
  const [href, setHref] = useState(attrs.href);
  const invalid = href.trim() !== "" && !safeHref(href);
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="block-button-text">{m.button.text}</FieldLabel>
        <Input
          id="block-button-text"
          value={attrs.text}
          maxLength={100}
          onChange={(event) => setAttrs({ text: event.target.value })}
        />
      </Field>
      <Field data-invalid={invalid || undefined}>
        <FieldLabel htmlFor="block-button-href">{m.button.href}</FieldLabel>
        <Input
          id="block-button-href"
          value={href}
          inputMode="url"
          spellCheck={false}
          aria-invalid={invalid || undefined}
          onChange={(event) => {
            setHref(event.target.value);
            const safe = safeHref(event.target.value);
            // Only safe addresses reach the document.
            setAttrs({ href: safe ?? "" });
          }}
        />
        <FieldDescription>{m.button.hrefHelp}</FieldDescription>
        {invalid ? (
          <FieldError errors={[{ message: m.button.hrefInvalid }]} />
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor="block-button-style">{m.button.style}</FieldLabel>
        <NativeSelect
          id="block-button-style"
          value={attrs.variant}
          onChange={(event) =>
            setAttrs({ variant: event.target.value as "primary" | "outline" })
          }
        >
          <NativeSelectOption value="primary">
            {m.button.primary}
          </NativeSelectOption>
          <NativeSelectOption value="outline">
            {m.button.outline}
          </NativeSelectOption>
        </NativeSelect>
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={!!attrs.newTab}
          onChange={(event) => setAttrs({ newTab: event.target.checked })}
        />
        {m.button.newTab}
      </label>
    </FieldGroup>
  );
}

type GroupSettingsAttrs = {
  element?: "div" | "section" | "header" | "footer" | "main" | "aside" | "nav";
  align?: "start" | "center" | "between" | "end";
  if?: string;
  width?: "content" | "wide" | "full";
  direction?: "stack" | "row";
  gap?: "none" | "small" | "medium" | "large";
  padding?: "none" | "small" | "medium" | "large";
  surface?: boolean;
};

const SIZES = ["none", "small", "medium", "large"] as const;

function Choice<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function GroupSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<GroupSettingsAttrs>) {
  const g = m.group;
  return (
    <FieldGroup>
      <Choice
        id="block-group-width"
        label={g.width}
        value={attrs.width ?? "full"}
        options={(["content", "wide", "full"] as const).map((value) => ({
          value,
          label: g.widths[value],
        }))}
        onChange={(width) => setAttrs({ width })}
      />
      <Choice
        id="block-group-direction"
        label={g.direction}
        value={attrs.direction ?? "stack"}
        options={(["stack", "row"] as const).map((value) => ({
          value,
          label: g.directions[value],
        }))}
        onChange={(direction) => setAttrs({ direction })}
      />
      <Choice
        id="block-group-gap"
        label={g.gap}
        value={attrs.gap ?? "medium"}
        options={SIZES.map((value) => ({ value, label: g.sizes[value] }))}
        onChange={(gap) => setAttrs({ gap })}
      />
      <Choice
        id="block-group-padding"
        label={g.padding}
        value={attrs.padding ?? "none"}
        options={SIZES.map((value) => ({ value, label: g.sizes[value] }))}
        onChange={(padding) => setAttrs({ padding })}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={attrs.surface ?? false}
          onChange={(event) => setAttrs({ surface: event.target.checked })}
        />
        {g.surface}
      </label>
    </FieldGroup>
  );
}

type Ratio = "1-1" | "1-2" | "2-1" | "1-1-1" | "1-1-1-1";

const RATIOS = ["1-1", "1-2", "2-1", "1-1-1", "1-1-1-1"] as const;
/** Sayı değişince başlangıç oranı: eşit sütunlar. */
const EQUAL: Record<number, Ratio> = { 2: "1-1", 3: "1-1-1", 4: "1-1-1-1" };

/**
 * DEMO UYARLAMASI: nextpress'te sütun sayısı sabitti, yalnızca genişlikler
 * değişiyordu. Burada sayı da seçilir (2–4, NextPress formatındaki oranlarla
 * sınırlı); sütunlar eklenir/kaldırılır (bkz. commands.ts > setAttrsAt).
 */
export function ColumnsSettings({
  attrs,
  setAttrs,
  m,
}: BlockSettingsProps<{ ratio?: Ratio }>) {
  const current = attrs.ratio ?? "1-1";
  const count = current.split("-").length;
  const choices = RATIOS.filter((ratio) => ratio.split("-").length === count);
  return (
    <FieldGroup>
      <Choice
        id="block-columns-count"
        label={m.columns.count}
        value={String(count)}
        options={["2", "3", "4"].map((value) => ({
          value,
          label: m.columns.countOption.replace("{count}", value),
        }))}
        onChange={(value) => setAttrs({ ratio: EQUAL[Number(value)] })}
      />
      {choices.length > 1 ? (
        <Choice
          id="block-columns-ratio"
          label={m.columns.ratio}
          value={current}
          options={choices.map((value) => ({
            value,
            label: m.columns.ratios[value],
          }))}
          onChange={(ratio) => setAttrs({ ratio })}
        />
      ) : null}
    </FieldGroup>
  );
}
