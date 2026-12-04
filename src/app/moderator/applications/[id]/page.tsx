import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, ShieldAlert } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { Alert, PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ApplicationDecisionForm } from "@/components/moderator/application-decision-form";
import { APPLICATION_STATUS, ROLE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Review Application" };

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireModerator();
  const { id } = await params;

  const application = await prisma.adminAccessApplication.findUnique({
    where: { id },
    include: {
      applicant: { include: { profile: true } },
      reviewedBy: { select: { name: true } },
    },
  });

  if (!application) notFound();

  const previous = await prisma.adminAccessApplication.findMany({
    where: { applicantUserId: application.applicantUserId, NOT: { id } },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const approved = application.status === "APPROVED";

  return (
    <div className="space-y-6">
      <Link href="/moderator/applications" className="inline-flex items-center gap-1.5 text-xs text-ink/50 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to applications
      </Link>

      <PageHeader
        eyebrow="Application review"
        title={application.applicant.name}
        description={`${application.organization} · ${application.designation}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                approved
                  ? "success"
                  : application.status === "REJECTED"
                    ? "danger"
                    : application.status === "INFORMATION_REQUIRED"
                      ? "warning"
                      : application.status === "UNDER_REVIEW"
                        ? "info"
                        : "navy"
              }
            >
              {APPLICATION_STATUS[application.status].label}
            </Badge>
            <Badge tone="neutral">{ROLE_LABELS[application.applicant.role]}</Badge>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {approved ? (
            <Alert tone="success" title="Approved">
              This applicant has administrative access. The decision was recorded by{" "}
              {application.reviewedBy?.name ?? "the moderator"} on {formatDateTime(application.reviewedAt)}.
            </Alert>
          ) : null}

          <Card>
            <CardHeader title="Application details" eyebrow={`Submitted ${formatDateTime(application.createdAt)}`} />
            <CardBody className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Applicant</p>
                  <p className="mt-1 text-[13px] font-medium text-navy-900">{application.applicant.name}</p>
                  <p className="text-[11.5px] text-ink/55">{application.applicant.email}</p>
                </div>
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Account</p>
                  <p className="mt-1 text-[12px] text-navy-900">Role: {ROLE_LABELS[application.applicant.role]}</p>
                  <p className="text-[11.5px] text-ink/55">Account status: {application.applicant.status}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11px]">
                    {application.applicant.emailVerifiedAt ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <BadgeCheck className="h-3.5 w-3.5" /> Email verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <ShieldAlert className="h-3.5 w-3.5" /> Email not verified
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Organization</p>
                  <p className="mt-1 text-[13px] text-navy-900">{application.organization}</p>
                  <p className="text-[11.5px] text-ink/55">{application.designation}</p>
                </div>
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Institution profile</p>
                  <p className="mt-1 text-[12px] text-navy-900">{application.applicant.profile?.institution ?? "Not provided"}</p>
                  <p className="text-[11.5px] text-ink/55">{application.applicant.profile?.country ?? ""}</p>
                </div>
              </div>

              <div className="border-t border-line pt-4">
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Reason for requesting access</p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-ink/70">{application.applicationReason}</p>
              </div>

              {application.additionalInformation ? (
                <div className="border-t border-line pt-4">
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Additional information</p>
                  <p className="mt-2 whitespace-pre-line text-[13px] leading-7 text-ink/70">{application.additionalInformation}</p>
                </div>
              ) : null}

              {application.moderatorNotes ? (
                <div className="border-t border-line pt-4">
                  <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Moderator notes</p>
                  <p className="mt-2 whitespace-pre-line text-[12.5px] leading-6 text-ink/65">{application.moderatorNotes}</p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {previous.length > 0 ? (
            <Card>
              <CardHeader title="Previous applications" description="Earlier applications from this account." />
              <CardBody className="space-y-2">
                {previous.map((item) => (
                  <div key={item.id} className="flex items-center justify-between border border-line px-3 py-2 text-[11.5px]">
                    <span className="text-ink/55">{formatDateTime(item.createdAt)}</span>
                    <Badge tone="neutral">{APPLICATION_STATUS[item.status].label}</Badge>
                  </div>
                ))}
              </CardBody>
            </Card>
          ) : null}
        </div>

        <Card>
          <CardHeader
            title={approved ? "Decision recorded" : "Moderator decision"}
            description="Every decision is logged, emailed to the applicant and reflected on their application page."
          />
          <CardBody>
            {approved ? (
              <div className="space-y-3 text-[12.5px] text-ink/60">
                <p>The applicant now has administrator access and can sign in to the editorial workspace.</p>
                <Link href="/moderator/admins" className="text-accent hover:text-navy-900">Manage administrators →</Link>
              </div>
            ) : (
              <ApplicationDecisionForm
                applicationId={application.id}
                currentStatus={application.status}
                applicantEmailVerified={Boolean(application.applicant.emailVerifiedAt)}
              />
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
