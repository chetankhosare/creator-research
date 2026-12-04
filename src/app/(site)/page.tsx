import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  ChevronDown,
  Clock3,
  FileSearch,
  FileText,
  Globe2,
  Library,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, truncate } from "@/lib/utils";
import { SampleBadge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Creator Research — Advancing Knowledge Through Research",
  description:
    "A platform dedicated to discovering, reviewing and sharing meaningful academic research across disciplines.",
};

const process = [
  {
    title: "Manuscript submission",
    description:
      "The corresponding author completes a structured submission with author details, declarations and the manuscript file.",
  },
  {
    title: "Editorial screening",
    description:
      "An administrator checks scope, completeness and compliance with the Creator Research publication guidelines.",
  },
  {
    title: "Review decision",
    description:
      "The reviewer approves, rejects with reasons, or requests a revision. Every decision is recorded with comments.",
  },
  {
    title: "Publication preparation",
    description:
      "Approved papers are formatted using the official Creator Research template and assigned to a volume and issue.",
  },
  {
    title: "Digital publication",
    description:
      "The formatted paper is published in the research library with a permanent registration ID and citation record.",
  },
];

const reasons = [
  {
    icon: ShieldCheck,
    title: "Recorded editorial decisions",
    description:
      "Every decision, reviewer comment and status change is timestamped and preserved in the submission record.",
  },
  {
    icon: FileText,
    title: "A consistent publication format",
    description:
      "Published work is formatted with the Creator Research academic template, including a branded cover and metadata page.",
  },
  {
    icon: Library,
    title: "A permanent research record",
    description:
      "Each published paper receives a registration ID, volume and issue placement and a citable record in the library.",
  },
  {
    icon: Globe2,
    title: "Open discovery",
    description:
      "The research library is publicly searchable by title, author, paper ID, category, year, volume and issue.",
  },
];

const faqs = [
  {
    question: "Who can submit a research paper?",
    answer:
      "Any registered researcher with a verified account can submit a manuscript. Registration is free and accounts are activated after email verification.",
  },
  {
    question: "Which file formats are accepted?",
    answer:
      "Manuscripts may be uploaded as PDF or DOCX. The maximum file size is configured by the editorial office, and file content is validated before storage.",
  },
  {
    question: "How does the review process work?",
    answer:
      "Submitted papers enter the editorial queue. An administrator reviews the manuscript and approves it, rejects it with a reason, or requests a revision. The researcher is notified by email at each decision.",
  },
  {
    question: "Does approval mean my paper is published?",
    answer:
      "No. Approval confirms scholarly acceptance. Your paper then moves through publication preparation, where it is formatted and assigned to a volume and issue, before appearing in the public library.",
  },
  {
    question: "Can I submit a revised version after a revision request?",
    answer:
      "Yes. When a revision is requested, you can upload a revised manuscript from your submission page. Previous versions remain preserved in the submission record.",
  },
  {
    question: "Are publication fees charged?",
    answer:
      "No payment is collected in this release of the platform. Payment architecture is provisioned but disabled by configuration.",
  },
];

