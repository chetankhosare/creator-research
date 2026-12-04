import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/password-forms";

export const metadata: Metadata = { title: "Reset Password" };

export default function ForgotPasswordPage() {
  return (
    <div>
      <p className="eyebrow mb-3">Account recovery</p>
      <h1 className="font-serif text-[30px] leading-tight text-navy-900">Reset your password</h1>
      <p className="mt-2 text-[13px] leading-6 text-ink/55">
        Enter the email address registered to your account. If a matching account exists, we will
        send a secure reset link that expires in one hour.
      </p>
      <div className="mt-7">
        <ForgotPasswordForm />
      </div>
      <p className="mt-6 border-t border-line pt-5 text-center text-[12px] text-ink/55">
        <Link href="/login" className="text-accent hover:text-navy-900">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
