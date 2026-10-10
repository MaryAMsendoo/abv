import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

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
  ...props
}: InputProps) {
  const errorId = `${id}-error`;

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {label}
        {props.required && <span className="text-danger"> *</span>}
      </label>
      <input
        className={`${controlClasses} ${error ? "border-danger" : ""} ${className ?? ""}`}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : props["aria-describedby"]}
        {...props}
      />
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
