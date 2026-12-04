import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { updateWebsiteSettingsAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Website Settings" };

export default async function SettingsPage() {
  await requireModerator();
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Website settings"
        description="Public site identity, editorial contact details and submission limits."
      />

      <Card>
        <CardHeader title="Site & contact" description="These values appear on the public website, footer and email templates." />
        <CardBody>
          <ActionForm action={updateWebsiteSettingsAction} submitLabel="Save website settings" pendingLabel="Saving…">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Site name" htmlFor="site.name">
                <Input id="site.name" name="site.name" defaultValue={settings["site.name"]} maxLength={80} />
              </Field>
              <Field label="Short name" htmlFor="site.shortName">
                <Input id="site.shortName" name="site.shortName" defaultValue={settings["site.shortName"]} maxLength={40} />
              </Field>
            </div>
            <Field label="Tagline" htmlFor="site.tagline">
              <Input id="site.tagline" name="site.tagline" defaultValue={settings["site.tagline"]} maxLength={160} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Editorial email" htmlFor="contact.email" hint="Used for public enquiries.">
                <Input id="contact.email" name="contact.email" type="email" defaultValue={settings["contact.email"]} maxLength={160} />
              </Field>
              <Field label="Telephone" htmlFor="contact.phone">
                <Input id="contact.phone" name="contact.phone" defaultValue={settings["contact.phone"]} maxLength={60} />
              </Field>
            </div>
            <Field label="Office address" htmlFor="contact.address">
              <Textarea id="contact.address" name="contact.address" rows={2} defaultValue={settings["contact.address"]} maxLength={300} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Office hours" htmlFor="contact.hours">
                <Input id="contact.hours" name="contact.hours" defaultValue={settings["contact.hours"]} maxLength={160} />
              </Field>
              <Field label="Contact note" htmlFor="contact.note">
                <Input id="contact.note" name="contact.note" defaultValue={settings["contact.note"]} maxLength={300} />
              </Field>
            </div>

            <div className="border-t border-line pt-4">
              <p className="mb-3 text-2xs font-semibold uppercase tracking-[0.12em] text-ink/45">Editorial workflow</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Moderator notification email" htmlFor="moderator.notificationEmail" hint="Optional copy of new application alerts.">
                  <Input id="moderator.notificationEmail" name="moderator.notificationEmail" type="email" defaultValue={settings["moderator.notificationEmail"]} maxLength={160} />
                </Field>
                <Field label="Maximum upload size (MB)" htmlFor="submissions.maxUploadMb" hint="Between 1 and 50 MB.">
                  <Input id="submissions.maxUploadMb" name="submissions.maxUploadMb" type="number" min={1} max={50} defaultValue={settings["submissions.maxUploadMb"]} />
                </Field>
                <Field label="Review target (days)" htmlFor="submissions.reviewDays">
                  <Input id="submissions.reviewDays" name="submissions.reviewDays" type="number" min={1} max={365} defaultValue={settings["submissions.reviewDays"]} />
                </Field>
              </div>
              <Field label="Research library introduction" htmlFor="library.intro" className="mt-4">
                <Textarea id="library.intro" name="library.intro" rows={3} defaultValue={settings["library.intro"]} maxLength={1000} />
              </Field>
            </div>

            <p className="inline-flex items-center gap-1.5 text-[11px] text-ink/40">
              <Settings className="h-3 w-3" /> Guidelines and publication templates are edited in their own sections.
            </p>
          </ActionForm>
        </CardBody>
      </Card>
    </div>
  );
}
