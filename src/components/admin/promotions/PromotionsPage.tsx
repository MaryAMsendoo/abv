"use client";

import { Modal } from "@/components/admin/ui/Modal";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import Image from "next/image";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatDateTime } from "@/data/admin/format";
import { listRealCategories, type RealCategory } from "@/services/catalogApi";
import { useProductSearch } from "@/components/admin/products/useProductSearch";
import { fetchCoupons, type StaffCoupon } from "@/services/couponsApi";
import {
  createPromotion,
  deletePromotion,
  fetchPromotions,
  updatePromotion,
  uploadPromotionImage,
  type Placement,
  type PromotionInput,
  type StaffPromotion,
} from "@/services/promotionsApi";

import { useNoticeToast } from "@/components/ui/Toast";
const PLACEMENT_LABEL: Record<Placement, string> = {
  hero: "Hero (top of homepage)",
  wide: "Full-width banner",
  tile: "Promotion tile",
};

type LinkKind = "shop" | "category" | "product";

function parseLink(path: string): { kind: LinkKind; target: string } {
  if (path.startsWith("/categories/")) return { kind: "category", target: path.slice("/categories/".length) };
  if (path.startsWith("/products/")) return { kind: "product", target: path.slice("/products/".length) };
  return { kind: "shop", target: "" };
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

type EditorProps = {
  existing: StaffPromotion | null;
  categories: RealCategory[];
  coupons: StaffCoupon[];
  busy: boolean;
  error: string;
  onSave: (input: PromotionInput) => void;
  onCancel: () => void;
};

function PromotionEditor({ existing, categories, coupons, busy, error, onSave, onCancel }: EditorProps) {
  const link = parseLink(existing?.linkPath ?? "/shop");
  const [placement, setPlacement] = useState<Placement>(existing?.placement ?? "tile");
  const [title, setTitle] = useState(existing?.title ?? "");
  const [subtitle, setSubtitle] = useState(existing?.subtitle ?? "");
  const [eyebrow, setEyebrow] = useState(existing?.eyebrow ?? "");
  const [buttonLabel, setButtonLabel] = useState(existing?.buttonLabel ?? "Shop now");
  const [linkKind, setLinkKind] = useState<LinkKind>(link.kind);
  const [categorySlug, setCategorySlug] = useState(link.kind === "category" ? link.target : "");
  const [productSlug, setProductSlug] = useState(link.kind === "product" ? link.target : "");
  // The product is found by searching, so the whole catalogue never loads.
  const [productName, setProductName] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const productResults = useProductSearch(productSearch, "published", 8);
  const [image, setImage] = useState<{ id: string; url: string } | null>(
    existing ? { id: existing.imageMediaId, url: existing.imageUrl } : null,
  );
  const [uploading, setUploading] = useState(false);
  const [couponId, setCouponId] = useState(existing?.couponId ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(existing?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(existing?.endsAt ?? null));
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState(String(existing?.sortOrder ?? 0));
  const [formError, setFormError] = useState("");

  async function pickImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      setImage(await uploadPromotionImage(file));
    } catch (uploadError) {
      setFormError(uploadError instanceof Error ? uploadError.message : "The photo didn't upload. Try again.");
    } finally {
      setUploading(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    if (!image) {
      setFormError("Upload a photo first.");
      return;
    }
    const linkPath =
      linkKind === "category" ? `/categories/${categorySlug}` : linkKind === "product" ? `/products/${productSlug}` : "/shop";
    if ((linkKind === "category" && !categorySlug) || (linkKind === "product" && !productSlug)) {
      setFormError("Choose where the promotion leads.");
      return;
    }
    onSave({
      placement,
      title: title.trim(),
      subtitle: subtitle.trim(),
      eyebrow: eyebrow.trim(),
      buttonLabel: buttonLabel.trim() || "Shop now",
      linkPath,
      imageMediaId: image.id,
      couponId: couponId || null,
      startsAt: startsAt ? new Date(startsAt).toISOString() : null,
      endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      isActive,
      sortOrder: Math.max(0, Number(sortOrder) || 0),
    });
  }

  const shown = formError || error;

  return (
    <div>
      <form className="grid gap-6" onSubmit={submit}>
        <p className="text-sm text-muted">
          Use a wide photo (at least 1600 pixels across) with the subject on the right, so the words stay easy to read.
        </p>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select id="promotion-placement" label="Where on the homepage" onChange={(event) => setPlacement(event.target.value as Placement)} value={placement}>
              <option value="hero">{PLACEMENT_LABEL.hero}</option>
              <option value="tile">{PLACEMENT_LABEL.tile}</option>
              <option value="wide">{PLACEMENT_LABEL.wide}</option>
            </Select>
            <Input id="promotion-eyebrow" label="Small label above (optional)" maxLength={30} onChange={(event) => setEyebrow(event.target.value)} placeholder="e.g. New season" value={eyebrow} />
            <Input id="promotion-title" label="Title" maxLength={60} onChange={(event) => setTitle(event.target.value)} required value={title} />
            <Input id="promotion-button" label="Button text" maxLength={24} onChange={(event) => setButtonLabel(event.target.value)} value={buttonLabel} />
            <div className="sm:col-span-2">
              <Input id="promotion-subtitle" label="One line under the title (optional)" maxLength={160} onChange={(event) => setSubtitle(event.target.value)} value={subtitle} />
            </div>
          </div>
          <div className="grid content-start gap-2">
            <span className="text-sm font-medium text-foreground">Photo</span>
            <div className="relative aspect-[16/9] overflow-hidden rounded-md border border-border bg-surface">
              {image ? (
                <Image alt="Promotion photo" className="object-cover" fill sizes="16rem" src={image.url} unoptimized />
              ) : (
                <span className="grid h-full place-items-center text-xs text-muted">No photo yet</span>
              )}
            </div>
            <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-border px-3 text-sm font-semibold text-foreground hover:border-brand-copper">
              {uploading ? "Uploading…" : image ? "Replace photo" : "Upload photo"}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={uploading}
                id="promotion-photo"
                onChange={(event) => void pickImage(event.target.files?.[0])}
                type="file"
              />
            </label>
          </div>
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold text-foreground">Leads to</legend>
          <Select id="promotion-link-kind" label="Page" onChange={(event) => setLinkKind(event.target.value as LinkKind)} value={linkKind}>
            <option value="shop">The whole shop</option>
            <option value="category">A category</option>
            <option value="product">A product</option>
          </Select>
          {linkKind === "category" && (
            <Select id="promotion-category" label="Category" onChange={(event) => setCategorySlug(event.target.value)} value={categorySlug}>
              <option value="">Choose a category</option>
              {categories.filter((category) => category.slug).map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </Select>
          )}
          {linkKind === "product" && (
            <div className="grid gap-2">
              {productSlug ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-subtle p-3 text-sm">
                  <span>
                    <span className="block text-xs text-muted">Product</span>
                    <span className="font-semibold text-foreground">{productName || `/products/${productSlug}`}</span>
                  </span>
                  <button
                    className="font-semibold text-brand-copper underline"
                    onClick={() => {
                      setProductSlug("");
                      setProductName("");
                    }}
                    type="button"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <>
                  <Input
                    id="promotion-product-search"
                    label="Product"
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="Search published products by name"
                    value={productSearch}
                  />
                  <ul className="grid max-h-48 gap-0.5 overflow-y-auto rounded-md border border-border p-1 text-sm">
                    {productResults.results.map((product) => (
                      <li key={product.id}>
                        <button
                          className="flex w-full flex-wrap justify-between gap-2 rounded px-2 py-2 text-left hover:bg-surface"
                          onClick={() => {
                            setProductSlug(product.slug);
                            setProductName(product.name);
                            setProductSearch("");
                          }}
                          type="button"
                        >
                          <span className="font-medium text-foreground">{product.name}</span>
                          <span className="text-xs text-muted">{product.categoryName}</span>
                        </button>
                      </li>
                    ))}
                    {productResults.results.length === 0 && (
                      <li className="px-2 py-2 text-muted">{productResults.loading ? "Searching…" : "No published products match."}</li>
                    )}
                  </ul>
                </>
              )}
            </div>
          )}
          <Select id="promotion-coupon" label="Mention a coupon (optional)" onChange={(event) => setCouponId(event.target.value)} value={couponId}>
            <option value="">No coupon</option>
            {coupons.map((coupon) => (
              <option key={coupon.id} value={coupon.id}>
                {coupon.code}
              </option>
            ))}
          </Select>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold text-foreground">When</legend>
          <Input id="promotion-starts" label="Starts (empty: now)" onChange={(event) => setStartsAt(event.target.value)} type="datetime-local" value={startsAt} />
          <Input id="promotion-ends" label="Ends (empty: no end)" onChange={(event) => setEndsAt(event.target.value)} type="datetime-local" value={endsAt} />
          <div className="grid gap-1">
            <Input id="promotion-order" label="Order (lower shows first)" onChange={(event) => setSortOrder(event.target.value)} type="number" value={sortOrder} />
            {placement === "hero" && (
              <p className="text-xs leading-5 text-muted">
                Hero slides take turns at the top of the homepage (up to 6, by order). Photos of a single product on a
                plain or see-through background look best. With no hero switched on, the default hero shows.
              </p>
            )}
            {placement === "tile" && (
              <p className="text-xs leading-5 text-muted">
                On computers the first 4 tiles show as a grid: the 1st large on the left, the 2nd wide at the top right, the
                3rd and 4th small below it. Phones show every tile as a slideshow.
              </p>
            )}
          </div>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm text-foreground sm:col-span-3">
            <input checked={isActive} id="promotion-active" onChange={(event) => setIsActive(event.target.checked)} type="checkbox" />
            Show on the homepage
          </label>
        </fieldset>

        {shown && <p className="text-sm text-danger" role="alert">{shown}</p>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy || uploading || !title.trim()} type="submit">
            {busy ? "Saving…" : existing ? "Save changes" : "Create promotion"}
          </Button>
          <Button onClick={onCancel} type="button" variant="outline">
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export function PromotionsPage() {
  const confirm = useConfirm();
  const [promotions, setPromotions] = useState<StaffPromotion[] | null>(null);
  const [categories, setCategories] = useState<RealCategory[]>([]);
  const [coupons, setCoupons] = useState<StaffCoupon[]>([]);
  const [editing, setEditing] = useState<StaffPromotion | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useNoticeToast();
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    try {
      setPromotions(await fetchPromotions());
    } catch (fetchError) {
      setLoadError(fetchError instanceof Error ? fetchError.message : "Could not load promotions.");
    }
  }, []);

  useEffect(() => {
    void load();
    listRealCategories().then(setCategories).catch(() => setCategories([]));
    // Only staff who can manage coupons can list them; others just don't get the option.
    fetchCoupons().then(setCoupons).catch(() => setCoupons([]));
  }, [load]);

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      setEditing(null);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={editing === null ? <Button onClick={() => setEditing("new")}>New promotion</Button> : undefined}
        description="Banners and photo tiles on the homepage."
        eyebrow="Marketing"
        title="Promotions"
      />

      {notice && <p className="rounded-md border border-success/30 bg-success/5 p-3 text-sm text-foreground" role="status">{notice}</p>}

      <Modal
        onClose={() => setEditing(null)}
        open={editing !== null}
        size="xl"
        title={editing === null || editing === "new" ? "New promotion" : "Edit promotion"}
      >
        {editing !== null && (
        <PromotionEditor
          busy={busy}
          categories={categories}
          coupons={coupons}
          error={error}
          existing={editing === "new" ? null : editing}
          key={editing === "new" ? "new" : editing.id}
          onCancel={() => setEditing(null)}
          onSave={(input) => {
            const current = editing;
            void run(
              () => (current !== "new" && current ? updatePromotion(current.id, input) : createPromotion(input)),
              current !== "new" && current ? "Promotion saved." : "Promotion created.",
            );
          }}
        />
        )}
      </Modal>

      {loadError ? (
        <EmptyState description={loadError} title="Promotions didn't load" />
      ) : !promotions ? (
        <p className="text-sm text-muted" role="status">Loading promotions…</p>
      ) : promotions.length === 0 ? (
        <EmptyState description="Add a photo banner that links to your products." title="No promotions yet" />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {promotions.map((promotion) => (
            <li className="overflow-hidden rounded-lg border border-border bg-white" key={promotion.id}>
              <div className="relative aspect-[16/7] bg-surface">
                <Image alt="" className="object-cover" fill sizes="(max-width: 767px) 100vw, 50vw" src={promotion.imageUrl} unoptimized />
              </div>
              <div className="grid gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={promotion.live ? "success" : "neutral"}>{promotion.live ? "Live" : promotion.isActive ? "Not in its dates" : "Off"}</Badge>
                  <span className="text-xs text-muted">{PLACEMENT_LABEL[promotion.placement]} · order {promotion.sortOrder}</span>
                </div>
                <p className="font-semibold text-foreground">{promotion.title}</p>
                <p className="text-xs text-muted">
                  Leads to {promotion.linkPath}
                  {promotion.couponCode ? ` · mentions ${promotion.couponCode}` : ""}
                  {promotion.endsAt ? ` · ends ${formatDateTime(promotion.endsAt)}` : ""}
                </p>
                <div className="mt-1 flex gap-2">
                  <Button disabled={busy} onClick={() => setEditing(promotion)} variant="outline">
                    Edit
                  </Button>
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void confirm({
                        title: `Delete "${promotion.title}"?`,
                        description: "It comes off the homepage straight away. This can't be undone.",
                        confirmLabel: "Delete promotion",
                      }).then((yes) => {
                        if (yes) void run(() => deletePromotion(promotion.id), "Promotion deleted.");
                      })
                    }
                    variant="outline"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && editing === null && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
