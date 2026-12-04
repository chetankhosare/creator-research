"use client";

import { useActionState, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, Plus, Save, Send, Trash2, UploadCloud } from "lucide-react";
import { paperSubmissionAction } from "@/lib/actions/papers";
import type { ActionState } from "@/lib/action-state";
import {
  DECLARATIONS,
  COUNTRIES,
  DESIGNATIONS,
  LANGUAGES,
  RESEARCH_TYPES,
} from "@/lib/constants";
import {
  emptyAuthor,
  emptyPaperPayload,
  type PaperFormAuthor,
  type PaperFormDeclarationKey,
  type PaperFormPayload,
} from "@/lib/paper-form";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { cn, formatBytes } from "@/lib/utils";

const STEPS = [
  { number: 1, label: "Paper information" },
  { number: 2, label: "Author information" },
  { number: 3, label: "Document upload" },
  { number: 4, label: "Declarations" },
  { number: 5, label: "Final submission" },
];

const initialState: ActionState = {};

export function SubmissionWizard({
  categories,
  draftId: initialDraftId,
  initialData,
  existingManuscriptName,
  maxUploadMb,
}: {
  categories: { id: string; name: string }[];
  draftId?: string;
  initialData?: PaperFormPayload;
  existingManuscriptName?: string | null;
  maxUploadMb: number;
}) {
  const [state, formAction, pending] = useActionState(paperSubmissionAction, initialState);
  const [step, setStep] = useState(1);
  const [draftId, setDraftId] = useState(initialDraftId ?? "");
  const [payload, setPayload] = useState<PaperFormPayload>(initialData ?? emptyPaperPayload);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  if (state.draftId && state.draftId !== draftId) setDraftId(state.draftId);

  const authorCount = payload.authors.length;
  const correspondingCount = payload.authors.filter((author) => author.isCorresponding).length;

  const keywordsText = useMemo(() => payload.keywords.join(", "), [payload.keywords]);

  function update<K extends keyof PaperFormPayload>(key: K, value: PaperFormPayload[K]) {
    setPayload((current) => ({ ...current, [key]: value }));
  }

  function updateAuthor(index: number, key: keyof PaperFormAuthor, value: string | boolean) {
    setPayload((current) => ({
      ...current,
      authors: current.authors.map((author, authorIndex) =>
        authorIndex === index ? { ...author, [key]: value } : author,
      ),
    }));
  }

  function setCorresponding(index: number) {
    setPayload((current) => ({
      ...current,
      authors: current.authors.map((author, authorIndex) => ({
        ...author,
        isCorresponding: authorIndex === index,
      })),
    }));
  }

  function setAuthorCount(count: number) {
    const target = Math.max(1, Math.min(20, count || 1));
    setPayload((current) => {
      const authors = [...current.authors];
      while (authors.length < target) authors.push(emptyAuthor(authors.length === 0));
      if (authors.length > target) authors.length = target;
      if (!authors.some((author) => author.isCorresponding)) authors[0]!.isCorresponding = true;
      return { ...current, authorCount: target, authors };
    });
  }

  function validateStep(target: number) {
    if (target === 1) {
      if (payload.title.trim().length < 10) return "Enter a research title of at least 10 characters.";
      if (payload.abstract.trim().length < 100) return "The abstract must be at least 100 characters.";
      if (payload.keywords.length < 3) return "Add at least three keywords, separated by commas.";
      if (!payload.categoryId) return "Select a research category.";
      if (!payload.subject.trim()) return "Enter the research subject.";
    }
    if (target === 2) {
      for (const [index, author] of payload.authors.entries()) {
        if (!author.fullName.trim()) return `Author ${index + 1}: enter the full name.`;
        if (!author.email.includes("@")) return `Author ${index + 1}: enter a valid email address.`;
        if (!author.institution.trim()) return `Author ${index + 1}: enter the institution.`;
        if (!author.country) return `Author ${index + 1}: select a country.`;
      }
      if (correspondingCount !== 1) return "Select exactly one corresponding author.";
    }
    if (target === 3) {
      if (!file && !existingManuscriptName) return "Attach the manuscript as a PDF or DOCX file.";
    }
    if (target === 4) {
      const missing = DECLARATIONS.filter((item) => !payload.declarations[item.key as PaperFormDeclarationKey]);
      if (missing.length > 0) return "All declarations must be accepted before submission.";
    }
    return "";
  }

  function goToStep(target: number) {
    if (target > step) {
      const message = validateStep(step);
      if (message) {
        setError(message);
        return;
      }
    }
    setError("");
    setStep(target);
  }

  return (
    <form action={formAction} noValidate className="space-y-6">
      <input type="hidden" name="payload" value={JSON.stringify({ ...payload, authorCount })} />
      <input type="hidden" name="draftId" value={draftId} />

      <ol className="flex flex-wrap gap-x-2 gap-y-3 border border-line bg-white p-3 sm:p-4">
        {STEPS.map((item) => {
          const done = step > item.number;
          const active = step === item.number;
          return (
            <li key={item.number} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => goToStep(item.number)}
                className={cn(
                  "flex items-center gap-2 rounded-sm px-2 py-1.5 text-left transition-colors",
                  active && "bg-navy-900 text-white",
                  !active && "hover:bg-parchment",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10.5px] font-semibold",
                    active
                      ? "border-white/30 bg-white/10 text-white"
                      : done
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-line bg-white text-ink/45",
                  )}
                >
                  {done ? <Check className="h-3 w-3" /> : item.number}
                </span>
                <span
                  className={cn(
                    "hidden text-[11.5px] font-medium sm:block",
                    active ? "text-white" : done ? "text-navy-900" : "text-ink/50",
                  )}
                >
                  {item.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      {error ? <Alert tone="warning">{error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      {state.fieldErrors ? (
        <Alert tone="warning" title="Some fields need attention">
          {Object.entries(state.fieldErrors)
            .slice(0, 4)
            .map(([field, message]) => `${field}: ${message}`)
            .join(" · ")}
        </Alert>
      ) : null}

      {/* Step 1 */}
      <section className={cn("border border-line bg-white p-5 sm:p-6", step !== 1 && "hidden")}>
        <h2 className="font-serif text-xl text-navy-900">Paper information</h2>
        <p className="mt-1 text-[12.5px] text-ink/50">
          Describe the research clearly. This information appears in the publication record.
        </p>

        <div className="mt-5 space-y-5">
          <Field label="Research paper title" htmlFor="title" required hint="10–300 characters">
            <Input
              id="title"
              value={payload.title}
              onChange={(event) => update("title", event.target.value)}
              maxLength={300}
            />
          </Field>

          <Field label="Abstract" htmlFor="abstract" required hint="100–6,000 characters. Summarise the objective, method and findings.">
            <Textarea
              id="abstract"
              rows={7}
              value={payload.abstract}
              onChange={(event) => update("abstract", event.target.value)}
              maxLength={6000}
            />
            <p className="mt-1 text-right text-[10.5px] text-ink/35">{payload.abstract.length} / 6000</p>
          </Field>

          <Field label="Keywords" htmlFor="keywords" required hint="3–12 keywords separated by commas.">
            <Input
              id="keywords"
              value={keywordsText}
              onChange={(event) =>
                update(
                  "keywords",
                  event.target.value
                    .split(",")
                    .map((keyword) => keyword.trim())
                    .filter(Boolean)
                    .slice(0, 12),
                )
              }
              placeholder="machine learning, clinical risk, interpretability"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Research category" htmlFor="categoryId" required>
              <Select
                id="categoryId"
                value={payload.categoryId}
                onChange={(event) => update("categoryId", event.target.value)}
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Research subject" htmlFor="subject" required>
              <Input
                id="subject"
                value={payload.subject}
                onChange={(event) => update("subject", event.target.value)}
                maxLength={160}
                placeholder="e.g. Health Informatics"
              />
            </Field>
            <Field label="Research type" htmlFor="researchType" required>
              <Select
                id="researchType"
                value={payload.researchType}
                onChange={(event) => update("researchType", event.target.value)}
              >
                {RESEARCH_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Language" htmlFor="language" required>
              <Select
                id="language"
                value={payload.language}
                onChange={(event) => update("language", event.target.value)}
              >
                {LANGUAGES.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Number of authors" htmlFor="authorCount" hint="Between 1 and 20.">
              <Input
                id="authorCount"
                type="number"
                min={1}
                max={20}
                value={authorCount}
                onChange={(event) => setAuthorCount(Number(event.target.value))}
              />
            </Field>
          </div>
        </div>
      </section>

      {/* Step 2 */}
      <section className={cn("border border-line bg-white p-5 sm:p-6", step !== 2 && "hidden")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-navy-900">Author information</h2>
            <p className="mt-1 text-[12.5px] text-ink/50">
              Add every author. Exactly one author must be marked as corresponding.
            </p>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setAuthorCount(authorCount + 1)} disabled={authorCount >= 20}>
            <Plus className="h-3.5 w-3.5" /> Add author
          </Button>
        </div>

        <div className="mt-5 space-y-5">
          {payload.authors.map((author, index) => (
            <div key={index} className="border border-line bg-paper/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-semibold text-navy-900">Author {index + 1}</p>
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-ink/60">
                    <input
                      type="radio"
                      name="correspondingAuthor"
                      checked={author.isCorresponding}
                      onChange={() => setCorresponding(index)}
                      className="h-3.5 w-3.5 accent-navy-900"
                    />
                    Corresponding author
                  </label>
                  {authorCount > 1 ? (
                    <button
                      type="button"
                      onClick={() => setAuthorCount(authorCount - 1)}
                      className="text-ink/40 hover:text-rose-700"
                      aria-label={`Remove author ${index + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Full name" required>
                  <Input value={author.fullName} onChange={(event) => updateAuthor(index, "fullName", event.target.value)} maxLength={160} />
                </Field>
                <Field label="Email address" required>
                  <Input type="email" value={author.email} onChange={(event) => updateAuthor(index, "email", event.target.value)} />
                </Field>
                <Field label="Institution / university" required>
                  <Input value={author.institution} onChange={(event) => updateAuthor(index, "institution", event.target.value)} maxLength={200} />
                </Field>
                <Field label="Department">
                  <Input value={author.department} onChange={(event) => updateAuthor(index, "department", event.target.value)} maxLength={160} />
                </Field>
                <Field label="Country" required>
                  <Select value={author.country} onChange={(event) => updateAuthor(index, "country", event.target.value)}>
                    <option value="">Select country</option>
                    {COUNTRIES.map((country) => (
                      <option key={country} value={country}>{country}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Designation">
                  <Select value={author.designation} onChange={(event) => updateAuthor(index, "designation", event.target.value)}>
                    <option value="">Select designation</option>
                    {DESIGNATIONS.map((designation) => (
                      <option key={designation} value={designation}>{designation}</option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step 3 */}
      <section className={cn("border border-line bg-white p-5 sm:p-6", step !== 3 && "hidden")}>
        <h2 className="font-serif text-xl text-navy-900">Document upload</h2>
        <p className="mt-1 text-[12.5px] text-ink/50">
          Upload the manuscript as PDF or DOCX. Maximum file size: {maxUploadMb} MB. Files are
          validated and stored privately; they are never publicly accessible.
        </p>

        {existingManuscriptName ? (
          <div className="mt-5 flex items-center gap-3 border border-line bg-parchment/60 px-4 py-3">
            <FileText className="h-4 w-4 text-navy-500" />
            <div className="text-[12px]">
              <p className="font-medium text-navy-900">Current draft file</p>
              <p className="text-ink/55">{existingManuscriptName}</p>
            </div>
          </div>
        ) : null}

        <label
          htmlFor="manuscript"
          className="mt-5 flex cursor-pointer flex-col items-center justify-center border border-dashed border-navy-300 bg-paper/60 px-6 py-10 text-center transition-colors hover:border-navy-500 hover:bg-navy-50/40"
        >
          <UploadCloud className="h-7 w-7 text-navy-400" />
          <span className="mt-3 text-[13px] font-medium text-navy-900">
            {file ? file.name : existingManuscriptName ? "Upload a replacement manuscript" : "Choose a manuscript file"}
          </span>
          <span className="mt-1 text-[11.5px] text-ink/50">
            {file ? formatBytes(file.size) : "PDF or DOCX · up to " + maxUploadMb + " MB"}
          </span>
          <input
            id="manuscript"
            name="manuscript"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(event) => {
              const selected = event.target.files?.[0] ?? null;
              if (selected && selected.size > maxUploadMb * 1024 * 1024) {
                setError(`The file exceeds the ${maxUploadMb} MB limit.`);
                setFile(null);
                event.target.value = "";
                return;
              }
              setError("");
              setFile(selected);
            }}
          />
        </label>

        <p className="mt-3 text-[11px] leading-5 text-ink/45">
          Your original manuscript is preserved separately from the formatted publication. DOCX
          manuscripts are typeset into the Creator Research academic layout; PDF manuscripts keep
          their original pages and receive a branded publication cover.
        </p>
      </section>

      {/* Step 4 */}
      <section className={cn("border border-line bg-white p-5 sm:p-6", step !== 4 && "hidden")}>
        <h2 className="font-serif text-xl text-navy-900">Declarations</h2>
        <p className="mt-1 text-[12.5px] text-ink/50">
          All declarations must be confirmed by the submitting author.
        </p>

        <div className="mt-5 space-y-3">
          {DECLARATIONS.map((declaration) => {
            const key = declaration.key as PaperFormDeclarationKey;
            return (
              <label key={key} className="flex cursor-pointer gap-3 border border-line bg-paper/40 p-4 transition-colors hover:border-navy-300">
                <input
                  type="checkbox"
                  checked={payload.declarations[key]}
                  onChange={(event) =>
                    update("declarations", { ...payload.declarations, [key]: event.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-navy-900"
                />
                <span>
                  <span className="block text-[13px] font-medium text-navy-900">{declaration.label}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-5 text-ink/55">{declaration.text}</span>
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {/* Step 5 */}
      <section className={cn("border border-line bg-white p-5 sm:p-6", step !== 5 && "hidden")}>
        <h2 className="font-serif text-xl text-navy-900">Final submission</h2>
        <p className="mt-1 text-[12.5px] text-ink/50">
          Review the complete summary. A unique registration ID will be issued when you submit.
        </p>

        <div className="mt-5 divide-y divide-line border-y border-line">
          <SummaryRow label="Title" value={payload.title || "—"} />
          <SummaryRow label="Category" value={categories.find((category) => category.id === payload.categoryId)?.name ?? "Not selected"} />
          <SummaryRow label="Subject" value={payload.subject || "—"} />
          <SummaryRow label="Research type" value={payload.researchType} />
          <SummaryRow label="Language" value={payload.language} />
          <SummaryRow label="Keywords" value={payload.keywords.join(", ") || "—"} />
          <SummaryRow
            label="Authors"
            value={payload.authors
              .map((author) => `${author.fullName || "Unnamed"}${author.isCorresponding ? " (corresponding)" : ""}`)
              .join("; ")}
          />
          <SummaryRow label="Manuscript" value={file?.name ?? existingManuscriptName ?? "No file attached"} />
          <SummaryRow label="Declarations" value={DECLARATIONS.every((item) => payload.declarations[item.key as PaperFormDeclarationKey]) ? "All accepted" : "Incomplete"} />
        </div>

        <div className="mt-5 max-h-52 overflow-y-auto border border-line bg-paper/50 p-4 text-[12px] leading-6 text-ink/60">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink/40">Abstract</p>
          <p className="mt-2 whitespace-pre-line">{payload.abstract || "No abstract provided."}</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => goToStep(Math.max(1, step - 1))} disabled={step === 1}>
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Button>
          {step < 5 ? (
            <Button type="button" size="sm" onClick={() => goToStep(step + 1)}>
              Continue <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" name="intent" value="draft" variant="outline" size="sm" disabled={pending}>
            <Save className="h-3.5 w-3.5" /> Save draft
          </Button>
          <Button type="submit" name="intent" value="submit" size="sm" disabled={pending}>
            <Send className="h-3.5 w-3.5" /> {pending ? "Submitting…" : "Submit research paper"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[160px_1fr] sm:gap-4">
      <p className="text-[11px] uppercase tracking-[0.1em] text-ink/40">{label}</p>
      <p className="text-[12.5px] leading-6 text-navy-900">{value}</p>
    </div>
  );
}
