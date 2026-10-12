"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { useAdminState } from "@/context/AdminState";
import type { AdminSettingsRecord } from "@/data/admin/types";

type ProfileDraft = Pick<
  AdminSettingsRecord,
  "storeName" | "supportEmail" | "supportPhone" | "streetAddress"
>;

type ProfileField = keyof ProfileDraft;

const PROFILE_FIELDS: ProfileField[] = [
  "storeName",
  "supportEmail",
  "supportPhone",
  "streetAddress",
];

function toDraft(settings: AdminSettingsRecord): ProfileDraft {
  return {
    storeName: settings.storeName,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    streetAddress: settings.streetAddress,
  };
}

function validate(draft: ProfileDraft) {
  const errors: Partial<Record<ProfileField, string>> = {};

  if (!draft.storeName.trim()) {
    errors.storeName = "The store needs a name.";
  }

  if (!draft.supportEmail.includes("@")) {
    errors.supportEmail = "Use an email address that contains @.";
  }

  if (!draft.supportPhone.trim()) {
    errors.supportPhone = "Enter a support phone number.";
  }

  return errors;
}

export function StoreProfileSettings() {
  const { settings, updateSettings } = useAdminState();
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(settings));
  const [touched, setTouched] = useState<ProfileField[]>([]);
  const [attempted, setAttempted] = useState(false);

  const errors = validate(draft);
  const dirty = PROFILE_FIELDS.some((field) => draft[field] !== settings[field]);
  const canSave = PROFILE_FIELDS.every((field) => !errors[field]);

  function change(field: ProfileField, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function reveal(field: ProfileField) {
    setTouched((current) => (current.includes(field) ? current : [...current, field]));
  }

  function errorFor(field: ProfileField) {
    if (!attempted && !touched.includes(field)) return undefined;

    return errors[field];
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);

    if (!canSave) return;

    const next = {
      storeName: draft.storeName.trim(),
      supportEmail: draft.supportEmail.trim(),
      supportPhone: draft.supportPhone.trim(),
      streetAddress: draft.streetAddress.trim(),
    };

    setDraft(next);
    updateSettings(next);
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Store profile</h2>
        {dirty && <Badge tone="warning">Unsaved changes</Badge>}
      </div>
      <p className="mt-2 text-sm leading-6 text-muted">
        The name and contact details an admin sees when quoting the store. Saving updates the
        session copy used across these admin pages.
      </p>

      <form className="mt-5 grid gap-5 sm:grid-cols-2" onSubmit={save}>
        <Input
          error={errorFor("storeName")}
          id="settings-store-name"
          label="Store name"
          onBlur={() => reveal("storeName")}
          onChange={(event) => change("storeName", event.target.value)}
          required
          value={draft.storeName}
        />
        <Input
          error={errorFor("supportEmail")}
          id="settings-support-email"
          label="Support email"
          onBlur={() => reveal("supportEmail")}
          onChange={(event) => change("supportEmail", event.target.value)}
          required
          type="email"
          value={draft.supportEmail}
        />
        <Input
          error={errorFor("supportPhone")}
          id="settings-support-phone"
          label="Support phone"
          onBlur={() => reveal("supportPhone")}
          onChange={(event) => change("supportPhone", event.target.value)}
          required
          type="tel"
          value={draft.supportPhone}
        />
        <div className="sm:col-span-2">
          <Textarea
            id="settings-street-address"
            label="Street address"
            onChange={(event) => change("streetAddress", event.target.value)}
            value={draft.streetAddress}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit">Save store profile</Button>
          <Button
            disabled={!dirty}
            onClick={() => {
              setDraft(toDraft(settings));
              setTouched([]);
              setAttempted(false);
            }}
            variant="outline"
          >
            Discard changes
          </Button>
          <p className="text-xs leading-5 text-muted">
            Address text is kept as written; only the three fields above are validated.
          </p>
        </div>
      </form>
    </Card>
  );
}
