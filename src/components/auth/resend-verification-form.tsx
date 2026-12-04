"use client";

import { useActionState } from "react";
import { resendVerificationAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function ResendVerificationForm({ email = "" }: { email?: string }) {
  const [state, formAction, pending] = useActionState(resendVerificationAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      {state.devLink ? (
        <Alert tone="warning" title="Development email transport is not configured">
          Verification link:{" "}
          <a href={state.devLink} className="break-all underline">
            {state.devLink}
          </a>
        </Alert>
      ) : null}
      <Field label="Email address" htmlFor="resend-email" required>
        <Input
          id="resend-email"
          name="email"
          type="email"
          defaultValue={email}
          autoComplete="email"
          required
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Resend verification email"}
      </Button>
    </form>
  );
}
