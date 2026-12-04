import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  FileText,
  History,
  MessageSquare,
  Users,
} from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatBytes, formatDate, formatDateTime } from "@/lib/utils";
import { Alert, PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { RevisionForm } from "@/components/researcher/revision-form";
import { PAPER_STATUS } from "@/lib/constants";

export const metadata: Metadata = { title: "Submission details" };

export default async function SubmissionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;
  const query = await searchParams;

  const paper = await prisma.researchPaper.findUnique({
    where: { id },
    include: {
      category: true,
      authors: { orderBy: { orderIndex: "asc" } },
      files: { orderBy: { createdAt: "desc" } },
      versions: { orderBy: { version: "asc" }, include: { file: true } },
      reviews: { orderBy: { createdAt: "desc" }, include: { reviewer: { select: { name: true } } } },
      statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { name: true } } } },
      publication: { include: { volume: true, issue: true, pdfFile: true, certificateFile: true } },
    },
  });

  if (!paper || paper.researcherId !== user.id) notFound();

  const settings = await getSettings();
  const maxUploadMb = Number(settings["submissions.maxUploadMb"] || 15);
  const manuscript = paper.files.find(
    (file) => file.kind === "MANUSCRIPT" || file.kind === "REVISION",
  );

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/submissions"
        className="inline-flex items-center gap-1.5 text-xs text-ink/50 hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to my submissions
      </Link>

      {query.submitted === "1" ? (
        <Alert tone="success" title="Manuscript submitted">
          Your paper is in the editorial queue. You will be notified by email and in your dashboard at
          every stage.
        </Alert>
      ) : null}

      <PageHeader
        eyebrow={paper.paperId ?? "Draft submission"}
        title={paper.title}
        description={`${paper.category.name} · ${paper.researchType} · ${paper.language}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={paper.status} />
            {manuscript ? (
              <a
                href={`/api/files/${manuscript.id}?download=1`}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-line bg-white px-3 text-xs font-medium text-navy-800 hover:bg-parchment"
              >
                <Download className="h-3.5 w-3.5" /> Manuscript
              </a>
            ) : null}
            {paper.status === "PUBLISHED" && paper.paperId ? (
              <Link
                href={`/publications/${paper.paperId}`}
                className="inline-flex h-9 items-center gap-2 rounded-sm bg-navy-900 px-3 text-xs font-medium text-white hover:bg-navy-800"
              >
                <Award className="h-3.5 w-3.5" /> Published record
              </Link>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {paper.status === "REVISION_REQUESTED" ? (
            <Card>
              <CardHeader title="Upload revised manuscript" description="Address the editorial instructions and upload the revised document." />
              <CardBody>
                <RevisionForm
                  paperId={paper.id}
                  instructions={paper.revisionInstructions || "See the reviewer comments below."}
                  maxUploadMb={maxUploadMb}
                />
              </CardBody>
            </Card>
          ) : null}

          {paper.status === "REJECTED" && paper.rejectionReason ? (
            <Alert tone="danger" title="Editorial decision: not accepted">
              {paper.rejectionReason}
            </Alert>
          ) : null}

          <Card>
            <CardHeader title="Manuscript details" description="The information recorded with this submission." />
            <CardBody className="space-y-5">
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Abstract</p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-ink/70">{paper.abstract}</p>
              </div>
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Keywords</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {paper.keywords.map((keyword) => (
                    <Badge key={keyword} tone="navy">{keyword}</Badge>
                  ))}
                </div>
              </div>
              <dl className="grid gap-x-6 gap-y-3 border-t border-line pt-4 text-[12.5px] sm:grid-cols-2">
                {[
                  ["Registration ID", paper.paperId ?? "Assigned on submission"],
                  ["Research category", paper.category.name],
                  ["Subject area", paper.subject],
                  ["Research type", paper.researchType],
                  ["Language", paper.language],
                  ["Submitted", formatDateTime(paper.submittedAt)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-ink/45">{label}</dt>
                    <dd className="mt-0.5 font-medium text-navy-900">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Authors" description="Author order and corresponding author as submitted." />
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
                      {author.designation ? <span className="block text-[10.5px] font-normal text-ink/40">{author.designation}</span> : null}
                    </Td>
                    <Td className="text-[12px] text-ink/60">
                      {author.institution}
                      <span className="block text-[10.5px] text-ink/40">{[author.department, author.country].filter(Boolean).join(", ")}</span>
                    </Td>
                    <Td className="text-[11.5px] text-ink/55">{author.email}</Td>
                    <Td>
                      {author.isCorresponding ? (
                        <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Yes</Badge>
                      ) : (
                        <span className="text-[11px] text-ink/35">—</span>
                      )}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          </Card>

          <Card>
            <CardHeader title="Files & versions" description="Every uploaded version is retained in the submission record." />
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
                    <Td colSpan={5} className="py-6 text-center text-ink/45">No files uploaded yet.</Td>
                  </Tr>
                ) : (
                  paper.versions.map((version) => (
                    <Tr key={version.id}>
                      <Td className="font-mono text-[11.5px] text-ink/60">v{version.version}</Td>
                      <Td className="text-[12.5px] text-navy-900">
                        {version.file?.originalName ?? "File unavailable"}
                        {version.note ? <span className="block text-[10.5px] text-ink/40">{version.note}</span> : null}
                      </Td>
                      <Td className="text-[11.5px] text-ink/55">{version.file ? formatBytes(version.file.sizeBytes) : "—"}</Td>
                      <Td className="whitespace-nowrap text-[11.5px] text-ink/55">{formatDate(version.createdAt)}</Td>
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
            <CardHeader title="Editorial reviews" description="Decisions and comments recorded during review." />
            <CardBody className="space-y-4">
              {paper.reviews.length === 0 ? (
                <p className="text-[12.5px] text-ink/50">No editorial reviews have been recorded yet.</p>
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
                        {review.decision === "APPROVE"
                          ? "Approved"
                          : review.decision === "REJECT"
                            ? "Rejected"
                            : review.decision === "REQUEST_REVISION"
                              ? "Revision requested"
                              : "Comment"}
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
            <CardHeader title="Submission timeline" eyebrow="Workflow" />
            <CardBody className="p-0">
              <ol className="divide-y divide-line">
                {paper.statusHistory.length === 0 ? (
                  <li className="px-5 py-6 text-center text-[12px] text-ink/45">No workflow events recorded.</li>
                ) : (
                  paper.statusHistory.map((event, index) => (
                    <li key={event.id} className="flex gap-3 px-5 py-3.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-white text-[10px] font-semibold text-navy-700">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-medium text-navy-900">
                          {PAPER_STATUS[event.toStatus].label}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-ink/40">
                          {formatDateTime(event.createdAt)}
                          {event.changedBy ? ` · ${event.changedBy.name}` : ""}
                        </p>
                        {event.note ? (
                          <p className="mt-1 text-[11.5px] leading-5 text-ink/55">{event.note}</p>
                        ) : null}
                      </div>
                    </li>
                  ))
                )}
              </ol>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Current status" />
            <CardBody>
              <StatusBadge status={paper.status} />
              <p className="mt-2 text-[12.5px] leading-6 text-ink/60">
                {PAPER_STATUS[paper.status].description}
              </p>
              <div className="mt-4 space-y-2 border-t border-line pt-4 text-[11.5px] text-ink/55">
                <p className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> {paper.paperId ?? "ID assigned on submission"}</p>
                <p className="inline-flex items-center gap-1.5"><History className="h-3.5 w-3.5" /> Updated {formatDateTime(paper.updatedAt)}</p>
                <p className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> {paper.authors.length} author{paper.authors.length === 1 ? "" : "s"}</p>
              </div>
            </CardBody>
          </Card>

          {paper.publication ? (
            <Card>
              <CardHeader title="Publication" eyebrow={paper.publication.volume.year.toString()} />
              <CardBody className="space-y-2">
                <p className="text-[12.5px] text-ink/65">
                  Volume {paper.publication.volume.number}, Issue {paper.publication.issue.number} ·{" "}
                  {formatDate(paper.publication.publicationDate)}
                </p>
                {paper.publication.pageStart && paper.publication.pageEnd ? (
                  <p className="text-[11.5px] text-ink/45">
                    pp. {paper.publication.pageStart}–{paper.publication.pageEnd}
                  </p>
                ) : null}
                <div className="flex flex-col gap-2 pt-2">
                  {paper.publication.pdfFile ? (
                    <a
                      href={`/api/files/${paper.publication.pdfFile.id}?download=1`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-navy-900 text-xs font-medium text-white hover:bg-navy-800"
                    >
                      <Download className="h-3.5 w-3.5" /> Publication PDF
                    </a>
                  ) : null}
                  {paper.publication.certificateFile ? (
                    <a
                      href={`/api/files/${paper.publication.certificateFile.id}?download=1`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-line bg-white text-xs font-medium text-navy-800 hover:bg-parchment"
                    >
                      <Award className="h-3.5 w-3.5" /> Certificate
                    </a>
                  ) : null}
                  {paper.paperId ? (
                    <Link
                      href={`/publications/${paper.paperId}`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-line bg-white text-xs font-medium text-accent hover:bg-parchment"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Public record
                    </Link>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
