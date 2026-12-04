import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  ClipboardCheck,
  Inbox,
  Layers,
  ShieldCheck,
  UserCog,
  UsersRound,
} from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHeader, StatCard } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { APPLICATION_STATUS } from "@/lib/constants";

export const metadata: Metadata = { title: "Moderator Dashboard" };

export default async function ModeratorOverviewPage() {
  const user = await requireModerator();

  const [applications, pendingApplications, users, grouped, messages, audits, admins] = await Promise.all([
    prisma.adminAccessApplication.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { applicant: { select: { name: true, email: true, emailVerifiedAt: true } } },
    }),
    prisma.adminAccessApplication.count({
      where: { status: { in: ["PENDING", "UNDER_REVIEW", "INFORMATION_REQUIRED"] } },
    }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.researchPaper.groupBy({
      by: ["status"],
      where: { status: { not: "DRAFT" } },
      _count: { _all: true },
    }),
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { actor: { select: { name: true } } },
    }),
    prisma.user.count({ where: { role: "ADMIN" } }),
  ]);

  const userCounts = Object.fromEntries(users.map((row) => [row.role, row._count._all])) as Record<string, number>;
  const paperCounts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all])) as Record<string, number>;
  const published = paperCounts.PUBLISHED ?? 0;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Moderation workspace"
        title={`Welcome, ${user.name.split(" ")[0]}.`}
        description="Super-administer the platform: applications, people, the research catalogue and every published record."
        actions={
          <Link
            href="/moderator/applications"
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-800"
          >
            <ShieldCheck className="h-4 w-4" /> Review applications
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Open applications" value={pendingApplications} icon={ShieldCheck} tone="accent" href="/moderator/applications" />
        <StatCard label="Researchers" value={userCounts.RESEARCHER ?? 0} icon={UsersRound} href="/moderator/users" />
        <StatCard label="Administrators" value={admins} icon={UserCog} href="/moderator/admins" />
        <StatCard label="Submissions" value={Object.values(paperCounts).reduce((sum, value) => sum + value, 0)} icon={ClipboardCheck} href="/moderator/submissions" />
        <StatCard label="Published" value={published} icon={BookMarked} href="/moderator/published" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Admin access applications"
            description="Only the moderator can review applications for administrative access."
            action={
              <Link href="/moderator/applications" className="text-xs font-medium text-accent hover:text-navy-900">
                View all →
              </Link>
            }
          />
          <TableWrap>
            <thead>
              <tr>
                <Th>Applicant</Th>
                <Th>Organization</Th>
                <Th>Status</Th>
                <Th>Received</Th>
                <Th className="text-right">Review</Th>
              </tr>
            </thead>
            <tbody>
              {applications.length === 0 ? (
                <Tr>
                  <Td colSpan={5} className="py-8 text-center text-ink/45">No applications received.</Td>
                </Tr>
              ) : (
                applications.map((application) => (
                  <Tr key={application.id}>
                    <Td>
                      <span className="block text-[12.5px] font-medium text-navy-900">{application.applicant.name}</span>
                      <span className="block text-[10.5px] text-ink/40">{application.applicant.email}</span>
                    </Td>
                    <Td className="text-[12px] text-ink/60">{application.organization}</Td>
                    <Td>
                      <Badge
                        tone={
                          application.status === "APPROVED"
                            ? "success"
                            : application.status === "REJECTED"
                              ? "danger"
                              : application.status === "INFORMATION_REQUIRED"
                                ? "warning"
                                : application.status === "UNDER_REVIEW"
                                  ? "info"
                                  : "navy"
                        }
                      >
                        {APPLICATION_STATUS[application.status].label}
                      </Badge>
                    </Td>
                    <Td className="whitespace-nowrap text-[11.5px] text-ink/50">{formatDate(application.createdAt)}</Td>
                    <Td className="text-right">
                      <Link
                        href={`/moderator/applications/${application.id}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-navy-900"
                      >
                        Open <ArrowRight className="h-3 w-3" />
                      </Link>
                    </Td>
                  </Tr>
                ))
              )}
            </tbody>
          </TableWrap>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Workflow overview" />
            <CardBody className="space-y-2.5 text-[12.5px]">
              {[
                ["In editorial review", (paperCounts.SUBMITTED ?? 0) + (paperCounts.UNDER_REVIEW ?? 0) + (paperCounts.RESUBMITTED ?? 0)],
                ["Revisions requested", paperCounts.REVISION_REQUESTED ?? 0],
                ["Approved", (paperCounts.APPROVED ?? 0) + (paperCounts.READY_FOR_PUBLICATION ?? 0)],
                ["Published", published],
                ["Rejected", paperCounts.REJECTED ?? 0],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-ink/55">{label}</span>
                  <span className="font-medium text-navy-900">{value}</span>
                </div>
              ))}
              <Link href="/moderator/publication" className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:text-navy-900">
                <Layers className="h-3.5 w-3.5" /> Publication management
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Contact messages"
              eyebrow={`${messages.filter((message) => message.status === "NEW").length} new`}
              action={<Link href="/moderator/messages" className="text-xs font-medium text-accent hover:text-navy-900"><Inbox className="inline h-3 w-3" /> Open</Link>}
            />
            <CardBody className="p-0">
              {messages.length === 0 ? (
                <p className="px-5 py-6 text-center text-[12px] text-ink/45">No messages.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {messages.map((message) => (
                    <li key={message.id} className="px-5 py-3">
                      <p className="text-[12px] font-medium text-navy-900">{message.subject}</p>
                      <p className="text-[10.5px] text-ink/45">{message.name} · {formatDate(message.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Audit trail"
              action={<Link href="/moderator/audit" className="text-xs font-medium text-accent hover:text-navy-900">Full log →</Link>}
            />
            <CardBody className="p-0">
              <ul className="divide-y divide-line">
                {audits.map((entry) => (
                  <li key={entry.id} className="px-5 py-2.5">
                    <p className="text-[11.5px] font-medium text-navy-900">{entry.action}</p>
                    <p className="text-[10px] text-ink/40">
                      {entry.actor?.name ?? "System"} · {formatDate(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
