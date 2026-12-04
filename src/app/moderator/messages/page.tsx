import type { Metadata } from "next";
import { Inbox, Reply, Archive } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Textarea } from "@/components/ui/form";
import { replyContactMessageAction, updateContactStatusAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Contact Messages" };

export default async function ModeratorMessagesPage() {
  await requireModerator();

  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { handledBy: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Contact messages"
        description="Reply to enquiries by email and keep the message status current. Replies are recorded in the audit log."
      />

      {messages.length === 0 ? (
        <div className="rounded-sm border border-line bg-white shadow-card">
          <EmptyState icon={Inbox} title="No contact messages" description="Messages from the public contact form appear here." />
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id} className="rounded-sm border border-line bg-white shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium text-navy-900">{message.subject}</p>
                    <Badge
                      tone={
                        message.status === "NEW"
                          ? "navy"
                          : message.status === "READ"
                            ? "info"
                            : message.status === "REPLIED"
                              ? "success"
                              : "neutral"
                      }
                    >
                      {message.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-ink/45">
                    {message.name} · {message.email} · {formatDateTime(message.createdAt)}
                    {message.handledBy ? ` · handled by ${message.handledBy.name}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {message.status !== "READ" && message.status !== "REPLIED" ? (
                    <form action={updateContactStatusAction}>
                      <input type="hidden" name="id" value={message.id} />
                      <input type="hidden" name="status" value="READ" />
                      <button type="submit" className="rounded-sm border border-line bg-white px-2 py-1 text-[10.5px] font-medium text-navy-800 hover:bg-parchment">
                        Mark read
                      </button>
                    </form>
                  ) : null}
                  {message.status !== "ARCHIVED" ? (
                    <form action={updateContactStatusAction}>
                      <input type="hidden" name="id" value={message.id} />
                      <input type="hidden" name="status" value="ARCHIVED" />
                      <button type="submit" className="inline-flex items-center gap-1 rounded-sm border border-line bg-white px-2 py-1 text-[10.5px] font-medium text-ink/55 hover:bg-parchment">
                        <Archive className="h-3 w-3" /> Archive
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
              <div className="space-y-4 px-5 py-4">
                <p className="whitespace-pre-line text-[12.5px] leading-6 text-ink/70">{message.message}</p>
                <details>
                  <summary className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-medium text-accent hover:text-navy-900">
                    <Reply className="h-3 w-3" /> Reply by email
                  </summary>
                  <div className="mt-3">
                    <ActionForm action={replyContactMessageAction} submitLabel="Send reply" pendingLabel="Sending…">
                      <input type="hidden" name="id" value={message.id} />
                      <Field label="Reply" htmlFor={`reply-${message.id}`} required hint="Sent to the sender with their original message quoted.">
                        <Textarea id={`reply-${message.id}`} name="reply" rows={4} maxLength={6000} required />
                      </Field>
                    </ActionForm>
                  </div>
                </details>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
