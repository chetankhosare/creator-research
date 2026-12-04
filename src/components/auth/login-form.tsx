"use client";

import Link from "next/link";
import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { loginAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

const initialState: ActionState = {};

export function LoginForm({ notice }: { notice?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

      <Field label="Email address" htmlFor="email" required error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@institution.edu"
        />
      </Field>

      <Field label="Password" htmlFor="password" required error={state.fieldErrors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      <div className="flex items-center justify-between pt-1">
        <Link href="/forgot-password" className="text-xs text-accent hover:text-navy-900">
          Forgot your password?
        </Link>
        <Link href="/verify-email" className="text-xs text-ink/50 hover:text-navy-900">
          Resend verification
        </Link>
      </div>

      <Button type="submit" disabled={pending} className="mt-2 w-full" size="lg">
        <LogIn className="h-4 w-4" /> {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
