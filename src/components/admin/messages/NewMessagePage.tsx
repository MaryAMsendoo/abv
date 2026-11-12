"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { useStepUp } from "@/components/admin/security/StepUpProvider";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { usePublicSettings } from "@/lib/public-settings";
import { fetchAdminCustomers, type AdminCustomerSummary } from "@/services/adminCustomersApi";
import {
  previewMessageAudience,
  sendMessage,
  sendTestMessage,
  type Audience,
  type AudiencePreview,
  type MessageDraft,
  type MessageKind,
} from "@/services/messagesApi";
import { fetchStoreCategories, type PublicCategory } from "@/services/storefrontApi";

type AudienceType = Audience["type"];

const AUDIENCES: Array<{ type: AudienceType; label: string }> = [
  { type: "all", label: "All customers" },
  { type: "one", label: "One customer" },
  { type: "top_spenders", label: "Top customers by money spent" },
  { type: "top_orders", label: "Top customers by number of orders" },
  { type: "recent_buyers", label: "Recent buyers" },
  { type: "inactive", label: "Customers who haven't ordered in a while" },
  { type: "category_buyers", label: "Buyers from a category" },
  { type: "waiting_stock", label: "Customers waiting for something back in stock" },
];

const BUTTON_PAGES = [
  { path: "/shop", label: "The shop" },
  { path: "/shop?sort=newest", label: "New arrivals" },
  { path: "/categories", label: "All categories" },
];

