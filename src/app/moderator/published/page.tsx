import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, Download, ExternalLink } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge, SampleBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";

export const metadata: Metadata = { title: "Published Research" };

export default async function ModeratorPublishedPage() {
  await requireModerator();

  const publications = await prisma.publication.findMany({
    orderBy: { publicationDate: "desc" },
    include: {
      paper: { include: { researcher: { select: { name: true } }, category: { select: { name: true } } } },
      volume: true,
      issue: true,
      pdfFile: true,
      certificateFile: true,
      publishedBy: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Published research"
        description="The complete published record with formatted documents, certificates and issue assignment."
        actions={
          <Link href="/publications" className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white px-4 text-sm font-medium text-navy-800 hover:bg-parchment">
            <ExternalLink className="h-4 w-4" /> Public library
          </Link>
        }
      />

      <div className="rounded-sm border border-line bg-white shadow-card">
        {publications.length === 0 ? (
          <EmptyState icon={BookOpen} title="No published research" description="Publish an approved paper to build the research library." />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Paper ID</Th>
                <Th>Title</Th>
                <Th>Researcher</Th>
                <Th>Volume / issue</Th>
                <Th>Published by</Th>
                <Th>Date</Th>
                <Th className="text-right">Documents</Th>
              </tr>
            </thead>
            <tbody>
              {publications.map((publication) => (
                <Tr key={publication.id}>
                  <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">{publication.paper.paperId}</Td>
                  <Td className="max-w-[280px]">
                    <Link href={`/moderator/submissions/${publication.paper.id}`} className="font-serif text-[13px] leading-5 text-navy-900 hover:text-accent">
                      {truncate(publication.paper.title, 60)}
                    </Link>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-ink/40">
                      {publication.paper.category.name}
                      {publication.paper.isSampleData ? <SampleBadge /> : null}
                    </span>
                  </Td>
                  <Td className="text-[11.5px] text-ink/60">{publication.paper.researcher.name}</Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-ink/60">
                    Vol. {publication.volume.number}, Issue {publication.issue.number} ({publication.volume.year})
                  </Td>
                  <Td className="text-[11px] text-ink/45">{publication.publishedBy?.name ?? "—"}</Td>
                  <Td className="whitespace-nowrap text-[11px] text-ink/45">{formatDate(publication.publicationDate)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      {publication.pdfFile ? (
                        <a href={`/api/files/${publication.pdfFile.id}?download=1`} className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[10.5px] font-medium text-navy-800 hover:bg-parchment">
                          <Download className="h-3 w-3" /> PDF
                        </a>
                      ) : null}
                      {publication.certificateFile ? (
                        <a href={`/api/files/${publication.certificateFile.id}?download=1`} className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[10.5px] font-medium text-navy-800 hover:bg-parchment">
                          <Award className="h-3 w-3" /> Certificate
                        </a>
                      ) : null}
                      <Badge tone="success">Published</Badge>
                    </div>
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
