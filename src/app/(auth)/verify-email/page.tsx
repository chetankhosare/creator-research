import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Mail, ShieldAlert } from "lucide-react";
import { Alert } from "@/components/ui/feedback";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";

export const metadata: Metadata = { title: "Verify Email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const verified = params.verified === "1";
  const error = typeof params.error === "string" ? params.error : "";
  const sent = params.sent === "1";
  const devToken = typeof params.dev === "string" ? params.dev : "";
  const email = typeof params.email === "string" ? params.email : "";

  if (verified) {
    return (
      <div>
        <span className="flex h-11 w-11 items-center justify-center rounded-sm border border-emerald-200 bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-serif text-[28px] leading-tight text-navy-900">
          Email verified successfully
        </h1>
        <p className="mt-3 text-[13px] leading-6 text-ink/60">
          Your account is now active. Sign in to access your dashboard. Admin access applicants
          can follow the status of their application from the application page.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-sm bg-navy-900 text-sm font-medium text-white hover:bg-navy-800"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <span className="flex h-11 w-11 items-center justify-center rounded-sm border border-rose-200 bg-rose-50 text-rose-700">
          <ShieldAlert className="h-5 w-5" />
        </span>
        <h1 className="mt-5 font-serif text-[28px] leading-tight text-navy-900">
          Verification could not be completed
        </h1>
        <div className="mt-3">
          <Alert tone="danger">{error}</Alert>
        </div>
        <div className="mt-6">
          <ResendVerificationForm email={email} />
        </div>
        <p className="mt-5 text-center text-[12px] text-ink/55">
          <Link href="/login" className="text-accent hover:text-navy-900">
            Return to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <span className="flex h-11 w-11 items-center justify-center rounded-sm border border-navy-200 bg-navy-50 text-navy-700">
        <Mail className="h-5 w-5" />
      </span>
      <h1 className="mt-5 font-serif text-[28px] leading-tight text-navy-900">Check your inbox</h1>
      <p className="mt-3 text-[13px] leading-6 text-ink/60">
        {sent
          ? "Your account has been created. We have sent a verification link to your email address."
          : "Enter your email address to receive a new verification link."}
      </p>

      {sent ? (
        <div className="mt-5">
          <Alert tone="info" title="Verification required">
            {email ? (
              <>
                A verification link has been sent to <strong>{email}</strong>. Open it to activate
                your account. The link expires in 24 hours.
              </>
            ) : (
              "Open the verification link in your email to activate your account."
            )}
            {devToken ? (
              <p className="mt-3 border-t border-navy-200 pt-3 text-[11.5px]">
                <span className="font-semibold">Development only:</span> email delivery is not
                configured.{" "}
                <Link
                  href={`/api/verify-email?token=${encodeURIComponent(devToken)}`}
                  className="break-all underline"
                >
                  Verify this account now
                </Link>
              </p>
            ) : null}
          </Alert>
        </div>
      ) : null}

      <div className="mt-6 border-t border-line pt-5">
        <p className="mb-3 text-[12px] font-medium text-navy-900">Resend the verification email</p>
        <ResendVerificationForm email={email} />
      </div>
    </div>
  );
}
