import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Download,
  FileText,
  Layers,
  Tag,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { SampleBadge } from "@/components/ui/badge";
import { CitationCopy } from "@/components/publications/citation-copy";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ paperId: string }>;
}): Promise<Metadata> {
  const { paperId } = await params;
  const paper = await prisma.researchPaper.findUnique({
    where: { paperId },
    select: { title: true, abstract: true, status: true },
  });
  if (!paper || paper.status !== "PUBLISHED") return { title: "Research paper" };
  return { title: paper.title, description: paper.abstract.slice(0, 160) };
}

export default async function PublishedPaperPage({
  params,
}: {
  params: Promise<{ paperId: string }>;
}) {
  const { paperId } = await params;
  const paper = await prisma.researchPaper.findUnique({
    where: { paperId },
    include: {
      authors: { orderBy: { orderIndex: "asc" } },
      category: true,
      publication: {
        include: {
          volume: true,
          issue: true,
          pdfFile: true,
          certificateFile: true,
        },
      },
    },
  });

  if (!paper || paper.status !== "PUBLISHED" || !paper.publication) {
    notFound();
  }

  const publication = paper.publication;

  // Group affiliations for superscripts
  const affiliationKeys: string[] = [];
  const authorNumbers = paper.authors.map((author) => {
    const key = [author.institution, author.department, author.country]
      .filter(Boolean)
      .join(", ");
    let index = affiliationKeys.indexOf(key);
    if (index === -1) {
      affiliationKeys.push(key);
      index = affiliationKeys.length - 1;
    }
    return { ...author, number: index + 1, affiliation: key };
  });

  const citation = `${paper.authors
    .map((author) => author.fullName)
    .join(", ")} (${publication.volume.year}). ${paper.title}. Creator Research, Volume ${
    publication.volume.number
  }, Issue ${publication.issue.number}${
    publication.pageStart && publication.pageEnd
      ? `, pp. ${publication.pageStart}–${publication.pageEnd}`
      : ""
  }. Registration ID ${paper.paperId}.`;

  const downloadHref = publication.pdfFileId
    ? `/api/files/${publication.pdfFileId}?download=1`
    : null;

  return (
    <>
      <section className="border-b border-line bg-parchment/40">
        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
          <Link
            href="/publications"
            className="inline-flex items-center gap-1.5 text-xs text-ink/55 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the research library
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="text-2xs font-semibold uppercase tracking-[0.14em] text-accent">
              {paper.category.name}
            </span>
            <span className="text-ink/25">·</span>
            <span className="text-[11px] text-ink/50">{paper.researchType}</span>
            {paper.isSampleData ? <SampleBadge /> : null}
          </div>

          <h1 className="mt-3 max-w-4xl font-serif text-[30px] leading-[1.18] tracking-[-0.01em] text-navy-900 sm:text-[40px]">
            {paper.title}
          </h1>

          <div className="mt-5 space-y-1">
            <p className="text-[14px] leading-7 text-ink/75">
              {authorNumbers.map((author, index) => (
                <span key={author.id}>
                  {index > 0 ? ", " : ""}
                  {author.fullName}
                  <sup className="ml-0.5 text-[10px] text-accent">{author.number}</sup>
                </span>
              ))}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11.5px] text-ink/55">
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" /> {paper.paperId}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" /> Published {formatDate(publication.publicationDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Volume {publication.volume.number}, Issue{" "}
              {publication.issue.number} ({publication.volume.year})
            </span>
            {publication.pageStart && publication.pageEnd ? (
              <span>
                pp. {publication.pageStart}–{publication.pageEnd}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_300px] lg:gap-12">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
              Abstract
            </p>
            <div className="mt-4 whitespace-pre-line text-[14.5px] leading-8 text-ink/75">
              {paper.abstract}
            </div>

            <div className="mt-9 border-t border-line pt-6">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
                Keywords
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {paper.keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="inline-flex items-center gap-1.5 border border-line bg-white px-2.5 py-1 text-[11.5px] text-ink/65"
                  >
                    <Tag className="h-3 w-3 text-navy-400" /> {keyword}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-9 border-t border-line pt-6">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
                Author affiliations
              </p>
              <ol className="mt-3 space-y-2">
                {affiliationKeys.map((affiliation, index) => (
                  <li key={affiliation} className="flex gap-3 text-[12.5px] leading-6 text-ink/65">
                    <span className="w-4 shrink-0 text-accent">{index + 1}.</span>
                    {affiliation}
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-9 border border-line bg-white p-5">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
                Citation
              </p>
              <p className="mt-3 text-[13px] leading-7 text-ink/70">{citation}</p>
              <div className="mt-4">
                <CitationCopy citation={citation} />
              </div>
            </div>

            <div className="mt-8">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
                Publication details
              </p>
              <dl className="mt-3 divide-y divide-line border-y border-line text-[12.5px]">
                {[
                  ["Research category", paper.category.name],
                  ["Subject area", paper.subject],
                  ["Research type", paper.researchType],
                  ["Language", paper.language],
                  ["Volume", `Volume ${publication.volume.number} (${publication.volume.year})`],
                  ["Issue", `Issue ${publication.issue.number}`],
                  ["Publication date", formatDate(publication.publicationDate)],
                  ["Registration ID", paper.paperId ?? "—"],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-6 py-2.5">
                    <dt className="text-ink/50">{label}</dt>
                    <dd className="text-right font-medium text-navy-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="border border-line bg-white p-5 shadow-card">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-navy-500" />
                <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/45">
                  Publication
                </p>
              </div>
              <p className="mt-3 font-serif text-lg leading-snug text-navy-900">Creator Research</p>
              <p className="mt-1 text-[12px] text-ink/55">
                Volume {publication.volume.number}, Issue {publication.issue.number} ·{" "}
                {publication.volume.year}
              </p>

              {downloadHref ? (
                <a
                  href={downloadHref}
                  className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-navy-900 text-sm font-medium text-white hover:bg-navy-800"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </a>
              ) : (
                <p className="mt-5 border border-line bg-parchment px-3 py-2 text-[11.5px] text-ink/55">
                  The formatted publication file is being prepared.
                </p>
              )}

              <p className="mt-3 text-[10.5px] leading-5 text-ink/40">
                The formatted publication is generated from the reviewed manuscript using the
                Creator Research template.
              </p>
            </div>

            <div className="border border-line bg-parchment/50 p-5">
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/45">
                Copyright &amp; use
              </p>
              <p className="mt-2 text-[11.5px] leading-6 text-ink/55">
                Copyright remains with the authors. Published papers may be read and cited with
                attribution to the authors and Creator Research.
              </p>
            </div>

            <Link
              href={`/publications?category=${paper.category.slug}`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:text-navy-900"
            >
              More in {paper.category.name} →
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
