"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatDateTime } from "@/data/admin/format";
import { fetchMessages, type MessageSummary } from "@/services/messagesApi";

export const MESSAGE_STATUS: Record<MessageSummary["status"], { label: string; tone: "warning" | "success" | "neutral" }> = {
  sending: { label: "Sending", tone: "warning" },
  sent: { label: "Sent", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** Emails sent to customers from the shop, newest first. */
export function MessagesPage() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchMessages>> | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setError("");
    fetchMessages()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Messages didn't load.");
      });
    return () => {
      active = false;
    };
  }, [retry]);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={<ButtonLink href="/admin/messages/new">New message</ButtonLink>}
        description="Offers to customers who asked for them, and service notices to anyone. Order emails always go first."
        eyebrow="Marketing"
        title="Messages"
      />

      {data && (
        <p className="rounded-md border border-border bg-white px-4 py-3 text-sm text-muted">
          {data.dailyLimit === 0 ? (
            <>Sending is paused. Set &quot;Offer emails per day&quot; in Settings → Features.</>
          ) : (
            <>
              Today: <strong className="text-foreground">{data.leftToday}</strong> of {data.dailyLimit} message emails left. Change
              the limit in Settings → Features.
            </>
          )}
        </p>
      )}

      {error ? (
        <EmptyState
          action={<Button onClick={() => setRetry((value) => value + 1)} variant="outline">Try again</Button>}
          description={error}
          title="Messages unavailable"
        />
      ) : !data ? (
        <p className="text-sm text-muted" role="status">
          Loading messages…
        </p>
      ) : (
        <DataTable
          caption="Messages sent to customers"
          columns={[
            {
              id: "subject",
              header: "Message",
              render: (message) => (
                <div>
                  <Link className="font-semibold text-foreground hover:text-brand-copper" href={`/admin/messages/${message.id}`}>
                    {message.subject}
                  </Link>
                  <p className="text-xs text-muted">{message.audienceLabel}</p>
                </div>
              ),
            },
            {
              id: "kind",
              header: "Kind",
              hideBelow: "md",
              render: (message) => (
                <Badge tone={message.kind === "marketing" ? "brand" : "neutral"}>
                  {message.kind === "marketing" ? "Offers & news" : "Service notice"}
                </Badge>
              ),
            },
            {
              id: "progress",
              header: "Delivered",
              cellClass: "tabular-nums",
              render: (message) => `${message.counts.delivered} of ${message.recipientCount}`,
            },
            {
              id: "status",
              header: "Status",
              render: (message) => <Badge tone={MESSAGE_STATUS[message.status].tone}>{MESSAGE_STATUS[message.status].label}</Badge>,
            },
            {
              id: "created",
              header: "Sent",
              hideBelow: "lg",
              render: (message) => formatDateTime(message.createdAt),
            },
          ]}
          emptyState={
            <EmptyState
              action={<ButtonLink href="/admin/messages/new">Write the first message</ButtonLink>}
              description="Tell customers about new arrivals and sales, or let them know about delivery changes."
              title="No messages yet"
            />
          }
          rowKey={(message) => message.id}
          rows={data.messages}
        />
      )}
    </div>
  );
}
