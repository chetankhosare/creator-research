import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import type { ReviewDecision } from "@prisma/client";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";

export const metadata: Metadata = { title: "Review Management" };

const DECISIONS: ReviewDecision[] = ["APPROVE", "REJECT", "REQUEST_REVISION", "COMMENT"];

const toneFor = (decision: ReviewDecision) =>
  decision === "APPROVE" ? "success" : decision === "REJECT" ? "danger" : decision === "REQUEST_REVISION" ? "warning" : "info";

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const params = await searchParams;
  const decisionParam = typeof params.decision === "string" ? params.decision : "";
  const decision = DECISIONS.includes(decisionParam as ReviewDecision) ? (decisionParam as ReviewDecision) : undefined;

  const [reviews, grouped] = await Promise.all([
    prisma.paperReview.findMany({
      where: decision ? { decision } : {},
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        paper: { select: { id: true, title: true, paperId: true, status: true } },
        reviewer: { select: { name: true, email: true } },
      },
    }),
    prisma.paperReview.groupBy({ by: ["decision"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.decision, row._count._all])) as Record<string, number>;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Review management"
        description="Every editorial decision and comment recorded by administrators."
      />

      <div className="flex flex-wrap gap-2">
        <Link
          href="/moderator/reviews"
          className={`rounded-sm border px-2.5 py-1 text-[11px] ${
            !decision ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink/60 hover:bg-parchment"
          }`}
        >
          All <span className="font-semibold">{Object.values(counts).reduce((sum, value) => sum + value, 0)}</span>
        </Link>
        {DECISIONS.map((item) => (
          <Link
            key={item}
            href={`/moderator/reviews?decision=${item}`}
            className={`rounded-sm border px-2.5 py-1 text-[11px] ${
              decision === item ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink/60 hover:bg-parchment"
            }`}
          >
            {item.replace("_", " ")} <span className="font-semibold">{counts[item] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {reviews.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="No reviews recorded" description="Editorial decisions appear here once reviewers act on submissions." />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Paper</Th>
                <Th>Decision</Th>
                <Th>Reviewer</Th>
                <Th>Comments</Th>
                <Th>Recorded</Th>
                <Th className="text-right">Open</Th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <Tr key={review.id}>
                  <Td className="max-w-[300px]">
                    <Link href={`/moderator/submissions/${review.paper.id}`} className="font-serif text-[13px] leading-5 text-navy-900 hover:text-accent">
                      {truncate(review.paper.title, 64)}
                    </Link>
                    <span className="block font-mono text-[10px] text-ink/40">{review.paper.paperId ?? "—"}</span>
                  </Td>
                  <Td><Badge tone={toneFor(review.decision)}>{review.decision.replace("_", " ")}</Badge></Td>
                  <Td className="text-[11.5px] text-ink/60">{review.reviewer.name}</Td>
                  <Td className="max-w-[280px] text-[11px] leading-5 text-ink/50">{truncate(review.comments ?? "—", 100)}</Td>
                  <Td className="whitespace-nowrap text-[11px] text-ink/45">{formatDateTime(review.createdAt)}</Td>
                  <Td className="text-right">
                    <Link href={`/moderator/submissions/${review.paper.id}`} className="text-[11px] font-medium text-accent hover:text-navy-900">
                      Open
                    </Link>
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
