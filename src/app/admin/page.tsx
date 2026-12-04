import type { Metadata } from "next";
import Link from "next/link";
import {
  BookMarked,
  ClipboardCheck,
  Inbox,
  Layers,
  PenLine,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, StatCard } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";

export const metadata: Metadata = { title: "Admin Dashboard" };

export default async function AdminOverviewPage() {
  const user = await requireRole(["ADMIN", "MODERATOR"]);

  const [grouped, recent, messages, totalResearchers, recentReviews] = await Promise.all([
    prisma.researchPaper.groupBy({
      by: ["status"],
      where: { status: { not: "DRAFT" } },
      _count: { _all: true },
    }),
    prisma.researchPaper.findMany({
      where: { status: { not: "DRAFT" } },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { researcher: { select: { name: true } }, category: { select: { name: true } } },
    }),
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.user.count({ where: { role: "RESEARCHER" } }),
    prisma.paperReview.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { paper: { select: { title: true, id: true } }, reviewer: { select: { name: true } } },
    }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all])) as Record<string, number>;
  const active = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Editorial workspace"
        title={`Welcome back, ${user.name.split(" ")[0]}.`}
        description="Review submissions, record editorial decisions and move approved research into publication."
        actions={
          <Link
            href="/admin/submissions?status=SUBMITTED"
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-800"
          >
            <ClipboardCheck className="h-4 w-4" /> Review submissions
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Pending review" value={counts.SUBMITTED ?? 0} icon={ClipboardCheck} tone="accent" href="/admin/submissions?status=SUBMITTED" />
        <StatCard label="Under review" value={counts.UNDER_REVIEW ?? 0} icon={PenLine} href="/admin/submissions?status=UNDER_REVIEW" />
        <StatCard label="Revision requested" value={counts.REVISION_REQUESTED ?? 0} icon={Layers} tone="warn" href="/admin/submissions?status=REVISION_REQUESTED" />
        <StatCard label="Approved" value={(counts.APPROVED ?? 0) + (counts.READY_FOR_PUBLICATION ?? 0)} icon={BookMarked} tone="success" href="/admin/publication" />
        <StatCard label="Published" value={counts.PUBLISHED ?? 0} icon={ShieldCheck} href="/admin/published" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Recent activity"
            description="The most recently updated submissions across the journal."
            action={
              <Link href="/admin/submissions" className="text-xs font-medium text-accent hover:text-navy-900">
                All submissions →
              </Link>
            }
          />
          <TableWrap>
            <thead>
              <tr>
                <Th>Paper ID</Th>
                <Th>Title</Th>
                <Th>Researcher</Th>
                <Th>Status</Th>
                <Th>Updated</Th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <Tr>
                  <Td colSpan={5} className="py-8 text-center text-ink/45">No submissions yet.</Td>
                </Tr>
              ) : (
                recent.map((paper) => (
                  <Tr key={paper.id}>
                    <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">{paper.paperId ?? "—"}</Td>
                    <Td className="max-w-[280px]">
                      <Link href={`/admin/submissions/${paper.id}`} className="font-serif text-[13.5px] leading-5 text-navy-900 hover:text-accent">
                        {truncate(paper.title, 62)}
                      </Link>
                      <span className="mt-0.5 block text-[10px] text-ink/40">{paper.category.name}</span>
                    </Td>
                    <Td className="text-[12px] text-ink/60">{paper.researcher.name}</Td>
                    <Td><StatusBadge status={paper.status} /></Td>
                    <Td className="whitespace-nowrap text-[11.5px] text-ink/50">{formatDate(paper.updatedAt)}</Td>
                  </Tr>
                ))
              )}
            </tbody>
          </TableWrap>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Journal at a glance" />
            <CardBody className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-ink/55">Active submissions</span>
                <span className="font-medium text-navy-900">{active}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/55">Registered researchers</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-navy-900">
                  <UsersRound className="h-3.5 w-3.5 text-navy-400" /> {totalResearchers}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/55">Rejected</span>
                <span className="font-medium text-navy-900">{counts.REJECTED ?? 0}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Contact messages"
              eyebrow={`${messages.filter((message) => message.status === "NEW").length} new`}
              action={
                <Link href="/admin/messages" className="text-xs font-medium text-accent hover:text-navy-900">
                  Open <Inbox className="inline h-3 w-3" />
                </Link>
              }
            />
            <CardBody className="p-0">
              {messages.length === 0 ? (
                <p className="px-5 py-6 text-center text-[12px] text-ink/45">No messages.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {messages.map((message) => (
                    <li key={message.id} className="px-5 py-3">
                      <p className="text-[12px] font-medium text-navy-900">{message.subject}</p>
                      <p className="mt-0.5 text-[10.5px] text-ink/45">{message.name} · {formatDate(message.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Latest reviews" />
            <CardBody className="p-0">
              {recentReviews.length === 0 ? (
                <p className="px-5 py-6 text-center text-[12px] text-ink/45">No reviews recorded.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {recentReviews.map((review) => (
                    <li key={review.id} className="px-5 py-3">
                      <Link href={`/admin/submissions/${review.paper.id}`} className="text-[12px] font-medium text-navy-900 hover:text-accent">
                        {truncate(review.paper.title, 54)}
                      </Link>
                      <p className="mt-0.5 text-[10.5px] text-ink/45">
                        {review.decision.replace("_", " ")} · {review.reviewer.name} · {formatDate(review.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
