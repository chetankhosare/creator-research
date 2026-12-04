"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Select, Textarea } from "@/components/ui/form";
import { recordReviewAction } from "@/lib/actions/review";

const DECISIONS = [
  { value: "APPROVE", label: "Approve — accept for publication preparation" },
  { value: "REQUEST_REVISION", label: "Request revision from the author" },
  { value: "REJECT", label: "Reject the manuscript" },
  { value: "COMMENT", label: "Record an internal review comment only" },
];

export function ReviewPanel({ paperId }: { paperId: string }) {
  const [decision, setDecision] = useState("APPROVE");

  return (
    <ActionForm action={recordReviewAction} submitLabel="Record decision" pendingLabel="Saving decision…">
      <input type="hidden" name="paperId" value={paperId} />

      <Field label="Editorial decision" htmlFor="decision" required>
        <Select id="decision" name="decision" value={decision} onChange={(event) => setDecision(event.target.value)}>
          {DECISIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Reviewer comments"
        htmlFor="comments"
        hint="Shared with the corresponding author and recorded in the submission history."
      >
        <Textarea id="comments" name="comments" rows={4} maxLength={4000} placeholder="Assessment of scope, originality, methodology and clarity…" />
      </Field>

      {decision === "REJECT" ? (
        <Field label="Reason for rejection" htmlFor="rejectionReason" required>
          <Textarea id="rejectionReason" name="rejectionReason" rows={3} maxLength={2000} required />
        </Field>
      ) : null}

      {decision === "REQUEST_REVISION" ? (
        <Field label="Required revisions" htmlFor="revisionInstructions" required>
          <Textarea id="revisionInstructions" name="revisionInstructions" rows={3} maxLength={2000} required />
        </Field>
      ) : null}

      {decision === "APPROVE" ? (
        <Field
          label="Publication preparation notes"
          htmlFor="publicationNotes"
          hint="Internal notes for the publication team; not sent to the author."
        >
          <Textarea id="publicationNotes" name="publicationNotes" rows={2} maxLength={2000} />
        </Field>
      ) : null}

      <p className="text-[11px] leading-5 text-ink/45">
        Approving a paper confirms editorial acceptance. It does not publish the paper; publication
        requires volume and issue assignment in the publication queue.
      </p>
    </ActionForm>
  );
}
