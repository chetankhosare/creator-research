import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FilePlus2, FileSearch, Search } from "lucide-react";
import type { PaperStatus } from "@prisma/client";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { Input, Select } from "@/components/ui/form";
import { PAPER_STATUS } from "@/lib/constants";

export const metadata: Metadata = { title: "My Submissions" };

const FILTERS: (PaperStatus | "ALL")[] = [
  "ALL",
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "RESUBMITTED",
  "APPROVED",
  "REJECTED",
  "READY_FOR_PUBLICATION",
  "PUBLISHED",
];

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireActiveUser();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const statusParam = typeof params.status === "string" ? params.status : "ALL";
  const status = FILTERS.includes(statusParam as PaperStatus) ? (statusParam as PaperStatus | "ALL") : "ALL";
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 10;

  const where = {
    researcherId: user.id,
    ...(status !== "ALL" ? { status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { paperId: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [papers, total, grouped] = await Promise.all([
    prisma.researchPaper.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: true },
    }),
    prisma.researchPaper.count({ where }),
    prisma.researchPaper.groupBy({
      by: ["status"],
      where: { researcherId: user.id },
      _count: { _all: true },
    }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all])) as Record<string, number>;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const base = { q, status: status === "ALL" ? undefined : status };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Researcher workspace"
        title="My submissions"
        description="Every draft, submission and decision in one record, with the full version history preserved."
        actions={
          <Link
            href="/dashboard/submit"
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-800"
          >
            <FilePlus2 className="h-4 w-4" /> New submission
          </Link>
        }
      />

      <div className="flex flex-wrap gap-2">
        {FILTERS.filter((item) => item !== "ALL").map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-white px-2.5 py-1 text-[11px] text-ink/60"
          >
            {PAPER_STATUS[item].label}
            <span className="font-semibold text-navy-900">{counts[item] ?? 0}</span>
          </span>
        ))}
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-white p-4" method="get">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/35" />
            <Input id="q" name="q" defaultValue={q} placeholder="Title or registration ID" className="pl-9" />
          </div>
        </div>
        <div className="w-48">
          <label htmlFor="status" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">
            Status
          </label>
          <Select id="status" name="status" defaultValue={status}>
            {FILTERS.map((item) => (
              <option key={item} value={item}>
                {item === "ALL" ? "All statuses" : PAPER_STATUS[item].label}
              </option>
            ))}
          </Select>
        </div>
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-sm border border-navy-300 px-4 text-sm font-medium text-navy-800 hover:bg-navy-50"
        >
          Apply filters
        </button>
      </form>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {papers.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title={q || status !== "ALL" ? "No submissions match these filters" : "No submissions yet"}
            description={
              q || status !== "ALL"
                ? "Adjust the search or status filter to see more of your work."
                : "Begin a submission and save it as a draft whenever you need to return to it."
            }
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
          <>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Paper ID</Th>
                  <Th>Title</Th>
                  <Th>Category</Th>
                  <Th>Submitted</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                  <Th className="text-right">Open</Th>
                </tr>
              </thead>
              <tbody>
                {papers.map((paper) => (
                  <Tr key={paper.id}>
                    <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">
                      {paper.paperId ?? <span className="italic text-ink/40">Draft</span>}
                    </Td>
                    <Td className="max-w-[320px]">
                      <Link
                        href={paper.status === "DRAFT" ? `/dashboard/submit?draft=${paper.id}` : `/dashboard/submissions/${paper.id}`}
                        className="font-serif text-[14px] leading-5 text-navy-900 hover:text-accent"
                      >
                        {truncate(paper.title, 70)}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap text-[12px] text-ink/55">{paper.category.name}</Td>
                    <Td className="whitespace-nowrap text-[12px] text-ink/55">{formatDate(paper.submittedAt)}</Td>
                    <Td><StatusBadge status={paper.status} /></Td>
                    <Td className="whitespace-nowrap text-[12px] text-ink/55">{formatDate(paper.updatedAt)}</Td>
                    <Td className="text-right">
                      <Link
                        href={paper.status === "DRAFT" ? `/dashboard/submit?draft=${paper.id}` : `/dashboard/submissions/${paper.id}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-navy-900"
                      >
                        {paper.status === "DRAFT" ? "Continue" : "View"} <ArrowRight className="h-3 w-3" />
                      </Link>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
            <div className="border-t border-line px-4 py-3">
              <Pagination page={page} totalPages={totalPages} total={total} base={base} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
