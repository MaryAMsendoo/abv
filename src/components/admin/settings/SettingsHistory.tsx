"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  fetchAdminSettingHistory,
  type AdminSettingChange,
} from "@/services/adminSettingsApi";

function display(value: unknown): string {
  if (value === true) return "On";
  if (value === false) return "Off";
  if (value === null || value === undefined || value === "") return "(empty)";
  return typeof value === "string" ? value : JSON.stringify(value);
}

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Setting changes, newest first, optionally for one setting. */
export function SettingsHistory({ refreshKey = 0, settingKey, limit = 100 }: { refreshKey?: number; settingKey?: string; limit?: number }) {
  const [changes, setChanges] = useState<AdminSettingChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setChanges(await fetchAdminSettingHistory(limit, settingKey));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load the history.");
    } finally {
      setLoading(false);
    }
  }, [limit, settingKey]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  return (
    <Card>
      <h2 className="text-lg font-semibold text-foreground">Setting changes</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Who changed what, and when: newest first{limit ? `, the last ${limit}` : ""}.
      </p>

      {error && (
        <div className="mt-4 text-sm text-danger" role="alert">
          <p>{error}</p>
          <Button className="mt-2" onClick={() => void load()} variant="outline">Retry</Button>
        </div>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-muted" role="status">Loading history...</p>
      ) : !error && changes.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No settings have been changed yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {changes.map((change) => (
            <li className="grid gap-1 py-3 text-sm" key={change.id}>
              <p className="text-foreground">
                <span className="font-semibold">{change.label}</span>:{" "}
                <span className="text-muted line-through">{display(change.previousValue)}</span>{" "}
                → {display(change.newValue)}
              </p>
              <p className="text-xs text-muted">
                {change.changedByName} · {dateFormat.format(new Date(change.createdAt))}
                {change.reason ? ` · “${change.reason}”` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
