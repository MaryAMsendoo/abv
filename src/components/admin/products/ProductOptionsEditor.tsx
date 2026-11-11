"use client";

import { useState } from "react";
import { Modal } from "@/components/admin/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { replaceProductOptions } from "@/services/catalogApi";

type Row = { name: string; choices: string };

const split = (text: string) => [...new Set(text.split(",").map((choice) => choice.trim()).filter(Boolean))];

/**
 * Change a product's options after it was created (e.g. add Size). Stock,
 * prices and SKUs stay with combinations that still exist; new combinations
 * start with no stock; removed ones stop selling but stay on past orders.
 */
export function ProductOptionsEditor({
  productId,
  optionGroups,
  open,
  onClose,
  onSaved,
}: {
  productId: string;
  optionGroups: Array<{ name: string; values: string[] }>;
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>(() =>
    optionGroups.map((group) => ({ name: group.name, choices: group.values.join(", ") })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const groups = rows
    .map((row) => ({ name: row.name.trim(), values: split(row.choices) }))
    .filter((group) => group.name || group.values.length);
  const combinations = groups.reduce((total, group) => total * Math.max(group.values.length, 1), 1);

  async function save() {
    setError("");
    if (groups.some((group) => !group.name || group.values.length === 0)) {
      setError("Give every option a name and at least one choice, or remove it.");
      return;
    }
    if (combinations > 200) {
      setError(`That makes ${combinations} combinations; the most a product can have is 200.`);
      return;
    }
    setSaving(true);
    try {
      const summary = await replaceProductOptions(productId, groups);
      await onSaved();
      const parts = [
        summary.added ? `${summary.added} new ${summary.added === 1 ? "combination" : "combinations"} (stock 0, set it below or in Inventory)` : "",
        summary.switchedOff ? `${summary.switchedOff} switched off` : "",
      ].filter(Boolean);
      toast(`Options saved.${parts.length ? ` ${parts.join("; ")}.` : ""}`, { tone: "success" });
      onClose();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The options couldn't be saved. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      description="For example Colour (Red, Black) or Size (S, M, L). Every combination becomes something shoppers can pick."
      footer={
        <div className="flex flex-wrap justify-end gap-3">
          <Button disabled={saving} onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save options"}
          </Button>
        </div>
      }
      onClose={onClose}
      open={open}
      size="lg"
      title="Edit options"
    >
      <div className="grid gap-4">
        {rows.length === 0 && (
          <p className="rounded-md border border-border bg-surface-subtle p-3 text-sm text-muted">
            No options: shoppers buy this product as a single item. Add one below.
          </p>
        )}
        {rows.map((row, index) => (
          <div className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-end" key={index}>
            <Input
              id={`edit-option-name-${index}`}
              label="Option name"
              maxLength={80}
              onChange={(event) =>
                setRows((current) => current.map((entry, position) => (position === index ? { ...entry, name: event.target.value } : entry)))
              }
              placeholder="e.g. Size"
              value={row.name}
            />
            <Input
              id={`edit-option-choices-${index}`}
              label="Choices, separated by commas"
              onChange={(event) =>
                setRows((current) => current.map((entry, position) => (position === index ? { ...entry, choices: event.target.value } : entry)))
              }
              placeholder="e.g. S, M, L"
              value={row.choices}
            />
            <Button
              aria-label={`Remove the ${row.name || `option ${index + 1}`}`}
              onClick={() => setRows((current) => current.filter((_, position) => position !== index))}
              type="button"
              variant="outline"
            >
              Remove
            </Button>
          </div>
        ))}
        <div>
          <Button
            disabled={rows.length >= 10}
            onClick={() => setRows((current) => [...current, { name: "", choices: "" }])}
            type="button"
            variant="outline"
          >
            Add an option
          </Button>
        </div>

        <div className="rounded-md border border-border bg-surface-subtle p-3 text-sm leading-6 text-muted">
          <p className="font-medium text-foreground">
            {groups.length === 0 ? "1 item, no options" : `${combinations} ${combinations === 1 ? "combination" : "combinations"}`}
          </p>
          <ul className="mt-1 list-disc pl-5">
            <li>Combinations that already exist keep their stock and price.</li>
            <li>Adding a new option (like Size) puts today&apos;s stock on its first choice.</li>
            <li>New combinations start with 0 in stock: set it afterwards.</li>
            <li>Removed choices stop selling. They stay on past orders.</li>
            <li>Photos linked to a removed choice show for every choice again.</li>
          </ul>
        </div>
        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
