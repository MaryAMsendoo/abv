"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { updateAdminSettings, type AdminSetting } from "@/services/adminSettingsApi";
import { useStepUp } from "@/components/admin/security/StepUpProvider";

export type SaveOutcome =
  | { status: "saved"; changedKeys: string[]; settings: AdminSetting[] }
  | { status: "needs-password" }
  | { status: "failed"; message: string; fieldErrors: Record<string, string> };

/**
 * Saves setting changes and turns server errors into something a form can
 * show: field errors, a password prompt for sensitive settings, or a message.
 */
export function useSettingsSave() {
  const [saving, setSaving] = useState(false);
  const stepUp = useStepUp();

  async function save(
    changes: Record<string, unknown>,
    options: { reason?: string; confirmPassword?: string } = {},
  ): Promise<SaveOutcome> {
    setSaving(true);
    try {
      // Money settings need a recent authenticator code (Phase 2.3).
      const result = await stepUp(() => updateAdminSettings({
        changes,
        ...(options.reason?.trim() ? { reason: options.reason.trim() } : {}),
        ...(options.confirmPassword ? { confirmPassword: options.confirmPassword } : {}),
      }));
      return { status: "saved", ...result };
    } catch (error) {
      if (error instanceof ApiError && error.code === "PASSWORD_CONFIRMATION_REQUIRED") {
        return { status: "needs-password" };
      }
      const fieldErrors: Record<string, string> = {};
      if (error instanceof ApiError) {
        for (const detail of error.details) {
          fieldErrors[detail.field] ??= detail.message;
        }
      }
      return {
        status: "failed",
        message: error instanceof Error ? error.message : "The settings could not be saved.",
        fieldErrors,
      };
    } finally {
      setSaving(false);
    }
  }

  return { save, saving };
}
