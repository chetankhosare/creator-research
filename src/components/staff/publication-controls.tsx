"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/form";
import {
  preparePublicationAction,
  publishPublicationAction,
} from "@/lib/actions/publication";

export type VolumeOption = {
  id: string;
  label: string;
  issues: { id: string; label: string }[];
};

export function PublicationControls({
  paperId,
  registrationId,
  preparedFileId,
  volumes,
  defaultDate,
  canPrepare,
  canPublish,
}: {
  paperId: string;
  registrationId: string;
  preparedFileId: string | null;
  volumes: VolumeOption[];
  defaultDate: string;
  canPrepare: boolean;
  canPublish: boolean;
}) {
  const [volumeId, setVolumeId] = useState(volumes[0]?.id ?? "");
  const selectedVolume = volumes.find((volume) => volume.id === volumeId);
  const issues = selectedVolume?.issues ?? [];

  if (volumes.length === 0) {
    return (
      <div className="rounded-sm border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] leading-6 text-amber-900">
        Create a volume and issue in Volumes &amp; Issues before preparing or publishing this paper.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {canPrepare ? (
        <div className="rounded-sm border border-line bg-parchment/40 p-4">
          <p className="text-[13px] font-medium text-navy-900">1. Prepare the publication document</p>
          <p className="mt-1 text-[11.5px] leading-5 text-ink/55">
            Generates the branded Creator Research PDF from the reviewed manuscript. The original
            manuscript is preserved and the preview is watermarked.
          </p>
          <div className="mt-3">
            <ActionForm
              action={preparePublicationAction}
              submitLabel={preparedFileId ? "Regenerate publication PDF" : "Generate publication PDF"}
              pendingLabel="Generating…"
              submitVariant="secondary"
              submitSize="sm"
            >
              <input type="hidden" name="paperId" value={paperId} />
            </ActionForm>
          </div>
          {preparedFileId ? (
            <Link
              href={`/api/files/${preparedFileId}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-accent hover:text-navy-900"
            >
              <ExternalLink className="h-3 w-3" /> Open the prepared PDF preview
            </Link>
          ) : null}
        </div>
      ) : null}

      {canPublish ? (
        <div className="rounded-sm border border-line bg-white p-4">
          <p className="text-[13px] font-medium text-navy-900">
            {canPrepare ? "2." : ""} Publish in a volume and issue
          </p>
          <p className="mt-1 text-[11.5px] leading-5 text-ink/55">
            Publishing generates the final PDF and a publication certificate, then lists{" "}
            {registrationId} in the public research library.
          </p>
          <div className="mt-3">
            <ActionForm
              action={publishPublicationAction}
              submitLabel="Publish paper"
              pendingLabel="Publishing…"
            >
              <input type="hidden" name="paperId" value={paperId} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Volume" htmlFor={`volume-${paperId}`} required>
                  <Select
                    id={`volume-${paperId}`}
                    name="volumeId"
                    value={volumeId}
                    onChange={(event) => setVolumeId(event.target.value)}
                  >
                    {volumes.map((volume) => (
                      <option key={volume.id} value={volume.id}>
                        {volume.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Issue" htmlFor={`issue-${paperId}`} required>
                  <Select id={`issue-${paperId}`} name="issueId" required>
                    {issues.length === 0 ? <option value="">No issues in this volume</option> : null}
                    {issues.map((issue) => (
                      <option key={issue.id} value={issue.id}>
                        {issue.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Publication date" htmlFor={`date-${paperId}`} required>
                  <Input id={`date-${paperId}`} name="publicationDate" type="date" defaultValue={defaultDate} max={defaultDate} required />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Start page" htmlFor={`start-${paperId}`}>
                    <Input id={`start-${paperId}`} name="pageStart" type="number" min={1} placeholder="e.g. 1" />
                  </Field>
                  <Field label="End page" htmlFor={`end-${paperId}`}>
                    <Input id={`end-${paperId}`} name="pageEnd" type="number" min={1} placeholder="e.g. 18" />
                  </Field>
                </div>
              </div>
              <p className="text-[11px] leading-5 text-ink/45">
                Publishing is permanent in this workflow. Confirm the volume, issue and page range before
                continuing.
              </p>
            </ActionForm>
          </div>
        </div>
      ) : null}
    </div>
  );
}
