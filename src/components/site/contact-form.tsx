"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { contactAction } from "@/lib/actions/contact";
import type { ActionState } from "@/lib/action-state";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function ContactForm() {
  const [state, formAction, pending] = useActionState(contactAction, initialState);

  if (state.success) {
    return (
      <Alert tone="success" title="Message sent">
        {state.success}
      </Alert>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" required error={state.fieldErrors?.name}>
          <Input id="name" name="name" autoComplete="name" required maxLength={120} />
        </Field>
        <Field label="Email address" htmlFor="email" required error={state.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
      </div>
      <Field label="Subject" htmlFor="subject" required error={state.fieldErrors?.subject}>
        <Input id="subject" name="subject" required maxLength={160} placeholder="Question about a submission, review or publication" />
      </Field>
      <Field
        label="Message"
        htmlFor="message"
        required
        hint="Include your paper registration ID where relevant."
        error={state.fieldErrors?.message}
      >
        <Textarea id="message" name="message" required rows={6} maxLength={4000} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        <Send className="h-4 w-4" /> {pending ? "Sending…" : "Send message"}
      </Button>
      <p className="text-[11px] leading-5 text-ink/45">
        Your message is stored securely and shared only with the editorial team.
      </p>
    </form>
  );
}
