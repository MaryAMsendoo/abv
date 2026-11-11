"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import {
  createRealCategory,
  listRealCategories,
  listRealProducts,
  updateRealCategory,
  uploadProductImage,
  type RealAdminProduct,
  type RealCategory,
} from "@/services/catalogApi";

import { useNoticeToast } from "@/components/ui/Toast";
type CategoryDraft = { name: string; slug: string; description: string; imageUrl: string | null; sizeGuide: string };

const EMPTY_DRAFT: CategoryDraft = { name: "", slug: "", description: "", imageUrl: null, sizeGuide: "" };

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
  const [draft, setDraft] = useState<CategoryDraft>(EMPTY_DRAFT);
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();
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
    setFormError("");
    setNotice("");
    if (!draft.name.trim() || !draft.slug.trim()) {
      setFormError("Enter a name and a web address.");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateRealCategory(editingId, {
          name: draft.name.trim(),
          slug: draft.slug.trim(),
          description: draft.description.trim(),
          imageUrl: draft.imageUrl,
          sizeGuide: draft.sizeGuide.trim(),
        });
        setCategories((current) => current.map((category) =>
          category.id === editingId ? updated : category,
        ));
        setNotice(`${updated.name} was saved.`);
      } else {
        const created = await createRealCategory({
          name: draft.name.trim(),
          slug: draft.slug.trim(),
          description: draft.description.trim(),
          isVisible: false,
          imageUrl: draft.imageUrl,
          sizeGuide: draft.sizeGuide.trim(),
        });
        setCategories((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        setNotice(`${created.name} was added. It's hidden from the shop until you click Show.`);
      }
      setDraft(EMPTY_DRAFT);
      setEditingId(null);
      setSlugTouched(false);
      setFormOpen(false);
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "The category couldn't be saved. Try again.",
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

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    setFormError("");
    setUploading(true);
    try {
      const url = await uploadProductImage(file);
      setDraft((current) => ({ ...current, imageUrl: url }));
    } catch (requestError) {
      setFormError(
        requestError instanceof Error ? requestError.message : "The photo couldn't be uploaded. Try again.",
      );
    } finally {
      setUploading(false);
      if (photoInput.current) photoInput.current.value = "";
    }
  }

  function startAdding() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setSlugTouched(false);
    setFormError("");
    setFormOpen(true);
  }

  function startEditing(category: RealCategory) {
    setFormError("");
    setFormOpen(true);
    setEditingId(category.id);
    setDraft({
      name: category.name,
      slug: category.slug ?? "",
      description: category.description ?? "",
      imageUrl: category.imageUrl ?? null,
      sizeGuide: category.sizeGuide ?? "",
    });
    setSlugTouched(true);
  }

  function cancelEdit() {
    setFormOpen(false);
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setSlugTouched(false);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Products"
        title="Categories"
        description="Groups that help customers find products. Hide a category to take it off the shop."
        action={<Button onClick={startAdding}>Add category</Button>}
      />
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
          description="Categories didn't load. Try again in a moment."
          title="Something went wrong"
        />
      ) : categories.length === 0 ? (
        <EmptyState
          action={<Button onClick={startAdding}>Add category</Button>}
          description="Add a category before you add products."
          title="No categories yet"
        />
      ) : (
        <DataTable
          caption="Categories and how many products each has"
          columns={[
            {
              id: "category",
              header: "Category",
              render: (category) => (
                <div className="flex items-center gap-3">
                  <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface text-[0.625rem] text-muted">
                    {category.imageUrl ? (
                      <Image alt="" className="object-cover" fill sizes="44px" src={category.imageUrl} unoptimized />
                    ) : (
                      "No photo"
                    )}
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{category.name}</p>
                    <p className="text-xs text-muted">/{category.slug}</p>
                  </div>
                </div>
              ),
            },
            { id: "description", header: "Description", cellClass: "max-w-[24rem] text-muted", render: (category) => category.description || "—" },
            { id: "products", header: "Products", cellClass: "tabular-nums", render: (category) => productsInCategory(category.id) },
            {
              id: "visibility",
              header: "On the shop",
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

      <Modal
        description={editingId ? undefined : "New categories stay hidden from the shop until you click Show."}
        onClose={cancelEdit}
        open={formOpen}
        size="md"
        title={editingId ? "Edit category" : "Add a category"}
      >
        <form className="grid gap-5" onSubmit={(event) => void submitCategory(event)}>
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
            placeholder="e.g. Handbags"
            required
            value={draft.name}
          />
          <div className="grid gap-1">
            <Input
              id="category-slug"
              label="Web address"
              maxLength={160}
              onChange={(event) => {
                setSlugTouched(true);
                setDraft((current) => ({ ...current, slug: toSlug(event.target.value) }));
              }}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              required
              value={draft.slug}
            />
            <p className="text-xs text-muted">
              The category page will be attractionsbyvera.com/categories/{draft.slug || "…"}
            </p>
          </div>
          <Textarea
            id="category-description"
            label="Description (optional)"
            maxLength={2000}
            onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
            placeholder="A line shown at the top of the category page"
            value={draft.description}
          />
          <div className="grid gap-1">
            <Textarea
              id="category-size-guide"
              label="Size guide (optional)"
              maxLength={4000}
              onChange={(event) => setDraft((current) => ({ ...current, sizeGuide: event.target.value }))}
              placeholder={"e.g.\nUK 5 = EU 38 = 24 cm\nUK 6 = EU 39 = 25 cm"}
              rows={5}
              value={draft.sizeGuide}
            />
            <p className="text-xs text-muted">
              Products in this category show a &ldquo;Size guide&rdquo; link next to their sizes. Write one size per line.
            </p>
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-medium text-foreground">Cover photo (optional)</p>
            <div className="flex items-center gap-4">
              <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface text-center text-xs text-muted">
                {draft.imageUrl ? (
                  <Image alt="" className="object-cover" fill sizes="80px" src={draft.imageUrl} unoptimized />
                ) : (
                  "No photo"
                )}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={uploading || saving}
                  onClick={() => photoInput.current?.click()}
                  type="button"
                  variant="outline"
                >
                  {uploading ? "Uploading…" : draft.imageUrl ? "Change photo" : "Upload photo"}
                </Button>
                {draft.imageUrl && (
                  <Button
                    disabled={uploading || saving}
                    onClick={() => setDraft((current) => ({ ...current, imageUrl: null }))}
                    type="button"
                    variant="outline"
                  >
                    Remove
                  </Button>
                )}
              </div>
              <input
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                id="category-photo"
                onChange={(event) => void choosePhoto(event.target.files?.[0])}
                ref={photoInput}
                tabIndex={-1}
                type="file"
              />
            </div>
            <p className="text-xs text-muted">
              Shown in a circle on the shop&apos;s Categories page. Without one, the newest product&apos;s photo is used.
            </p>
          </div>
          {formError && <p className="text-sm text-danger" role="alert">{formError}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <Button disabled={saving} onClick={cancelEdit} type="button" variant="outline">Cancel</Button>
            <Button disabled={saving || uploading} type="submit">
              {saving ? "Saving…" : editingId ? "Save changes" : "Add category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
