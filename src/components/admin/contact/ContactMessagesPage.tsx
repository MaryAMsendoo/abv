"use client";

// Admin → Contact messages: what customers sent from the shop's Contact page.
// Opening a message marks it read; replies go out by email (or WhatsApp/call).
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { fetchContactMessages, markContactMessage, type ContactMessage } from "@/services/contactApi";

const LIMIT = 20;

function when(iso: string): string {
  return new Date(iso).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

/** "0803 123 4567" → "2348031234567" for a WhatsApp link. */
function whatsapp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
}

export function ContactMessagesPage() {
  const toast = useToast();
  const [status, setStatus] = useState<"unread" | "all">("all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ messages: ContactMessage[]; total: number; unread: number } | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  // ?status=unread (from the Dashboard) opens the unread ones.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("status") === "unread") setStatus("unread");
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await fetchContactMessages({ status, q: search, page, limit: LIMIT }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The messages didn't load.");
    }
  }, [status, search, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setRead(message: ContactMessage, read: boolean) {
    try {
      await markContactMessage(message.id, read);
      await load();
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "Couldn't update the message.", { tone: "error" });
    }
  }

  function toggle(message: ContactMessage) {
    const opening = open !== message.id;
    setOpen(opening ? message.id : null);
    // Opening an unread message marks it read (unless the list is "Unread", where it would vanish at once).
    if (opening && !message.read && status === "all") void setRead(message, true);
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        description="Messages people send from the Contact page. You also get each one by email: replying to that email answers the customer."
        eyebrow="Customers"
        title="Contact messages"
      />

      <div className="flex flex-wrap items-end gap-3">
        <div aria-label="Which messages" className="inline-flex rounded-lg border border-border bg-white p-1" role="group">
          {([
            ["all", "All"],
            ["unread", `Unread${data?.unread ? ` (${data.unread})` : ""}`],
          ] as const).map(([key, label]) => (
            <button
              aria-pressed={status === key}
              className={`min-h-9 rounded-md px-4 text-sm font-medium transition-colors ${status === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
              key={key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <label className="grid w-full gap-1 text-sm font-medium sm:w-80">
          Search
          <input
            className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
            id="contact-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, email, phone or words in the message"
            type="search"
            value={query}
          />
        </label>
      </div>

      {error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="Messages didn't load" />
      ) : !data ? (
        <div aria-busy className="h-48 animate-pulse rounded-lg bg-border/60" />
      ) : data.messages.length === 0 ? (
        <EmptyState
          description={search ? "No message matches that search." : status === "unread" ? "You've read every message." : "Messages sent from the Contact page will appear here."}
          title={status === "unread" && !search ? "All caught up" : "No messages"}
        />
      ) : (
        <ul className="grid gap-3">
          {data.messages.map((message) => {
            const expanded = open === message.id;
            const subject = message.subject ? `Re: ${message.subject}` : "Your message to us";
            return (
              <li key={message.id}>
                <Card className={`grid gap-3 ${message.read ? "" : "border-brand-copper/50"}`}>
                  <button className="grid gap-1 text-left" onClick={() => toggle(message)} type="button" aria-expanded={expanded}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={message.read ? "font-medium" : "font-semibold"}>{message.name}</span>
                      {!message.read && <Badge tone="brand">New</Badge>}
                      {message.customerId && <Badge tone="neutral">Customer account</Badge>}
                      <span className="ml-auto text-xs text-muted">{when(message.createdAt)}</span>
                    </span>
                    <span className="text-sm font-medium text-foreground">{message.subject ?? "(no subject)"}</span>
                    {!expanded && <span className="line-clamp-2 text-sm text-muted">{message.message}</span>}
                  </button>
                  {expanded && (
                    <div className="grid gap-3 border-t border-border pt-3">
                      <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.message}</p>
                      <p className="text-sm text-muted">
                        {message.email}
                        {message.phone ? ` · ${message.phone}` : ""}
                        {message.customerId && (
                          <>
                            {" · "}
                            <Link className="font-semibold text-brand-copper" href={`/admin/customers/${message.customerId}`}>
                              View customer
                            </Link>
                          </>
                        )}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          className="inline-flex min-h-10 items-center rounded-md bg-brand-copper px-4 text-sm font-semibold text-white"
                          href={`mailto:${message.email}?subject=${encodeURIComponent(subject)}`}
                        >
                          Reply by email
                        </a>
                        {message.phone && (
                          <>
                            <a
                              className="inline-flex min-h-10 items-center rounded-md border border-foreground px-4 text-sm font-semibold"
                              href={`https://wa.me/${whatsapp(message.phone)}`}
                              rel="noreferrer"
                              target="_blank"
                            >
                              WhatsApp
                            </a>
                            <a className="inline-flex min-h-10 items-center rounded-md border border-foreground px-4 text-sm font-semibold" href={`tel:${message.phone.replace(/\s/g, "")}`}>
                              Call
                            </a>
                          </>
                        )}
                        <Button onClick={() => void setRead(message, !message.read)} variant="outline">
                          {message.read ? "Mark as unread" : "Mark as read"}
                        </Button>
                      </div>
                      {message.read && <p className="text-xs text-muted">Read by {message.read.by}, {when(message.read.at)}</p>}
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {data && pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="outline">Previous</Button>
          <span>
            Page {page} of {pages}
          </span>
          <Button disabled={page >= pages} onClick={() => setPage((current) => current + 1)} variant="outline">Next</Button>
        </div>
      )}
    </div>
  );
}
