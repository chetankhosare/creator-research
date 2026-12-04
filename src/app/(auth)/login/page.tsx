import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, landingPathForUser } from "@/lib/auth";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign In" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user && user.status === "ACTIVE") {
    redirect(await landingPathForUser(user));
  }

  const params = await searchParams;
  const notice =
    params.reset === "1"
      ? "Your password has been updated. Sign in with your new password."
      : params.setup === "1"
        ? "Moderator account created. Sign in to continue."
        : params.error === "suspended"
          ? "This account is not active. Please contact the editorial office."
          : undefined;

  return (
    <div>
      <p className="eyebrow mb-3">Account access</p>
      <h1 className="font-serif text-[30px] leading-tight text-navy-900">Sign in</h1>
      <p className="mt-2 text-[13px] leading-6 text-ink/55">
        Access your researcher, administrator or moderator dashboard.
      </p>

      <div className="mt-7">
        <LoginForm notice={notice} />
      </div>

      <p className="mt-6 border-t border-line pt-5 text-center text-[12px] text-ink/55">
        New to Creator Research?{" "}
        <Link href="/register" className="font-medium text-accent hover:text-navy-900">
          Create an account
        </Link>
      </p>
    </div>
  );
}
