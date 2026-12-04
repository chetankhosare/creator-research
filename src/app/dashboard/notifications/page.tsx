import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import {
  clearReadNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireActiveUser();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const unread = notifications.filter((item) => !item.readAt).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Researcher workspace"
        title="Notifications"
        description="Every submission, review and publication event recorded against your account."
        actions={
          <div className="flex gap-2">
            <form action={markAllNotificationsReadAction}>
              <button
                type="submit"
                disabled={unread === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-navy-800 hover:bg-parchment disabled:opacity-40"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </form>
            <form action={clearReadNotificationsAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-ink/55 hover:bg-parchment"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear read
              </button>
            </form>
          </div>
        }
      />

      <div className="rounded-sm border border-line bg-white shadow-card">
        {notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="Updates about your submissions and account will appear here."
          />
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((notification) => (
              <li key={notification.id} className={notification.readAt ? "bg-white" : "bg-navy-50/30"}>
                <div className="flex items-start justify-between gap-4 px-5 py-4">
                  <div className="flex min-w-0 gap-3">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.readAt ? "bg-stone-300" : "bg-accent"}`} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-navy-900">
                        {notification.link ? (
                          <Link href={notification.link} className="hover:text-accent">
                            {notification.title}
                          </Link>
                        ) : (
                          notification.title
                        )}
                      </p>
                      <p className="mt-1 text-[12px] leading-6 text-ink/60">{notification.body}</p>
                      <p className="mt-1 text-[10.5px] text-ink/35">{formatDateTime(notification.createdAt)}</p>
                    </div>
                  </div>
                  {!notification.readAt ? (
                    <form action={markNotificationReadAction} className="shrink-0">
                      <input type="hidden" name="id" value={notification.id} />
                      <button
                        type="submit"
                        className="text-[11px] font-medium text-accent hover:text-navy-900"
                      >
                        Mark read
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
