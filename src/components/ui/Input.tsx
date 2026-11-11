"use client";

import { useState, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { EyeIcon } from "@/components/ui/EyeIcon";
import { NumberInput } from "@/components/ui/NumberInput";

const controlClasses =
  "min-h-11 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-foreground placeholder:text-muted/70 transition-colors focus:border-brand-copper focus:bg-white";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  error?: string;
};

export function Input({
  id,
  label,
  error,
  className,
  type,
  ...props
}: InputProps) {
  const errorId = `${id}-error`;
  // Password fields get an eye button to show or hide what was typed.
  const isPassword = type === "password";
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {label}
        {props.required && <span className="text-danger"> *</span>}
      </label>
      <div className="relative">
        {type === "number" ? (
          // Formatted as typed (1,000,000), no arrows, no scroll-wheel changes.
          <NumberInput
            aria-describedby={error ? errorId : props["aria-describedby"]}
            aria-invalid={error ? true : undefined}
            className={`${controlClasses} tabular-nums ${error ? "border-danger" : ""} ${className ?? ""}`}
            decimal={props.step === "any" || String(props.step ?? "").includes(".")}
            id={id}
            {...props}
          />
        ) : (
          <input
            className={`${controlClasses} ${isPassword ? "pr-12" : ""} ${error ? "border-danger" : ""} ${className ?? ""}`}
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : props["aria-describedby"]}
            type={isPassword && revealed ? "text" : type}
            {...props}
          />
        )}
        {isPassword && (
          <button
            aria-controls={id}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-md text-muted hover:text-foreground"
            onClick={() => setRevealed((current) => !current)}
            type="button"
          >
            <EyeIcon open={!revealed} />
          </button>
        )}
      </div>
      {error && (
        <p className="text-sm text-danger" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  id: string;
  label: string;
};

export function Select({ id, label, className, children, ...props }: SelectProps) {
  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {label}
        {props.required && <span className="text-danger"> *</span>}
      </label>
      <select
        className={`${controlClasses} ${className ?? ""}`}
        id={id}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  id: string;
  label: string;
};

export function Textarea({
  id,
  label,
  className,
  ...props
}: TextareaProps) {
  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {label}
        {props.required && <span className="text-danger"> *</span>}
      </label>
      <textarea
        className={`${controlClasses} min-h-28 resize-y ${className ?? ""}`}
        id={id}
        {...props}
      />
    </div>
  );
}
