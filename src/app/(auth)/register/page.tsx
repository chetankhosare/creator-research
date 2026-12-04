import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, landingPathForUser } from "@/lib/auth";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create Account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user && user.status === "ACTIVE") {
    redirect(await landingPathForUser(user));
  }

  const params = await searchParams;
  const initialType = params.type === "ADMIN" ? "ADMIN" : "RESEARCHER";

  return (
    <div>
      <p className="eyebrow mb-3">Registration</p>
      <h1 className="font-serif text-[30px] leading-tight text-navy-900">Create your account</h1>
      <p className="mt-2 text-[13px] leading-6 text-ink/55">
        Choose the account type that matches how you will use the platform.
      </p>

      <div className="mt-7">
        <RegisterForm initialType={initialType} />
      </div>

      <p className="mt-6 border-t border-line pt-5 text-center text-[12px] text-ink/55">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-accent hover:text-navy-900">
          Sign in
        </Link>
      </p>
    </div>
  );
}