export default async function HomePage() {
  const [
    publishedCount,
    categoryCount,
    researcherCount,
    editorCount,
    categories,
    latest,
    latestIssue,
    settings,
  ] = await Promise.all([
    prisma.researchPaper.count({ where: { status: "PUBLISHED" } }),
    prisma.researchCategory.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: "RESEARCHER", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: { in: ["ADMIN", "MODERATOR"] }, status: "ACTIVE" } }),
    prisma.researchCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
      include: {
        _count: { select: { papers: { where: { status: "PUBLISHED" } } } },
      },
    }),
    prisma.researchPaper.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: {
        authors: { orderBy: { orderIndex: "asc" } },
        category: true,
        publication: { include: { volume: true, issue: true } },
      },
    }),
    prisma.publicationIssue.findFirst({
      orderBy: [{ volume: { year: "desc" } }, { number: "desc" }],
      include: { volume: true },
    }),
    getSettings(),
  ]);

  const featured = latest[0];

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 lg:block">
          <div className="rule-grid h-full w-full opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/70 to-transparent" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-14 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 border border-line bg-white px-3 py-1 text-2xs font-medium uppercase tracking-[0.14em] text-navy-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Open for research submissions
            </p>
            <h1 className="font-serif text-[40px] leading-[1.06] tracking-[-0.015em] text-navy-900 sm:text-[54px] lg:text-[58px]">
              Advancing Knowledge
              <span className="block text-navy-700">Through Research.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-7 text-ink/65">
              A platform dedicated to discovering, reviewing and sharing meaningful academic
              research across disciplines.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/submit-paper"
                className="inline-flex h-12 items-center gap-2 rounded-sm bg-navy-900 px-6 text-[15px] font-medium text-white transition-colors hover:bg-navy-800"
              >
                Submit Research Paper
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/publications"
                className="inline-flex h-12 items-center gap-2 rounded-sm border border-navy-300 bg-white px-6 text-[15px] font-medium text-navy-900 transition-colors hover:border-navy-500 hover:bg-navy-50"
              >
                Explore Publications
              </Link>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink/55">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="h-3.5 w-3.5 text-navy-500" /> Editorial review recorded
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-navy-500" /> Permanent registration IDs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-navy-500" /> Public research library
              </span>
            </div>
          </div>

          <div className="relative animate-fade-up lg:pl-4">
            <div className="absolute -left-3 -top-3 hidden h-full w-full border border-line bg-parchment/70 sm:block" />
            <div className="relative border border-line bg-white shadow-card">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-ink/45">
                    Publishing programme
                  </p>
                  <p className="mt-1 font-serif text-lg text-navy-900">
                    {latestIssue
                      ? `Volume ${latestIssue.volume.year} · Issue ${latestIssue.number}`
                      : "Volumes open annually"}
                  </p>
                </div>
                <span className="border border-line bg-parchment px-2 py-1 text-2xs uppercase tracking-[0.12em] text-ink/50">
                  Current
                </span>
              </div>

              <div className="grid grid-cols-2 divide-x divide-line border-b border-line">
                <div className="px-6 py-4">
                  <p className="font-serif text-2xl text-navy-900">{publishedCount}</p>
                  <p className="mt-0.5 text-2xs uppercase tracking-[0.12em] text-ink/45">
                    Published papers
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="font-serif text-2xl text-navy-900">{categoryCount}</p>
                  <p className="mt-0.5 text-2xs uppercase tracking-[0.12em] text-ink/45">
                    Research categories
                  </p>
                </div>
              </div>

              {featured ? (
                <div className="px-6 py-5">
                  <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-accent">
                    Recently published
                  </p>
                  <Link href={`/publications/${featured.paperId}`} className="group mt-2 block">
                    <p className="font-serif text-[17px] leading-snug text-navy-900 group-hover:text-accent">
                      {featured.title}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-ink/55">
                      {featured.authors.map((author) => author.fullName).join(", ")}
                    </p>
                  </Link>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="font-mono text-[11px] text-ink/45">{featured.paperId}</span>
                    <span className="text-[11px] text-ink/45">{formatDate(featured.publishedAt)}</span>
                  </div>
                </div>
              ) : (
                <div className="px-6 py-5 text-sm text-ink/55">
                  The library will display research as soon as the first paper is published.
                </div>
              )}

              <div className="border-t border-line bg-parchment/50 px-6 py-3">
                <Link
                  href="/publications"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-800 hover:text-accent"
                >
                  Browse the research library <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- Stats */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-line px-5 sm:px-8 md:grid-cols-4 md:divide-x">
          {[
            { value: publishedCount, label: "Published papers", icon: BookOpen },
            { value: categoryCount, label: "Research disciplines", icon: Library },
            { value: researcherCount, label: "Registered researchers", icon: Users },
            { value: editorCount, label: "Editorial team", icon: ShieldCheck },
          ].map((stat) => (
            <div key={stat.label} className="flex items-center gap-4 px-2 py-7 md:px-6">
              <stat.icon className="h-5 w-5 shrink-0 text-navy-400" />
              <div>
                <p className="font-serif text-[26px] leading-none text-navy-900">{stat.value}</p>
                <p className="mt-1.5 text-2xs uppercase tracking-[0.12em] text-ink/45">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------------- About */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8" id="about">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="eyebrow mb-4">About Creator Research</p>
            <h2 className="font-serif text-[30px] leading-[1.15] text-navy-900 sm:text-[36px]">
              An editorial platform built for serious research.
            </h2>
            <p className="mt-5 text-sm leading-7 text-ink/65">
              Creator Research provides a structured route from manuscript submission to a
              published, citable record. Researchers retain their original manuscript, while the
              editorial process builds a transparent record of review decisions and publication
              details around it.
            </p>
            <Link
              href="/about"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-navy-900"
            >
              Read about our mission and standards <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-0 border-t border-line">
            {[
              {
                icon: FileSearch,
                title: "Submission with accountability",
                text: "Authorship, affiliations and declarations are captured at submission, and every later decision is attributed to a reviewer with a timestamp.",
              },
              {
                icon: ShieldCheck,
                title: "Review that is on the record",
                text: "Approvals, rejections and revision requests are stored with reasons and comments, visible to the researcher and preserved for the moderator.",
              },
              {
                icon: BookOpen,
                title: "Publication with a permanent record",
                text: "Published papers are formatted with the Creator Research template and placed in a volume and issue in the public digital library.",
              },
            ].map((item, index) => (
              <div key={item.title} className="flex gap-5 border-b border-line py-6">
                <span className="w-8 shrink-0 font-mono text-xs text-ink/35">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <item.icon className="h-4 w-4 text-navy-500" />
                    <h3 className="font-serif text-[17px] text-navy-900">{item.title}</h3>
                  </div>
                  <p className="mt-2 text-[13px] leading-6 text-ink/60">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Process */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow mb-4">The publication process</p>
              <h2 className="max-w-xl font-serif text-[30px] leading-tight text-navy-900 sm:text-[36px]">
                From submission to a permanent publication record.
              </h2>
            </div>
            <Link
              href="/guidelines"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-navy-900"
            >
              Publication guidelines <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {process.map((step, index) => (
              <li key={step.title} className="border-t-2 border-navy-800 pt-5">
                <p className="font-mono text-xs text-accent">
                  STEP {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 font-serif text-[16px] leading-snug text-navy-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-[12.5px] leading-6 text-ink/58">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------- Categories */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-4">Research subject categories</p>
            <h2 className="font-serif text-[30px] leading-tight text-navy-900 sm:text-[36px]">
              Research across disciplines.
            </h2>
          </div>
          <p className="max-w-sm text-[13px] leading-6 text-ink/55">
            Submissions are classified by research category so readers can browse the library by
            field and subject area.
          </p>
        </div>

        <div className="mt-10 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/publications?category=${category.slug}`}
              className="group flex flex-col justify-between bg-white p-6 transition-colors hover:bg-parchment/60"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-serif text-[16px] leading-snug text-navy-900 group-hover:text-accent">
                    {category.name}
                  </h3>
                  <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-ink/25 transition-colors group-hover:text-accent" />
                </div>
                <p className="mt-2 line-clamp-3 text-[12px] leading-5 text-ink/50">
                  {category.description}
                </p>
              </div>
              <p className="mt-6 text-2xs uppercase tracking-[0.12em] text-ink/40">
                {category._count.papers} published
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------ Latest research */}
      <section className="border-y border-line bg-parchment/50">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-4">Latest published research</p>
              <h2 className="font-serif text-[30px] leading-tight text-navy-900 sm:text-[36px]">
                Recently added to the library.
              </h2>
            </div>
            <Link href="/publications" className="text-sm font-medium text-accent hover:text-navy-900">
              View all publications →
            </Link>
          </div>

          {latest.length === 0 ? (
            <div className="mt-10 border border-line bg-white px-6 py-14 text-center">
              <p className="font-serif text-lg text-navy-900">The library is being prepared.</p>
              <p className="mt-2 text-sm text-ink/55">
                Published research will appear here as soon as the first paper completes the
                publication process.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {latest.map((paper) => (
                <article
                  key={paper.id}
                  className="group flex flex-col border border-line bg-white p-6 transition-shadow hover:shadow-card"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-2xs font-semibold uppercase tracking-[0.1em] text-accent">
                      {paper.category.name}
                    </span>
                    {paper.isSampleData ? <SampleBadge /> : null}
                  </div>
                  <Link href={`/publications/${paper.paperId}`} className="mt-3 block">
                    <h3 className="font-serif text-[19px] leading-snug text-navy-900 group-hover:text-accent">
                      {paper.title}
                    </h3>
                  </Link>
                  <p className="mt-2.5 text-xs leading-5 text-ink/55">
                    {paper.authors.map((author) => author.fullName).join(" · ")}
                  </p>
                  <p className="mt-3 flex-1 text-[12.5px] leading-6 text-ink/55">
                    {truncate(paper.abstract, 150)}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-[11px] text-ink/45">
                    <span className="font-mono">{paper.paperId}</span>
                    <span>{formatDate(paper.publishedAt)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- Reasons */}
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-navy-300">
                Why publish with Creator Research
              </p>
              <h2 className="mt-4 font-serif text-[30px] leading-tight sm:text-[38px]">
                A record you can point to.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-navy-100/70">
                Publication should leave behind more than a file. Creator Research keeps the
                submission, review decisions, formatted publication and citation record in one
                documented chain.
              </p>
              <div className="mt-8 border-t border-navy-800 pt-6">
                <p className="text-[13px] leading-6 text-navy-200/80">
                  Authors retain their original manuscript. The formatted publication is stored
                  separately and is never substituted for the submitted file.
                </p>
              </div>
            </div>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {reasons.map((reason) => (
                <div key={reason.title} className="border-t border-navy-800 pt-5">
                  <reason.icon className="h-5 w-5 text-navy-300" />
                  <h3 className="mt-3 font-serif text-[17px]">{reason.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-navy-100/65">
                    {reason.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Guidelines */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-16">
          <div>
            <p className="eyebrow mb-4">Publication guidelines</p>
            <h2 className="font-serif text-[30px] leading-tight text-navy-900 sm:text-[36px]">
              Clear standards, before you submit.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-ink/65">
              The guidelines set out what the editorial team expects from every manuscript, from
              formatting and originality to research ethics and the revision process.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/guidelines"
                className="inline-flex h-10 items-center rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
              >
                Read the full guidelines
              </Link>
              <Link
                href="/submit-paper"
                className="inline-flex h-10 items-center rounded-sm border border-line px-5 text-sm font-medium text-navy-900 hover:bg-parchment"
              >
                Prepare a submission
              </Link>
            </div>
          </div>

          <div className="border border-line bg-white p-7 shadow-card">
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/45">
              Before you submit
            </p>
            <ul className="mt-4 space-y-3.5">
              {[
                "PDF or DOCX manuscript with a descriptive title and abstract.",
                "Between 3 and 12 keywords classified by research category.",
                "Complete author details with one corresponding author.",
                "All co-authors have approved the submission.",
                "Original work with no plagiarism or conflicting submission.",
                "Ethics approvals declared where human or animal subjects are involved.",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-[13px] leading-6 text-ink/70">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- FAQ */}
      <section className="border-y border-line bg-white" id="faq">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-4">Frequently asked questions</p>
            <h2 className="font-serif text-[28px] leading-tight text-navy-900 sm:text-[32px]">
              Answers for authors.
            </h2>
            <p className="mt-4 text-sm leading-7 text-ink/60">
              If your question is not answered here, the editorial office is happy to help.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-navy-900"
            >
              Contact the editorial office <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="border-t border-line">
            {faqs.map((faq) => (
              <details key={faq.question} className="group border-b border-line py-4">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[14px] font-medium text-navy-900 marker:hidden">
                  {faq.question}
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-ink/40 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 max-w-2xl pr-8 text-[13px] leading-6 text-ink/60">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Contact */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8" id="contact">
        <div className="grid gap-8 border border-line bg-white p-7 shadow-card sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <p className="eyebrow mb-4">Contact</p>
            <h2 className="font-serif text-[28px] leading-tight text-navy-900 sm:text-[32px]">
              Speak with the editorial office.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-ink/60">
              For questions about a submission, the review decision or publication preparation,
              contact us with your paper registration ID and the editorial team will respond.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-sm bg-navy-900 px-5 text-sm font-medium text-white hover:bg-navy-800"
            >
              <Mail className="h-4 w-4" /> Send a message
            </Link>
          </div>
          <div className="space-y-4 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Email</p>
                <a
                  href={`mailto:${settings["contact.email"]}`}
                  className="text-sm text-navy-900 hover:text-accent"
                >
                  {settings["contact.email"]}
                </a>
              </div>
            </div>
            <div className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">
                  Editorial office
                </p>
                <p className="text-sm leading-6 text-navy-900">{settings["contact.address"]}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
              <div>
                <p className="text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">
                  Office hours
                </p>
                <p className="text-sm text-navy-900">{settings["contact.hours"]}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
