import Link from "next/link";
import { BookOpen, Layers, SearchX } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { PublicationControls } from "@/components/staff/publication-controls";

export async function PublicationQueue({
  basePath,
  eyebrow,
}: {
  basePath: string;
  eyebrow: string;
}) {
  const [papers, volumes] = await Promise.all([
    prisma.researchPaper.findMany({
      where: { status: { in: ["APPROVED", "READY_FOR_PUBLICATION"] } },
      orderBy: { decisionAt: "asc" },
      include: {
        researcher: { select: { name: true } },
        category: { select: { name: true } },
        files: { where: { kind: "PUBLICATION" }, orderBy: { createdAt: "desc" } },
        publication: { include: { volume: true, issue: true } },
      },
    }),
    prisma.publicationVolume.findMany({
      orderBy: [{ year: "desc" }, { number: "desc" }],
      include: { issues: { orderBy: { number: "asc" } } },
    }),
  ]);

  const volumeOptions = volumes.map((volume) => ({
    id: volume.id,
    label: `Volume ${volume.number} (${volume.year})`,
    issues: volume.issues.map((issue) => ({
      id: issue.id,
      label: `Issue ${issue.number}${issue.title ? ` — ${issue.title}` : ""}`,
    })),
  }));

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title="Publication queue"
        description="Approved papers awaiting formatting and volume/issue assignment. Approval alone does not publish a paper."
        actions={
          basePath.startsWith("/moderator") ? (
            <Link
              href="/moderator/volumes"
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-line bg-white px-4 text-sm font-medium text-navy-800 hover:bg-parchment"
            >
              <BookOpen className="h-4 w-4" /> Manage volumes
            </Link>
          ) : null
        }
      />

      {papers.length === 0 ? (
        <div className="rounded-sm border border-line bg-white shadow-card">
          <EmptyState
            icon={SearchX}
            title="Nothing awaiting publication"
            description="Papers appear here once an editorial reviewer approves them."
            action={
              <Link href={`${basePath.replace("/publication", "/submissions")}?status=APPROVED`} className="text-xs font-medium text-accent hover:text-navy-900">
                Review approved papers →
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-5">
          {papers.map((paper) => {
            const prepared = paper.files[0] ?? null;
            return (
              <Card key={paper.id}>
                <CardHeader
                  eyebrow={`${paper.category.name} · ${paper.paperId ?? "No ID"}`}
                  title={truncate(paper.title, 110)}
                  description={`${paper.researcher.name} · Approved ${formatDate(paper.decisionAt)}`}
                  action={
                    <div className="flex items-center gap-2">
                      <StatusBadge status={paper.status} />
                      {paper.isSampleData ? <Badge tone="neutral">Sample data</Badge> : null}
                    </div>
                  }
                />
                <CardBody className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/45">Assigned</p>
                      <p className="mt-1 text-[12px] text-navy-900">
                        {paper.publication
                          ? `Vol. ${paper.publication.volume.number}, Issue ${paper.publication.issue.number}`
                          : "Not yet assigned"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/45">Details</p>
                      <Link
                        href={`${basePath.replace("/publication", "/submissions")}/${paper.id}`}
                        className="mt-1 inline-flex items-center gap-1 text-[12px] text-accent hover:text-navy-900"
                      >
                        <Layers className="h-3 w-3" /> Open submission record
                      </Link>
                    </div>
                  </div>

                  <PublicationControls
                    paperId={paper.id}
                    registrationId={paper.paperId ?? "This paper"}
                    preparedFileId={prepared?.id ?? null}
                    volumes={volumeOptions}
                    defaultDate={today}
                    canPrepare
                    canPublish
                  />
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
