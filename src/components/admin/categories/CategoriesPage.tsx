"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import {
  createRealCategory,
  listRealCategories,
  listRealProducts,
  updateRealCategory,
  type RealAdminProduct,
  type RealCategory,
} from "@/services/catalogApi";

type CategoryDraft = { name: string; slug: string; description: string };

function toSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [products, setProducts] = useState<RealAdminProduct[]>([]);
  const [draft, setDraft] = useState<CategoryDraft>({ name: "", slug: "", description: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([listRealCategories(), listRealProducts()])
      .then(([categoryRows, productRows]) => {
        if (!active) return;
        setCategories(categoryRows);
        setProducts(productRows);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Categories could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  function productsInCategory(categoryId: string) {
    return products.filter((product) => product.categoryId === categoryId).length;
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!draft.name.trim() || !draft.slug.trim()) {
      setError("Enter both a category name and a valid slug.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateRealCategory(editingId, {
          name: draft.name.trim(),
          slug: draft.slug.trim(),
          description: draft.description.trim(),
        });
        setCategories((current) => current.map((category) =>
          category.id === editingId ? updated : category,
        ));
        setNotice(`${updated.name} was updated.`);
      } else {
        const created = await createRealCategory({
          name: draft.name.trim(),
          slug: draft.slug.trim(),
          description: draft.description.trim(),
          isVisible: false,
        });
        setCategories((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        setNotice(`${created.name} was created hidden. You can assign products before showing it.`);
      }
      setDraft({ name: "", slug: "", description: "" });
      setEditingId(null);
      setSlugTouched(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The category could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeVisibility(category: RealCategory) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateRealCategory(category.id, {
        isVisible: !category.isVisible,
      });
      setCategories((current) => current.map((entry) => entry.id === category.id ? updated : entry));
      setNotice(`${category.name} is now ${updated.isVisible ? "shown" : "hidden"} on the storefront.`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Category visibility could not be updated.",
      );
    } finally {
      setSaving(false);
    }
  }

  function startEditing(category: RealCategory) {
    setEditingId(category.id);
    setDraft({
      name: category.name,
      slug: category.slug ?? "",
      description: category.description ?? "",
    });
    setSlugTouched(true);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft({ name: "", slug: "", description: "" });
    setSlugTouched(false);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Categories"
        description="Manage the live product categories shared with the storefront."
      />
      <DataNotice>
        Category names, descriptions, slugs, and visibility are saved to the backend. Categories
        cannot be deleted while products may refer to them; hide a category to remove it from shop navigation.
      </DataNotice>
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button onClick={() => setRetry((current) => current + 1)} variant="outline">Retry</Button>
        </div>
      )}
      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-success" role="status">{notice}</p>}

      {loading ? (
        <p aria-live="polite" className="py-12 text-center text-sm text-muted">Loading categories…</p>
      ) : error && categories.length === 0 ? (
        <EmptyState
          action={<Button onClick={() => { setError(""); setLoading(true); setRetry((current) => current + 1); }} variant="outline">Retry</Button>}
          description="The catalog API did not return categories. Try again when the service is available."
          title="Categories unavailable"
        />
      ) : categories.length === 0 ? (
        <EmptyState description="Add a category before creating products." title="No categories yet" />
      ) : (
        <DataTable
          caption="Production catalog categories and assigned products"
          columns={[
            {
              id: "category",
              header: "Category",
              render: (category) => (
                <div>
                  <p className="font-semibold text-foreground">{category.name}</p>
                  <p className="text-xs text-muted">/{category.slug}</p>
                </div>
              ),
            },
            { id: "description", header: "Introduction", cellClass: "max-w-[24rem] text-muted", render: (category) => category.description || "—" },
            { id: "products", header: "Products", cellClass: "tabular-nums", render: (category) => productsInCategory(category.id) },
            {
              id: "visibility",
              header: "Visibility",
              render: (category) => <Badge tone={category.isVisible ? "success" : "neutral"}>{category.isVisible ? "Shown" : "Hidden"}</Badge>,
            },
            {
              id: "actions",
              header: "Actions",
              headerClass: "text-right",
              cellClass: "text-right",
              render: (category) => (
                <div className="inline-flex flex-wrap justify-end gap-2">
                  <Button disabled={saving} onClick={() => void changeVisibility(category)} variant="outline">
                    {category.isVisible ? "Hide" : "Show"}
                  </Button>
                  <Button disabled={saving} onClick={() => startEditing(category)} variant="secondary">Edit</Button>
                </div>
              ),
            },
          ]}
          rowKey={(category) => category.id}
          rows={categories}
        />
      )}

      <Card>
        <h2 className="text-lg font-semibold text-foreground">{editingId ? "Edit category" : "Add a category"}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {editingId
            ? "Save changes to the production category record."
            : "New categories start hidden and can still be assigned to draft products. Show one when its storefront content is ready."}
        </p>
        <form className="mt-5 grid gap-5" onSubmit={(event) => void submitCategory(event)}>
          <Input
            id="category-name"
            label="Name"
            maxLength={120}
            onChange={(event) => {
              const name = event.target.value;
              setDraft((current) => ({
                ...current,
                name,
                ...(!slugTouched ? { slug: toSlug(name) } : {}),
              }));
            }}
            required
            value={draft.name}
          />
          <Input
            id="category-slug"
            label="Slug"
            maxLength={160}
            onChange={(event) => {
              setSlugTouched(true);
              setDraft((current) => ({ ...current, slug: toSlug(event.target.value) }));
            }}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
            value={draft.slug}
          />
          <Textarea
            id="category-description"
            label="Introduction text"
            maxLength={2000}
            onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
            value={draft.description}
          />
          <div className="flex flex-wrap gap-3">
            <Button disabled={saving} type="submit" variant="secondary">
              {saving ? "Saving…" : editingId ? "Save changes" : "Add category"}
            </Button>
            {editingId && <Button disabled={saving} onClick={cancelEdit} variant="outline">Cancel</Button>}
          </div>
        </form>
      </Card>
    </div>
  );
}
