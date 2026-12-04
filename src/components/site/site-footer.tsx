import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { getSettings } from "@/lib/settings";

export async function SiteFooter() {
  const settings = await getSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-navy-100">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <Logo variant="light" />
            <p className="mt-5 max-w-xs text-[13px] leading-6 text-navy-200/75">
              An independent academic publication platform for the submission, editorial
              review and publication of research across disciplines.
            </p>
            <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-navy-300/60">
              Research integrity · Editorial review · Digital publication
            </p>
          </div>

          <div>
            <h2 className="text-2xs font-semibold uppercase tracking-eyebrow text-navy-300">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-[13px] text-navy-100/80">
              <li><Link className="hover:text-white" href="/about">About Creator Research</Link></li>
              <li><Link className="hover:text-white" href="/submit-paper">Submit a paper</Link></li>
              <li><Link className="hover:text-white" href="/publications">Research library</Link></li>
              <li><Link className="hover:text-white" href="/guidelines">Publication guidelines</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xs font-semibold uppercase tracking-eyebrow text-navy-300">
              Accounts
            </h2>
            <ul className="mt-4 space-y-2.5 text-[13px] text-navy-100/80">
              <li><Link className="hover:text-white" href="/register">Create an account</Link></li>
              <li><Link className="hover:text-white" href="/login">Sign in</Link></li>
              <li><Link className="hover:text-white" href="/forgot-password">Reset password</Link></li>
              <li><Link className="hover:text-white" href="/admin-application">Admin application status</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-2xs font-semibold uppercase tracking-eyebrow text-navy-300">
              Editorial office
            </h2>
            <ul className="mt-4 space-y-3 text-[13px] text-navy-100/80">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-300" />
                <a href={`mailto:${settings["contact.email"]}`} className="hover:text-white">
                  {settings["contact.email"]}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-300" />
                <span>{settings["contact.address"]}</span>
              </li>
              <li className="text-navy-300/70">{settings["contact.hours"]}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-navy-800 pt-6 text-[11px] text-navy-300/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Creator Research. All rights reserved.</p>
          <p>
            Creator Research does not claim indexing, accreditation or affiliation that has
            not been formally granted.
          </p>
        </div>
      </div>
    </footer>
  );
}
