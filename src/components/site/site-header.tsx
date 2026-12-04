import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { dashboardPathFor, ROLE_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/brand/logo";
import { SiteNav } from "./site-nav";

export async function SiteHeader() {
  const user = await getCurrentUser();

  let dashboardHref: string | null = null;
  if (user) {
    if (user.role === "RESEARCHER") {
      const application = await prisma.adminAccessApplication.findFirst({
        where: { applicantUserId: user.id },
        orderBy: { createdAt: "desc" },
        select: { status: true },
      });
      dashboardHref =
        application && application.status !== "APPROVED"
          ? "/admin-application"
          : "/dashboard";
    } else {
      dashboardHref = dashboardPathFor(user.role);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="relative mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-5 px-5 sm:px-8">
        <Link href="/" aria-label="Creator Research home" className="shrink-0">
          <Logo />
        </Link>
        <SiteNav
          userName={user?.name ?? null}
          dashboardHref={dashboardHref}
          roleLabel={user ? ROLE_LABELS[user.role] : undefined}
        />
      </div>
    </header>
  );
}
