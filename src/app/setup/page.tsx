import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/brand/logo";
import { Alert } from "@/components/ui/feedback";
import { SetupForm } from "@/components/auth/setup-form";

export const metadata: Metadata = { title: "Moderator Setup" };

export default async function SetupPage() {
  const existingModerator = await prisma.user.findFirst({
    where: { role: "MODERATOR" },
    select: { email: true },
  });
  const setupConfigured = Boolean(process.env.MODERATOR_SETUP_TOKEN);

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5 py-12">
      <div className="w-full max-w-[460px]">
        <Link href="/">
          <Logo />
        </Link>

        <div className="mt-8 border border-line bg-white p-7 shadow-card">
          <span className="flex h-10 w-10 items-center justify-center rounded-sm border border-navy-200 bg-navy-50 text-navy-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-serif text-[26px] leading-tight text-navy-900">
            Initial moderator provisioning
          </h1>

          {existingModerator ? (
            <div className="mt-4">
              <Alert tone="success" title="Setup already completed">
                A moderator account already exists ({existingModerator.email}). Public setup is
                permanently closed once the first moderator is provisioned.
              </Alert>
              <Link
                href="/login"
                className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-sm bg-navy-900 text-sm font-medium text-white hover:bg-navy-800"
              >
                Go to sign in
              </Link>
            </div>
          ) : (
            <>
              <p className="mt-2 text-[13px] leading-6 text-ink/55">
                Moderator accounts cannot be created through public registration. This one-time
                setup is protected by the deployment&apos;s{" "}
                <code className="rounded bg-parchment px-1 py-0.5 text-[11px]">MODERATOR_SETUP_TOKEN</code>{" "}
                environment variable. After the first moderator exists, this page is closed.
              </p>

              {!setupConfigured ? (
                <div className="mt-4">
                  <Alert tone="warning" title="Setup token not configured">
                    Set MODERATOR_SETUP_TOKEN in the environment, or run{" "}
                    <code className="rounded bg-parchment px-1 py-0.5 text-[11px]">npm run create-moderator</code>{" "}
                    with the MODERATOR_* variables.
                  </Alert>
                </div>
              ) : null}

              <div className="mt-6">
                <SetupForm />
              </div>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-[11px] leading-5 text-ink/40">
          This screen is intended for the initial deployment only. Remove MODERATOR_SETUP_TOKEN
          from the environment after provisioning.
        </p>
      </div>
    </div>
  );
}
