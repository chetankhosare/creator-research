"use client";

import { useActionState } from "react";
import { setupModeratorAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function SetupForm() {
  const [state, formAction, pending] = useActionState(setupModeratorAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      <Field label="Setup token" htmlFor="setupToken" required hint="The value of MODERATOR_SETUP_TOKEN.">
        <Input id="setupToken" name="setupToken" type="password" required autoComplete="off" />
      </Field>
      <Field label="Full name" htmlFor="name" required error={state.fieldErrors?.name}>
        <Input id="name" name="name" required autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email address" htmlFor="email" required error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        required
        hint="At least 10 characters with upper case, lower case and a number."
        error={state.fieldErrors?.password}
      >
        <Input id="password" name="password" type="password" required autoComplete="new-password" minLength={10} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating moderator…" : "Create moderator account"}
      </Button>
    </form>
  );
}
