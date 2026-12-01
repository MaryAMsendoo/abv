"use client";

import { useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import type { Terminal } from "./data";
import { usePrototypeStore } from "./store";

const BLANK: Terminal = { id: "", name: "", location: "", provider: "", terminalId: "", settlesTo: "", active: true };

export function PosSettings() {
  const toast = useToast();
  const { can, terminals, saveTerminal, sales } = usePrototypeStore();
  const [editing, setEditing] = useState<Terminal | null>(null);

  if (!can.managePos) {
    return <EmptyState description="Only admins can add or change POS terminals." title="No access" />;
  }

  const used = (id: string) => sales.some((sale) => sale.payments.some((payment) => payment.terminal === id));
  const valid = editing && editing.name.trim() && editing.location.trim() && editing.terminalId.trim();

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        eyebrow="Settings"
        title="POS terminals"
        description="The card machines in the shop. Staff pick one of these when a customer pays by POS. A terminal that's no longer used is switched off rather than deleted, so its past payments keep their history."
        action={<Button onClick={() => setEditing({ ...BLANK, id: `pos-${Date.now()}` })} variant="secondary">Add terminal</Button>}
      />
      <DataTable
        caption="POS terminals"
        columns={[
          { id: "name", header: "Name", render: (row) => <span className="font-semibold">{row.name}</span> },
          { id: "loc", header: "Where it is", render: (row) => row.location },
          { id: "prov", header: "Provider", hideBelow: "md", render: (row) => row.provider || "—" },
          { id: "tid", header: "Terminal ID", hideBelow: "sm", cellClass: "font-mono text-xs", render: (row) => row.terminalId },
          { id: "acc", header: "Pays into", hideBelow: "lg", render: (row) => row.settlesTo || "—" },
          { id: "status", header: "Status", render: (row) => (row.active ? <Badge tone="success">In use</Badge> : <Badge>Switched off</Badge>) },
          { id: "edit", header: "", render: (row) => <Button className="min-h-9 px-3 py-1 text-xs" onClick={() => setEditing(row)} variant="outline">Edit</Button> },
        ]}
        rowKey={(row) => row.id}
        rows={terminals}
      />
      <p className="text-xs text-muted">Changes are logged in the admin activity log with who made them. Switched-off terminals don&apos;t appear when recording a sale.</p>

      <Modal
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditing(null)} variant="outline">Cancel</Button>
            <Button
              disabled={!valid}
              onClick={() => {
                if (!editing) return;
                saveTerminal({ ...editing, name: editing.name.trim(), location: editing.location.trim() });
                toast(`${editing.name} saved.`, { tone: "success", title: "POS terminal" });
                setEditing(null);
              }}
              variant="secondary"
            >
              Save
            </Button>
          </div>
        }
        onClose={() => setEditing(null)}
        open={Boolean(editing)}
        size="md"
        title={editing && terminals.some((entry) => entry.id === editing.id) ? `Edit ${editing.name}` : "Add a POS terminal"}
      >
        {editing && (
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="t-name" label="Name" onChange={(event) => setEditing({ ...editing, name: event.target.value })} placeholder="e.g. POS 4" required value={editing.name} />
              <Input id="t-loc" label="Where it is" onChange={(event) => setEditing({ ...editing, location: event.target.value })} placeholder="e.g. Bag section" required value={editing.location} />
            </div>
            <Input id="t-tid" label="Terminal ID (printed on the machine or its slips)" onChange={(event) => setEditing({ ...editing, terminalId: event.target.value.toUpperCase() })} required value={editing.terminalId} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input id="t-prov" label="Provider" onChange={(event) => setEditing({ ...editing, provider: event.target.value })} placeholder="Your bank or POS company" value={editing.provider} />
              <Input id="t-acc" label="Pays into (account)" onChange={(event) => setEditing({ ...editing, settlesTo: event.target.value })} placeholder="e.g. Business account ••4821" value={editing.settlesTo} />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input checked={editing.active} className="mt-1" onChange={(event) => setEditing({ ...editing, active: event.target.checked })} type="checkbox" />
              <span>
                In use
                {!editing.active && used(editing.id) && <span className="block text-xs text-muted">It has past payments, so it's switched off instead of deleted.</span>}
              </span>
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
