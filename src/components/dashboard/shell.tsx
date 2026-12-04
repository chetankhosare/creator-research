"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowUpRight,
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  ClipboardCheck,
  ExternalLink,
  FilePlus2,
  FileStack,
  Files,
  Inbox,
  LayoutDashboard,
  Layers,
  Library,
  LifeBuoy,
  ListChecks,
  LogOut,
  Mail,
  Menu,
  PenLine,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCog,
  UserRound,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { logoutAction } from "@/lib/actions/auth";
import { ROLE_LABELS } from "@/lib/constants";
import type { Role } from "@prisma/client";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; count?: number };

const researcherNav = (counts: Counts): NavItem[] => [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/submit", label: "Submit New Paper", icon: FilePlus2 },
  { href: "/dashboard/submissions", label: "My Submissions", icon: Files },
  { href: "/dashboard/published", label: "Published Papers", icon: Library },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell, count: counts.notifications },
  { href: "/dashboard/profile", label: "My Profile", icon: UserRound },
  { href: "/dashboard/support", label: "Help & Support", icon: LifeBuoy },
];

const adminNav = (counts: Counts): NavItem[] => [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/submissions?status=SUBMITTED", label: "Pending Reviews", icon: ClipboardCheck, count: counts.pending },
  { href: "/admin/submissions?status=UNDER_REVIEW", label: "Under Review", icon: PenLine },
  { href: "/admin/submissions?status=REVISION_REQUESTED", label: "Revision Requests", icon: ListChecks },
  { href: "/admin/submissions?status=APPROVED", label: "Approved Papers", icon: BookMarked },
  { href: "/admin/submissions?status=REJECTED", label: "Rejected Papers", icon: X },
  { href: "/admin/publication", label: "Publication Queue", icon: Layers, count: counts.publicationQueue },
  { href: "/admin/published", label: "Published Papers", icon: Library },
  { href: "/admin/messages", label: "Contact Messages", icon: Inbox, count: counts.messages },
  { href: "/admin/profile", label: "Profile", icon: UserRound },
];

const moderatorNav = (counts: Counts): NavItem[] => [
  { href: "/moderator", label: "Overview", icon: LayoutDashboard },
  { href: "/moderator/applications", label: "Admin Access Requests", icon: ShieldCheck, count: counts.applications },
  { href: "/moderator/users", label: "User Management", icon: UsersRound },
  { href: "/moderator/admins", label: "Admin Management", icon: UserCog },
  { href: "/moderator/submissions", label: "All Submissions", icon: FileStack },
  { href: "/moderator/reviews", label: "Review Management", icon: ClipboardCheck },
  { href: "/moderator/publication", label: "Publication Management", icon: Layers },
  { href: "/moderator/published", label: "Published Research", icon: Library },
  { href: "/moderator/volumes", label: "Volumes & Issues", icon: BookOpen },
  { href: "/moderator/templates", label: "Publication Templates", icon: FileStack },
  { href: "/moderator/email-templates", label: "Email Templates", icon: Mail },
  { href: "/moderator/categories", label: "Categories", icon: BookMarked },
  { href: "/moderator/guidelines", label: "Guidelines", icon: ScrollText },
  { href: "/moderator/messages", label: "Contact Messages", icon: Inbox, count: counts.messages },
  { href: "/moderator/payments", label: "Payment Settings", icon: Wallet },
  { href: "/moderator/settings", label: "Website Settings", icon: Settings },
  { href: "/moderator/audit", label: "Audit Logs", icon: ClipboardCheck },
];

export type Counts = {
  notifications?: number;
  pending?: number;
  publicationQueue?: number;
  messages?: number;
  applications?: number;
};

export function DashboardShell({
  role,
  userName,
  userEmail,
  counts = {},
  children,
}: {
  role: Role;
  userName: string;
  userEmail: string;
  counts?: Counts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  const nav =
    role === "MODERATOR" ? moderatorNav(counts) : role === "ADMIN" ? adminNav(counts) : researcherNav(counts);

  const workspace =
    role === "MODERATOR"
      ? "Moderation workspace"
      : role === "ADMIN"
        ? "Editorial workspace"
        : "Researcher workspace";

  function isActive(itemHref: string) {
    const [path, query] = itemHref.split("?");
    if (pathname !== path && !(path !== "/dashboard" && pathname.startsWith(`${path}/`))) {
      return false;
    }
    if (!query) return pathname === path || pathname.startsWith(`${path}/`);
    const params = new URLSearchParams(query);
    for (const [key, value] of params.entries()) {
      if (searchParams.get(key) !== value) return false;
    }
    return true;
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-950">
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-navy-800 px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[15px] text-white">
              CREATOR <span className="font-normal">RESEARCH</span>
            </span>
            <span className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.24em] text-navy-300">
              {workspace}
            </span>
          </span>
        </Link>
        <button
          type="button"
          className="text-navy-300 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
        <ul className="space-y-0.5">
          {nav.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "group flex items-center gap-2.5 rounded-sm px-3 py-2 text-[12.5px] transition-colors",
                    active
                      ? "bg-navy-800 text-white"
                      : "text-navy-200/75 hover:bg-navy-900 hover:text-white",
                  )}
                >
                  <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-navy-100" : "text-navy-400")} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.count && item.count > 0 ? (
                    <span className="rounded-sm bg-accent px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                      {item.count}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 border-t border-navy-800 pt-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-sm px-3 py-2 text-[12.5px] text-navy-200/70 hover:bg-navy-900 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 text-navy-400" /> Public website
          </Link>
        </div>
      </nav>

      <div className="shrink-0 border-t border-navy-800 p-3">
        <div className="flex items-center gap-2.5 rounded-sm px-2 py-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-navy-800 text-[11px] font-semibold text-navy-100">
            {userName
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12px] font-medium text-white">{userName}</span>
            <span className="block truncate text-[10px] text-navy-300">{ROLE_LABELS[role]}</span>
          </span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex h-8 w-8 items-center justify-center rounded-sm text-navy-300 hover:bg-navy-800 hover:text-white"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">{sidebar}</aside>

      {open ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-navy-950/50 lg:hidden"
            aria-label="Close navigation overlay"
            onClick={() => setOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[270px] lg:hidden">{sidebar}</aside>
        </>
      ) : null}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between gap-4 border-b border-line bg-paper/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-white text-navy-900 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/40">
                {workspace}
              </p>
              <p className="text-[12.5px] font-medium text-navy-900">{userName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {role === "RESEARCHER" ? (
              <Link
                href="/dashboard/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-white text-navy-700 hover:bg-parchment"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {counts.notifications && counts.notifications > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-semibold text-white">
                    {counts.notifications}
                  </span>
                ) : null}
              </Link>
            ) : null}
            <Link
              href="/publications"
              className="hidden items-center gap-1.5 text-[11.5px] text-ink/50 hover:text-navy-900 sm:inline-flex"
            >
              Research library <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>

        <footer className="px-6 pb-6 text-[10.5px] text-ink/35">
          Creator Research · {ROLE_LABELS[role]} workspace · Signed in as {userEmail}
        </footer>
      </div>
    </div>
  );
}
