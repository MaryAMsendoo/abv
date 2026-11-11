"use client";

import { useLayoutEffect, useRef, type ChangeEvent, type InputHTMLAttributes } from "react";

type NumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  /** Allow a decimal point (money in naira and kobo). Defaults to whole numbers. */
  decimal?: boolean;
};

/** "1234567.5" -> "1,234,567.5", keeping a trailing "." while it's typed. */
export function formatNumberText(raw: string): string {
  if (raw === "") return "";
  const [whole = "", fraction] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

/** Keeps digits (and one ".", when allowed); drops commas and anything else. */
export function cleanNumberText(text: string, decimal: boolean): string {
  const kept = text.replace(decimal ? /[^\d.]/g : /\D/g, "");
  if (!decimal) return kept;
  const dot = kept.indexOf(".");
  return dot === -1 ? kept : `${kept.slice(0, dot + 1)}${kept.slice(dot + 1).replace(/\./g, "")}`;
}

/**
 * A number box that shows thousands separators while typing, has no up/down
 * arrows, and never changes when the mouse wheel scrolls over it. The
 * parent still gets plain digits ("1000000") in onChange, as from a
 * type="number" input.
 */
export function NumberInput({ decimal = false, value, onChange, min, max, step, ...props }: NumberInputProps) {
  void min;
  void max;
  void step;
  const input = useRef<HTMLInputElement>(null);
  // Digits before the cursor, so the cursor stays put when commas move.
  const caretDigits = useRef<number | null>(null);
  const shown = formatNumberText(cleanNumberText(String(value ?? ""), decimal));

  useLayoutEffect(() => {
    const element = input.current;
    if (!element || caretDigits.current === null || document.activeElement !== element) return;
    let seen = 0;
    let position = 0;
    while (position < shown.length && seen < caretDigits.current) {
      if (/[\d.]/.test(shown[position]!)) seen += 1;
      position += 1;
    }
    element.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [shown]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const typed = event.target.value;
    const caret = event.target.selectionStart ?? typed.length;
    caretDigits.current = typed.slice(0, caret).replace(/[^\d.]/g, "").length;
    event.target.value = cleanNumberText(typed, decimal);
    onChange?.(event);
  }

  return (
    <input
      autoComplete="off"
      inputMode={decimal ? "decimal" : "numeric"}
      onChange={handleChange}
      ref={input}
      type="text"
      value={shown}
      {...props}
    />
  );
}
