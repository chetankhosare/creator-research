"use client";

import { useActionState } from "react";
import { updateAdminApplicationAction } from "@/lib/actions/application";
import type { ActionState } from "@/lib/action-state";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function ApplicationUpdateForm({
  organization,
  designation,
  applicationReason,
  additionalInformation,
}: {
  organization: string;
  designation: string;
  applicationReason: string;
  additionalInformation: string;
}) {
  const [state, formAction, pending] = useActionState(updateAdminApplicationAction, initialState);

  if (state.success) {
    return (
      <Alert tone="success" title="Application updated">
        {state.success}
      </Alert>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organization / institution" htmlFor="organization" required error={state.fieldErrors?.organization}>
          <Input id="organization" name="organization" defaultValue={organization} required maxLength={160} />
        </Field>
        <Field label="Designation" htmlFor="designation" required error={state.fieldErrors?.designation}>
          <Input id="designation" name="designation" defaultValue={designation} required maxLength={120} />
        </Field>
      </div>
      <Field
        label="Reason for requesting administrative access"
        htmlFor="applicationReason"
        required
        error={state.fieldErrors?.applicationReason}
      >
        <Textarea
          id="applicationReason"
          name="applicationReason"
          defaultValue={applicationReason}
          rows={4}
          required
          minLength={40}
          maxLength={2000}
        />
      </Field>
      <Field
        label="Additional information"
        htmlFor="additionalInformation"
        hint="Add the information the moderator requested."
        error={state.fieldErrors?.additionalInformation}
      >
        <Textarea
          id="additionalInformation"
          name="additionalInformation"
          defaultValue={additionalInformation}
          rows={3}
          maxLength={2000}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Resubmitting…" : "Update and resubmit application"}
      </Button>
    </form>
  );
}
