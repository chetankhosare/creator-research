import type { Metadata } from "next";
import { requireModerator } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Textarea } from "@/components/ui/form";
import { updateGuidelinesAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Publication Guidelines" };

export default async function GuidelinesPage() {
  await requireModerator();
  const settings = await getSettings();
  const html = settings["guidelines.html"];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Publication guidelines"
        description="The public guidelines page renders this content. HTML is sanitised before it is stored."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Edit guidelines"
            eyebrow={`Last updated ${settings["guidelines.updated"] || "—"}`}
            description="Use headings, paragraphs, lists and links. Scripts and unsafe markup are removed."
          />
          <CardBody>
            <ActionForm action={updateGuidelinesAction} submitLabel="Save guidelines" pendingLabel="Saving…">
              <Field label="Guidelines HTML" htmlFor="html" required>
                <Textarea
                  id="html"
                  name="html"
                  defaultValue={html}
                  rows={24}
                  className="font-mono text-[11.5px] leading-5"
                  required
                />
              </Field>
            </ActionForm>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Live preview"
            description={`Currently published version${settings["guidelines.updated"] ? ` dated ${formatDate(settings["guidelines.updated"])}` : ""}.`}
          />
          <CardBody>
            <div
              className="prose-custom max-h-[70vh] overflow-y-auto pr-2 text-[13px] leading-7 text-ink/75 [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:font-serif [&_h2]:text-lg [&_h2]:text-navy-900 [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3 [&_ul]:mb-3"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
