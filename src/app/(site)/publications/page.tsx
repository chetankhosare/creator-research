import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ArrowRight, Filter, Library, Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/feedback";
import { SampleBadge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Research Publications",
  description:
    "Browse the Creator Research digital library. Search by title, author or paper ID and filter by category, year, volume and issue.",
};

const PAGE_SIZE = 9;

function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

export default async function PublicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = single(params.q)?.trim() ?? "";
  const category = single(params.category) ?? "";
  const year = single(params.year) ?? "";
  const volumeId = single(params.volume) ?? "";
  const issueId = single(params.issue) ?? "";
  const sort = single(params.sort) ?? "newest";
  const page = Math.max(1, Number(single(params.page) ?? "1") || 1);

  const where: Prisma.ResearchPaperWhereInput = { status: "PUBLISHED" };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { paperId: { contains: q, mode: "insensitive" } },
      { abstract: { contains: q, mode: "insensitive" } },
      { keywords: { has: q } },
      { authors: { some: { fullName: { contains: q, mode: "insensitive" } } } },
      { authors: { some: { institution: { contains: q, mode: "insensitive" } } } },
    ];
  }
  if (category) where.category = { slug: category };

  const publicationFilter: Prisma.PublicationWhereInput = {};
  if (volumeId) publicationFilter.volumeId = volumeId;
  if (issueId) publicationFilter.issueId = issueId;
  if (year) publicationFilter.volume = { year: Number(year) };
  if (Object.keys(publicationFilter).length > 0) where.publication = publicationFilter;

  const orderBy: Prisma.ResearchPaperOrderByWithRelationInput =
    sort === "oldest"
      ? { publishedAt: "asc" }
      : sort === "title"
        ? { title: "asc" }
        : { publishedAt: "desc" };

  const [total, papers, categories, volumes] = await Promise.all([
    prisma.researchPaper.count({ where }),
    prisma.researchPaper.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        authors: { orderBy: { orderIndex: "asc" } },
        category: true,
        publication: { include: { volume: true, issue: true } },
      },
    }),
    prisma.researchCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.publicationVolume.findMany({
      orderBy: [{ year: "desc" }, { number: "desc" }],
      include: { issues: { orderBy: { number: "asc" } } },
    }),
  ]);

  const years = Array.from(new Set(volumes.map((volume) => volume.year))).sort(
    (a, b) => b - a,
  );
  const issues = volumes.flatMap((volume) =>
    volume.issues.map((issue) => ({
      id: issue.id,
      label: `Vol. ${volume.year} · Issue ${issue.number}`,
    })),
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const base = { q, category, year, volume: volumeId, issue: issueId, sort };

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="eyebrow mb-3">Research library</p>
              <h1 className="font-serif text-[34px] leading-tight tracking-[-0.015em] text-navy-900 sm:text-[42px]">
                Published research at Creator Research.
              </h1>
              <p className="mt-4 max-w-2xl text-[14px] leading-7 text-ink/60">
                Search published papers by title, author or registration ID. Filter the library by
                research category, publication year, volume and issue.
              </p>
            </div>
            <div className="border border-line bg-parchment/60 px-4 py-3">
              <p className="font-serif text-2xl text-navy-900">{total}</p>
              <p className="text-2xs uppercase tracking-[0.12em] text-ink/45">
                {total === 1 ? "Published paper" : "Published papers"}
              </p>
            </div>
          </div>

          <form
            method="get"
            className="mt-9 border border-line bg-paper p-4 shadow-card sm:p-5"
          >
            <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_0.7fr_1fr_1fr_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder="Search title, author, paper ID…"
                  className="h-10 w-full rounded-sm border border-line bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink/35 focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-100"
                />
              </div>
              <select
                name="category"
                defaultValue={category}
                className="h-10 w-full rounded-sm border border-line bg-white px-3 text-[13px] text-ink focus:border-navy-400 focus:outline-none"
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.id} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
              <select
                name="year"
                defaultValue={year}
                className="h-10 w-full rounded-sm border border-line bg-white px-3 text-[13px] text-ink focus:border-navy-400 focus:outline-none"
              >
                <option value="">All years</option>
                {years.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <select
                name="volume"
                defaultValue={volumeId}
                className="h-10 w-full rounded-sm border border-line bg-white px-3 text-[13px] text-ink focus:border-navy-400 focus:outline-none"
              >
                <option value="">All volumes</option>
                {volumes.map((volume) => (
                  <option key={volume.id} value={volume.id}>
                    Volume {volume.number} ({volume.year})
                  </option>
                ))}
              </select>
              <select
                name="issue"
                defaultValue={issueId}
                className="h-10 w-full rounded-sm border border-line bg-white px-3 text-[13px] text-ink focus:border-navy-400 focus:outline-none"
              >
                <option value="">All issues</option>
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    {issue.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
              >
                <Filter className="h-4 w-4" /> Apply
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="flex items-center gap-2 text-xs text-ink/55">
                <span>Sort by</span>
                <select
                  name="sort"
                  defaultValue={sort}
                  className="h-8 rounded-sm border border-line bg-white px-2 text-xs text-navy-900"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="title">Title (A–Z)</option>
                </select>
              </div>
              <div className="flex items-center gap-4">
                <Link href="/publications" className="text-xs text-ink/50 underline underline-offset-4 hover:text-navy-900">
                  Reset filters
                </Link>
                <span className="text-[11px] text-ink/40">
                  {q ? `Searching “${q}”` : "All published research"}
                </span>
              </div>
            </div>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        {papers.length === 0 ? (
          <EmptyState
            icon={Library}
            title="No published papers match your search."
            description="Try a broader search term or reset the filters. Only papers that have completed the publication process appear in this library."
            action={
              <Link
                href="/publications"
                className="inline-flex h-9 items-center rounded-sm border border-line bg-white px-4 text-xs font-medium text-navy-900 hover:bg-parchment"
              >
                Reset the library filters
              </Link>
            }
          />
        ) : (
          <div className="border-t border-line">
            {papers.map((paper) => {
              const volume = paper.publication?.volume;
              const issue = paper.publication?.issue;
              return (
                <article
                  key={paper.id}
                  className="grid gap-4 border-b border-line py-7 sm:grid-cols-[150px_1fr] sm:gap-8"
                >
                  <div className="sm:border-r sm:border-line sm:pr-6">
                    <p className="text-2xs font-semibold uppercase tracking-[0.1em] text-accent">
                      {paper.category.name}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-ink/50">{paper.paperId}</p>
                    <p className="mt-1 text-[11px] text-ink/45">
                      {formatDate(paper.publishedAt)}
                    </p>
                    {volume && issue ? (
                      <p className="mt-1 text-[11px] text-ink/45">
                        Vol. {volume.year}, Issue {issue.number}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-start gap-2">
                      <Link
                        href={`/publications/${paper.paperId}`}
                        className="group font-serif text-[21px] leading-snug text-navy-900 hover:text-accent"
                      >
                        {paper.title}
                      </Link>
                      {paper.isSampleData ? <SampleBadge /> : null}
                    </div>
                    <p className="mt-2 text-[13px] text-ink/60">
                      {paper.authors.map((author) => author.fullName).join(", ")}
                    </p>
                    <p className="mt-3 max-w-3xl text-[13px] leading-6 text-ink/55">
                      {truncate(paper.abstract, 240)}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {paper.keywords.slice(0, 4).map((keyword) => (
                          <span
                            key={keyword}
                            className="border border-line bg-white px-2 py-0.5 text-[10.5px] text-ink/55"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                      <Link
                        href={`/publications/${paper.paperId}`}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-navy-800 hover:text-accent"
                      >
                        Read paper <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8">
          <Pagination page={page} totalPages={totalPages} total={total} base={base} />
        </div>
      </section>
    </>
  );
}
