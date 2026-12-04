"use client";

import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { revisePaperAction } from "@/lib/actions/papers";

export function RevisionForm({
  paperId,
  instructions,
  maxUploadMb,
}: {
  paperId: string;
  instructions: string;
  maxUploadMb: number;
}) {
  return (
    <ActionForm action={revisePaperAction} submitLabel="Upload revised manuscript" pendingLabel="Uploading…">
      <input type="hidden" name="paperId" value={paperId} />
      <div className="border-l-2 border-amber-400 bg-amber-50/70 px-4 py-3 text-[12.5px] leading-6 text-amber-900">
        <p className="font-semibold">Required revisions</p>
        <p className="mt-1 whitespace-pre-line">{instructions}</p>
      </div>
      <Field label="Revised manuscript (PDF or DOCX)" htmlFor="revision-manuscript" required hint={`Maximum ${maxUploadMb} MB. Previous versions are preserved.`}>
        <input
          id="revision-manuscript"
          name="manuscript"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          required
          className="block w-full cursor-pointer rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink file:mr-3 file:rounded-sm file:border-0 file:bg-navy-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
        />
      </Field>
      <Field label="Note to the editor" htmlFor="revision-note" hint="Optional summary of the changes made.">
        <Textarea id="revision-note" name="note" rows={3} maxLength={1000} placeholder="Summarise how the requested revisions were addressed…" />
      </Field>
    </ActionForm>
  );
}
