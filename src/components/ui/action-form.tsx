"use client";

import { useActionState } from "react";
import type { ReactNode } from "react";
import { initialActionState, type ActionState } from "@/lib/action-state";
import { Alert } from "./feedback";
import { SubmitButton } from "./button";
import { cn } from "@/lib/utils";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Wraps a server action in a form that reports its result. Children are plain
 * server-rendered fields (inputs, selects, textareas), so no client state leaks.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Working…",
  submitVariant = "primary",
  submitSize = "md",
  className,
  submitClassName,
  showSuccess = true,
  resetOnSuccess = false,
  successTitle = "Saved",
}: {
  action: Action;
  children?: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  submitVariant?: "primary" | "accent" | "secondary" | "outline" | "danger" | "dangerOutline" | "ghost";
  submitSize?: "sm" | "md" | "lg";
  className?: string;
  submitClassName?: string;
  showSuccess?: boolean;
  resetOnSuccess?: boolean;
  successTitle?: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className={cn("space-y-4", className)}>
      {state.error ? (
        <Alert tone="danger" title="Action could not be completed">
          {state.error}
        </Alert>
      ) : null}
      {showSuccess && state.success ? (
        <Alert tone="success" title={successTitle}>
          {state.success}
        </Alert>
      ) : null}
      {children}
      <div className="flex items-center gap-3">
        <SubmitButton
          variant={submitVariant}
          size={submitSize}
          disabled={pending}
          className={submitClassName}
        >
          {pending ? pendingLabel : submitLabel}
        </SubmitButton>
        {state.success && resetOnSuccess ? (
          <span className="text-xs text-emerald-700">Completed.</span>
        ) : null}
      </div>
    </form>
  );
}

/** A destructive/confirm-free single button form using a server action. */
export function PlainForm({
  action,
  children,
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form action={action} className={className}>
      {children}
    </form>
  );
}
