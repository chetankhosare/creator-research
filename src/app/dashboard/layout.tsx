import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["RESEARCHER", "ADMIN", "MODERATOR"]);

  const unread = await prisma.notification.count({
    where: { userId: user.id, readAt: null },
  });

  return (
    <DashboardShell
      role={user.role}
      userName={user.name}
      userEmail={user.email}
      counts={{ notifications: unread }}
    >
      {children}
    </DashboardShell>
  );
}
