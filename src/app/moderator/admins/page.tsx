import type { Metadata } from "next";
import { UserCog } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { revokeAdminAccessAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Admin Management" };

export default async function AdminsPage() {
  await requireModerator();

  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    include: {
      profile: { select: { institution: true, designation: true } },
      adminApplications: {
        where: { status: "APPROVED" },
        orderBy: { reviewedAt: "desc" },
        take: 1,
        include: { reviewedBy: { select: { name: true } } },
      },
      _count: { select: { reviews: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Admin management"
        description="Administrators can review submissions and prepare publications. They can never approve admin applications or change roles."
      />

      <div className="rounded-sm border border-line bg-white shadow-card">
        {admins.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title="No administrators"
            description="Approve an admin access application to create the first administrator account."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Administrator</Th>
                <Th>Institution</Th>
                <Th>Reviews recorded</Th>
                <Th>Approved</Th>
                <Th>Status</Th>
                <Th className="text-right">Access</Th>
              </tr>
            </thead>
            <tbody>
              {admins.map((admin) => {
                const approval = admin.adminApplications[0];
                return (
                  <Tr key={admin.id}>
                    <Td>
                      <span className="block text-[12.5px] font-medium text-navy-900">{admin.name}</span>
                      <span className="block text-[10.5px] text-ink/40">{admin.email}</span>
                    </Td>
                    <Td className="text-[11.5px] text-ink/55">
                      {admin.profile?.institution ?? "—"}
                      <span className="block text-[10px] text-ink/35">{admin.profile?.designation ?? ""}</span>
                    </Td>
                    <Td className="text-[12px] text-ink/60">{admin._count.reviews}</Td>
                    <Td className="text-[11.5px] text-ink/55">
                      {approval?.reviewedAt ? formatDate(approval.reviewedAt) : "Seed account"}
                      {approval?.reviewedBy ? (
                        <span className="block text-[10px] text-ink/35">by {approval.reviewedBy.name}</span>
                      ) : null}
                    </Td>
                    <Td>
                      <Badge tone={admin.status === "ACTIVE" ? "success" : "warning"}>{admin.status.replace("_", " ")}</Badge>
                    </Td>
                    <Td className="text-right">
                      <form action={revokeAdminAccessAction} className="inline-block">
                        <input type="hidden" name="userId" value={admin.id} />
                        <ConfirmButton
                          label="Revoke admin access"
                          title="Revoke administrative access?"
                          description={`${admin.name} will return to the researcher role. Their reviews and submission history are retained.`}
                          confirmLabel="Revoke access"
                          variant="danger"
                          size="sm"
                          className="h-7 px-2 text-[10.5px]"
                        />
                      </form>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
