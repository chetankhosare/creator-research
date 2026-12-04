import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookMarked,
  CheckCircle2,
  Clock3,
  FilePlus2,
  FileSearch,
  Files,
  PenLine,
} from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, StatCard } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/feedback";

export const metadata: Metadata = { title: "Researcher Dashboard" };

export default async function ResearcherOverviewPage() {
  const user = await requireActiveUser();

  const [papers, grouped, unreadNotifications, latestNotifications] = await Promise.all([
    prisma.researchPaper.findMany({
      where: { researcherId: user.id, status: { not: "DRAFT" } },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { category: true },
    }),
    prisma.researchPaper.groupBy({
      by: ["status"],
      where: { researcherId: user.id },
      _count: { _all: true },
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
  ]);

  const drafts = await prisma.researchPaper.findMany({
    where: { researcherId: user.id, status: "DRAFT" },
    orderBy: { updatedAt: "desc" },
    take: 3,
  });

  const counts = Object.fromEntries(grouped.map((entry) => [entry.status, entry._count._all])) as Record<string, number>;
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Researcher workspace"
        title={`Welcome back, ${user.name.split(" ")[0]}.`}
        description="Track your submissions, respond to editorial requests and follow your published research."
        actions={
          <Link
            href="/dashboard/submit"
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-800"
          >
            <FilePlus2 className="h-4 w-4" /> Submit new paper
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total submissions" value={total} icon={Files} href="/dashboard/submissions" />
        <StatCard
          label="In editorial review"
          value={(counts.SUBMITTED ?? 0) + (counts.UNDER_REVIEW ?? 0) + (counts.RESUBMITTED ?? 0)}
          tone="accent"
          icon={Clock3}
          href="/dashboard/submissions"
        />
        <StatCard
          label="Revision requested"
          value={counts.REVISION_REQUESTED ?? 0}
          tone="warn"
          icon={PenLine}
          href="/dashboard/submissions"
        />
        <StatCard
          label="Approved"
          value={(counts.APPROVED ?? 0) + (counts.READY_FOR_PUBLICATION ?? 0)}
          tone="success"
          icon={CheckCircle2}
          href="/dashboard/submissions"
        />
        <StatCard
          label="Published"
          value={counts.PUBLISHED ?? 0}
          icon={BookMarked}
          href="/dashboard/published"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader
            title="Recent submissions"
            description="Your most recently updated research papers."
            action={
              <Link href="/dashboard/submissions" className="text-xs font-medium text-accent hover:text-navy-900">
                View all →
              </Link>
            }
          />
          {papers.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No submissions yet"
              description="Start a submission and save it as a draft whenever you need to return to it."
              action={
                <Link
                  href="/dashboard/submit"
                  className="inline-flex h-9 items-center gap-2 rounded-sm bg-navy-900 px-4 text-xs font-medium text-white hover:bg-navy-800"
                >
                  <FilePlus2 className="h-3.5 w-3.5" /> Submit a research paper
                </Link>
              }
            />
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Paper ID</Th>
                  <Th>Title</Th>
                  <Th>Submitted</Th>
                  <Th>Status</Th>
                  <Th>Last updated</Th>
                  <Th className="text-right">Action</Th>
                </tr>
              </thead>
              <tbody>
                {papers.map((paper) => (
                  <Tr key={paper.id}>
                    <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">
                      {paper.paperId ?? "—"}
                    </Td>
                    <Td className="max-w-[320px]">
                      <Link
                        href={`/dashboard/submissions/${paper.id}`}
                        className="font-serif text-[14px] leading-5 text-navy-900 hover:text-accent"
                      >
                        {truncate(paper.title, 70)}
                      </Link>
                      <span className="mt-0.5 block text-[10.5px] text-ink/40">{paper.category.name}</span>
                    </Td>
                    <Td className="whitespace-nowrap text-ink/55">{formatDate(paper.submittedAt)}</Td>
                    <Td><StatusBadge status={paper.status} /></Td>
                    <Td className="whitespace-nowrap text-ink/55">{formatDate(paper.updatedAt)}</Td>
                    <Td className="text-right">
                      <Link
                        href={`/dashboard/submissions/${paper.id}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-navy-900"
                      >
                        Open <ArrowRight className="h-3 w-3" />
                      </Link>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Notifications" eyebrow={`${unreadNotifications} unread`} />
            <CardBody className="p-0">
              {latestNotifications.length === 0 ? (
                <p className="px-5 py-8 text-center text-[12.5px] text-ink/45">
                  No notifications yet.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {latestNotifications.map((notification) => (
                    <li key={notification.id} className="px-5 py-3.5">
                      <div className="flex items-start gap-2.5">
                        <Bell className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${notification.readAt ? "text-ink/25" : "text-accent"}`} />
                        <div>
                          <p className="text-[12.5px] font-medium leading-5 text-navy-900">
                            {notification.link ? (
                              <Link href={notification.link} className="hover:text-accent">
                                {notification.title}
                              </Link>
                            ) : (
                              notification.title
                            )}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-5 text-ink/50">
                            {notification.body}
                          </p>
                          <p className="mt-1 text-[10px] text-ink/35">
                            {formatDate(notification.createdAt)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="border-t border-line px-5 py-3">
                <Link href="/dashboard/notifications" className="text-xs font-medium text-accent hover:text-navy-900">
                  View all notifications →
                </Link>
              </div>
            </CardBody>
          </Card>

          {drafts.length > 0 ? (
            <Card>
              <CardHeader title="Saved drafts" description="Continue a submission where you left off." />
              <CardBody className="p-0">
                <ul className="divide-y divide-line">
                  {drafts.map((draft) => (
                    <li key={draft.id} className="flex items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="text-[12.5px] font-medium text-navy-900">{truncate(draft.title, 46)}</p>
                        <p className="mt-0.5 text-[10.5px] text-ink/40">Updated {formatDate(draft.updatedAt)}</p>
                      </div>
                      <Link
                        href={`/dashboard/submit?draft=${draft.id}`}
                        className="shrink-0 text-[11.5px] font-medium text-accent hover:text-navy-900"
                      >
                        Continue →
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}

          <div className="border border-line bg-white p-5">
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/40">
              Publication process
            </p>
            <p className="mt-2 text-[12.5px] leading-6 text-ink/60">
              Approval confirms editorial acceptance. Your paper is then formatted and placed in a
              volume and issue before it appears in the public library.
            </p>
            <Link href="/guidelines" className="mt-3 inline-flex text-[12px] font-medium text-accent hover:text-navy-900">
              Review the publication guidelines →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
