import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[0.95fr_1.05fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-950 px-12 py-12 text-white lg:flex">
        <div className="absolute inset-0 rule-grid opacity-[0.06]" />
        <div className="relative">
          <Link href="/">
            <Logo variant="light" />
          </Link>
        </div>

        <div className="relative max-w-md">
          <p className="text-2xs font-semibold uppercase tracking-[0.2em] text-navy-300">
            Research submission &amp; publication
          </p>
          <p className="mt-5 font-serif text-[34px] leading-[1.2]">
            Advancing Knowledge
            <span className="block text-navy-200">Through Research.</span>
          </p>
          <ul className="mt-8 space-y-4">
            {[
              "Submit and track research papers in one place.",
              "See every editorial decision and reviewer comment.",
              "Build a permanent record in the research library.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-[13px] leading-6 text-navy-100/75">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-300" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative border-t border-navy-800 pt-5 text-[11px] leading-5 text-navy-300/60">
          Creator Research is an independent academic publication platform. Moderator accounts are
          provisioned only through authorised setup.
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-8 lg:border-0">
          <Link href="/" className="lg:hidden">
            <Logo showTagline={false} />
          </Link>
          <Link
            href="/"
            className="hidden items-center gap-1.5 text-xs text-ink/50 hover:text-navy-900 lg:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to creatorresearch.org
          </Link>
          <Link href="/publications" className="text-xs text-ink/50 hover:text-navy-900">
            Research library
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[440px]">{children}</div>
        </main>
        <footer className="px-5 pb-6 text-center text-[10.5px] text-ink/35 sm:px-8">
          © {new Date().getFullYear()} Creator Research · Academic research publication platform
        </footer>
      </div>
    </div>
  );
}
