import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, Award, Library } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { SampleBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Published Papers" };

export default async function AdminPublishedPage() {
  await requireRole(["ADMIN", "MODERATOR"]);

  const publications = await prisma.publication.findMany({
    orderBy: { publicationDate: "desc" },
    include: {
      paper: {
        include: {
          researcher: { select: { name: true } },
          category: { select: { name: true } },
        },
      },
      volume: true,
      issue: true,
      pdfFile: true,
      certificateFile: true,
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Editorial workspace"
        title="Published research"
        description="Every paper published in the Creator Research digital library, with its formatted document and certificate."
        actions={
          <Link
            href="/publications"
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white px-4 text-sm font-medium text-navy-800 hover:bg-parchment"
          >
            <ExternalLink className="h-4 w-4" /> Public library
          </Link>
        }
      />

      <div className="rounded-sm border border-line bg-white shadow-card">
        {publications.length === 0 ? (
          <EmptyState icon={Library} title="No published papers" description="Publish an approved paper from the publication queue." />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Paper ID</Th>
                <Th>Title</Th>
                <Th>Authors / researcher</Th>
                <Th>Volume / issue</Th>
                <Th>Published</Th>
                <Th className="text-right">Files</Th>
              </tr>
            </thead>
            <tbody>
              {publications.map((publication) => (
                <Tr key={publication.id}>
                  <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">{publication.paper.paperId}</Td>
                  <Td className="max-w-[300px]">
                    <Link
                      href={`/admin/submissions/${publication.paper.id}`}
                      className="font-serif text-[13.5px] leading-5 text-navy-900 hover:text-accent"
                    >
                      {truncate(publication.paper.title, 66)}
                    </Link>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-ink/40">
                      {publication.paper.category.name}
                      {publication.paper.isSampleData ? <SampleBadge /> : null}
                    </span>
                  </Td>
                  <Td className="text-[12px] text-ink/60">{publication.paper.researcher.name}</Td>
                  <Td className="whitespace-nowrap text-[12px] text-ink/60">
                    Vol. {publication.volume.number}, Issue {publication.issue.number} ({publication.volume.year})
                  </Td>
                  <Td className="whitespace-nowrap text-[12px] text-ink/55">{formatDate(publication.publicationDate)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      {publication.pdfFile ? (
                        <a
                          href={`/api/files/${publication.pdfFile.id}?download=1`}
                          className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[10.5px] font-medium text-navy-800 hover:bg-parchment"
                        >
                          <Download className="h-3 w-3" /> PDF
                        </a>
                      ) : null}
                      {publication.certificateFile ? (
                        <a
                          href={`/api/files/${publication.certificateFile.id}?download=1`}
                          className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[10.5px] font-medium text-navy-800 hover:bg-parchment"
                        >
                          <Award className="h-3 w-3" /> Certificate
                        </a>
                      ) : null}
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
