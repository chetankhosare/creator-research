import type { Metadata } from "next";
import { BookOpen, CalendarCheck } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/form";
import {
  createIssueAction,
  createVolumeAction,
  markIssuePublishedAction,
} from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Volumes & Issues" };

export default async function VolumesPage() {
  await requireModerator();

  const volumes = await prisma.publicationVolume.findMany({
    orderBy: [{ year: "desc" }, { number: "desc" }],
    include: {
      issues: {
        orderBy: { number: "asc" },
        include: { _count: { select: { publications: true } } },
      },
      _count: { select: { publications: true } },
    },
  });

  const nextYear = new Date().getFullYear();
  const nextNumber = volumes.filter((volume) => volume.year === nextYear).length + 1;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Volumes & issues"
        description="Publication issues are created here and used when publishing approved papers."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardHeader title="Create a volume" description="A volume groups issues published in the same year." />
          <CardBody>
            <ActionForm action={createVolumeAction} submitLabel="Create volume">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Year" htmlFor="year" required>
                  <Input id="year" name="year" type="number" min={2000} max={2100} defaultValue={nextYear} required />
                </Field>
                <Field label="Volume number" htmlFor="number" required>
                  <Input id="number" name="number" type="number" min={1} max={99} defaultValue={nextNumber} required />
                </Field>
              </div>
              <Field label="Volume title" htmlFor="title" required hint="For example: Creator Research Volume 1, 2026.">
                <Input id="title" name="title" maxLength={160} defaultValue={`Creator Research Volume ${nextNumber}, ${nextYear}`} required />
              </Field>
            </ActionForm>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Existing volumes" description={`${volumes.length} volume${volumes.length === 1 ? "" : "s"} configured.`} />
          <CardBody className="space-y-5">
            {volumes.length === 0 ? (
              <EmptyState icon={BookOpen} title="No volumes yet" description="Create a volume before preparing publications." />
            ) : (
              volumes.map((volume) => (
                <div key={volume.id} className="border border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-parchment/40 px-4 py-3">
                    <div>
                      <p className="font-serif text-[15px] text-navy-900">
                        Volume {volume.number} · {volume.year}
                      </p>
                      <p className="text-[10.5px] text-ink/45">{volume.title}</p>
                    </div>
                    <Badge tone="navy">{volume._count.publications} published</Badge>
                  </div>

                  <div className="divide-y divide-line">
                    {volume.issues.length === 0 ? (
                      <p className="px-4 py-3 text-[11.5px] text-ink/45">No issues yet.</p>
                    ) : (
                      volume.issues.map((issue) => (
                        <div key={issue.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                          <div>
                            <p className="text-[12.5px] font-medium text-navy-900">
                              Issue {issue.number}
                              {issue.title ? ` — ${issue.title}` : ""}
                            </p>
                            <p className="text-[10.5px] text-ink/40">
                              {issue._count.publications} publication{issue._count.publications === 1 ? "" : "s"}
                              {issue.publishedAt ? ` · marked ${formatDate(issue.publishedAt)}` : ""}
                            </p>
                          </div>
                          {issue.publishedAt ? (
                            <Badge tone="success"><CalendarCheck className="h-3 w-3" /> Closed</Badge>
                          ) : (
                            <form action={markIssuePublishedAction}>
                              <input type="hidden" name="id" value={issue.id} />
                              <button
                                type="submit"
                                className="rounded-sm border border-line bg-white px-2 py-1 text-[10.5px] font-medium text-navy-800 hover:bg-parchment"
                              >
                                Mark as published
                              </button>
                            </form>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="border-t border-line bg-parchment/20 px-4 py-3">
                    <ActionForm action={createIssueAction} submitLabel="Add issue" submitSize="sm" submitVariant="secondary" className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="volumeId" value={volume.id} />
                      <div className="w-24">
                        <Field label="Issue no." htmlFor={`issue-number-${volume.id}`}>
                          <Input id={`issue-number-${volume.id}`} name="number" type="number" min={1} max={99} defaultValue={volume.issues.length + 1} required />
                        </Field>
                      </div>
                      <div className="min-w-[180px] flex-1">
                        <Field label="Title (optional)" htmlFor={`issue-title-${volume.id}`}>
                          <Input id={`issue-title-${volume.id}`} name="title" maxLength={160} placeholder="Issue title" />
                        </Field>
                      </div>
                    </ActionForm>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
