"use client";

import { useCallback, useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { fetchPosTerminals, savePosTerminal, type PosTerminal } from "@/services/storeSalesApi";

type Draft = {
  id: string | null;
  name: string;
  location: string;
  terminalCode: string;
  provider: string;
  settlesTo: string;
  isActive: boolean;
};

const BLANK: Draft = { id: null, name: "", location: "", terminalCode: "", provider: "", settlesTo: "", isActive: true };

function toDraft(terminal: PosTerminal): Draft {
  return {
    id: terminal.id,
    name: terminal.name,
    location: terminal.location,
    terminalCode: terminal.terminalCode,
    provider: terminal.provider ?? "",
    settlesTo: terminal.settlesTo ?? "",
    isActive: terminal.isActive,
  };
}

export function PosTerminalsPage() {
  const toast = useToast();
  const [terminals, setTerminals] = useState<PosTerminal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setTerminals(await fetchPosTerminals());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Couldn't load the POS terminals.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const valid = Boolean(editing && editing.name.trim() && editing.location.trim() && editing.terminalCode.trim());

  async function save() {
    if (!editing || !valid) return;
    setSaving(true);
    try {
      const saved = await savePosTerminal(
        {
          name: editing.name.trim(),
          location: editing.location.trim(),
          terminalCode: editing.terminalCode.trim(),
          provider: editing.provider.trim() || null,
          settlesTo: editing.settlesTo.trim() || null,
          isActive: editing.isActive,
        },
        editing.id ?? undefined,
      );
      toast(`${saved.name} saved.`, { tone: "success", title: "POS terminal" });
      setEditing(null);
      await load();
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "Couldn't save the terminal.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<Button onClick={() => setEditing({ ...BLANK })} variant="secondary">Add terminal</Button>}
        description="The card machines in the shop. Staff pick one of these when a customer pays by POS. A terminal that's no longer used is switched off rather than deleted, so its past payments keep their history."
        eyebrow="Settings"
        title="POS terminals"
      />
      {loading ? (
        <div aria-busy className="h-40 animate-pulse rounded-lg bg-border/60" />
      ) : error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="Terminals didn't load" />
      ) : (
        <DataTable
          caption="POS terminals"
          columns={[
            { id: "name", header: "Name", render: (row) => <span className="font-semibold">{row.name}</span> },
            { id: "loc", header: "Where it is", render: (row) => row.location },
            { id: "prov", header: "Provider", hideBelow: "md", render: (row) => row.provider || "—" },
            { id: "tid", header: "Terminal ID", hideBelow: "sm", cellClass: "font-mono text-xs", render: (row) => row.terminalCode },
            { id: "acc", header: "Pays into", hideBelow: "lg", render: (row) => row.settlesTo || "—" },
            { id: "status", header: "Status", render: (row) => (row.isActive ? <Badge tone="success">In use</Badge> : <Badge>Switched off</Badge>) },
            {
              id: "edit",
              header: "",
              render: (row) => (
                <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => setEditing(toDraft(row))} variant="outline">
                  Edit
                </Button>
              ),
            },
          ]}
          emptyState={<EmptyState description="Add each card machine the shop uses, so staff can record POS payments." title="No terminals yet" />}
          rowKey={(row) => row.id}
          rows={terminals}
        />
      )}
      <p className="text-xs text-muted">Changes are kept in the admin activity log with who made them. Switched-off terminals don&apos;t appear when recording a sale.</p>

      <Modal
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditing(null)} variant="outline">Cancel</Button>
            <Button disabled={!valid || saving} onClick={() => void save()} variant="secondary">
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        }
        onClose={() => setEditing(null)}
        open={Boolean(editing)}
        size="md"
        title={editing?.id ? `Edit ${editing.name}` : "Add a POS terminal"}
      >
        {editing && (
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="t-name" label="Name" maxLength={40} onChange={(event) => setEditing({ ...editing, name: event.target.value })} placeholder="e.g. POS 1" required value={editing.name} />
              <Input id="t-loc" label="Where it is" maxLength={80} onChange={(event) => setEditing({ ...editing, location: event.target.value })} placeholder="e.g. Front counter" required value={editing.location} />
            </div>
            <Input
              id="t-code"
              label="Terminal ID (printed on the machine or its slips)"
              maxLength={40}
              onChange={(event) => setEditing({ ...editing, terminalCode: event.target.value.toUpperCase() })}
              required
              value={editing.terminalCode}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="t-prov" label="Provider" maxLength={80} onChange={(event) => setEditing({ ...editing, provider: event.target.value })} placeholder="Your bank or POS company" value={editing.provider} />
              <Input id="t-acc" label="Pays into (account)" maxLength={80} onChange={(event) => setEditing({ ...editing, settlesTo: event.target.value })} placeholder="e.g. Business account ••4821" value={editing.settlesTo} />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input checked={editing.isActive} className="mt-1" onChange={(event) => setEditing({ ...editing, isActive: event.target.checked })} type="checkbox" />
              <span>
                In use
                <span className="block text-xs text-muted">Untick to switch it off. It stays in past payments and reports.</span>
              </span>
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
