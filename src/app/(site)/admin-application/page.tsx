import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock3, ShieldQuestion, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { dashboardPathFor, APPLICATION_STATUS } from "@/lib/constants";
import { formatDate, formatDateTime, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ApplicationUpdateForm } from "@/components/applications/application-update-form";

export const metadata: Metadata = { title: "Admin Application Status" };

const STEPS = [
  { key: "submitted", label: "Application submitted", description: "Received by Creator Research." },
  { key: "review", label: "Moderator review", description: "The application is assessed by the moderator." },
  { key: "decision", label: "Decision made", description: "Approved or rejected with a recorded reason." },
];

export default async function AdminApplicationStatusPage() {
  const user = await requireActiveUser();
  if (user.role !== "RESEARCHER") {
    redirect(dashboardPathFor(user.role));
  }

  const application = await prisma.adminAccessApplication.findFirst({
    where: { applicantUserId: user.id },
    orderBy: { createdAt: "desc" },
    include: { reviewedBy: { select: { name: true } } },
  });

  if (!application) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <Card>
          <CardHeader
            eyebrow="Administrative access"
            title="No application on file"
            description="This account has not submitted an application for administrative access."
          />
          <CardBody>
            <p className="text-sm leading-6 text-ink/65">
              Your researcher account is active and you can submit research papers. If you intended
              to apply for administrative access, create a new account using the Admin Account
              option on the registration page.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
              >
                Go to researcher dashboard
              </Link>
              <Link
                href="/register?type=ADMIN"
                className="inline-flex h-10 items-center rounded-sm border border-line px-5 text-sm font-medium text-navy-900 hover:bg-parchment"
              >
                Admin account registration
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const meta = APPLICATION_STATUS[application.status];
  const decided = application.status === "APPROVED" || application.status === "REJECTED";
  const inReview =
    application.status === "PENDING" ||
    application.status === "UNDER_REVIEW" ||
    application.status === "INFORMATION_REQUIRED";

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">Administrative access</p>
          <h1 className="font-serif text-[32px] leading-tight text-navy-900 sm:text-[38px]">
            Application status
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-ink/60">
            Track your request for administrative access to Creator Research.
          </p>
        </div>
        <Badge tone="neutral" className={cn("px-2.5 py-1 ring-1", meta.badge)}>
          {meta.label}
        </Badge>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Application summary" eyebrow="Submitted application" />
            <CardBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["Applicant", user.name],
                  ["Email", user.email],
                  ["Organization", application.organization],
                  ["Designation", application.designation],
                  ["Submitted", formatDateTime(application.createdAt)],
                  ["Last updated", formatDateTime(application.updatedAt)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">{label}</p>
                    <p className="mt-1 text-[13px] text-navy-900">{value}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-line pt-4">
                <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">
                  Reason for requesting access
                </p>
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-6 text-ink/65">
                  {application.applicationReason}
                </p>
              </div>
              {application.additionalInformation ? (
                <div className="border-t border-line pt-4">
                  <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">
                    Additional information
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[13px] leading-6 text-ink/65">
                    {application.additionalInformation}
                  </p>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {application.status === "INFORMATION_REQUIRED" ? (
            <Card>
              <CardHeader
                eyebrow="Action required"
                title="Update your application"
                description="The moderator has requested additional information before a decision can be made."
              />
              <CardBody>
                {application.moderatorNotes ? (
                  <div className="mb-5">
                    <Alert tone="warning" title="Message from the moderator">
                      {application.moderatorNotes}
                    </Alert>
                  </div>
                ) : null}
                <ApplicationUpdateForm
                  organization={application.organization}
                  designation={application.designation}
                  applicationReason={application.applicationReason}
                  additionalInformation={application.additionalInformation ?? ""}
                />
              </CardBody>
            </Card>
          ) : null}

          {application.status === "REJECTED" ? (
            <Card>
              <CardHeader title="Decision" eyebrow="Application outcome" />
              <CardBody>
                <Alert tone="danger" title="Administrative access was not approved">
                  {application.rejectionReason || "No reason was recorded."}
                </Alert>
                <p className="mt-4 text-[13px] leading-6 text-ink/60">
                  Your researcher account remains active. You can continue to submit and track
                  research papers. If you believe this decision requires clarification, contact the
                  editorial office.
                </p>
                <Link
                  href="/contact"
                  className="mt-4 inline-flex text-[13px] font-medium text-accent hover:text-navy-900"
                >
                  Contact the editorial office →
                </Link>
              </CardBody>
            </Card>
          ) : null}

          {application.status === "APPROVED" ? (
            <Alert tone="success" title="Your administrative access has been approved">
              Sign in to access the admin dashboard. If you are already signed in, use the dashboard
              link below.
            </Alert>
          ) : null}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader title="Status timeline" />
            <CardBody>
              <ol className="space-y-0">
                <li className="flex gap-3 pb-5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium text-navy-900">Application submitted</p>
                    <p className="text-[11px] text-ink/45">{formatDateTime(application.createdAt)}</p>
                  </div>
                </li>
                <li className="flex gap-3 pb-5">
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                      inReview || decided
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-line bg-parchment",
                    )}
                  >
                    {inReview || decided ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Clock3 className="h-3.5 w-3.5 text-ink/40" />
                    )}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium text-navy-900">Moderator review</p>
                    <p className="text-[11px] leading-5 text-ink/45">
                      {application.status === "PENDING"
                        ? "Waiting in the review queue."
                        : application.status === "INFORMATION_REQUIRED"
                          ? "Additional information requested."
                          : inReview || decided
                            ? "Application reviewed by the moderator."
                            : "Awaiting review."}
                    </p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                      application.status === "APPROVED"
                        ? "border-emerald-200 bg-emerald-50"
                        : application.status === "REJECTED"
                          ? "border-rose-200 bg-rose-50"
                          : "border-line bg-parchment",
                    )}
                  >
                    {application.status === "APPROVED" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    ) : application.status === "REJECTED" ? (
                      <XCircle className="h-3.5 w-3.5 text-rose-700" />
                    ) : (
                      <ShieldQuestion className="h-3.5 w-3.5 text-ink/40" />
                    )}
                  </span>
                  <div>
                    <p className="text-[12.5px] font-medium text-navy-900">Decision</p>
                    <p className="text-[11px] leading-5 text-ink/45">
                      {decided
                        ? `${meta.label} on ${formatDate(application.reviewedAt ?? application.updatedAt)}${
                            application.reviewedBy ? ` by ${application.reviewedBy.name}` : ""
                          }`
                        : "No decision recorded yet."}
                    </p>
                  </div>
                </li>
              </ol>
            </CardBody>
          </Card>

          <div className="border border-line bg-parchment/60 p-5 text-[12px] leading-6 text-ink/60">
            <p className="font-medium text-navy-900">Administrative permissions</p>
            <p className="mt-1.5">
              {application.status === "APPROVED"
                ? "Administrative access has been granted to this account."
                : "Administrative permissions are not granted while an application is pending, under review, awaiting information or rejected."}
            </p>
            {application.status === "APPROVED" ? (
              <Link
                href="/admin"
                className="mt-3 inline-flex h-9 items-center rounded-sm bg-navy-900 px-4 text-xs font-medium text-white hover:bg-navy-800"
              >
                Open admin dashboard
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="mt-3 inline-flex h-9 items-center rounded-sm border border-line bg-white px-4 text-xs font-medium text-navy-900 hover:bg-parchment"
              >
                Open researcher dashboard
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
