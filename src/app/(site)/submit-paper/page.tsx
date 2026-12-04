import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, ShieldCheck, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Submit Research Paper",
  description:
    "Submit a research paper to Creator Research. Understand the submission steps, requirements and editorial process.",
};

const steps = [
  {
    title: "Paper information",
    description:
      "Title, abstract, keywords, research category, subject, research type, language and author count.",
  },
  {
    title: "Author details",
    description:
      "Full name, email, institution, department, country and designation for each author, with one corresponding author.",
  },
  {
    title: "Document upload",
    description: "Upload a PDF or DOCX manuscript. Files are validated and stored privately.",
  },
  {
    title: "Declarations",
    description:
      "Confirm originality, copyright ownership, ethical compliance, guideline agreement and co-author approval.",
  },
  {
    title: "Final submission",
    description:
      "Review the complete summary, submit, receive a registration ID and track the paper from your dashboard.",
  },
];

export default async function SubmitPaperPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  const destination = user ? "/dashboard/submit" : "/register?type=RESEARCHER";

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="eyebrow mb-4">Submit research paper</p>
            <h1 className="font-serif text-[38px] leading-[1.08] tracking-[-0.015em] text-navy-900 sm:text-[46px]">
              Prepare a submission the editorial team can review properly.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-7 text-ink/65">
              Submission is completed in five structured steps. You will be asked for the paper
              metadata, full author details, your manuscript file and the required declarations.
              You can save a draft before final submission.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={destination}
                className="inline-flex h-12 items-center gap-2 rounded-sm bg-navy-900 px-6 text-[15px] font-medium text-white hover:bg-navy-800"
              >
                {user ? "Start a submission" : "Create a researcher account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user ? (
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center rounded-sm border border-line px-6 text-[15px] font-medium text-navy-900 hover:bg-parchment"
                >
                  Sign in
                </Link>
              ) : null}
            </div>
            <p className="mt-4 text-xs text-ink/50">
              Maximum manuscript size: {settings["submissions.maxUploadMb"]} MB · PDF or DOCX
            </p>
          </div>

          <div className="border border-line bg-parchment/60 p-7">
            <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/45">
              At a glance
            </p>
            <dl className="mt-5 divide-y divide-line border-t border-line">
              {[
                ["Accepted formats", "PDF, DOCX"],
                ["Maximum size", `${settings["submissions.maxUploadMb"]} MB`],
                ["Review decision", `Typically within ${settings["submissions.reviewDays"]} days`],
                ["Initial status", "Submitted"],
                ["Registration ID", "Issued on final submission"],
                ["Publication fee", "Not collected in this release"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-6 py-3">
                  <dt className="text-[12px] text-ink/55">{label}</dt>
                  <dd className="text-right text-[12px] font-medium text-navy-900">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <p className="eyebrow mb-4">The submission process</p>
        <h2 className="font-serif text-[28px] leading-tight text-navy-900 sm:text-[32px]">
          Five steps, one documented record.
        </h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-navy-800 pt-5">
              <p className="font-mono text-xs text-accent">
                STEP {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-2 font-serif text-[16px] text-navy-900">{step.title}</h3>
              <p className="mt-2 text-[12.5px] leading-6 text-ink/58">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-accent" />
              <p className="eyebrow">Manuscript requirements</p>
            </div>
            <h2 className="mt-3 font-serif text-[26px] text-navy-900">Before you begin</h2>
            <ul className="mt-5 space-y-3">
              {[
                "A descriptive title of 10–300 characters and an abstract of 100–6,000 characters.",
                "Between 3 and 12 keywords that describe the research.",
                "A manuscript in PDF or DOCX format that follows the publication guidelines.",
                "Complete details for every author and exactly one corresponding author.",
                "All required declarations accepted by the submitting author.",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-[13.5px] leading-6 text-ink/65">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-accent" />
              <p className="eyebrow">After submission</p>
            </div>
            <h2 className="mt-3 font-serif text-[26px] text-navy-900">What happens next</h2>
            <div className="mt-5 space-y-4 text-[13.5px] leading-7 text-ink/65">
              <p>
                Your paper is assigned a unique registration ID and enters the editorial queue as
                <span className="mx-1 font-medium text-navy-900">Submitted</span>. An
                administrator opens the manuscript and records a decision: approve, reject with a
                reason, or request revisions.
              </p>
              <p>
                You receive an email notification at each decision stage, and the full review
                history remains available from your submission page. If a revision is requested,
                you can upload a revised manuscript; the previous version is preserved.
              </p>
              <p>
                Approved papers enter publication preparation. They appear in the public library
                only after the editorial team has formatted the paper and published it to a
                volume and issue.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 border border-line bg-white p-8 shadow-card">
          <div className="flex items-start gap-4">
            <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-navy-500" />
            <div>
              <p className="font-serif text-xl text-navy-900">
                {user ? "Ready to submit your manuscript?" : "You will need a researcher account."}
              </p>
              <p className="mt-1.5 max-w-xl text-[13px] leading-6 text-ink/60">
                {user
                  ? "Your account is signed in. Continue to the five-step submission form to save a draft or submit a paper."
                  : "Researcher accounts are activated after email verification. No approval is needed to register as a researcher."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={destination}
              className="inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
            >
              {user ? "Start submission" : "Create account"} <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/guidelines"
              className="inline-flex h-10 items-center rounded-sm border border-line px-5 text-sm font-medium text-navy-900 hover:bg-parchment"
            >
              Publication guidelines
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
