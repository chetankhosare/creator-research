import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldAlert, ShieldCheck } from "lucide-react";
import type { ApplicationStatus } from "@prisma/client";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { APPLICATION_STATUS } from "@/lib/constants";

export const metadata: Metadata = { title: "Admin Access Requests" };

const STATUSES: ApplicationStatus[] = ["PENDING", "UNDER_REVIEW", "INFORMATION_REQUIRED", "APPROVED", "REJECTED"];

const toneFor = (status: ApplicationStatus) =>
  status === "APPROVED"
    ? "success"
    : status === "REJECTED"
      ? "danger"
      : status === "INFORMATION_REQUIRED"
        ? "warning"
        : status === "UNDER_REVIEW"
          ? "info"
          : "navy";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const params = await searchParams;
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status = STATUSES.includes(statusParam as ApplicationStatus) ? (statusParam as ApplicationStatus) : undefined;

  const [applications, grouped] = await Promise.all([
    prisma.adminAccessApplication.findMany({
      where: status ? { status } : {},
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        applicant: {
          select: { name: true, email: true, role: true, status: true, emailVerifiedAt: true },
        },
      },
    }),
    prisma.adminAccessApplication.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all])) as Record<string, number>;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Administrative access requests"
        description="Applications are submitted by registered researchers. Only the moderator can review them, and administrative access is granted only after approval."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/moderator/applications"
          className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] ${
            !status ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink/60 hover:bg-parchment"
          }`}
        >
          All <span className="font-semibold">{Object.values(counts).reduce((sum, value) => sum + value, 0)}</span>
        </Link>
        {STATUSES.map((item) => (
          <Link
            key={item}
            href={`/moderator/applications?status=${item}`}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] ${
              status === item ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink/60 hover:bg-parchment"
            }`}
          >
            {APPLICATION_STATUS[item].label} <span className="font-semibold">{counts[item] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {applications.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No applications in this view"
            description="Applicants who request administrative access during registration appear here."
          />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Applicant</Th>
                <Th>Organization / designation</Th>
                <Th>Reason</Th>
                <Th>Status</Th>
                <Th>Received</Th>
                <Th className="text-right">Review</Th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <Tr key={application.id}>
                  <Td>
                    <span className="block text-[12.5px] font-medium text-navy-900">{application.applicant.name}</span>
                    <span className="block text-[10.5px] text-ink/40">{application.applicant.email}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {application.applicant.emailVerifiedAt ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-700">
                          <ShieldAlert className="h-3 w-3" /> Unverified
                        </span>
                      )}
                      <Badge tone="neutral">{application.applicant.role}</Badge>
                    </span>
                  </Td>
                  <Td className="text-[12px] text-ink/60">
                    {application.organization}
                    <span className="block text-[10.5px] text-ink/40">{application.designation}</span>
                  </Td>
                  <Td className="max-w-[260px] text-[11.5px] leading-5 text-ink/55">
                    {truncate(application.applicationReason, 110)}
                  </Td>
                  <Td>
                    <Badge tone={toneFor(application.status)}>{APPLICATION_STATUS[application.status].label}</Badge>
                    {application.applicant.role === "MODERATOR" ? <SampleBadge /> : null}
                  </Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-ink/50">{formatDate(application.createdAt)}</Td>
                  <Td className="text-right">
                    <Link
                      href={`/moderator/applications/${application.id}`}
                      className="text-[11.5px] font-medium text-accent hover:text-navy-900"
                    >
                      Open
                    </Link>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
