import type { Metadata } from "next";
import { Inbox, Mail } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { markContactMessageReadAction } from "@/lib/actions/staff";

export const metadata: Metadata = { title: "Contact Messages" };

const TONES: Record<string, "navy" | "info" | "success" | "neutral"> = {
  NEW: "navy",
  READ: "info",
  REPLIED: "success",
  ARCHIVED: "neutral",
};

export default async function AdminMessagesPage() {
  await requireRole(["ADMIN", "MODERATOR"]);

  const messages = await prisma.contactMessage.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { handledBy: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Editorial workspace"
        title="Contact messages"
        description="Enquiries submitted through the public contact form. The moderator can reply by email from the moderation workspace."
      />

      <div className="rounded-sm border border-line bg-white shadow-card">
        {messages.length === 0 ? (
          <EmptyState icon={Inbox} title="No contact messages" description="Messages submitted from the public contact form appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {messages.map((message) => (
              <li key={message.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium text-navy-900">{message.subject}</p>
                      <Badge tone={TONES[message.status] ?? "neutral"}>{message.status}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-ink/45">
                      {message.name} · {message.email} · {formatDateTime(message.createdAt)}
                      {message.handledBy ? ` · handled by ${message.handledBy.name}` : ""}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-ink/65">{message.message}</p>
                  </div>
                  {message.status === "NEW" ? (
                    <form action={markContactMessageReadAction} className="shrink-0">
                      <input type="hidden" name="id" value={message.id} />
                      <button
                        type="submit"
                        className="inline-flex h-8 items-center gap-1 rounded-sm border border-line bg-white px-2.5 text-[11px] font-medium text-navy-800 hover:bg-parchment"
                      >
                        <Mail className="h-3 w-3" /> Mark read
                      </button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
