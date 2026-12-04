import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Publication Guidelines",
  description:
    "Creator Research publication guidelines: submission requirements, formatting, originality, ethics, review, revision and publication.",
};

const sections = [
  ["1. Scope of submissions", "scope"],
  ["2. Manuscript requirements", "manuscript"],
  ["3. Formatting requirements", "formatting"],
  ["4. Originality and plagiarism", "originality"],
  ["5. Research ethics", "ethics"],
  ["6. Editorial review process", "review"],
  ["7. Revisions", "revisions"],
  ["8. Acceptance and rejection", "acceptance"],
  ["9. Publication", "publication"],
];

export default async function GuidelinesPage() {
  const settings = await getSettings();
  const html = sanitizeRichHtml(settings["guidelines.html"] || "");

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-3xl">
            <p className="eyebrow mb-4">Publication guidelines</p>
            <h1 className="font-serif text-[38px] leading-[1.08] tracking-[-0.015em] text-navy-900 sm:text-[46px]">
              The standards every submission is measured against.
            </h1>
            <p className="mt-5 text-[15px] leading-7 text-ink/65">
              These guidelines describe the editorial requirements of Creator Research. They are
              maintained by the editorial office and apply to every manuscript submitted to the
              platform.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 border border-line bg-parchment/60 px-3 py-1.5 text-[11px] text-ink/55">
              <Clock3 className="h-3.5 w-3.5" />
              Last updated {formatDate(settings["guidelines.updated"] || null)}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[240px_1fr] lg:gap-16">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
              On this page
            </p>
            <nav className="mt-4 space-y-2 border-l border-line pl-4">
              {sections.map(([label]) => (
                <p key={label} className="text-[12px] leading-5 text-ink/60">
                  {label}
                </p>
              ))}
            </nav>
            <div className="mt-8 border border-line bg-white p-4">
              <p className="text-[12px] font-medium text-navy-900">Questions about a manuscript?</p>
              <p className="mt-1.5 text-[11.5px] leading-5 text-ink/55">
                Contact the editorial office with your registration ID.
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:text-navy-900"
              >
                Contact us <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>

          <article className="prose-academic max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </section>

      <section className="border-t border-line bg-parchment/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-10 sm:px-8">
          <div>
            <p className="font-serif text-xl text-navy-900">Ready to prepare a manuscript?</p>
            <p className="mt-1 text-[13px] text-ink/60">
              Create a researcher account, then save a draft or submit when the manuscript is ready.
            </p>
          </div>
          <Link
            href="/submit-paper"
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
          >
            Submission information <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
