"use client";

import { Button } from "@/components/ui/Button";
import { permissionLabel, type StaffRoleConfiguration } from "@/services/staffApi";

type Props = {
  configuration: StaffRoleConfiguration;
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  idPrefix: string;
};

/** Presets plus a checklist of what a sub admin can be given. */
export function PermissionPicker({ configuration, selected, onChange, disabled = false, idPrefix }: Props) {
  const grantable = configuration.permissions.filter((permission) => !permission.adminOnly);
  const superAdminOnly = configuration.permissions.filter((permission) => permission.adminOnly);

  function toggle(code: string) {
    onChange(selected.includes(code) ? selected.filter((value) => value !== code) : [...selected, code].sort());
  }

  return (
    <div className="grid gap-4">
      <div>
        <p className="text-sm font-medium text-foreground">Start from a preset</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {configuration.presets.map((preset) => (
            <Button
              disabled={disabled}
              key={preset.id}
              onClick={() => onChange([...preset.permissions].sort())}
              title={preset.description}
              type="button"
              variant="outline"
            >
              {preset.label}
            </Button>
          ))}
          <Button disabled={disabled} onClick={() => onChange([])} type="button" variant="outline">
            Clear
          </Button>
        </div>
      </div>

      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="mb-1 text-sm font-medium text-foreground">Can do</legend>
        {grantable.map((permission) => (
          <label
            className="flex cursor-pointer items-start gap-3 rounded-md border border-border p-3"
            htmlFor={`${idPrefix}-${permission.code}`}
            key={permission.code}
          >
            <input
              checked={selected.includes(permission.code)}
              className="mt-0.5"
              disabled={disabled}
              id={`${idPrefix}-${permission.code}`}
              onChange={() => toggle(permission.code)}
              type="checkbox"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">{permissionLabel(permission.code)}</span>
              <span className="block text-xs leading-5 text-muted">{permission.description}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {superAdminOnly.length > 0 && (
        <p className="text-xs leading-5 text-muted">
          Always kept for the Super Admin: {superAdminOnly.map((permission) => permissionLabel(permission.code)).join(", ")}.
        </p>
      )}
    </div>
  );
}
