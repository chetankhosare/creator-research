import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  History,
  ShieldAlert,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { formatBytes, formatDateTime } from "@/lib/utils";
import { Alert, PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { ReviewPanel } from "@/components/staff/review-panel";
import { startReviewAction } from "@/lib/actions/review";
import { PAPER_STATUS } from "@/lib/constants";

const REVIEWABLE = ["SUBMITTED", "RESUBMITTED", "UNDER_REVIEW"];

export async function PaperReviewWorkspace({
  paperId,
  basePath,
  flags,
}: {
  paperId: string;
  basePath: string;
  flags?: { started?: boolean; error?: boolean };
}) {
  const paper = await prisma.researchPaper.findUnique({
    where: { id: paperId },
    include: {
      researcher: true,
      category: true,
      authors: { orderBy: { orderIndex: "asc" } },
      files: { orderBy: { createdAt: "desc" } },
      versions: { orderBy: { version: "asc" }, include: { file: true } },
      reviews: { orderBy: { createdAt: "desc" }, include: { reviewer: { select: { name: true } } } },
      statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { name: true } } } },
      publication: { include: { volume: true, issue: true, pdfFile: true, certificateFile: true } },
    },
  });

  if (!paper) notFound();

  const prepared = paper.files.find((file) => file.kind === "PUBLICATION");
  const reviewable = REVIEWABLE.includes(paper.status);
  const latestDecision = paper.reviews[0];

  return (
    <div className="space-y-6">
      <Link href={basePath} className="inline-flex items-center gap-1.5 text-xs text-ink/50 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to submissions
      </Link>

      {flags?.started ? (
        <Alert tone="success" title="Review started">
          The paper is now marked under editorial review and the researcher has been notified.
        </Alert>
      ) : null}
      {flags?.error ? (
        <Alert tone="warning" title="No change made">
          This paper is not in a state that allows that action. Its current status is{" "}
          {PAPER_STATUS[paper.status].label}.
        </Alert>
      ) : null}

      <PageHeader
        eyebrow={paper.paperId ?? "Unsubmitted"}
        title={paper.title}
        description={`${paper.researcher.name} · ${paper.researcher.email}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={paper.status} />
            {paper.isSampleData ? <Badge tone="neutral">Sample data</Badge> : null}
            {prepared ? (
              <Link
                href={`/api/files/${prepared.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-navy-800 hover:bg-parchment"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Publication preview
              </Link>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Manuscript" eyebrow={paper.category.name} />
            <CardBody className="space-y-5">
              <div className="grid gap-x-6 gap-y-3 text-[12.5px] sm:grid-cols-2">
                {[
                  ["Registration ID", paper.paperId ?? "—"],
                  ["Research type", paper.researchType],
                  ["Subject area", paper.subject],
                  ["Language", paper.language],
                  ["Submitted", formatDateTime(paper.submittedAt)],
                  ["Decision recorded", formatDateTime(paper.decisionAt)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-ink/45">{label}</p>
                    <p className="mt-0.5 font-medium text-navy-900">{value}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-line pt-4">
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Abstract</p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-ink/70">{paper.abstract}</p>
              </div>
              <div className="border-t border-line pt-4">
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Keywords</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {paper.keywords.map((keyword) => (
                    <Badge key={keyword} tone="navy">{keyword}</Badge>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Authors" />
            <TableWrap>
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>Name</Th>
                  <Th>Institution</Th>
                  <Th>Email</Th>
                  <Th>Corresponding</Th>
                </tr>
              </thead>
              <tbody>
                {paper.authors.map((author, index) => (
                  <Tr key={author.id}>
                    <Td className="text-ink/45">{index + 1}</Td>
                    <Td className="font-medium text-navy-900">
                      {author.fullName}
                      <span className="block text-[10.5px] font-normal text-ink/40">
                        {[author.designation, author.department].filter(Boolean).join(", ")}
                      </span>
                    </Td>
                    <Td className="text-[12px] text-ink/60">
                      {author.institution}
                      <span className="block text-[10.5px] text-ink/40">{author.country}</span>
                    </Td>
                    <Td className="text-[11.5px] text-ink/55">{author.email}</Td>
                    <Td>
                      {author.isCorresponding ? (
                        <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Yes</Badge>
                      ) : (
                        <span className="text-[11px] text-ink/30">—</span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          </Card>

          <Card>
            <CardHeader title="Manuscript files" description="The original submission and all revisions are retained." />
            <TableWrap>
              <thead>
                <tr>
                  <Th>Version</Th>
                  <Th>File</Th>
                  <Th>Size</Th>
                  <Th>Uploaded</Th>
                  <Th className="text-right">Download</Th>
                </tr>
              </thead>
              <tbody>
                {paper.versions.length === 0 ? (
                  <Tr>
                    <Td colSpan={5} className="py-6 text-center text-ink/45">No manuscript files.</Td>
                  </Tr>
                ) : (
                  paper.versions.map((version) => (
                    <Tr key={version.id}>
                      <Td className="font-mono text-[11.5px] text-ink/60">v{version.version}</Td>
                      <Td className="text-[12.5px] text-navy-900">
                        {version.file?.originalName ?? "—"}
                        {version.note ? <span className="block text-[10.5px] text-ink/40">{version.note}</span> : null}
                      </Td>
                      <Td className="text-[11.5px] text-ink/55">{version.file ? formatBytes(version.file.sizeBytes) : "—"}</Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-ink/55">{formatDateTime(version.createdAt)}</Td>
                      <Td className="text-right">
                        {version.file ? (
                          <a
                            href={`/api/files/${version.file.id}?download=1`}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:text-navy-900"
                          >
                            <Download className="h-3 w-3" /> Download
                          </a>
                        ) : (
                          <span className="text-[11px] text-ink/30">—</span>
                        )}
                      </Td>
                    </Tr>
                  ))
                )}
              </tbody>
            </TableWrap>
          </Card>

          <Card>
            <CardHeader title="Review history" description="Every decision and comment recorded for this submission." />
            <CardBody className="space-y-4">
              {paper.reviews.length === 0 ? (
                <p className="text-[12.5px] text-ink/50">No reviews recorded yet.</p>
              ) : (
                paper.reviews.map((review) => (
                  <div key={review.id} className="border border-line bg-parchment/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        tone={
                          review.decision === "APPROVE"
                            ? "success"
                            : review.decision === "REJECT"
                              ? "danger"
                              : review.decision === "REQUEST_REVISION"
                                ? "warning"
                                : "info"
                        }
                      >
                        {review.decision.replace("_", " ")}
                      </Badge>
                      <span className="text-[10.5px] text-ink/40">
                        {review.reviewer.name} · {formatDateTime(review.createdAt)}
                      </span>
                    </div>
                    {review.comments ? (
                      <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-ink/70">{review.comments}</p>
                    ) : null}
                    {review.rejectionReason ? (
                      <p className="mt-2 text-[12px] leading-6 text-rose-800">Reason: {review.rejectionReason}</p>
                    ) : null}
                    {review.revisionInstructions ? (
                      <p className="mt-2 text-[12px] leading-6 text-amber-800">Instructions: {review.revisionInstructions}</p>
                    ) : null}
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Editorial action" eyebrow="Decision" />
            <CardBody>
              {paper.status === "SUBMITTED" || paper.status === "RESUBMITTED" ? (
                <form action={startReviewAction} className="mb-4">
                  <input type="hidden" name="paperId" value={paper.id} />
                  <input type="hidden" name="returnTo" value={`${basePath}/${paper.id}`} />
                  <button
                    type="submit"
                    className="inline-flex h-9 w-full items-center justify-center rounded-sm border border-navy-300 bg-white text-xs font-medium text-navy-800 hover:bg-navy-50"
                  >
                    Start editorial review
                  </button>
                </form>
              ) : null}

              {reviewable ? (
                <ReviewPanel paperId={paper.id} />
              ) : (
                <div className="space-y-3">
                  <StatusBadge status={paper.status} />
                  <p className="text-[12px] leading-6 text-ink/55">
                    {PAPER_STATUS[paper.status].description}
                  </p>
                  {latestDecision ? (
                    <p className="text-[11px] leading-5 text-ink/40">
                      Last decision: {latestDecision.decision.replace("_", " ")} by {latestDecision.reviewer.name}.
                    </p>
                  ) : null}
                  {paper.status === "APPROVED" || paper.status === "READY_FOR_PUBLICATION" ? (
                    <Link
                      href={basePath === "/moderator/submissions" ? "/moderator/publication" : "/admin/publication"}
                      className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-navy-900 px-3 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      Open publication queue
                    </Link>
                  ) : null}
                </div>
              )}
            </CardBody>
          </Card>

          {paper.status === "REVISION_REQUESTED" && paper.revisionInstructions ? (
            <Alert tone="warning" title="Awaiting author revision">
              {paper.revisionInstructions}
            </Alert>
          ) : null}
          {paper.status === "REJECTED" && paper.rejectionReason ? (
            <Alert tone="danger" title="Rejected">
              {paper.rejectionReason}
            </Alert>
          ) : null}

          <Card>
            <CardHeader title="Workflow timeline" />
            <CardBody className="p-0">
              <ol className="divide-y divide-line">
                {paper.statusHistory.map((event, index) => (
                  <li key={event.id} className="flex gap-3 px-5 py-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-white text-[10px] font-semibold text-navy-700">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[12px] font-medium text-navy-900">{PAPER_STATUS[event.toStatus].label}</p>
                      <p className="text-[10.5px] text-ink/40">
                        {formatDateTime(event.createdAt)}
                        {event.changedBy ? ` · ${event.changedBy.name}` : ""}
                      </p>
                      {event.note ? <p className="mt-0.5 text-[11px] leading-5 text-ink/55">{event.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>

          {paper.publication ? (
            <Card>
              <CardHeader title="Publication record" />
              <CardBody className="space-y-2 text-[12px] text-ink/60">
                <p>
                  Volume {paper.publication.volume.number}, Issue {paper.publication.issue.number} (
                  {paper.publication.volume.year})
                </p>
                {paper.publication.pageStart && paper.publication.pageEnd ? (
                  <p>pp. {paper.publication.pageStart}–{paper.publication.pageEnd}</p>
                ) : null}
                {paper.paperId ? (
                  <Link href={`/publications/${paper.paperId}`} className="inline-flex items-center gap-1 text-accent hover:text-navy-900">
                    <ExternalLink className="h-3 w-3" /> Public record
                  </Link>
                ) : null}
                {paper.publication.certificateFile ? (
                  <a
                    href={`/api/files/${paper.publication.certificateFile.id}?download=1`}
                    className="flex items-center gap-1 text-accent hover:text-navy-900"
                  >
                    <Download className="h-3 w-3" /> Certificate
                  </a>
                ) : null}
              </CardBody>
            </Card>
          ) : null}

          <div className="rounded-sm border border-line bg-white p-4 text-[11px] leading-5 text-ink/45">
            <p className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.1em] text-ink/50">
              <ShieldAlert className="h-3.5 w-3.5" /> Confidential
            </p>
            <p className="mt-1.5">
              Manuscripts are private. Only the researcher, administrators and the moderator can open
              these files. Published PDFs become public after publication.
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5">
              <FileText className="h-3 w-3" /> {paper.paperId ?? "No registration ID"}
            </p>
            <p className="inline-flex items-center gap-1.5">
              <History className="h-3 w-3" /> {paper.statusHistory.length} workflow events
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
