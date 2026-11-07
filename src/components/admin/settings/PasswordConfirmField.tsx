import { Input } from "@/components/ui/Input";

/** Shown when a change includes a money or security setting. */
export function PasswordConfirmField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-2 rounded-md border border-brand-copper/40 bg-[#b85c28]/5 p-4">
      <p className="text-sm leading-6 text-foreground">
        This change affects money or security. Enter your password to confirm it.
      </p>
      <Input
        autoComplete="current-password"
        id={id}
        label="Your password"
        onChange={(event) => onChange(event.target.value)}
        required
        type="password"
        value={value}
      />
    </div>
  );
}