/** Write a message, choose who gets it, see what they'll see, test it, send it. */
export function NewMessagePage() {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const stepUp = useStepUp();
  const storeName = usePublicSettings().store_name;

  const [kind, setKind] = useState<MessageKind>("marketing");
  const [audienceType, setAudienceType] = useState<AudienceType>("all");
  const [limit, setLimit] = useState<10 | 50 | 100>(50);
  const [recentDays, setRecentDays] = useState<30 | 60 | 90>(30);
  const [inactiveDays, setInactiveDays] = useState<90 | 180 | 365>(90);
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [customer, setCustomer] = useState<AdminCustomerSummary | null>(null);
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<AdminCustomerSummary[]>([]);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [withButton, setWithButton] = useState(true);
  const [buttonLabel, setButtonLabel] = useState("Shop now");
  const [buttonPath, setButtonPath] = useState("/shop");

  const [preview, setPreview] = useState<AudiencePreview | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [busy, setBusy] = useState<"" | "test" | "send">("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStoreCategories()
      .then((list) => {
        setCategories(list);
        setCategoryId((current) => current || list[0]?.id || "");
      })
      .catch(() => {});
  }, []);

  // Finding one customer by name or email.
  useEffect(() => {
    if (audienceType !== "one" || search.trim().length < 2) {
      setMatches([]);
      return;
    }
    const timer = window.setTimeout(() => {
      fetchAdminCustomers({ search: search.trim(), page: 1, limit: 6 })
        .then((result) => setMatches(result.customers))
        .catch(() => setMatches([]));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [audienceType, search]);

  const audience = useMemo<Audience | null>(() => {
    switch (audienceType) {
      case "all":
        return { type: "all" };
      case "one":
        return customer ? { type: "one", userId: customer.id } : null;
      case "top_spenders":
        return { type: "top_spenders", limit };
      case "top_orders":
        return { type: "top_orders", limit };
      case "recent_buyers":
        return { type: "recent_buyers", days: recentDays };
      case "inactive":
        return { type: "inactive", days: inactiveDays };
      case "category_buyers":
        return categoryId ? { type: "category_buyers", categoryId } : null;
      case "waiting_stock":
        return { type: "waiting_stock" };
    }
  }, [audienceType, customer, limit, recentDays, inactiveDays, categoryId]);

  // Who it reaches, refreshed as the choice changes.
  const audienceKey = JSON.stringify([kind, audience]);
  useEffect(() => {
    if (!audience) {
      setPreview(null);
      return;
    }
    let active = true;
    setPreviewError("");
    previewMessageAudience(kind, audience)
      .then((result) => {
        if (active) setPreview(result);
      })
      .catch((previewFailure: unknown) => {
        if (active) setPreviewError(previewFailure instanceof Error ? previewFailure.message : "Couldn't count the customers.");
      });
    return () => {
      active = false;
    };
    // audienceKey stands for kind + audience.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audienceKey]);

  function draft(): MessageDraft | null {
    setError("");
    if (!audience) {
      setError(audienceType === "one" ? "Choose the customer." : "Choose a category.");
      return null;
    }
    if (subject.trim().length < 3) {
      setError("Write a subject of at least 3 characters.");
      return null;
    }
    if (body.trim().length < 10) {
      setError("Write a message of at least 10 characters.");
      return null;
    }
    if (withButton && (buttonLabel.trim().length < 2 || !buttonPath.startsWith("/"))) {
      setError("Give the button a label and a page of the shop starting with /, or switch the button off.");
      return null;
    }
    return {
      kind,
      subject: subject.trim(),
      body: body.trim(),
      ...(withButton ? { buttonLabel: buttonLabel.trim(), buttonPath: buttonPath.trim() } : {}),
      audience,
    };
  }

  async function test() {
    const message = draft();
    if (!message) return;
    setBusy("test");
    try {
      const to = await sendTestMessage(message);
      toast(`Test sent to ${to}. It arrives in a minute or two.`);
    } catch (testError) {
      setError(testError instanceof Error ? testError.message : "The test wasn't sent.");
    } finally {
      setBusy("");
    }
  }

  async function send() {
    const message = draft();
    if (!message || !preview) return;
    const yes = await confirm({
      title: `Send to ${preview.count} ${preview.count === 1 ? "customer" : "customers"}?`,
      description: `"${message.subject}" goes to ${preview.label.toLowerCase()}. ${
        preview.days <= 1 ? "Everyone gets it today." : `On your daily limit this takes about ${preview.days} days.`
      } Sent emails can't be taken back.`,
      confirmLabel: "Send message",
      cancelLabel: "Keep editing",
    });
    if (!yes) return;
    setBusy("send");
    try {
      const created = await stepUp(() => sendMessage(message));
      toast(`Sending to ${created.recipientCount} ${created.recipientCount === 1 ? "customer" : "customers"}`);
      router.push(`/admin/messages/${created.id}`);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "The message wasn't sent.");
      setBusy("");
    }
  }

  const paragraphs = body.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ButtonLink href="/admin/messages" variant="outline">Back to messages</ButtonLink>}
        description="Write it, choose who gets it, send yourself a test, then send."
        eyebrow="Marketing"
        title="New message"
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="grid gap-6">
          <Card>
            <h2 className="text-lg font-semibold text-foreground">1. What kind of message</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["marketing", "Offers & news", "Sales, new arrivals, coupons. Only customers who said yes get it, with an unsubscribe link."],
                  ["service", "Service notice", "Something customers need to know, e.g. delivery delays. Can go to anyone; never use it for offers."],
                ] as const
              ).map(([value, title, text]) => (
                <label
                  className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${
                    kind === value ? "border-brand-copper bg-brand-copper/5" : "border-border hover:border-brand-copper/50"
                  }`}
                  key={value}
                >
                  <input
                    checked={kind === value}
                    className="mt-1 size-4 accent-[var(--brand-copper)]"
                    id={`message-kind-${value}`}
                    name="message-kind"
                    onChange={() => setKind(value)}
                    type="radio"
                  />
                  <span>
                    <span className="block font-semibold text-foreground">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted">{text}</span>
                  </span>
                </label>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-foreground">2. Who gets it</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select
                id="message-audience"
                label="Customers"
                onChange={(event) => {
                  setAudienceType(event.target.value as AudienceType);
                  setPreview(null);
                }}
                value={audienceType}
              >
                {AUDIENCES.map((option) => (
                  <option key={option.type} value={option.type}>
                    {option.label}
                  </option>
                ))}
              </Select>

              {(audienceType === "top_spenders" || audienceType === "top_orders") && (
                <Select id="message-limit" label="How many" onChange={(event) => setLimit(Number(event.target.value) as 10 | 50 | 100)} value={limit}>
                  <option value={10}>Top 10</option>
                  <option value={50}>Top 50</option>
                  <option value={100}>Top 100</option>
                </Select>
              )}
              {audienceType === "recent_buyers" && (
                <Select id="message-recent" label="Ordered in the last" onChange={(event) => setRecentDays(Number(event.target.value) as 30 | 60 | 90)} value={recentDays}>
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                  <option value={90}>90 days</option>
                </Select>
              )}
              {audienceType === "inactive" && (
                <Select id="message-inactive" label="No order for" onChange={(event) => setInactiveDays(Number(event.target.value) as 90 | 180 | 365)} value={inactiveDays}>
                  <option value={90}>90 days</option>
                  <option value={180}>6 months</option>
                  <option value={365}>A year</option>
                </Select>
              )}
              {audienceType === "category_buyers" && (
                <Select id="message-category" label="Category" onChange={(event) => setCategoryId(event.target.value)} value={categoryId}>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              )}
              {audienceType === "one" && (
                <div className="sm:col-span-2">
                  {customer ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-subtle p-3 text-sm">
                      <span>
                        <span className="font-semibold text-foreground">{customer.fullName}</span>{" "}
                        <span className="text-muted">{customer.email}</span>
                      </span>
                      <button className="font-semibold text-brand-copper underline" onClick={() => setCustomer(null)} type="button">
                        Change
                      </button>
                    </div>
                  ) : (
                    <>
                      <Input
                        id="message-customer-search"
                        label="Find the customer"
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Name or email"
                        value={search}
                      />
                      {matches.length > 0 && (
                        <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-white">
                          {matches.map((match) => (
                            <li key={match.id}>
                              <button
                                className="flex w-full flex-wrap justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-surface"
                                onClick={() => {
                                  setCustomer(match);
                                  setSearch("");
                                }}
                                type="button"
                              >
                                <span className="font-medium text-foreground">{match.fullName}</span>
                                <span className="text-muted">{match.email}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 rounded-md border border-border bg-surface-subtle p-4 text-sm" role="status">
              {previewError ? (
                <p className="text-danger">{previewError}</p>
              ) : !audience ? (
                <p className="text-muted">{audienceType === "one" ? "Choose the customer to continue." : "Choose a category."}</p>
              ) : !preview ? (
                <p className="text-muted">Counting customers…</p>
              ) : (
                <>
                  <p className="font-semibold text-foreground">
                    {preview.count} {preview.count === 1 ? "customer" : "customers"}
                    <span className="font-normal text-muted"> · {preview.label}</span>
                  </p>
                  {preview.note && <p className="mt-1 text-amber-800">{preview.note}</p>}
                  {preview.count > 0 && (
                    <p className="mt-1 text-muted">
                      {preview.sample.map((row) => row.name).join(", ")}
                      {preview.count > preview.sample.length ? ` and ${preview.count - preview.sample.length} more` : ""}
                    </p>
                  )}
                  {preview.count > 0 && (
                    <p className="mt-2 text-muted">
                      {preview.dailyLimit === 0
                        ? "Sending is paused (offer emails per day is 0 in Settings → Features)."
                        : preview.days <= 1
                          ? "Everyone gets it today."
                          : `About ${preview.days} days to reach everyone: ${preview.dailyLimit} a day${
                              preview.waitingAhead ? `, after ${preview.waitingAhead} still waiting from earlier messages` : ""
                            }. Order emails always go first.`}
                    </p>
                  )}
                  {kind === "marketing" && preview.count === 0 && !preview.note && (
                    <p className="mt-1 text-muted">No one in this group has asked for offers yet.</p>
                  )}
                </>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-foreground">3. The message</h2>
            <div className="mt-4 grid gap-4">
              <Input
                id="message-subject"
                label="Subject"
                maxLength={150}
                onChange={(event) => setSubject(event.target.value)}
                placeholder={kind === "marketing" ? "e.g. New bags just landed" : "e.g. Deliveries are a day late this week"}
                value={subject}
              />
              <Textarea
                id="message-body"
                label="Message (leave an empty line between paragraphs)"
                maxLength={5000}
                onChange={(event) => setBody(event.target.value)}
                rows={8}
                value={body}
              />
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  checked={withButton}
                  className="size-4 accent-[var(--brand-copper)]"
                  id="message-with-button"
                  onChange={(event) => setWithButton(event.target.checked)}
                  type="checkbox"
                />
                Add a button to a page of the shop
              </label>
              {withButton && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    id="message-button-label"
                    label="Button text"
                    maxLength={40}
                    onChange={(event) => setButtonLabel(event.target.value)}
                    value={buttonLabel}
                  />
                  <div>
                    <Input
                      id="message-button-path"
                      label="Page (starts with /)"
                      maxLength={300}
                      onChange={(event) => setButtonPath(event.target.value)}
                      value={buttonPath}
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[...BUTTON_PAGES, ...categories.slice(0, 4).map((category) => ({ path: `/categories/${category.slug}`, label: category.name }))].map(
                        (page) => (
                          <button
                            className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground hover:border-brand-copper"
                            key={page.path}
                            onClick={() => setButtonPath(page.path)}
                            type="button"
                          >
                            {page.label}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {error && (
            <p className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button disabled={busy !== ""} onClick={() => void test()} variant="outline">
              {busy === "test" ? "Sending test…" : "Send a test to me"}
            </Button>
            <Button disabled={busy !== "" || !preview || preview.count === 0} onClick={() => void send()}>
              {busy === "send"
                ? "Sending…"
                : preview && preview.count > 0
                  ? `Send to ${preview.count} ${preview.count === 1 ? "customer" : "customers"}`
                  : "Send"}
            </Button>
          </div>
        </div>

        <aside aria-label="Email preview" className="xl:sticky xl:top-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">What customers see</h2>
            <Badge tone={kind === "marketing" ? "brand" : "neutral"}>{kind === "marketing" ? "Offers & news" : "Service notice"}</Badge>
          </div>
          <div className="mt-3 overflow-hidden rounded-lg border border-border bg-[#f4f3f2] p-3 text-[#29292b]">
            <div className="rounded-md bg-white">
              <p className="border-b-[3px] border-[#b85c28] px-5 py-4 text-base font-bold">{storeName}</p>
              <div className="grid gap-3 px-5 py-5 text-sm leading-6">
                <p className="text-lg font-bold leading-snug">{subject || "Your subject"}</p>
                <p>Hi {preview?.sample[0]?.name.split(" ")[0] ?? "Ada"},</p>
                {(paragraphs.length ? paragraphs : ["Your message appears here."]).map((part, index) => (
                  <p className="whitespace-pre-line" key={index}>
                    {part}
                  </p>
                ))}
                {withButton && buttonLabel.trim() && (
                  <p className="pt-1">
                    <span className="inline-block rounded bg-[#b85c28] px-4 py-2.5 font-bold text-white">{buttonLabel}</span>
                  </p>
                )}
                <p className="pt-3 text-xs text-[#6f6a66]">
                  {kind === "marketing" ? (
                    <>
                      You&apos;re getting this because you asked for offers and news from {storeName}.{" "}
                      <span className="underline">Unsubscribe</span>
                    </>
                  ) : (
                    `This is a service notice about your ${storeName} account or orders.`
                  )}
                </p>
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">
            Each customer sees their own first name. Replies go to your support email.
          </p>
        </aside>
      </div>
    </div>
  );
}
