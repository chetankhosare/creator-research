"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { CheckCircle2, ShieldQuestion, UserRound } from "lucide-react";
import { registerAction } from "@/lib/actions/auth";
import type { ActionState } from "@/lib/action-state";
import { COUNTRIES, DESIGNATIONS } from "@/lib/constants";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const initialState: ActionState = {};

export function RegisterForm({ initialType = "RESEARCHER" }: { initialType?: "RESEARCHER" | "ADMIN" }) {
  const [state, formAction, pending] = useActionState(registerAction, initialState);
  const [accountType, setAccountType] = useState<"RESEARCHER" | "ADMIN">(initialType);
  const isAdmin = accountType === "ADMIN";

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

      <input type="hidden" name="accountType" value={accountType} />

      <fieldset>
        <legend className="mb-2 text-[13px] font-medium text-navy-900">
          What type of account are you applying for?
        </legend>
        <div className="grid gap-2.5">
          <button
            type="button"
            aria-pressed={!isAdmin}
            onClick={() => setAccountType("RESEARCHER")}
            className={cn(
              "flex gap-3 border p-3.5 text-left transition-colors",
              !isAdmin ? "border-navy-800 bg-navy-50/50" : "border-line bg-white hover:border-navy-300",
            )}
          >
            <UserRound className={cn("mt-0.5 h-4 w-4 shrink-0", !isAdmin ? "text-navy-800" : "text-ink/35")} />
            <span>
              <span className="flex items-center gap-2 text-[13px] font-medium text-navy-900">
                Researcher Account
                {!isAdmin ? <CheckCircle2 className="h-3.5 w-3.5 text-navy-700" /> : null}
              </span>
              <span className="mt-1 block text-[11.5px] leading-5 text-ink/55">
                Create an account to submit research papers, track publication status and access
                published research.
              </span>
            </span>
          </button>

          <button
            type="button"
            aria-pressed={isAdmin}
            onClick={() => setAccountType("ADMIN")}
            className={cn(
              "flex gap-3 border p-3.5 text-left transition-colors",
              isAdmin ? "border-navy-800 bg-navy-50/50" : "border-line bg-white hover:border-navy-300",
            )}
          >
            <ShieldQuestion className={cn("mt-0.5 h-4 w-4 shrink-0", isAdmin ? "text-navy-800" : "text-ink/35")} />
            <span>
              <span className="flex items-center gap-2 text-[13px] font-medium text-navy-900">
                Admin Account
                {isAdmin ? <CheckCircle2 className="h-3.5 w-3.5 text-navy-700" /> : null}
              </span>
              <span className="mt-1 block text-[11.5px] leading-5 text-ink/55">
                Apply for administrative access to manage research paper submissions, review
                publications and assist with publication management.
              </span>
            </span>
          </button>
        </div>
      </fieldset>

      {isAdmin ? (
        <Alert tone="info" title="Administrator applications are reviewed">
          Your account is created as an applicant without administrative permissions. The Creator
          Research Moderator reviews your application; you can follow its status after verifying
          your email.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" required error={state.fieldErrors?.name} className="sm:col-span-2">
          <Input id="name" name="name" autoComplete="name" required maxLength={120} />
        </Field>
        <Field label="Email address" htmlFor="email" required error={state.fieldErrors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          required
          hint="At least 8 characters, with upper and lower case and a number."
          error={state.fieldErrors?.password}
        >
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </div>

      {isAdmin ? (
        <div className="space-y-4 border-t border-line pt-5">
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/40">
            Admin access application
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Organization / institution" htmlFor="organization" required error={state.fieldErrors?.organization}>
              <Input id="organization" name="organization" required maxLength={160} />
            </Field>
            <Field label="Designation" htmlFor="designation" required error={state.fieldErrors?.designation}>
              <Input id="designation" name="designation" required maxLength={120} placeholder="e.g. Managing Editor" />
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
              rows={4}
              required
              minLength={40}
              maxLength={2000}
              placeholder="Describe your role, editorial experience and how you would contribute to the platform."
            />
          </Field>
          <Field
            label="Additional information"
            htmlFor="additionalInformation"
            hint="Optional. Relevant professional links or context for the moderator."
            error={state.fieldErrors?.additionalInformation}
          >
            <Textarea id="additionalInformation" name="additionalInformation" rows={2} maxLength={2000} />
          </Field>
        </div>
      ) : (
        <div className="space-y-4 border-t border-line pt-5">
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/40">
            Researcher profile
          </p>
          <Field label="Institution / university" htmlFor="institution" required error={state.fieldErrors?.institution}>
            <Input id="institution" name="institution" required maxLength={160} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Department" htmlFor="department" error={state.fieldErrors?.department}>
              <Input id="department" name="department" maxLength={160} />
            </Field>
            <Field label="Designation" htmlFor="designation" error={state.fieldErrors?.designation}>
              <Select id="designation" name="designation" defaultValue="">
                <option value="">Select designation</option>
                {DESIGNATIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Country" htmlFor="country" required error={state.fieldErrors?.country}>
            <Select id="country" name="country" defaultValue="" required>
              <option value="">Select country</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      <div className="space-y-2 border-t border-line pt-4">
        <Button type="submit" disabled={pending} size="lg" className="w-full">
          {pending
            ? "Submitting…"
            : isAdmin
              ? "Submit admin access application"
              : "Create researcher account"}
        </Button>
        <p className="text-center text-[11px] leading-5 text-ink/45">
          By registering you agree to the{" "}
          <Link href="/guidelines" className="underline underline-offset-2 hover:text-navy-900">
            publication guidelines
          </Link>{" "}
          and confirm that the information provided is accurate.
        </p>
      </div>
    </form>
  );
}
