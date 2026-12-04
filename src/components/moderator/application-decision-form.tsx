"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { reviewAdminApplicationAction } from "@/lib/actions/moderator";

const OPTIONS = [
  { value: "UNDER_REVIEW", label: "Mark as under review" },
  { value: "INFORMATION_REQUIRED", label: "Request additional information" },
  { value: "APPROVED", label: "Approve administrative access" },
  { value: "REJECTED", label: "Reject the application" },
];

export function ApplicationDecisionForm({
  applicationId,
  currentStatus,
  applicantEmailVerified,
}: {
  applicationId: string;
  currentStatus: string;
  applicantEmailVerified: boolean;
}) {
  const [decision, setDecision] = useState(
    currentStatus === "PENDING" ? "UNDER_REVIEW" : currentStatus === "UNDER_REVIEW" ? "APPROVED" : "INFORMATION_REQUIRED",
  );

  return (
    <ActionForm action={reviewAdminApplicationAction} submitLabel="Save decision" pendingLabel="Saving…">
      <input type="hidden" name="applicationId" value={applicationId} />

      {!applicantEmailVerified ? (
        <p className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-5 text-amber-900">
          The applicant has not verified their email address. Approval is blocked until verification is
          complete.
        </p>
      ) : null}

      <Field label="Decision" htmlFor={`decision-${applicationId}`} required>
        <Select
          id={`decision-${applicationId}`}
          name="decision"
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
        >
          {OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      {decision === "INFORMATION_REQUIRED" ? (
        <Field
          label="Information required"
          htmlFor={`notes-${applicationId}`}
          required
          hint="Sent to the applicant; it appears on their application page."
        >
          <Textarea id={`notes-${applicationId}`} name="notes" rows={4} maxLength={2000} required />
        </Field>
      ) : (
        <Field label="Moderator notes" htmlFor={`notes-${applicationId}`} hint="Internal notes retained with the application.">
          <Textarea id={`notes-${applicationId}`} name="notes" rows={2} maxLength={2000} />
        </Field>
      )}

      {decision === "REJECTED" ? (
        <Field label="Reason for rejection" htmlFor={`reason-${applicationId}`} required hint="Included in the applicant's email.">
          <Textarea id={`reason-${applicationId}`} name="reason" rows={3} maxLength={2000} required />
        </Field>
      ) : null}

      <p className="text-[11px] leading-5 text-ink/45">
        Approving grants the Administrator role immediately and is recorded in the audit log. Moderator
        accounts can never be created or promoted through this flow.
      </p>
    </ActionForm>
  );
}
