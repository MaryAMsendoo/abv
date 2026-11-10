"use client";

import { useEffect, useRef, useState } from "react";
import { EyeIcon } from "@/components/ui/EyeIcon";

type PinInputProps = {
  id: string;
  /** Read by screen readers; the boxes themselves are visual only. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Called once all boxes are filled (e.g. to submit straight away). */
  onComplete?: (value: string) => void;
  length?: number;
  /** Show dots instead of digits (PINs). Codes from an app stay visible. */
  masked?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
};

/**
 * A row of digit boxes for PINs and 6-digit codes. One real input sits
 * over the boxes, so typing, Backspace, paste and phone autofill all work
 * as in a normal field; the boxes only show the digits (or dots).
 */
export function PinInput({
  id,
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  masked = false,
  autoFocus = false,
  disabled = false,
  invalid = false,
}: PinInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);
  const completed = useRef("");

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Fire onComplete once per full value (not again on re-render).
  useEffect(() => {
    if (value.length === length && completed.current !== value) {
      completed.current = value;
      onComplete?.(value);
    }
    if (value.length < length) completed.current = "";
  }, [length, onComplete, value]);

  const hidden = masked && !reveal;
  const active = Math.min(value.length, length - 1);

  return (
    <div className="grid justify-items-start gap-2">
      <div className="flex items-center gap-3">
        <div className="relative" onClick={() => inputRef.current?.focus()}>
          <input
            aria-invalid={invalid || undefined}
            aria-label={label}
            autoComplete={masked ? "off" : "one-time-code"}
            className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
            disabled={disabled}
            id={id}
            inputMode="numeric"
            maxLength={length}
            onBlur={() => setFocused(false)}
            onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, length))}
            onFocus={() => setFocused(true)}
            pattern="[0-9]*"
            ref={inputRef}
            type="text"
            value={value}
          />
          <div aria-hidden="true" className="flex gap-2 sm:gap-2.5">
            {Array.from({ length }, (_, index) => {
              const digit = value[index];
              const isActive = focused && index === active && value.length < length;
              return (
                <span
                  className={`grid size-11 place-items-center rounded-lg border-2 bg-white text-xl font-semibold tabular-nums text-foreground transition-colors sm:size-12 ${
                    invalid
                      ? "border-danger"
                      : isActive
                        ? "border-brand-copper ring-2 ring-brand-copper/20"
                        : digit
                          ? "border-foreground/40"
                          : "border-border"
                  } ${disabled ? "opacity-60" : ""}`}
                  key={index}
                >
                  {digit ? (hidden ? "•" : digit) : isActive ? <span className="h-6 w-px animate-pulse bg-foreground" /> : ""}
                </span>
              );
            })}
          </div>
        </div>
        {masked && (
          <button
            aria-label={reveal ? "Hide PIN" : "Show PIN"}
            aria-pressed={reveal}
            className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface hover:text-foreground"
            onClick={() => setReveal((current) => !current)}
            type="button"
          >
            <EyeIcon open={!reveal} />
          </button>
        )}
      </div>
    </div>
  );
}
