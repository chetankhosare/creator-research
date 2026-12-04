import Link from "next/link";
import { FileSearch, Search } from "lucide-react";
import type { PaperStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { PAPER_STATUS } from "@/lib/constants";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/form";
import { Pagination } from "@/components/ui/pagination";
import { StaffPaperTable } from "@/components/staff/paper-table";

const STATUSES: PaperStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "RESUBMITTED",
  "APPROVED",
  "REJECTED",
  "READY_FOR_PUBLICATION",
  "PUBLISHED",
];

export async function StaffSubmissionsPage({
  params,
  basePath,
  title,
  description,
  eyebrow,
  fixedStatus,
}: {
  params: Record<string, string | string[] | undefined>;
  basePath: string;
  title: string;
  description: string;
  eyebrow: string;
  fixedStatus?: PaperStatus;
}) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const statusParam = typeof params.status === "string" ? params.status : "";
  const status: PaperStatus | undefined = fixedStatus
    ? fixedStatus
    : STATUSES.includes(statusParam as PaperStatus)
      ? (statusParam as PaperStatus)
      : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 15;

  const where = {
    ...(status ? { status } : { status: { not: "DRAFT" as const } }),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { paperId: { contains: q, mode: "insensitive" as const } },
            { researcher: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [papers, total] = await Promise.all([
    prisma.researchPaper.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: { select: { name: true } },
        researcher: { select: { name: true, email: true } },
      },
    }),
    prisma.researchPaper.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const base = { q, status: fixedStatus ? undefined : status };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={eyebrow} title={title} description={description} />

      <form className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-white p-4" method="get">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="q" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/35" />
            <Input id="q" name="q" defaultValue={q} placeholder="Title, registration ID or researcher" className="pl-9" />
          </div>
        </div>
        {!fixedStatus ? (
          <div className="w-56">
            <label htmlFor="status" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">
              Status
            </label>
            <Select id="status" name="status" defaultValue={status ?? ""}>
              <option value="">All active statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>{PAPER_STATUS[item].label}</option>
              ))}
            </Select>
          </div>
        ) : null}
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-sm border border-navy-300 px-4 text-sm font-medium text-navy-800 hover:bg-navy-50"
        >
          Apply filters
        </button>
        {q || status ? (
          <Link href={basePath} className="text-xs text-ink/50 hover:text-navy-900">Reset</Link>
        ) : null}
      </form>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {papers.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title="No submissions match this view"
            description="Try a different status or search term."
          />
        ) : (
          <>
            <StaffPaperTable papers={papers} basePath={basePath} />
            <div className="border-t border-line px-4 py-3">
              <Pagination page={page} totalPages={totalPages} total={total} base={base} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
