"use client";

import { useCallback, useEffect, useState } from "react";
import { MESSAGE_STATUS } from "@/components/admin/messages/MessagesPage";
import { useConfirm } from "@/components/admin/ui/ConfirmProvider";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/data/admin/format";
import { cancelMessage, fetchMessage, type MessageDetail } from "@/services/messagesApi";

const RECIPIENT_STATUS: Record<MessageDetail["recipients"][number]["status"], { label: string; tone: "warning" | "success" | "danger" | "neutral" | "brand" }> = {
  waiting: { label: "Waiting (daily limit)", tone: "neutral" },
  sending: { label: "Sending", tone: "warning" },
  delivered: { label: "Delivered", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  skipped: { label: "Not sent", tone: "neutral" },
};

/** One message: what was sent, to whom, and how far it has got. */
export function MessageDetailPage({ id }: { id: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [message, setMessage] = useState<MessageDetail | null>(null);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      setMessage(await fetchMessage(id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "This message didn't load.");
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // While it's going out, refresh now and then.
  useEffect(() => {
    if (message?.status !== "sending") return;
    const timer = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [message?.status, load]);

  async function cancel() {
    if (!message) return;
    const yes = await confirm({
      title: "Stop this message?",
      description: `The ${message.counts.waiting} customers still waiting won't get it. Emails already sent can't be taken back.`,
      confirmLabel: "Stop sending",
      cancelLabel: "Keep sending",
    });
    if (!yes) return;
    setCancelling(true);
    try {
      await cancelMessage(message.id);
      toast("Stopped. Nobody else will get it.");
      await load();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "It wasn't stopped.");
    } finally {
      setCancelling(false);
    }
  }

  if (!message) {
    return error ? (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
        <PageHeading eyebrow="Messages" title="Message" />
        <EmptyState
          action={<ButtonLink href="/admin/messages" variant="outline">Back to messages</ButtonLink>}
          description={error}
          title="Message unavailable"
        />
      </div>
    ) : (
      <p className="py-12 text-center text-sm text-muted" role="status">
        Loading message…
      </p>
    );
  }

  const status = MESSAGE_STATUS[message.status];
  const paragraphs = message.body.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const stats: Array<[string, number]> = [
    ["Delivered", message.counts.delivered],
    ["Sending", message.counts.sending],
    ["Waiting", message.counts.waiting],
    ["Failed", message.counts.failed],
    ["Not sent", message.counts.skipped],
  ];

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ButtonLink href="/admin/messages" variant="outline">Back to messages</ButtonLink>}
        description={`${message.audienceLabel} · ${formatDateTime(message.createdAt)}${message.createdByName ? ` by ${message.createdByName}` : ""}`}
        eyebrow="Messages"
        title={message.subject}
      />

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={status.tone}>{status.label}</Badge>
            <Badge tone={message.kind === "marketing" ? "brand" : "neutral"}>
              {message.kind === "marketing" ? "Offers & news" : "Service notice"}
            </Badge>
          </div>
          {message.status === "sending" && (
            <Button disabled={cancelling} onClick={() => void cancel()} variant="outline">
              {cancelling ? "Stopping…" : "Stop sending"}
            </Button>
          )}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">
          &quot;Waiting&quot; customers get it on the next days, within the daily limit. &quot;Not sent&quot; means they
          unsubscribed first, or the message was stopped.
        </p>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">The message</h2>
        <div className="mt-3 grid gap-3 text-sm leading-6 text-foreground">
          {paragraphs.map((part, index) => (
            <p className="whitespace-pre-line" key={index}>
              {part}
            </p>
          ))}
          {message.buttonLabel && (
            <p className="text-muted">
              Button: <span className="font-medium text-foreground">{message.buttonLabel}</span> → {message.buttonPath}
            </p>
          )}
        </div>
      </Card>

      <section className="grid gap-3">
        <h2 className="text-lg font-semibold text-foreground">Recipients</h2>
        <DataTable
          caption="Who this message went to"
          columns={[
            { id: "name", header: "Customer", render: (row) => <span className="font-medium text-foreground">{row.name}</span> },
            { id: "email", header: "Email", hideBelow: "md", render: (row) => <span className="break-all">{row.email}</span> },
            {
              id: "status",
              header: "Status",
              render: (row) => <Badge tone={RECIPIENT_STATUS[row.status].tone}>{RECIPIENT_STATUS[row.status].label}</Badge>,
            },
            { id: "sent", header: "Sent", hideBelow: "lg", render: (row) => (row.sentAt ? formatDateTime(row.sentAt) : "—") },
          ]}
          rowKey={(row) => row.email}
          rows={message.recipients}
        />
        {message.recipientCount > message.recipients.length && (
          <p className="text-xs text-muted">Showing the first {message.recipients.length} of {message.recipientCount}.</p>
        )}
      </section>
    </div>
  );
}
