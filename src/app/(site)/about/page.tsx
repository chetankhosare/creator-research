import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Scale, ShieldCheck, Target, Telescope } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Creator Research is an independent academic publication platform. Read our mission, vision, research objectives and publication standards.",
};

const objectives = [
  "Provide a structured and transparent route from manuscript submission to a published research record.",
  "Maintain an editorial process in which every decision is attributed, timestamped and explained.",
  "Publish accepted research in a consistent, professional academic format with stable registration identifiers.",
  "Make published research openly discoverable through a searchable digital library.",
  "Protect the confidentiality of unpublished manuscripts and the personal information of researchers.",
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-16">
            <div>
              <p className="eyebrow mb-4">About Creator Research</p>
              <h1 className="font-serif text-[38px] leading-[1.1] tracking-[-0.015em] text-navy-900 sm:text-[48px]">
                Research, held to a documented standard.
              </h1>
            </div>
            <div>
              <p className="text-[15px] leading-7 text-ink/65">
                Creator Research is an independent academic publication platform. It exists to
                give researchers a clear editorial process and a permanent, citable record of
                their published work — without overstating affiliations, indexing or
                accreditation that has not been formally granted.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-10 border-b border-line pb-14 md:grid-cols-3">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/40">
              Introduction
            </p>
            <h2 className="mt-3 font-serif text-[24px] leading-snug text-navy-900">
              A publication platform built around the manuscript record.
            </h2>
          </div>
          <div className="md:col-span-2 grid gap-5 text-[14px] leading-7 text-ink/65 sm:grid-cols-2">
            <p>
              The platform brings submission, editorial review, revision, publication
              preparation and public discovery into a single workflow. Researchers work from a
              dashboard that shows the status of every submission and the comments attached to
              each editorial decision.
            </p>
            <p>
              Administrators review manuscripts using a structured review screen with full
              author metadata, a document preview and a recorded decision history. The moderator
              oversees accounts, categories, templates, volume planning and platform settings,
              with an audit trail for administrative actions.
            </p>
          </div>
        </div>

        <div className="grid gap-px overflow-hidden border border-line bg-line py-0 md:grid-cols-2">
          <div className="bg-white p-8">
            <Target className="h-6 w-6 text-accent" />
            <h2 className="mt-4 font-serif text-[24px] text-navy-900">Mission</h2>
            <p className="mt-3 text-[14px] leading-7 text-ink/65">
              To make academic publishing more transparent for authors: every manuscript receives
              a clear decision, every decision carries an explanation, and every published paper
              is presented in a consistent, professional format.
            </p>
          </div>
          <div className="bg-white p-8">
            <Telescope className="h-6 w-6 text-accent" />
            <h2 className="mt-4 font-serif text-[24px] text-navy-900">Vision</h2>
            <p className="mt-3 text-[14px] leading-7 text-ink/65">
              A research library in which readers can trace a published paper back to its
              submission and review record, and in which authors can rely on the integrity of the
              process rather than the claims made around it.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-parchment/50">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-4">Research objectives</p>
            <h2 className="font-serif text-[28px] leading-tight text-navy-900">
              What the platform sets out to do.
            </h2>
            <p className="mt-4 text-sm leading-7 text-ink/60">
              These objectives guide the editorial workflow, the publication template and the
              access rules that protect unpublished work.
            </p>
          </div>
          <ol className="divide-y divide-line border-t border-line">
            {objectives.map((objective, index) => (
              <li key={objective} className="flex gap-5 py-5">
                <span className="font-mono text-xs text-accent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-[14px] leading-7 text-ink/70">{objective}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-accent" />
              <p className="eyebrow">Publication standards</p>
            </div>
            <h2 className="mt-4 font-serif text-[28px] leading-tight text-navy-900">
              How published work is presented.
            </h2>
            <div className="mt-5 space-y-4 text-[14px] leading-7 text-ink/65">
              <p>
                Every accepted paper is assigned to a volume and issue by the editorial team and
                formatted using the official Creator Research publication template. The
                formatted document includes a branding and metadata page with the registration
                ID, title, authors, affiliations, abstract, keywords, category and issue details.
              </p>
              <p>
                For PDF submissions, the original pages are preserved and wrapped with the
                Creator Research cover and running header/footer — the platform does not claim to
                have re-typeset the original file. For DOCX submissions, the manuscript text is
                composed into the Creator Research academic layout.
              </p>
              <p>
                The original submitted manuscript is retained separately. Publication never
                overwrites, replaces or silently alters the author&apos;s submitted file.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              <p className="eyebrow">Research integrity &amp; ethics</p>
            </div>
            <h2 className="mt-4 font-serif text-[28px] leading-tight text-navy-900">
              The conditions of submission.
            </h2>
            <div className="mt-5 space-y-4 text-[14px] leading-7 text-ink/65">
              <p>
                Authors confirm at submission that the work is original, that they hold the
                rights to the material, that the work is not under consideration elsewhere and
                that all co-authors have approved the submission.
              </p>
              <p>
                Research involving human participants must declare the approving ethics
                committee and consent arrangements. Research involving animals must declare the
                applicable approvals. Plagiarism, fabricated data and undisclosed conflicts of
                interest are grounds for rejection.
              </p>
              <p>
                Editorial decisions are made by the platform&apos;s reviewers. The platform does
                not claim peer-review arrangements or institutional partnerships that have not
                been formally established.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-5 border border-line bg-white p-7 shadow-card">
          <div className="flex items-start gap-4">
            <Scale className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" />
            <div>
              <p className="font-serif text-lg text-navy-900">Independence and accuracy</p>
              <p className="mt-1 max-w-xl text-[13px] leading-6 text-ink/60">
                Creator Research makes no claim to ISSN, DOI assignment, indexing or academic
                affiliation unless formally granted and published on this page.
              </p>
            </div>
          </div>
          <Link
            href="/guidelines"
            className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-navy-900"
          >
            Read the publication guidelines <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
