"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/submit-paper", label: "Submit Paper" },
  { href: "/publications", label: "Research Publications" },
  { href: "/guidelines", label: "Publication Guidelines" },
  { href: "/contact", label: "Contact" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav({
  userName,
  dashboardHref,
  roleLabel,
}: {
  userName: string | null;
  dashboardHref: string | null;
  roleLabel?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "relative py-1 text-[13px] font-medium transition-colors",
              isActive(pathname, link.href)
                ? "text-navy-900 after:absolute after:inset-x-0 after:-bottom-1 after:h-px after:bg-accent"
                : "text-ink/65 hover:text-navy-900",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="hidden items-center gap-3 lg:flex">
        {userName && dashboardHref ? (
          <>
            <Link
              href={dashboardHref}
              className="inline-flex h-9 items-center rounded-sm bg-navy-900 px-4 text-xs font-medium text-white transition-colors hover:bg-navy-800"
            >
              Dashboard
            </Link>
            <div className="flex items-center gap-2 border-l border-line pl-3">
              <span className="max-w-[140px] truncate text-xs text-ink/60">
                {userName}
                {roleLabel ? <span className="block text-2xs text-ink/40">{roleLabel}</span> : null}
              </span>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="text-xs text-ink/50 underline decoration-line underline-offset-4 hover:text-navy-900"
                >
                  Sign out
                </button>
              </form>
            </div>
          </>
        ) : (
          <>
            <Link href="/login" className="text-[13px] font-medium text-navy-800 hover:text-navy-600">
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center rounded-sm border border-navy-800 px-4 text-xs font-medium text-navy-900 transition-colors hover:bg-navy-900 hover:text-white"
            >
              Create account
            </Link>
          </>
        )}
      </div>

      <button
        type="button"
        className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-line text-navy-900 lg:hidden"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-[72px] z-50 border-b border-line bg-paper px-5 pb-6 pt-2 shadow-card lg:hidden">
          <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
            <Logo showTagline={false} />
            <span className="text-2xs uppercase tracking-eyebrow text-ink/45">Menu</span>
          </div>
          <nav className="flex flex-col" aria-label="Mobile">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "border-b border-line/60 py-3 text-sm",
                  isActive(pathname, link.href) ? "font-medium text-navy-900" : "text-ink/70",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 flex flex-col gap-2">
            {userName && dashboardHref ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-sm bg-navy-900 text-sm font-medium text-white"
                >
                  Dashboard
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-line text-sm text-navy-900"
                  >
                    Sign out
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-sm bg-navy-900 text-sm font-medium text-white"
                >
                  Create account
                </Link>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-sm border border-line text-sm text-navy-900"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
