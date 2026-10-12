"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { useAdminState } from "@/context/AdminState";
import type { AdminCategoryRecord } from "@/data/admin/types";

export function CategoriesPage() {
  const {
    categories,
    productsInCategory,
    createCategory,
    updateCategory,
    deleteCategory,
  } = useAdminState();

  const [draft, setDraft] = useState({ name: "", blurb: "" });
  const [draftError, setDraftError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminCategoryRecord | null>(null);

  const editing = categories.find((entry) => entry.id === editingId) ?? null;

  function submitNew(event: React.FormEvent) {
    event.preventDefault();

    if (!draft.name.trim()) {
      setDraftError("Give the category a name.");
      return;
    }

    setDraftError("");
    createCategory(draft);
    setDraft({ name: "", blurb: "" });
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Categories"
        description="Rename a category, change its introduction text, or hide it from the shop navigation."
      />

      <DataNotice>
        Categories are shared with the storefront. Hiding one here changes the admin session copy
        only, and a product is assigned to a category from the product editor.
      </DataNotice>

      <DataTable
        caption="Storefront categories and how many products use each"
        columns={[
          {
            id: "name",
            header: "Category",
            render: (category) => (
              <div>
                <p className="font-semibold text-foreground">{category.name}</p>
                <p className="text-xs text-muted">/{category.slug}</p>
              </div>
            ),
          },
          {
            id: "blurb",
            header: "Introduction",
            cellClass: "max-w-[24rem] text-muted",
            render: (category) => category.blurb || "—",
          },
          {
            id: "products",
            header: "Products",
            cellClass: "tabular-nums",
            render: (category) => productsInCategory(category.id),
          },
          {
            id: "visibility",
            header: "Visibility",
            render: (category) => (
              <Badge tone={category.visible ? "success" : "neutral"}>
                {category.visible ? "Shown" : "Hidden"}
              </Badge>
            ),
          },
          {
            id: "actions",
            header: "Actions",
            headerClass: "text-right",
            cellClass: "text-right",
            render: (category) => {
              const assigned = productsInCategory(category.id);

              return (
                <div className="inline-flex flex-wrap justify-end gap-2">
                  <button
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                    onClick={() =>
                      updateCategory(category.id, { visible: !category.visible })
                    }
                    type="button"
                  >
                    {category.visible ? "Hide" : "Show"}
                  </button>
                  <button
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                    onClick={() => setEditingId(category.id)}
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    className="min-h-9 rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-40"
                    disabled={assigned > 0}
                    onClick={() => setPendingDelete(category)}
                    title={
                      assigned > 0
                        ? "Move its products to another category first."
                        : undefined
                    }
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              );
            },
          },
        ]}
        rowKey={(category) => category.id}
        rows={categories}
      />

      {editing && (
        <Card>
          <h2 className="text-lg font-semibold text-foreground">Edit {editing.name}</h2>
          <CategoryFields
            blurb={editing.blurb}
            idPrefix="edit"
            key={editing.id}
            name={editing.name}
            onChange={({ name, blurb }) => updateCategory(editing.id, { name, blurb })}
          />
          <div className="mt-5">
            <Button onClick={() => setEditingId(null)} variant="outline">
              Close editor
            </Button>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Add a category</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          New categories start hidden. Show one only once its products have been assigned.
        </p>
        <form className="mt-5 grid gap-5" onSubmit={submitNew}>
          <Input
            error={draftError}
            id="new-category-name"
            label="Name"
            onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
            required
            value={draft.name}
          />
          <Textarea
            id="new-category-blurb"
            label="Introduction text"
            onChange={(event) => setDraft((current) => ({ ...current, blurb: event.target.value }))}
            value={draft.blurb}
          />
          <div>
            <Button type="submit">Add category</Button>
          </div>
        </form>
      </Card>

      <ConfirmDialog
        confirmLabel="Delete category"
        description={`${pendingDelete?.name ?? "This category"} has no products assigned, so it can be removed from the admin copy.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) deleteCategory(pendingDelete.id);
          setPendingDelete(null);
        }}
        open={pendingDelete !== null}
        title="Delete this category?"
        tone="secondary"
      />
    </div>
  );
}

function CategoryFields({
  name,
  blurb,
  idPrefix,
  onChange,
}: {
  name: string;
  blurb: string;
  idPrefix: string;
  onChange: (next: { name: string; blurb: string }) => void;
}) {
  const [local, setLocal] = useState({ name, blurb });

  return (
    <div className="mt-5 grid gap-5">
      <Input
        id={`${idPrefix}-category-name`}
        label="Name"
        onChange={(event) => setLocal((current) => ({ ...current, name: event.target.value }))}
        required
        value={local.name}
      />
      <Textarea
        id={`${idPrefix}-category-blurb`}
        label="Introduction text"
        onChange={(event) => setLocal((current) => ({ ...current, blurb: event.target.value }))}
        value={local.blurb}
      />
      <div>
        <Button onClick={() => onChange(local)} variant="secondary">
          Save changes
        </Button>
      </div>
    </div>
  );
}
