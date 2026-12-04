import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function ModeratorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireModerator();

  const [applications, messages] = await Promise.all([
    prisma.adminAccessApplication.count({
      where: { status: { in: ["PENDING", "UNDER_REVIEW", "INFORMATION_REQUIRED"] } },
    }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
  ]);

  return (
    <DashboardShell
      role={user.role}
      userName={user.name}
      userEmail={user.email}
      counts={{ applications, messages }}
    >
      {children}
    </DashboardShell>
  );
}
