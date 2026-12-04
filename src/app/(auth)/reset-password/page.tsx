import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/feedback";
import { ResetPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = { title: "Set New Password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  if (!token) {
    return (
      <div>
        <h1 className="font-serif text-[28px] leading-tight text-navy-900">Reset link required</h1>
        <div className="mt-4">
          <Alert tone="warning">
            This page requires a valid password reset link. Request a new link to continue.
          </Alert>
        </div>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-sm bg-navy-900 text-sm font-medium text-white hover:bg-navy-800"
        >
          Request a reset link
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow mb-3">Account recovery</p>
      <h1 className="font-serif text-[30px] leading-tight text-navy-900">Set a new password</h1>
      <p className="mt-2 text-[13px] leading-6 text-ink/55">
        Choose a strong password. Existing sessions will be signed out after the change.
      </p>
      <div className="mt-7">
        <ResetPasswordForm token={token} />
      </div>
    </div>
  );
}
