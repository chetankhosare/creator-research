import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["ADMIN", "MODERATOR"]);

  const [pending, publicationQueue, messages] = await Promise.all([
    prisma.researchPaper.count({ where: { status: "SUBMITTED" } }),
    prisma.researchPaper.count({
      where: { status: { in: ["APPROVED", "READY_FOR_PUBLICATION"] } },
    }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
  ]);

  return (
    <DashboardShell
      role={user.role}
      userName={user.name}
      userEmail={user.email}
      counts={{ pending, publicationQueue, messages }}
    >
      {children}
    </DashboardShell>
  );
}
