import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PaperStatus, ResearchCategory, ResearchPaper, User } from "@prisma/client";
import { formatDate, truncate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";

export type StaffPaperRow = ResearchPaper & {
  category: Pick<ResearchCategory, "name">;
  researcher: Pick<User, "name" | "email">;
};

export function StaffPaperTable({
  papers,
  basePath,
  showResearcher = true,
}: {
  papers: StaffPaperRow[];
  basePath: string;
  showResearcher?: boolean;
}) {
  return (
    <TableWrap>
      <thead>
        <tr>
          <Th>Paper ID</Th>
          <Th>Title</Th>
          {showResearcher ? <Th>Researcher</Th> : null}
          <Th>Category</Th>
          <Th>Submitted</Th>
          <Th>Status</Th>
          <Th className="text-right">Open</Th>
        </tr>
      </thead>
      <tbody>
        {papers.map((paper) => (
          <Tr key={paper.id}>
            <Td className="whitespace-nowrap font-mono text-[11px] text-ink/55">{paper.paperId ?? "—"}</Td>
            <Td className="max-w-[300px]">
              <Link
                href={`${basePath}/${paper.id}`}
                className="font-serif text-[14px] leading-5 text-navy-900 hover:text-accent"
              >
                {truncate(paper.title, 70)}
              </Link>
              {paper.isSampleData ? (
                <span className="mt-1 block text-[10px] uppercase tracking-wide text-ink/35">Sample data</span>
              ) : null}
            </Td>
            {showResearcher ? (
              <Td className="max-w-[160px]">
                <span className="block truncate text-[12px] text-navy-900">{paper.researcher.name}</span>
                <span className="block truncate text-[10.5px] text-ink/40">{paper.researcher.email}</span>
              </Td>
            ) : null}
            <Td className="whitespace-nowrap text-[12px] text-ink/55">{paper.category.name}</Td>
            <Td className="whitespace-nowrap text-[12px] text-ink/55">{formatDate(paper.submittedAt)}</Td>
            <Td><StatusBadge status={paper.status as PaperStatus} /></Td>
            <Td className="text-right">
              <Link
                href={`${basePath}/${paper.id}`}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-navy-900"
              >
                Review <ArrowRight className="h-3 w-3" />
              </Link>
            </Td>
          </Tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
