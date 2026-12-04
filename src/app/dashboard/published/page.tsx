import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, Download, ExternalLink } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SampleBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Published Papers" };

export default async function PublishedPapersPage() {
  const user = await requireActiveUser();

  const papers = await prisma.researchPaper.findMany({
    where: { researcherId: user.id, status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    include: {
      category: true,
      publication: { include: { volume: true, issue: true, pdfFile: true, certificateFile: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Researcher workspace"
        title="Published papers"
        description="Your work in the Creator Research digital library, with the formatted publication and certificate."
      />

      {papers.length === 0 ? (
        <div className="rounded-sm border border-line bg-white shadow-card">
          <EmptyState
            icon={BookOpen}
            title="No published papers yet"
            description="Approved papers are formatted and assigned to a volume and issue before they appear here."
            action={
              <Link href="/dashboard/submissions" className="text-xs font-medium text-accent hover:text-navy-900">
                Review your submissions →
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {papers.map((paper) => (
            <Card key={paper.id}>
              <CardHeader
                eyebrow={paper.category.name}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {paper.title}
                    {paper.isSampleData ? <SampleBadge /> : null}
                  </span>
                }
                description={paper.publication ? `Volume ${paper.publication.volume.number}, Issue ${paper.publication.issue.number} · ${formatDate(paper.publication.publicationDate)}` : undefined}
              />
              <CardBody className="space-y-4">
                <p className="text-[12.5px] leading-6 text-ink/60">
                  {paper.abstract.slice(0, 260)}
                  {paper.abstract.length > 260 ? "…" : ""}
                </p>
                <p className="font-mono text-[11px] text-ink/45">{paper.paperId}</p>
                <div className="flex flex-wrap gap-2">
                  {paper.paperId ? (
                    <Link
                      href={`/publications/${paper.paperId}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-navy-900 px-3 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Public record
                    </Link>
                  ) : null}
                  {paper.publication?.pdfFile ? (
                    <a
                      href={`/api/files/${paper.publication.pdfFile.id}?download=1`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-navy-800 hover:bg-parchment"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </a>
                  ) : null}
                  {paper.publication?.certificateFile ? (
                    <a
                      href={`/api/files/${paper.publication.certificateFile.id}?download=1`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-navy-800 hover:bg-parchment"
                    >
                      <Award className="h-3.5 w-3.5" /> Certificate
                    </a>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
